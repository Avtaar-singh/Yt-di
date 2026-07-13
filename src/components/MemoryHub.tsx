import React, { useState, useEffect } from 'react';
import { CreatorProfile, VideoIdea } from '../types';
import { Brain, Save, Youtube, Instagram, Lightbulb, Sparkles, Check, Trash, GraduationCap, BookOpen, MessageSquare, Wifi, WifiOff, Globe, Download, Smartphone, X } from 'lucide-react';
import { translations } from '../lib/translations';

interface MemoryHubProps {
  lang: 'en' | 'hi';
  profile: CreatorProfile;
  setProfile: (profile: CreatorProfile) => void;
  suggestedIdeas: VideoIdea[];
  onDeleteIdea: (id: string) => void;
  onSaveProfile: () => void;
  isSaving: boolean;
  reloadState?: () => void;
  isDataUsageEnabled: boolean;
  toggleDataUsage: () => void;
  onOpenInstallGuide: () => void;
  isAppInstalled?: boolean;
  onMarkInstalled?: () => void;
}

export default function MemoryHub({
  lang,
  profile,
  setProfile,
  suggestedIdeas,
  onDeleteIdea,
  onSaveProfile,
  isSaving,
  reloadState,
  isDataUsageEnabled,
  toggleDataUsage,
  onOpenInstallGuide,
  isAppInstalled = false,
  onMarkInstalled,
}: MemoryHubProps) {
  const t = translations[lang];
  const [successMsg, setSuccessMsg] = useState(false);
  const [presetApplied, setPresetApplied] = useState(false);

  const applyArtistBloggerComedyPreset = () => {
    const updatedProfile = {
      ...profile,
      name: profile.name || (lang === 'hi' ? 'आर्टिस्ट ब्लॉगर' : 'Artist Blogger & Comedian'),
      niche: lang === 'hi' 
        ? 'चित्रकला (Art Drawing/Painting), दैनिक ब्लॉग (Lifestyle Vlogs) और कॉमेडी वीडियो' 
        : 'Fine Art, Drawing, Painting, Lifestyle Vlogs & Comedy Skits',
      platform: 'both' as const,
      audience: lang === 'hi'
        ? 'कला प्रेमी, मनोरंजक सामग्री और व्लॉग्स देखने वाली आम जनता'
        : 'Art enthusiasts, vlog lovers, and comedy seekers of all ages',
      goals: lang === 'hi'
        ? 'यूट्यूब और इंस्टाग्राम पर सुंदर कला सिखाना, जीवन के मजेदार क्षण शेयर करना और लोगों को हंसाना'
        : 'Teach art on YouTube & Instagram, share engaging vlogs, and make comedy/humor shorts for viral growth',
      customMemory: lang === 'hi'
        ? 'मैं मुख्य रूप से सुंदर पेंटिंग्स और स्केचेस के टाइमलैप्स बनाता हूँ, साथ में मजेदार कमेंट्री करता हूँ। बीच-बीच में मैं दर्शकों के लिए मजेदार कॉमेडी रोल्स और फनी व्लॉग्स भी पोस्ट करता हूँ।'
        : 'I create beautiful time-lapse videos of paintings and sketches with witty commentary. I also vlog my daily creator lifestyle and mix in entertaining comedy roleplay skits in between!'
    };
    setProfile(updatedProfile);
    setPresetApplied(true);
    setTimeout(() => setPresetApplied(false), 5000);
  };

  const handleInstallClick = () => {
    onOpenInstallGuide();
  };

  // YouTube Connection Mode and State
  const [ytConnectMode, setYtConnectMode] = useState<'oauth' | 'direct'>('oauth');
  const [ytHandleInput, setYtHandleInput] = useState('');
  const [isConnectingYt, setIsConnectingYt] = useState(false);
  const [ytSyncError, setYtSyncError] = useState<string | null>(null);

  // Instagram Connection Mode and State
  const [igConnectMode, setIgConnectMode] = useState<'oauth' | 'direct'>('oauth');
  const [igUsernameInput, setIgUsernameInput] = useState('');
  const [isConnectingIg, setIsConnectingIg] = useState(false);
  const [igSyncError, setIgSyncError] = useState<string | null>(null);

  // Handle messages in iframe from the OAuth popup
  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      // Validate origin is from AI Studio preview or local host
      const origin = event.origin;
      if (!origin.endsWith('.run.app') && !origin.includes('localhost') && !origin.includes('127.0.0.1')) {
        return;
      }
      if (event.data?.type === 'OAUTH_AUTH_SUCCESS') {
        console.log('OAuth successful for:', event.data.platform);
        if (event.data.platform === 'youtube') {
          setIsConnectingYt(false);
        } else if (event.data.platform === 'instagram') {
          setIsConnectingIg(false);
        }
        if (reloadState) reloadState();
      }
    };
    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [reloadState]);

  const handleOAuthConnect = async (platform: 'youtube' | 'instagram') => {
    if (platform === 'youtube') {
      setIsConnectingYt(true);
      setYtSyncError(null);
    } else {
      setIsConnectingIg(true);
      setIgSyncError(null);
    }

    try {
      // Fetch the exact OAuth authorization URL
      const response = await fetch(`/api/auth/${platform}?origin=${encodeURIComponent(window.location.origin)}`);
      if (!response.ok) {
        throw new Error('Failed to fetch auth URL');
      }
      const { url } = await response.json();

      // Open OAuth provider directly in a secure popup window (essential for iframe bypass)
      const popupWidth = 600;
      const popupHeight = 700;
      const left = window.screenX + (window.innerWidth - popupWidth) / 2;
      const top = window.screenY + (window.innerHeight - popupHeight) / 2;

      const authWindow = window.open(
        url,
        `${platform}_oauth_popup`,
        `width=${popupWidth},height=${popupHeight},left=${left},top=${top},status=no,resizable=yes`
      );

      if (!authWindow) {
        if (platform === 'youtube') {
          setYtSyncError('पॉपअप अवरुद्ध! कृपया पॉपअप की अनुमति दें। (Popup blocked!)');
          setIsConnectingYt(false);
        } else {
          setIgSyncError('पॉपअप अवरुद्ध! कृपया पॉपअप की अनुमति दें। (Popup blocked!)');
          setIsConnectingIg(false);
        }
      }
    } catch (err: any) {
      console.error('OAuth configuration/initiation error:', err);
      if (platform === 'youtube') {
        setYtSyncError('OAuth शुरू करने में त्रुटि।');
        setIsConnectingYt(false);
      } else {
        setIgSyncError('OAuth शुरू करने में त्रुटि।');
        setIsConnectingIg(false);
      }
    }
  };

  const handleDirectYtSync = async () => {
    if (!ytHandleInput.trim()) return;
    setIsConnectingYt(true);
    setYtSyncError(null);

    try {
      const response = await fetch(`/api/fetch-youtube?handle=${encodeURIComponent(ytHandleInput.trim())}`);
      if (response.ok) {
        const data = await response.json();
        if (data.success) {
          const updatedProfile = {
            ...profile,
            youtubeAccount: {
              connected: true,
              usernameOrName: data.channelName,
              avatarUrl: data.avatarUrl,
              subscribersOrFollowers: data.subscribers,
              videoOrPostCount: data.videoCount,
              latestContent: data.latestVideos,
              id: 'youtube-direct'
            }
          };
          setProfile(updatedProfile);

          // Save state to server
          await fetch('/api/state', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ profile: updatedProfile, suggestedIdeas }),
          });

          setYtHandleInput('');
          if (reloadState) reloadState();
        } else {
          setYtSyncError(data.error || 'यूट्यूब चैनल नहीं मिला। (YouTube Channel not found)');
        }
      } else {
        setYtSyncError('सर्वर से सिंक करने में त्रुटि।');
      }
    } catch (err) {
      console.error('Direct sync failed:', err);
      setYtSyncError('सिंक करने में विफल।');
    } finally {
      setIsConnectingYt(false);
    }
  };

  const handleDirectIgSync = async () => {
    if (!igUsernameInput.trim()) return;
    setIsConnectingIg(true);
    setIgSyncError(null);

    try {
      const response = await fetch(`/api/fetch-instagram?username=${encodeURIComponent(igUsernameInput.trim())}`);
      if (response.ok) {
        const data = await response.json();
        if (data.success) {
          const updatedProfile = {
            ...profile,
            instagramAccount: {
              connected: true,
              usernameOrName: igUsernameInput.trim().replace('@', ''),
              avatarUrl: '',
              subscribersOrFollowers: data.followers,
              videoOrPostCount: data.postCount,
              latestContent: data.latestPosts,
              messages: data.messages,
              id: 'instagram-direct'
            }
          };
          setProfile(updatedProfile);

          // Save state to server
          await fetch('/api/state', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ profile: updatedProfile, suggestedIdeas }),
          });

          setIgUsernameInput('');
          if (reloadState) reloadState();
        } else {
          setIgSyncError(data.error || 'इंस्टाग्राम अकाउंट नहीं मिला।');
        }
      } else {
        setIgSyncError('सर्वर से सिंक करने में त्रुटि।');
      }
    } catch (err) {
      console.error('Direct IG Sync failed:', err);
      setIgSyncError('सिंक करने में विफल।');
    } finally {
      setIsConnectingIg(false);
    }
  };

  const handleDisconnect = async (platform: 'youtube' | 'instagram') => {
    if (!window.confirm(`क्या आप सचमुच इस ${platform === 'youtube' ? 'YouTube' : 'Instagram'} अकाउंट को हटाना चाहते हैं?`)) {
      return;
    }

    try {
      const updatedProfile = { ...profile };
      if (platform === 'youtube') {
        delete updatedProfile.youtubeAccount;
      } else {
        delete updatedProfile.instagramAccount;
      }
      setProfile(updatedProfile);

      // Save state to server
      await fetch('/api/state', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ profile: updatedProfile, suggestedIdeas }),
      });

      if (reloadState) reloadState();
    } catch (err) {
      console.error('Failed to disconnect account:', err);
    }
  };

  const handleAddMessagePrompt = async () => {
    const defaultMsg = "Hey, loved your study companion feature. Can we collaborate on a UPSC preparation reel?";
    const userMsg = window.prompt("इंस्टाग्राम इनबॉक्स पर नया नकली मेसेज जोड़ें (Add DM message):", defaultMsg);
    if (userMsg && userMsg.trim()) {
      const currentMessages = profile.instagramAccount?.messages || [];
      const updatedAccount = {
        ...profile.instagramAccount,
        connected: true,
        messages: [userMsg.trim(), ...currentMessages]
      };
      const updatedProfile = {
        ...profile,
        instagramAccount: updatedAccount
      };
      setProfile(updatedProfile);

      // Save to server
      await fetch('/api/state', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ profile: updatedProfile, suggestedIdeas }),
      });

      if (reloadState) reloadState();
    }
  };

  const handleSave = () => {
    onSaveProfile();
    setSuccessMsg(true);
    setTimeout(() => setSuccessMsg(false), 3000);
  };

  return (
    <div id="memory-hub-panel" className="flex flex-col h-full bg-[#0A0D14]/95 text-slate-200 overflow-y-auto">
      {/* Panel Header */}
      <div id="memory-hub-header" className="p-5 border-b border-white/10 bg-[#0c0f17]/90 flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <div className="p-2 rounded-xl bg-gradient-to-br from-cyan-500 to-blue-600 text-white shadow-[0_0_15px_rgba(6,182,212,0.3)]">
            <Brain size={20} className="animate-pulse" />
          </div>
          <div>
            <h2 className="text-sm font-extrabold text-white tracking-wider uppercase">{t.memoryHubTitle}</h2>
            <p className="text-[10px] text-cyan-400 font-medium">{lang === 'hi' ? 'चैनल की मुख्य याददाश्त' : 'AI Channel Memory'}</p>
          </div>
        </div>
        <button
          id="btn-save-profile"
          onClick={handleSave}
          disabled={isSaving}
          className="flex items-center space-x-1.5 px-3 py-1.5 rounded-xl text-[11px] font-bold uppercase tracking-wider bg-cyan-500 hover:bg-cyan-400 text-black transition-all duration-200 shadow-md shadow-cyan-500/20 disabled:opacity-50 cursor-pointer"
        >
          {successMsg ? (
            <>
              <Check size={13} />
              <span>{lang === 'hi' ? 'सुरक्षित!' : 'Saved!'}</span>
            </>
          ) : (
            <>
              <Save size={13} />
              <span>{t.save}</span>
            </>
          )}
        </button>
      </div>

      <div className="p-5 space-y-6 flex-1">
        {/* Creator Identity */}
        <div className="space-y-4">
          <h3 className="text-[10px] font-bold text-cyan-400 uppercase tracking-widest flex items-center space-x-1.5">
            <Sparkles size={11} />
            <span>{t.personalDetails}</span>
          </h3>

          {/* Quick preset button */}
          <div className="p-3 bg-gradient-to-r from-purple-950/40 via-indigo-950/30 to-blue-950/40 border border-indigo-500/30 rounded-xl space-y-2">
            <p className="text-[10px] text-slate-300 font-bold uppercase tracking-wider flex items-center gap-1">
              🎨 + 🎭 + 🎥 Creator Mode Presets
            </p>
            <p className="text-[9px] text-slate-400 leading-normal">
              {lang === 'hi' 
                ? 'क्या आप एक आर्टिस्ट और ब्लॉगर हैं जो कॉमेडी वीडियो भी बनाना चाहते हैं? इस स्पेशल मोड को एक क्लिक में सक्रिय करें:' 
                : 'Are you an Artist & Blogger who also wants to make comedy videos? Instantly configure your AI Assistant with this custom profile:'}
            </p>
            <button
              id="btn-apply-artist-vlogger-preset"
              type="button"
              onClick={applyArtistBloggerComedyPreset}
              className="w-full py-1.5 px-3 bg-gradient-to-r from-purple-600 via-indigo-500 to-blue-500 hover:brightness-110 active:scale-95 text-white font-extrabold text-[10px] uppercase tracking-wider rounded-lg transition-all shadow-md shadow-indigo-500/10 cursor-pointer flex items-center justify-center gap-1.5"
            >
              🚀 {lang === 'hi' ? 'आर्टिस्ट + ब्लॉगर + कॉमेडी मोड चालू करें' : 'Activate Artist + Blogger + Comedy Mode'}
            </button>
          </div>

          {presetApplied && (
            <div className="p-2.5 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-[10px] rounded-xl font-black uppercase tracking-wider flex items-center gap-1.5 animate-pulse">
              <Check size={12} />
              <span>
                {lang === 'hi' 
                  ? 'सफलतापूर्वक प्रीसेट लोड हुआ! ऊपर "सुरक्षित करें" बटन दबाएं।' 
                  : 'Preset loaded successfully! Click "Save Profile" at the top.'}
              </span>
            </div>
          )}

          {/* Name */}
          <div className="space-y-1">
            <label className="text-[10px] text-slate-400 font-medium">{t.creatorName}</label>
            <input
              id="input-profile-name"
              type="text"
              value={profile.name}
              onChange={(e) => setProfile({ ...profile, name: e.target.value })}
              placeholder={t.creatorNamePlaceholder}
              className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-xl text-xs text-white placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-cyan-500/40 focus:border-cyan-500/50 transition-all"
            />
          </div>

          {/* Platform selection */}
          <div className="space-y-1">
            <label className="text-[10px] text-slate-400 font-medium">{lang === 'hi' ? 'प्लेटफॉर्म (Platform)' : 'Social Platform'}</label>
            <div className="grid grid-cols-3 gap-2">
              {(['youtube', 'instagram', 'both'] as const).map((platform) => (
                <button
                  id={`btn-platform-${platform}`}
                  key={platform}
                  type="button"
                  onClick={() => setProfile({ ...profile, platform })}
                  className={`py-1.5 px-2 rounded-xl text-[10px] font-bold uppercase tracking-wider border transition-all duration-200 capitalize flex items-center justify-center space-x-1 cursor-pointer ${
                    profile.platform === platform
                      ? 'bg-gradient-to-br from-cyan-500 to-blue-600 text-white border-transparent shadow-md shadow-cyan-500/20'
                      : 'bg-white/5 border-white/10 hover:bg-white/10 text-slate-400'
                  }`}
                >
                  {platform === 'youtube' && <Youtube size={11} />}
                  {platform === 'instagram' && <Instagram size={11} />}
                  <span>{platform === 'both' ? 'Both' : platform}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Niche / Topic */}
          <div className="space-y-1">
            <label className="text-[10px] text-slate-400 font-medium">{lang === 'hi' ? 'कैटेगरी / निश (Category/Niche)' : 'Category / Niche'}</label>
            <input
              id="input-profile-niche"
              type="text"
              value={profile.niche}
              onChange={(e) => setProfile({ ...profile, niche: e.target.value })}
              placeholder={t.nichePlaceholder}
              className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-xl text-xs text-white placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-cyan-500/40 focus:border-cyan-500/50 transition-all"
            />
          </div>

          {/* Target Audience */}
          <div className="space-y-1">
            <label className="text-[10px] text-slate-400 font-medium">{t.targetAudience}</label>
            <input
              id="input-profile-audience"
              type="text"
              value={profile.audience}
              onChange={(e) => setProfile({ ...profile, audience: e.target.value })}
              placeholder={t.targetAudiencePlaceholder}
              className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-xl text-xs text-white placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-cyan-500/40 focus:border-cyan-500/50 transition-all"
            />
          </div>

          {/* Channel Goals */}
          <div className="space-y-1">
            <label className="text-[10px] text-slate-400 font-medium">{lang === 'hi' ? 'चैनल के मुख्य लक्ष्य (Goals)' : 'Core Goals'}</label>
            <textarea
              id="input-profile-goals"
              rows={2}
              value={profile.goals}
              onChange={(e) => setProfile({ ...profile, goals: e.target.value })}
              placeholder={t.channelGoalsPlaceholder}
              className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-xl text-xs text-white placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-cyan-500/40 focus:border-cyan-500/50 transition-all resize-none"
            />
          </div>

          {/* Custom Memory Instructions */}
          <div className="space-y-1">
            <label className="text-[10px] text-slate-400 font-medium flex items-center space-x-1">
              <span>{t.extraContext}</span>
            </label>
            <textarea
              id="input-profile-memory"
              rows={4}
              value={profile.customMemory}
              onChange={(e) => setProfile({ ...profile, customMemory: e.target.value })}
              placeholder={t.extraContextPlaceholder}
              className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-xl text-xs text-white placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-cyan-500/40 focus:border-cyan-500/50 transition-all resize-none text-slate-300"
            />
          </div>
        </div>

        {/* NEW: Data & Device Settings Panel */}
        <div className="space-y-4 pt-4 border-t border-white/10">
          <h3 className="text-[10px] font-bold text-amber-400 uppercase tracking-widest flex items-center space-x-1.5">
            <Globe size={12} className="text-amber-400 animate-pulse" />
            <span>{t.pwaHeader}</span>
          </h3>

          {/* Data Limit Settings (No 1.5GB Limit, Unlimited Data Toggle) */}
          <div className="p-3.5 rounded-xl border border-white/5 bg-[#101420]/80 space-y-3 relative overflow-hidden">
            <div className="absolute top-0 left-0 w-1 h-full bg-cyan-500"></div>
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                {isDataUsageEnabled ? (
                  <Wifi size={16} className="text-cyan-400" />
                ) : (
                  <WifiOff size={16} className="text-amber-500" />
                )}
                <span className="text-xs font-bold text-white">{t.pwaBtnLabel}</span>
              </div>
              <span className={`text-[9px] font-bold ${isDataUsageEnabled ? 'text-cyan-400 bg-cyan-500/10' : 'text-amber-500 bg-amber-500/10'} px-2 py-0.5 rounded-full`}>
                {isDataUsageEnabled ? t.unlimited : (lang === 'en' ? 'Paused' : 'रुका हुआ')}
              </span>
            </div>

            <div className="space-y-2 text-[11px] leading-relaxed">
              <p className="text-slate-400 text-[10px]">
                {t.pwaDesc}
              </p>
              
              <div className="flex items-center justify-between p-2.5 bg-black/40 rounded-xl border border-white/5">
                <div className="space-y-0.5">
                  <p className="font-bold text-slate-200">{lang === 'en' ? 'Data Sync Status' : 'डेटा सिंक स्थिति'}</p>
                  <p className="text-[9px] text-slate-500">
                    {isDataUsageEnabled ? t.pwaBtnSubOn : t.pwaBtnSubOff}
                  </p>
                </div>
                <button
                  id="btn-toggle-data-usage"
                  onClick={toggleDataUsage}
                  className={`relative inline-flex h-5 w-10 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                    isDataUsageEnabled ? 'bg-cyan-500' : 'bg-slate-700'
                  }`}
                >
                  <span
                    className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                      isDataUsageEnabled ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
            </div>
          </div>

          {/* Home Screen Shortcut download guide trigger - COMPLETELY HIDES IF INSTALLED */}
          {!isAppInstalled && (
            <div className="p-3.5 rounded-xl border border-white/5 bg-[#101420]/80 space-y-3 relative overflow-hidden animate-fade-in">
              <div className="absolute top-0 left-0 w-1 h-full bg-indigo-500"></div>
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <Smartphone size={16} className="text-indigo-400" />
                  <span className="text-xs font-bold text-white">{t.pwaShortcutTitle}</span>
                </div>
                {onMarkInstalled && (
                  <button
                    id="btn-dismiss-shortcut-panel"
                    type="button"
                    onClick={onMarkInstalled}
                    className="text-slate-500 hover:text-white transition-colors p-1 cursor-pointer"
                    title={lang === 'hi' ? 'छिपाएं' : 'Dismiss'}
                  >
                    <X size={12} />
                  </button>
                )}
              </div>
              
              <p className="text-[10px] text-slate-400 leading-normal">
                {t.pwaShortcutDesc}
              </p>

              <button
                id="btn-open-install-guide"
                onClick={onOpenInstallGuide}
                className="w-full py-1.5 px-3 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-[10px] tracking-wide transition-all shadow-md shadow-indigo-600/10 flex items-center justify-center space-x-1.5 cursor-pointer animate-pulse"
              >
                <Download size={12} />
                <span>{t.pwaBtnInstall}</span>
              </button>
            </div>
          )}
        </div>

        {/* Connected Social Accounts Panel */}
        <div className="space-y-4 pt-4 border-t border-white/10">
          <h3 className="text-[10px] font-bold text-[#00f2fe] uppercase tracking-widest flex items-center space-x-1.5">
            <Youtube size={12} className="text-[#00f2fe]" />
            <span>{t.socialConnectedHeader}</span>
          </h3>

          {/* YouTube Section */}
          <div className="p-3.5 rounded-xl border border-white/5 bg-[#101420]/80 space-y-3 relative overflow-hidden">
            <div className="absolute top-0 left-0 w-1 h-full bg-red-600"></div>
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <Youtube size={16} className="text-red-500 fill-red-500/10" />
                <span className="text-xs font-bold text-white">YouTube Channel</span>
              </div>
              {profile.youtubeAccount?.connected ? (
                <span className="text-[9px] font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span> {t.connectedText}
                </span>
              ) : (
                <span className="text-[9px] font-bold text-slate-500 bg-white/5 px-2 py-0.5 rounded-full">{t.notConnectedText}</span>
              )}
            </div>

            {profile.youtubeAccount?.connected ? (
              <div className="space-y-2">
                <div className="flex items-center justify-between p-2 bg-black/30 rounded-lg text-[11px]">
                  <div className="max-w-[70%]">
                    <p className="font-extrabold text-slate-200 truncate">{profile.youtubeAccount.usernameOrName}</p>
                    <p className="text-[10px] text-slate-400">{profile.youtubeAccount.subscribersOrFollowers} {t.statsSubscribers} • {profile.youtubeAccount.videoOrPostCount} {t.statsVideos}</p>
                  </div>
                  <button
                    id="btn-disconnect-youtube"
                    onClick={() => handleDisconnect('youtube')}
                    className="text-[10px] text-rose-400 hover:text-rose-300 font-bold hover:underline cursor-pointer"
                  >
                    {t.disconnectBtn}
                  </button>
                </div>
                {profile.youtubeAccount.latestContent && profile.youtubeAccount.latestContent.length > 0 && (
                  <div className="text-[10px] text-slate-400 space-y-1">
                    <p className="font-bold text-slate-300 text-[9px]">{t.latestContentTitleYt}</p>
                    {profile.youtubeAccount.latestContent.map((vid, idx) => (
                      <p key={idx} className="line-clamp-1 pl-1 border-l border-white/10">{vid}</p>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-2 text-[10px]">
                <p className="text-slate-400 text-[9px]">
                  {lang === 'hi' 
                    ? 'अपना दूसरा/अलग यूट्यूब चैनल जोड़ें ताकि AI को आपके चैनल की पूरी जानकारी रहे:' 
                    : 'Connect your separate YouTube channel so the AI has complete knowledge of your uploads and statistics:'}
                </p>
                
                {/* Connection Options Tabs */}
                <div className="flex gap-2">
                  <button
                    id="btn-yt-tab-oauth"
                    onClick={() => setYtConnectMode('oauth')}
                    className={`flex-1 py-1 px-2 rounded-lg font-semibold text-center border text-[9px] transition-all ${
                      ytConnectMode === 'oauth'
                        ? 'bg-red-500/10 border-red-500/30 text-red-400'
                        : 'bg-white/5 border-white/5 text-slate-400'
                    }`}
                  >
                    {lang === 'hi' ? 'OAuth (लॉगिन)' : 'OAuth (Login)'}
                  </button>
                  <button
                    id="btn-yt-tab-direct"
                    onClick={() => setYtConnectMode('direct')}
                    className={`flex-1 py-1 px-2 rounded-lg font-semibold text-center border text-[9px] transition-all ${
                      ytConnectMode === 'direct'
                        ? 'bg-red-500/10 border-red-500/30 text-red-400'
                        : 'bg-white/5 border-white/5 text-slate-400'
                    }`}
                  >
                    {lang === 'hi' ? 'Direct Sync (हैंडल)' : 'Direct Sync (Handle)'}
                  </button>
                </div>

                {ytConnectMode === 'oauth' ? (
                  <div className="space-y-2">
                    <button
                      id="btn-connect-yt-oauth"
                      onClick={() => handleOAuthConnect('youtube')}
                      disabled={isConnectingYt}
                      className="w-full py-1.5 px-3 rounded-lg bg-red-600 hover:bg-red-500 text-white font-bold text-[10px] tracking-wide transition-all shadow-md shadow-red-600/10 flex items-center justify-center space-x-2 cursor-pointer disabled:opacity-50"
                    >
                      {isConnectingYt ? 'Connecting...' : t.btnConnectGoogle}
                    </button>
                    <p className="text-[9px] text-slate-500 leading-normal">
                      {lang === 'hi' 
                        ? 'पॉपअप विंडो में जाकर अपने दूसरे यूट्यूब वाले गूगल खाते से लॉगिन करें।' 
                        : 'Use the popup window to connect using your other YouTube Google channel.'}
                    </p>
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    <div className="flex space-x-2">
                      <input
                        id="input-yt-handle"
                        type="text"
                        value={ytHandleInput}
                        onChange={(e) => setYtHandleInput(e.target.value)}
                        placeholder={t.syncPlaceholderYt}
                        className="flex-1 px-2.5 py-1.5 bg-black/30 border border-white/10 rounded-lg text-[11px] text-white focus:outline-none focus:border-red-500 placeholder-slate-600"
                      />
                      <button
                        id="btn-yt-direct-sync"
                        onClick={handleDirectYtSync}
                        disabled={isConnectingYt || !ytHandleInput.trim()}
                        className="px-3 bg-red-600 hover:bg-red-500 text-white font-bold rounded-lg text-[10px] transition-colors disabled:opacity-50 cursor-pointer"
                      >
                        {isConnectingYt ? 'Sync...' : (lang === 'hi' ? 'जोड़ें' : 'Sync')}
                      </button>
                    </div>
                    {ytSyncError && <p className="text-[9px] text-rose-400">{ytSyncError}</p>}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Instagram Section */}
          <div className="p-3.5 rounded-xl border border-white/5 bg-[#101420]/80 space-y-3 relative overflow-hidden">
            <div className="absolute top-0 left-0 w-1 h-full bg-pink-500"></div>
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <Instagram size={16} className="text-pink-400" />
                <span className="text-xs font-bold text-white">Instagram Account</span>
              </div>
              {profile.instagramAccount?.connected ? (
                <span className="text-[9px] font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span> {t.connectedText}
                </span>
              ) : (
                <span className="text-[9px] font-bold text-slate-500 bg-white/5 px-2 py-0.5 rounded-full">{t.notConnectedText}</span>
              )}
            </div>

            {profile.instagramAccount?.connected ? (
              <div className="space-y-2">
                <div className="flex items-center justify-between p-2 bg-black/30 rounded-lg text-[11px]">
                  <div className="max-w-[70%]">
                    <p className="font-extrabold text-slate-200 truncate">@{profile.instagramAccount.usernameOrName}</p>
                    <p className="text-[10px] text-slate-400">{profile.instagramAccount.subscribersOrFollowers} {t.statsFollowers} • {profile.instagramAccount.videoOrPostCount} {t.statsPosts}</p>
                  </div>
                  <button
                    id="btn-disconnect-instagram"
                    onClick={() => handleDisconnect('instagram')}
                    className="text-[10px] text-rose-400 hover:text-rose-300 font-bold hover:underline cursor-pointer"
                  >
                    {t.disconnectBtn}
                  </button>
                </div>

                {/* Simulated / Real Messages section in MemoryHub */}
                {profile.instagramAccount.messages && profile.instagramAccount.messages.length > 0 && (
                  <div className="space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="text-[9px] font-bold text-slate-300 flex items-center gap-1">
                        <MessageSquare size={10} className="text-pink-400" /> {lang === 'hi' ? 'इंस्टाग्राम इनबॉक्स (Inbox DMs):' : 'Instagram Inbox (Inbox DMs):'}
                      </span>
                      <button
                        id="btn-add-simulated-msg"
                        onClick={handleAddMessagePrompt}
                        className="text-[8px] text-cyan-400 hover:underline cursor-pointer font-bold"
                      >
                        {lang === 'hi' ? '+ नया मेसेज' : '+ New Message'}
                      </button>
                    </div>
                    <div className="max-h-24 overflow-y-auto space-y-1 bg-black/40 p-2 rounded-lg border border-white/5 scrollbar-thin scrollbar-thumb-white/10">
                      {profile.instagramAccount.messages.map((msg, idx) => (
                        <div key={idx} className="text-[9px] text-slate-400 leading-snug py-0.5 border-b border-white/5 last:border-0">
                          <span className="text-pink-400 font-semibold">•</span> "{msg}"
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-2 text-[10px]">
                <p className="text-slate-400 text-[9px]">
                  {lang === 'hi' 
                    ? 'अपना इंस्टाग्राम लिंक करें ताकि AI आपके इनबॉक्स के मैसेज देख कर जवाब दे सके:' 
                    : 'Link your Instagram account so the AI can inspect your unread DMs and draft personalized replies:'}
                </p>
                
                {/* Connection Options Tabs */}
                <div className="flex gap-2">
                  <button
                    id="btn-ig-tab-oauth"
                    onClick={() => setIgConnectMode('oauth')}
                    className={`flex-1 py-1 px-2 rounded-lg font-semibold text-center border text-[9px] transition-all ${
                      igConnectMode === 'oauth'
                        ? 'bg-pink-500/10 border-pink-500/30 text-pink-400'
                        : 'bg-white/5 border-white/5 text-slate-400'
                    }`}
                  >
                    {lang === 'hi' ? 'OAuth (लॉगिन)' : 'OAuth (Login)'}
                  </button>
                  <button
                    id="btn-ig-tab-direct"
                    onClick={() => setIgConnectMode('direct')}
                    className={`flex-1 py-1 px-2 rounded-lg font-semibold text-center border text-[9px] transition-all ${
                      igConnectMode === 'direct'
                        ? 'bg-pink-500/10 border-pink-500/30 text-pink-400'
                        : 'bg-white/5 border-white/5 text-slate-400'
                    }`}
                  >
                    {lang === 'hi' ? 'Direct Sync (यूज़रनेम)' : 'Direct Sync (Username)'}
                  </button>
                </div>

                {igConnectMode === 'oauth' ? (
                  <div className="space-y-2">
                    <button
                      id="btn-connect-ig-oauth"
                      onClick={() => handleOAuthConnect('instagram')}
                      disabled={isConnectingIg}
                      className="w-full py-1.5 px-3 rounded-lg bg-pink-600 hover:bg-pink-500 text-white font-bold text-[10px] tracking-wide transition-all shadow-md shadow-pink-600/10 flex items-center justify-center space-x-2 cursor-pointer disabled:opacity-50"
                    >
                      {isConnectingIg ? 'Connecting...' : t.btnConnectIg}
                    </button>
                    <p className="text-[9px] text-slate-500 leading-normal">
                      {lang === 'hi' 
                        ? 'पॉपअप विंडो द्वारा इंस्टाग्राम लॉग इन कर के कनेक्ट करें।' 
                        : 'Use the secure popup window to log in and connect your Instagram creator page.'}
                    </p>
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    <div className="flex space-x-2">
                      <input
                        id="input-ig-username"
                        type="text"
                        value={igUsernameInput}
                        onChange={(e) => setIgUsernameInput(e.target.value)}
                        placeholder={t.syncPlaceholderIg}
                        className="flex-1 px-2.5 py-1.5 bg-black/30 border border-white/10 rounded-lg text-[11px] text-white focus:outline-none focus:border-pink-500 placeholder-slate-600"
                      />
                      <button
                        id="btn-ig-direct-sync"
                        onClick={handleDirectIgSync}
                        disabled={isConnectingIg || !igUsernameInput.trim()}
                        className="px-3 bg-pink-600 hover:bg-pink-500 text-white font-bold rounded-lg text-[10px] transition-colors disabled:opacity-50 cursor-pointer"
                      >
                        {isConnectingIg ? 'Sync...' : (lang === 'hi' ? 'जोड़ें' : 'Sync')}
                      </button>
                    </div>
                    {igSyncError && <p className="text-[9px] text-rose-400">{igSyncError}</p>}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* NEW: Astrology & Spiritual Guidance Mode */}
        <div className="space-y-4 pt-4 border-t border-white/10">
          <h3 className="text-[10px] font-bold text-amber-400 uppercase tracking-widest flex items-center space-x-1.5">
            <Sparkles size={12} className="text-amber-400 animate-pulse" />
            <span>{lang === 'hi' ? '🔮 ज्योतिष, कुंडली और आध्यात्मिक सेटिंग' : '🔮 Astrology & Spiritual Settings'}</span>
          </h3>

          {/* Zodiac Sign / Kundali */}
          <div className="space-y-1">
            <label className="text-[10px] text-slate-400 font-medium flex items-center space-x-1">
              <span>{lang === 'hi' ? 'राशि / कुंडली (Zodiac & Birth Sign)' : 'Zodiac & Birth Sign (Rashi)'}</span>
            </label>
            <input
              id="input-astro-zodiac"
              type="text"
              value={profile.astroZodiac || ''}
              onChange={(e) => setProfile({ ...profile, astroZodiac: e.target.value })}
              placeholder={lang === 'hi' ? 'उदा: सिंह, मेष या कुंडली विवरण' : 'e.g., Leo, Aries, or Kundli details'}
              className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-xl text-xs text-white placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-amber-500/40 focus:border-amber-500/50 transition-all"
            />
          </div>

          {/* Lucky Numbers */}
          <div className="space-y-1">
            <label className="text-[10px] text-slate-400 font-medium">
              {lang === 'hi' ? 'भाग्यशाली नंबर / मूलांक (Lucky Numbers / Numerology)' : 'Lucky Numbers & Numerology'}
            </label>
            <input
              id="input-lucky-numbers"
              type="text"
              value={profile.luckyNumbers || ''}
              onChange={(e) => setProfile({ ...profile, luckyNumbers: e.target.value })}
              placeholder={lang === 'hi' ? 'उदा: 7, 9, मूलांक 3' : 'e.g., 7, 9, Birth Number 3'}
              className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-xl text-xs text-white placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-amber-500/40 focus:border-amber-500/50 transition-all"
            />
          </div>

          {/* Spiritual Beliefs */}
          <div className="space-y-1">
            <label className="text-[10px] text-slate-400 font-medium">
              {lang === 'hi' ? 'भगवान और गुरुओं में आस्था (Belief in Gods & Gurus)' : 'Faith in Gods & Gurus'}
            </label>
            <input
              id="input-spiritual-beliefs"
              type="text"
              value={profile.spiritualBeliefs || ''}
              onChange={(e) => setProfile({ ...profile, spiritualBeliefs: e.target.value })}
              placeholder={lang === 'hi' ? 'उदा: हनुमान जी, शिव जी, सिख गुरु साहिबान' : 'e.g., Hanuman Ji, Shiva, Sikh Gurus'}
              className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-xl text-xs text-white placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-amber-500/40 focus:border-amber-500/50 transition-all"
            />
          </div>

          {/* Handling Mockers Section */}
          <div className="space-y-1">
            <label className="text-[10px] text-slate-400 font-medium flex items-center space-x-1">
              <span>{lang === 'hi' ? 'मजाक उड़ाने वालों से निपटने की नीति (Mockers Response Policy)' : 'How to Handle Mockers & Cynics'}</span>
            </label>
            <textarea
              id="input-mockers-tip"
              rows={2}
              value={profile.handleMockersTip || ''}
              onChange={(e) => setProfile({ ...profile, handleMockersTip: e.target.value })}
              placeholder={lang === 'hi' ? 'उदा: थोड़ा ठहरकर, चेहरे पर हल्की मुस्कान देकर गरिमा से जवाब देना' : 'e.g., Pause, look at them with a calm smile, and reply with absolute dignity.'}
              className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-xl text-xs text-white placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-amber-500/40 focus:border-amber-500/50 transition-all resize-none text-slate-300"
            />
          </div>
        </div>

        {/* Academic / Study Memory */}
        <div className="space-y-4 pt-4 border-t border-white/10">
          <h3 className="text-[10px] font-bold text-indigo-400 uppercase tracking-widest flex items-center space-x-1.5">
            <GraduationCap size={12} className="text-indigo-400" />
            <span>{t.academicHeader}</span>
          </h3>

          {/* Study Focus / Exams */}
          <div className="space-y-1">
            <label className="text-[10px] text-slate-400 font-medium flex items-center space-x-1">
              <BookOpen size={10} className="text-indigo-400" />
              <span>{t.studyFocus}</span>
            </label>
            <input
              id="input-study-focus"
              type="text"
              value={profile.studyFocus || ''}
              onChange={(e) => setProfile({ ...profile, studyFocus: e.target.value })}
              placeholder={t.studyFocusPlaceholder}
              className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-xl text-xs text-white placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-500/50 transition-all"
            />
          </div>

          {/* Study Goals */}
          <div className="space-y-1">
            <label className="text-[10px] text-slate-400 font-medium">{t.studyGoals}</label>
            <input
              id="input-study-goals"
              type="text"
              value={profile.studyGoals || ''}
              onChange={(e) => setProfile({ ...profile, studyGoals: e.target.value })}
              placeholder={t.studyGoalsPlaceholder}
              className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-xl text-xs text-white placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-500/50 transition-all"
            />
          </div>

          {/* Custom Study Memory */}
          <div className="space-y-1">
            <label className="text-[10px] text-slate-400 font-medium">{t.studyMemory}</label>
            <textarea
              id="input-study-memory"
              rows={3}
              value={profile.studyMemory || ''}
              onChange={(e) => setProfile({ ...profile, studyMemory: e.target.value })}
              placeholder={t.studyMemoryPlaceholder}
              className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-xl text-xs text-white placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-500/50 transition-all resize-none text-slate-300"
            />
          </div>
        </div>

        {/* Saved Ideas list */}
        <div className="space-y-3 pt-4 border-t border-white/10">
          <h3 className="text-[10px] font-bold text-rose-400 uppercase tracking-widest flex items-center space-x-1.5">
            <Lightbulb size={12} className="text-rose-400" />
            <span>{t.savedIdeasTitle} ({suggestedIdeas.length})</span>
          </h3>

          {suggestedIdeas.length === 0 ? (
            <div className="text-center p-5 bg-white/5 rounded-2xl border border-dashed border-white/10">
              <p className="text-xs text-slate-400">{lang === 'hi' ? 'कोई आइडिया सेव नहीं किया गया है।' : 'No saved ideas yet.'}</p>
              <p className="text-[10px] text-slate-500 mt-1">{lang === 'hi' ? 'AI से बातचीत के दौरान आइडियाज को सेव करें!' : 'Saved video/study ideas will appear here.'}</p>
            </div>
          ) : (
            <div id="saved-ideas-list" className="space-y-2 max-h-64 overflow-y-auto pr-1">
              {suggestedIdeas.map((idea) => (
                <div
                  key={idea.id}
                  className="p-3 bg-white/5 border border-white/5 hover:border-white/15 hover:bg-white/10 rounded-xl transition-all group relative"
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <span className={`text-[8px] px-2 py-0.5 rounded font-bold uppercase tracking-wider flex items-center space-x-0.5 ${
                      idea.platform === 'youtube' 
                        ? 'bg-red-500/20 text-red-400' 
                        : 'bg-pink-500/20 text-pink-400'
                    }`}>
                      {idea.platform === 'youtube' ? <Youtube size={8} /> : <Instagram size={8} />}
                      <span>{idea.type}</span>
                    </span>
                    <button
                      id={`btn-delete-idea-${idea.id}`}
                      onClick={() => onDeleteIdea(idea.id)}
                      className="opacity-0 group-hover:opacity-100 p-1 text-slate-400 hover:text-rose-400 transition-opacity cursor-pointer"
                      title="Delete idea"
                    >
                      <Trash size={11} />
                    </button>
                  </div>
                  <h4 className="text-xs font-bold text-white mb-1 line-clamp-1">{idea.title}</h4>
                  <p className="text-[10px] text-slate-400 line-clamp-2 leading-relaxed mb-1">{idea.description}</p>
                  {idea.hook && (
                    <div className="text-[9px] bg-black/40 p-1 rounded-lg border border-white/5 text-cyan-400 italic line-clamp-1">
                      Hook: "{idea.hook}"
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
