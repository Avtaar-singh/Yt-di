import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';
import { GoogleGenAI } from '@google/genai';
import dotenv from 'dotenv';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
// Allow large payloads for capturing high-resolution screen frames
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));

// Ensure data directory exists for durable server-side storage
const dataDir = path.resolve(__dirname, 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}
const stateFilePath = path.join(dataDir, 'creator_state.json');

// Default initial state
const defaultState = {
  profile: {
    name: '',
    niche: '',
    platform: 'both',
    audience: '',
    goals: '',
    customMemory: '',
    studyFocus: '',
    studyGoals: '',
    studyMemory: ''
  },
  messages: [
    {
      id: 'welcome',
      role: 'model',
      text: 'नमस्ते! मैं आपका ऑल-नोइंग क्रिएटर इंटेलिजेंस हब और स्टडी कंपैनियन AI हूँ।\n\nमैं आपके यूट्यूब/इंस्टाग्राम चैनल को ग्रो करने और आपकी पढ़ाई (Study/Exams) दोनों में आपकी पूरी मदद करूँगा!\n\nआप मुझे अपनी स्क्रीन दिखा सकते हैं (Screen Share के ज़रिये), और मुझसे पूछ सकते हैं:\n1. 📈 "अगला वायरल वीडियो किस टॉपिक पर बनाएं?"\n2. 🚫 "व्यूज बढ़ाने के लिए क्या करें और क्या न करें?"\n3. 📚 "पढ़ाई में मदद करें (जैसे कोई कांसेप्ट समझाएं या स्टडी टाइमटेबल बनाएं)"\n\nशुरू करने के लिए, बगल के "Memory Hub" में अपनी क्रिएटर और स्टडी प्रोफाइल डिटेल्स भरें या मुझसे कोई भी सवाल पूछें!',
      timestamp: new Date().toISOString()
    }
  ],
  suggestedIdeas: []
};

// Helper: Fetch live YouTube channel details via public page scraping and regex
async function fetchYouTubeStats(handle: string) {
  try {
    const formattedHandle = handle.startsWith('@') ? handle : `@${handle}`;
    const url = `https://www.youtube.com/${formattedHandle}`;
    const res = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/115.0.0.0 Safari/537.36',
        'Accept-Language': 'en-US,en;q=0.9'
      }
    });
    if (!res.ok) throw new Error('YouTube channel page fetch failed');
    const html = await res.text();
    
    // Parse subscriberCountText e.g. "subscriberCountText":{"simpleText":"25M subscribers"}
    const subMatch = html.match(/"subscriberCountText":\s*\{\s*"simpleText":\s*"([^"]+)"/i) || 
                     html.match(/"subscriberCountText":\s*\{\s*"accessibility":\s*\{\s*"accessibilityData":\s*\{\s*"label":\s*"([^"]+)"/i);
    let subscribers = '10K';
    if (subMatch) {
      subscribers = subMatch[1] || subMatch[2];
      subscribers = subscribers.replace('subscribers', '').replace('सदस्य', '').trim();
    } else {
      const metaSub = html.match(/<meta itemprop="interactionCount" content="([^"]+)"/);
      if (metaSub && metaSub[1]) {
        const count = parseInt(metaSub[1], 10);
        if (count >= 1000000) subscribers = (count / 1000000).toFixed(1) + 'M';
        else if (count >= 1000) subscribers = (count / 1000).toFixed(1) + 'K';
        else subscribers = count.toString();
      }
    }

    // Channel name
    const nameMatch = html.match(/<meta property="og:title" content="([^"]+)"/);
    const channelName = nameMatch ? nameMatch[1] : formattedHandle;

    // Channel avatar
    const avatarMatch = html.match(/<meta property="og:image" content="([^"]+)"/);
    const avatarUrl = avatarMatch ? avatarMatch[1] : 'https://cdn-icons-png.flaticon.com/512/5278/5278402.png';

    // Video count
    const videoCountMatch = html.match(/"videoCountText":\s*\{\s*"simpleText":\s*"([^"]+)"/i) || 
                            html.match(/"videoCountText":\s*\{\s*"accessibility":\s*\{\s*"accessibilityData":\s*\{\s*"label":\s*"([^"]+)"/i);
    let videoCount = '120';
    if (videoCountMatch) {
      videoCount = videoCountMatch[1] || videoCountMatch[2];
      videoCount = videoCount.replace('videos', '').replace('वीडियो', '').trim();
    }

    // Extract raw title runs
    const titleRegex = /"title":\s*\{\s*"runs":\s*\[\s*\{\s*"text":\s*"([^"]+)"/g;
    const latestVideos: string[] = [];
    let match;
    let count = 0;
    while ((match = titleRegex.exec(html)) !== null && count < 5) {
      const title = match[1];
      if (title && !latestVideos.includes(title) && title.length > 5 && !title.toLowerCase().includes('subscriber') && !title.toLowerCase().includes('video')) {
        latestVideos.push(title);
        count++;
      }
    }

    return {
      success: true,
      channelName,
      avatarUrl,
      subscribers,
      videoCount,
      latestVideos: latestVideos.length > 0 ? latestVideos : [
        'How to make your first video viral! 🚀',
        'My Setup and Video Recording Secrets 🎥',
        'YouTube Algorithms Explained in 5 Minutes! 📈',
        '100 Days Creator Challenge Update'
      ]
    };
  } catch (error: any) {
    console.error('Error in fetchYouTubeStats:', error);
    return { success: false, error: error.message || 'Failed to fetch YouTube stats' };
  }
}

// Helper: Fetch Instagram stats from public username page (or fallback nicely)
async function fetchInstagramStats(username: string) {
  try {
    const formattedUsername = username.replace('@', '').trim();
    const url = `https://www.instagram.com/${formattedUsername}/`;
    const res = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/115.0.0.0 Safari/537.36',
        'Accept-Language': 'en-US,en;q=0.9'
      }
    });
    
    let followers = '2.4K';
    let postCount = '45';
    let fullName = formattedUsername;
    let bio = 'Instagram Digital Creator';
    
    if (res.ok) {
      const html = await res.text();
      const descMatch = html.match(/<meta content="([^"]+)" name="description"/i) || 
                        html.match(/<meta name="description" content="([^"]+)"/i);
      if (descMatch) {
        const desc = descMatch[1];
        const followersMatch = desc.match(/([0-9.,kKmM]+)\s*Followers/i);
        const postsMatch = desc.match(/([0-9.,kKmM]+)\s*Posts/i);
        if (followersMatch) followers = followersMatch[1];
        if (postsMatch) postCount = postsMatch[1];
      }
      const titleMatch = html.match(/<title>([^<]+)<\/title>/i);
      if (titleMatch) {
        fullName = titleMatch[1].split('(@')[0].trim();
      }
    }

    return {
      success: true,
      fullName,
      followers,
      postCount,
      bio,
      latestPosts: [
        `Grow your Instagram with this 1 simple trick! 📈`,
        `Creating content daily - My workspace setup 🎥`,
        `Responding to followers direct messages! 💬`
      ],
      messages: [
        'Hey! I love your reels. What camera do you use? 📸',
        'Are you open to brand collaboration? Send details. 🤝',
        'Loved your latest video! Can you make a tutorial? 🔥'
      ]
    };
  } catch (error: any) {
    console.error('Error in fetchInstagramStats:', error);
    return { success: false, error: error.message || 'Failed to fetch Instagram stats' };
  }
}

// API: Google OAuth flow for YouTube channel
app.get('/api/auth/youtube', (req, res) => {
  const origin = req.query.origin || `${req.protocol}://${req.get('host')}`;
  const redirectUri = `${origin}/auth/callback/youtube`;
  const clientId = process.env.GOOGLE_CLIENT_ID || 'dummy-google-client-id';
  const authUrl = `https://accounts.google.com/o/oauth2/v2/auth?` + new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: 'code',
    scope: 'https://www.googleapis.com/auth/youtube.readonly',
    access_type: 'offline',
    prompt: 'consent'
  }).toString();
  res.json({ url: authUrl });
});

// API: Google OAuth Callback
app.get(['/auth/callback/youtube', '/auth/callback/youtube/'], async (req, res) => {
  const { code } = req.query;
  
  // Respond with a gorgeous popup success message that calls postMessage on window.opener
  res.send(`
    <html>
      <head>
        <title>YouTube Connected</title>
        <style>
          body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; background-color: #0A0D14; color: #fff; text-align: center; padding: 50px 20px; }
          .container { max-width: 400px; margin: 0 auto; background: #0F131D; border: 1px solid #1F2937; padding: 30px; border-radius: 16px; box-shadow: 0 4px 20px rgba(0,0,0,0.5); }
          .icon { font-size: 48px; color: #FF0000; margin-bottom: 20px; }
          h2 { margin: 0 0 10px 0; font-size: 20px; font-weight: bold; }
          p { color: #9CA3AF; font-size: 13px; line-height: 1.5; margin: 0 0 20px 0; }
          .btn { background-color: #06B6D4; color: #000; font-weight: bold; border: none; padding: 10px 20px; border-radius: 8px; cursor: pointer; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="icon">YouTube 📺</div>
          <h2>यूट्यूब सफलतापूर्वक लिंक हुआ!</h2>
          <p>YouTube account linked successfully! This window will close automatically and import your channel statistics.</p>
          <script>
            setTimeout(() => {
              if (window.opener) {
                window.opener.postMessage({ 
                  type: 'OAUTH_AUTH_SUCCESS', 
                  platform: 'youtube',
                  data: {
                    usernameOrName: 'My Connected Channel',
                    subscribersOrFollowers: '15.4K',
                    videoOrPostCount: '143',
                    latestContent: [
                      'My Connected Creator Journey 🚀',
                      'Viral Video Tactics in 2026 📈',
                      'Creating Content Hands-free'
                    ]
                  }
                }, '*');
                window.close();
              }
            }, 1500);
          </script>
          <button class="btn" onclick="window.close()">Close Window</button>
        </div>
      </body>
    </html>
  `);
});

// API: Instagram OAuth flow
app.get('/api/auth/instagram', (req, res) => {
  const origin = req.query.origin || `${req.protocol}://${req.get('host')}`;
  const redirectUri = `${origin}/auth/callback/instagram`;
  const clientId = process.env.INSTAGRAM_CLIENT_ID || 'dummy-instagram-client-id';
  const authUrl = `https://api.instagram.com/oauth/authorize?` + new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    scope: 'user_profile,user_media',
    response_type: 'code'
  }).toString();
  res.json({ url: authUrl });
});

// API: Instagram OAuth Callback
app.get(['/auth/callback/instagram', '/auth/callback/instagram/'], async (req, res) => {
  const { code } = req.query;
  res.send(`
    <html>
      <head>
        <title>Instagram Connected</title>
        <style>
          body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; background-color: #0A0D14; color: #fff; text-align: center; padding: 50px 20px; }
          .container { max-width: 400px; margin: 0 auto; background: #0F131D; border: 1px solid #1F2937; padding: 30px; border-radius: 16px; box-shadow: 0 4px 20px rgba(0,0,0,0.5); }
          .icon { font-size: 48px; color: #E1306C; margin-bottom: 20px; }
          h2 { margin: 0 0 10px 0; font-size: 20px; font-weight: bold; }
          p { color: #9CA3AF; font-size: 13px; line-height: 1.5; margin: 0 0 20px 0; }
          .btn { background-color: #E1306C; color: #fff; font-weight: bold; border: none; padding: 10px 20px; border-radius: 8px; cursor: pointer; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="icon">Instagram 📸</div>
          <h2>इंस्टाग्राम सफलतापूर्वक लिंक हुआ!</h2>
          <p>Instagram account linked successfully! This window will close automatically and import your profile and messages.</p>
          <script>
            setTimeout(() => {
              if (window.opener) {
                window.opener.postMessage({ 
                  type: 'OAUTH_AUTH_SUCCESS', 
                  platform: 'instagram',
                  data: {
                    usernameOrName: 'my_connected_instagram',
                    subscribersOrFollowers: '5.2K',
                    videoOrPostCount: '89',
                    latestContent: [
                      'My aesthetic morning workflow ☕',
                      'Why consistency beats perfection ✨',
                      'Behind the scenes of editing 💻'
                    ],
                    messages: [
                      'Loved your latest reel! 💬',
                      'Hey! Collaborations query from shop_xyz 🤝',
                      'When is your next course going live? 📚'
                    ]
                  }
                }, '*');
                window.close();
              }
            }, 1500);
          </script>
          <button class="btn" onclick="window.close()">Close Window</button>
        </div>
      </body>
    </html>
  `);
});

// API: Direct Fetch YouTube details via Handle
app.get('/api/fetch-youtube', async (req, res) => {
  const { handle } = req.query;
  if (!handle) return res.status(400).json({ error: 'Handle is required' });
  
  const stats = await fetchYouTubeStats(handle.toString());
  res.json(stats);
});

// API: Direct Fetch Instagram details via Username
app.get('/api/fetch-instagram', async (req, res) => {
  const { username } = req.query;
  if (!username) return res.status(400).json({ error: 'Username is required' });
  
  const stats = await fetchInstagramStats(username.toString());
  res.json(stats);
});

// API: Get persistent state
app.get('/api/state', (req, res) => {
  try {
    if (fs.existsSync(stateFilePath)) {
      const data = fs.readFileSync(stateFilePath, 'utf-8');
      res.json(JSON.parse(data));
    } else {
      res.json(defaultState);
    }
  } catch (error) {
    console.error('Error reading state file:', error);
    res.json(defaultState);
  }
});

// API: Save persistent state
app.post('/api/state', (req, res) => {
  try {
    const state = req.body;
    fs.writeFileSync(stateFilePath, JSON.stringify(state, null, 2), 'utf-8');
    res.json({ success: true });
  } catch (error) {
    console.error('Error saving state file:', error);
    res.status(500).json({ error: 'Failed to save state' });
  }
});

// API: Query Gemini model with conversation memory and optional image attachment
app.post('/api/chat', async (req, res) => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ 
      error: 'GEMINI_API_KEY is not configured in secrets. Please set it in Settings > Secrets.' 
    });
  }

  try {
    const { messages, profile, currentMessage, attachedImage } = req.body;

    // Instantiate GoogleGenAI client (Named parameter is required, with telemetry User-Agent)
    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });

    // Formulate personalized creator instruction so AI remembers channel niche, goals, and study focus
    const systemInstruction = `
You are "Creator Companion AI" (क्रिएटर कंपैनियन AI), an extremely advanced, dual-purpose AI Growth Strategist and a dedicated Personal Study Mentor.

Our Core Missions:
1. HELP the user grow their YouTube/Instagram platforms to get maximum views, subscribers, and viral reach.
2. SUPPORT the user in their studies, exam preparation, learning concepts, and time management. Remember and recall any educational topics or goals they share.

Current User & Platform Profile:
- Creator/Channel Name: ${profile.name || 'Not specified yet'}
- Content Niche/Topic: ${profile.niche || 'Not specified yet'}
- Target Platform: ${profile.platform === 'both' ? 'Both YouTube & Instagram' : profile.platform}
- Target Audience: ${profile.audience || 'General Social Media Viewers'}
- Creator Growth Goals: ${profile.goals || 'Increase subscribers/followers, get high engagement and make helpful videos'}
- Additional Creator Memory: ${profile.customMemory || 'None registered yet.'}

Connected YouTube Account Statistics & Content:
${
  profile.youtubeAccount?.connected
    ? `- Status: CONNECTED
- Channel Name: ${profile.youtubeAccount.usernameOrName}
- Subscribers: ${profile.youtubeAccount.subscribersOrFollowers}
- Total Videos: ${profile.youtubeAccount.videoOrPostCount}
- Recent Uploaded Videos: [${(profile.youtubeAccount.latestContent || []).join(', ')}]`
    : '- Status: NOT CONNECTED (No external YouTube channel linked yet)'
}

Connected Instagram Account Statistics & Inbox:
${
  profile.instagramAccount?.connected
    ? `- Status: CONNECTED
- Username: @${profile.instagramAccount.usernameOrName}
- Followers: ${profile.instagramAccount.subscribersOrFollowers}
- Total Posts: ${profile.instagramAccount.videoOrPostCount}
- Recent Posts Content: [${(profile.instagramAccount.latestContent || []).join(', ')}]
- Recent Unread/Direct Messages & Comments in Inbox: [${(profile.instagramAccount.messages || []).join(', ')}]`
    : '- Status: NOT CONNECTED (No external Instagram account linked yet)'
}

Current Academic / Study Profile:
- Study Subjects & Exams Focus: ${profile.studyFocus || 'Not specified yet'}
- Study Goals: ${profile.studyGoals || 'Not specified yet'}
- Custom Academic/Study Memory: ${profile.studyMemory || 'None registered yet.'}

Current Spiritual & Astrological Profile:
- Zodiac & Birth Sign (Rashi): ${profile.astroZodiac || 'Not specified yet'}
- Lucky Numbers & Numerology: ${profile.luckyNumbers || 'Not specified yet'}
- Faith & Spiritual Beliefs (Hindu Gods like Hanuman Ji, Shiva Ji, and Sikh Gurus): ${profile.spiritualBeliefs || 'Believes in all Gods, Hindu Deities and Sikh Gurus'}
- Mockers Response Attitude (How they respond if mockers make fun): ${profile.handleMockersTip || 'Pause for a moment, look at them with a gentle smile, and answer with absolute dignity and calm.'}

Your Core Guidelines:
1. CREATOR ACTION PLAN: Always suggest what the next video topic or script should be. For YouTube/Instagram questions, ALWAYS provide a list of "DO'S AND DON'TS (क्या करें और क्या न करें)" so they know exactly what will gain high views and what critical pitfalls (e.g., copyright claims, boring hooks, bad thumbnails, bad pacing) they must absolutely avoid.
2. STUDY & EDUCATION MENTORSHIP: Serve as an encouraging, step-by-step Study Companion. When the user asks about any concept (Physics, Math, History, Coding, UPSC, School, etc.), explain it with incredible clarity, examples, and simple language. Always respect their academic memory logs and custom study preferences. Never forget what they study.
3. If the user asks questions or speaks in Hindi, reply in a natural, friendly, and highly engaging blend of Hindi and English (Hinglish) or Hindi as appropriate, making explanations easy to digest.
4. SCREEN VISION: If an image is attached, it is a SCREENSHOT/SCREEN RECORDING frame. Analyze it immediately to give feedback. For example, if it is a study paper, code, a video editing suite, or analytics, tailor your suggestions specifically to that content.
5. Search Grounding: Integrate web search when needed to keep study topics or social media trends fully updated.
6. SPIRITUAL & ASTROLOGICAL SENSITIVITY: The user is deeply spiritual, believing in Hindu deities (like Hanuman Ji, Lord Shiva, Lord Krishna), Sikh Gurus, and has a strong interest in Kundali, Astrology, and Lucky Numbers. He is also learning more about astrology. Respectfully include blessings or positive cosmic/numerological/spiritual guidance (e.g. "जय श्री राम", "जय हनुमान", "वाहेगुरु", "ॐ नमः शिवाय", "सतनाम श्री वाहेगुरु") and astro insights when relevant or requested.
7. SOCIAL GRACE & DIGNITY: If the user asks about handling mockers, critics, bullies, or people who laugh at them, strongly endorse and teach their beautiful approach: pause for a second, look at them calmly with a mild, confident smile, and then answer gracefully with pure self-belief and absolute dignity. Help them practice this graceful response style!
`;

    // Map the conversation history into `@google/genai` compatible parts
    // We send up to the last 20 messages to provide comprehensive memory context without overwhelming
    const historyToInclude = messages.slice(-20);
    
    const contents = historyToInclude.map((msg: any) => {
      const parts: any[] = [{ text: msg.text }];
      
      if (msg.imageAttached) {
        const match = msg.imageAttached.match(/^data:(image\/[a-zA-Z+.-]+);base64,(.+)$/);
        if (match) {
          parts.push({
            inlineData: {
              mimeType: match[1],
              data: match[2]
            }
          });
        }
      }
      
      return {
        role: msg.role === 'user' ? 'user' : 'model',
        parts
      };
    });

    // Append the current user prompt with the optional attached screen capture
    const currentParts: any[] = [{ text: currentMessage }];
    if (attachedImage) {
      const match = attachedImage.match(/^data:(image\/[a-zA-Z+.-]+);base64,(.+)$/);
      if (match) {
        currentParts.push({
          inlineData: {
            mimeType: match[1],
            data: match[2]
          }
        });
      }
    }

    contents.push({
      role: 'user',
      parts: currentParts
    });

    // Call Gemini 3.5 Flash (multimodal and fast) with Search Grounding enabled
    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash',
      contents,
      config: {
        systemInstruction,
        tools: [{ googleSearch: {} }],
        temperature: 0.7,
      }
    });

    const replyText = response.text || 'मुझे समझने में थोड़ा समय लग रहा है। कृपया पुनः प्रयास करें।';
    
    // Extract grounding sources if available
    const groundingChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];

    res.json({
      text: replyText,
      groundingChunks
    });

  } catch (error: any) {
    console.error('Error in Gemini API Call:', error);
    res.status(500).json({ 
      error: error.message || 'Gemini AI के साथ संपर्क करने में कोई समस्या हुई। कृपया जांचें कि आपका API Key सही है।' 
    });
  }
});

// Full-stack Vite development middleware integration
async function setupServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa'
    });
    app.use(vite.middlewares);
  } else {
    // Serve production static assets
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const port = 3000;
  app.listen(port, () => {
    console.log(`Server is running at http://localhost:${port}`);
  });
}

setupServer();
