import React, { useRef, useEffect, useState } from 'react';
import { Message, VideoIdea, GroundingChunk } from '../types';
import { Send, Loader2, Sparkles, Youtube, Instagram, ExternalLink, Lightbulb, User, Plus, GraduationCap, Mic, MicOff, Volume2, VolumeX, Download, Smile, ChevronUp, ChevronDown, ShieldAlert, MessageSquare } from 'lucide-react';
import { translations } from '../lib/translations';

interface ChatWorkspaceProps {
  lang: 'en' | 'hi';
  messages: Message[];
  inputValue: string;
  setInputValue: (val: string) => void;
  onSendMessage: (text: string) => void;
  isLoading: boolean;
  onSaveIdea: (idea: Omit<VideoIdea, 'id' | 'suggestedAt'>) => void;
  savedIdeas: VideoIdea[];
  isAppInstalled?: boolean;
  onInstallApp?: () => void;
  onMarkInstalled?: () => void;
}

export default function ChatWorkspace({
  lang,
  messages,
  inputValue,
  setInputValue,
  onSendMessage,
  isLoading,
  onSaveIdea,
  savedIdeas,
  isAppInstalled,
  onInstallApp,
  onMarkInstalled,
}: ChatWorkspaceProps) {
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const [isListening, setIsListening] = useState(false);
  const [speechLang, setSpeechLang] = useState<'hi-IN' | 'en-US'>('hi-IN');
  const [recognition, setRecognition] = useState<any>(null);
  const [speechError, setSpeechError] = useState<string | null>(null);
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [showRebuttal, setShowRebuttal] = useState(false);
  const [negComment, setNegComment] = useState('');
  const [rebuttalStyle, setRebuttalStyle] = useState<'polite' | 'witty' | 'spiritual'>('polite');

  const handleGenerateRebuttal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!negComment.trim()) return;

    let stylePrompt = '';
    if (rebuttalStyle === 'polite') {
      stylePrompt = lang === 'hi'
        ? `थोड़ा रुककर, एक शांत और प्यारी मुस्कान देकर, बेहद गरिमापूर्ण, विनम्र और मर्यादा से भरा उत्तर दें।`
        : `pause for a moment, offer a calm, polite smile, and respond with absolute dignity, grace, and noble self-belief.`;
    } else if (rebuttalStyle === 'witty') {
      stylePrompt = lang === 'hi'
        ? `मजेदार, हाजिरजवाब (witty) और हल्के-फुल्के अंदाज में कॉमेडी के साथ जवाब दें जो सामने वाले का मुंह बंद कर दे लेकिन हमारी शालीनता बनी रहे।`
        : `provide a witty, sharp yet lighthearted comedic comeback that defuses the mocker's words with high emotional intelligence and humor.`;
    } else {
      stylePrompt = lang === 'hi'
        ? `एक शांत और आध्यात्मिक भाव से उत्तर दें। भगवान (हनुमान जी/शिव जी/सिख गुरु साहिबान) के प्रति हमारी आस्था और सकारात्मक कर्म (Positive Karma) की शक्ति को दर्शाता हुआ आशीर्वाद भरा जवाब दें।`
        : `give a deeply calm and spiritually grounded answer reflecting faith in God's grace, noble karma, and pure blessings for the commenter.`;
    }

    const finalPrompt = lang === 'hi'
      ? `[🤫 सोशल रीबूटल मोड सक्रिय]
मुझे सोशल मीडिया पर या असल जीवन में यह नकारात्मक/मजाक उड़ाने वाला कमेंट मिला है:
"${negComment}"

कृपया मेरे लिए:
1. मेरी चुनी हुई शैली (${rebuttalStyle === 'polite' ? 'गरिमापूर्ण मुस्कान' : rebuttalStyle === 'witty' ? 'हाजिरजवाबी' : 'आध्यात्मिक आशीर्वाद'}) के अनुसार एक सटीक, दमदार जवाब तैयार करें जिसे मैं लिख सकूं या बोल सकूं। ${stylePrompt}
2. मुझे समझाएं कि इस जवाब को देते समय मेरी बॉडी लैंग्वेज (Body Language) कैसी होनी चाहिए (जैसे मुस्कुराना, ठहरना)।`
      : `[🤫 Social Rebuttal Mode Active]
I received this mocking or negative comment:
"${negComment}"

Please generate:
1. A powerful response using my selected style (${rebuttalStyle === 'polite' ? 'Dignified Calm Smile' : rebuttalStyle === 'witty' ? 'Witty Comeback' : 'Spiritual Blessing'}). ${stylePrompt}
2. Short, encouraging guidance on my body language/attitude (how to pause, smile, and carry absolute composure).`;

    onSendMessage(finalPrompt);
    setNegComment('');
    setShowRebuttal(false);
  };

  const t = translations[lang];

  // Auto scroll to bottom when new messages arrive
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  useEffect(() => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      const rec = new SpeechRecognition();
      rec.continuous = false;
      rec.interimResults = false;

      rec.onstart = () => {
        setIsListening(true);
        setSpeechError(null);
      };

      rec.onresult = (event: any) => {
        const resultText = event.results[0][0].transcript;
        if (resultText) {
          setInputValue((prev) => prev ? `${prev} ${resultText}` : resultText);
        }
      };

      rec.onerror = (event: any) => {
        console.error('Speech recognition error:', event.error);
        if (event.error === 'not-allowed') {
          setSpeechError(t.micNoPermission);
        } else if (event.error === 'no-speech') {
          setSpeechError(t.micNoSpeech);
        } else {
          setSpeechError(`${lang === 'en' ? 'Error' : 'त्रुटि'}: ${event.error}`);
        }
        setIsListening(false);
      };

      rec.onend = () => {
        setIsListening(false);
      };

      setRecognition(rec);
    }
  }, [setInputValue, lang]);

  // Clean speech synthesis on unmount
  useEffect(() => {
    return () => {
      window.speechSynthesis.cancel();
    };
  }, []);

  const handleSpeak = (msgId: string, text: string) => {
    if (speakingId === msgId) {
      window.speechSynthesis.cancel();
      setSpeakingId(null);
      return;
    }

    window.speechSynthesis.cancel();

    // Clean markdown characters from synthesis text
    const cleanText = text
      .replace(/\*+/g, '')
      .replace(/#+/g, '')
      .replace(/_+/g, '')
      .replace(/`+/g, '')
      .replace(/[\uE000-\uF8FF]|\uD83C[\uDC00-\uDFFF]|\uD83D[\uDC00-\uDFFF]|[\u2011-\u26FF]|\uD83E[\uDD10-\uDDFF]/g, '');

    const utterance = new SpeechSynthesisUtterance(cleanText);
    const hasHindi = /[\u0900-\u097F]/.test(text);
    utterance.lang = hasHindi ? 'hi-IN' : 'en-US';

    utterance.onend = () => {
      setSpeakingId(null);
    };
    utterance.onerror = () => {
      setSpeakingId(null);
    };

    setSpeakingId(msgId);
    window.speechSynthesis.speak(utterance);
  };

  const toggleListening = () => {
    if (!recognition) {
      setSpeechError(t.micNoSupport);
      return;
    }

    if (isListening) {
      recognition.stop();
    } else {
      recognition.lang = speechLang;
      try {
        setSpeechError(null);
        recognition.start();
      } catch (err) {
        console.error('Failed to start recognition:', err);
      }
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputValue.trim() || isLoading) return;
    onSendMessage(inputValue);
    setInputValue('');
  };

  const handleSuggestionClick = (prompt: string) => {
    if (isLoading) return;
    onSendMessage(prompt);
  };

  // Helper to extract structure to save an idea
  const handleSaveSuggestedIdea = (title: string, desc: string, platform: 'youtube' | 'instagram', type: 'short' | 'long' | 'reel') => {
    onSaveIdea({
      title,
      description: desc,
      platform,
      type,
      hook: '',
      tags: [],
    });
  };

  const suggestions = [
    {
      label: lang === 'en' ? 'Art, Vlog & Comedy Ideas' : 'आर्ट, व्लॉग और कॉमेडी आइडियाज',
      prompt: lang === 'en'
        ? 'Give me 3 highly creative video concepts that blend painting/drawing, daily vlogging, and comedy skits with a funny commentary!'
        : 'मेरे लिए 3 रचनात्मक वीडियो आईडिया दो, जिसमें चित्रकला (Art), लाइफस्टाइल व्लॉगिंग और कॉमेडी कमेंट्री का एक बढ़िया कॉम्बिनेशन हो!',
      icon: <Sparkles size={12} className="text-purple-400" />,
    },
    {
      label: lang === 'en' ? 'YouTube Video Ideas' : 'यूट्यूब वीडियो आइडियाज',
      prompt: lang === 'en' 
        ? 'Suggest 3 viral YouTube video ideas and catchy titles for my content niche.'
        : 'मेरे निश (Niche) के लिए 3 viral YouTube video ideas और उनके catchy titles सजेस्ट करो।',
      icon: <Youtube size={12} className="text-[#ff4e50]" />,
    },
    {
      label: lang === 'en' ? 'Instagram Reel Script' : 'इंस्टाग्राम रील स्क्रिप्ट',
      prompt: lang === 'en'
        ? 'Draft a brilliant 3-second hook and a complete viral script for an Instagram Reel.'
        : 'एक इंस्टाग्राम रील के लिए कमाल का 3-सेकंड का हुक (Hook) और पूरा स्क्रिप्ट लिखो जो वायरल हो सके।',
      icon: <Instagram size={12} className="text-[#e1306c]" />,
    },
    {
      label: lang === 'en' ? "Do's & Don'ts Strategy" : 'क्या करें और क्या न करें',
      prompt: lang === 'en'
        ? 'What are the concrete DOs and DONTs for maximizing views and retention on YouTube/Instagram?'
        : 'यूट्यूब और इंस्टाग्राम पर अच्छे व्यूज लाने के लिए मुझे आगे क्या करना चाहिए और क्या बिल्कुल नहीं करना चाहिए? Do\'s and Don\'ts बताएं।',
      icon: <Lightbulb size={12} className="text-yellow-400" />,
    },
    {
      label: lang === 'en' ? 'Academic Study Help' : 'पढ़ाई और होमवर्क में मदद',
      prompt: lang === 'en'
        ? 'Act as my academic mentor and customize a high-retention study plan for my subjects and competitive goals.'
        : 'मुझे मेरी पढ़ाई में मदद करो। मेरी प्रोफाइल और विषय याद रखो और मुझे आगे के लिए एक बढ़िया स्टडी प्लान और डाउट्स दूर करने में गाइड करो।',
      icon: <GraduationCap size={12} className="text-indigo-400" />,
    },
    {
      label: lang === 'en' ? 'Astrology & Lucky Number' : '🔮 ज्योतिष और लकी नंबर मार्गदर्शन',
      prompt: lang === 'en'
        ? 'Based on my Rashi, lucky number, and spiritual profile, please give me my personalized daily astrological horoscope and a positive vibration message.'
        : 'मेरी राशि, लकी नंबर और आध्यात्मिक विश्वासों के आधार पर आज का ज्योतिषीय मार्गदर्शन, शुभ संकेत और एक पॉज़िटिव संदेश (जय हनुमान/वाहेगुरु) प्रदान करें।',
      icon: <Sparkles size={12} className="text-amber-400" />,
    },
    {
      label: lang === 'en' ? 'Response to Mockers' : '🤫 मजाक उड़ाने वालों को गरिमापूर्ण जवाब',
      prompt: lang === 'en'
        ? 'How should I respond to mockers and critics with absolute dignity? Give me a simulation of pausing, giving a calm smile, and replying gracefully.'
        : 'जब कोई मेरा मजाक उड़ाए या नीचा दिखाने की कोशिश करे, तो मुझे थोड़ा ठहरकर (Pause), चेहरे पर हल्की मुस्कान (Smile) देकर गरिमा से कैसे जवाब देना चाहिए? मुझे कुछ उदाहरणों के साथ समझाएं।',
      icon: <Smile size={12} className="text-emerald-400" />,
    }
  ];

  return (
    <div id="chat-workspace-panel" className="flex flex-col h-full bg-[#0A0D14]/95 text-slate-200 relative">
      {/* Workspace Header */}
      <div id="chat-workspace-header" className="p-5 border-b border-white/10 bg-[#0c0f17]/90 flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <div className="w-2.5 h-2.5 rounded-full bg-cyan-400 animate-pulse shadow-[0_0_10px_rgba(34,211,238,0.7)]"></div>
          <div>
            <h1 className="text-xs font-bold text-white tracking-widest uppercase flex items-center space-x-1.5">
              <span>{t.assistantTitle}</span>
              <Sparkles size={13} className="text-cyan-400 animate-bounce" />
            </h1>
            <p className="text-[10px] text-slate-400 font-medium">{t.assistantSubtitle}</p>
          </div>
        </div>
      </div>

      {/* Messages Scroll Area */}
      <div className="flex-1 overflow-y-auto p-5 space-y-6 scroll-smooth">
        {/* Prominent App Install Banner right inside Chat Workspace */}
        {!isAppInstalled && onMarkInstalled && (
          <div className="bg-gradient-to-r from-indigo-950/85 via-[#0c0f1d] to-cyan-950/85 border-2 border-indigo-500/40 rounded-2xl p-6 mb-5 shadow-2xl shadow-indigo-500/10 animate-fade-in space-y-4">
            <div className="flex items-start gap-3.5">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-indigo-500 via-purple-500 to-cyan-500 flex items-center justify-center text-white shadow-lg shrink-0">
                <Download size={22} className="animate-bounce" />
              </div>
              <div className="space-y-1">
                <span className="inline-block px-2 py-0.5 text-[9px] font-black tracking-widest text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 rounded-full uppercase">
                  {lang === 'hi' ? '📲 असली ऐप होम स्क्रीन पर डाउनलोड करें' : '📲 Download Real App to Home Screen'}
                </span>
                <h4 className="text-sm font-black text-white tracking-wide">
                  {lang === 'hi' 
                    ? 'अरे! आपने जो ऐप बनाया है, उसे डाउनलोड करने का सबसे आसान तरीका:' 
                    : 'Hey! Best way to download the actual app you just made:'}
                </h4>
              </div>
            </div>

            <div className="text-xs text-slate-200 leading-relaxed space-y-2.5 bg-black/40 p-4 rounded-xl border border-white/5">
              <p className="font-extrabold text-amber-400">
                {lang === 'hi' 
                  ? '⚠️ मुख्य समस्या: आप अभी एडिटिंग प्लेटफॉर्म (AI Studio) के अंदर हैं, इसलिए इंस्टॉल दबाने पर प्लेटफॉर्म ऐप इंस्टॉल होने लगता है! अपना असली ऐप सीधे फोन के वॉलपेपर/होम स्क्रीन पर लाने के लिए ये 4 स्टेप्स करें:' 
                  : '⚠️ Main Issue: You are currently inside the AI Studio editor. To install YOUR custom app instead of the editor, follow these 4 quick steps:'}
              </p>
              
              <ol className="list-decimal list-inside text-slate-300 space-y-2 text-[11px] font-medium">
                <li>
                  <strong className="text-white">{lang === 'hi' ? 'नीचे दिए गए बटन से अपने ऐप का लिंक कॉपी करें:' : 'Copy your unique App link using the button below:'}</strong>
                  <div className="mt-1.5 flex items-center gap-2 max-w-md">
                    <input 
                      type="text" 
                      readOnly 
                      value="https://ais-pre-oekndn5o2x7nqaecqkzdgz-465051665696.asia-east1.run.app" 
                      className="flex-1 bg-black/60 border border-white/10 rounded-lg px-2.5 py-1.5 text-[10px] font-mono text-slate-300 outline-none select-all"
                    />
                    <button
                      id="btn-copy-pwa-link"
                      onClick={() => {
                        navigator.clipboard.writeText("https://ais-pre-oekndn5o2x7nqaecqkzdgz-465051665696.asia-east1.run.app");
                        setCopied(true);
                        setTimeout(() => setCopied(false), 2000);
                      }}
                      className={`px-3 py-1.5 rounded-lg text-[10px] font-black uppercase transition-all shrink-0 cursor-pointer ${
                        copied 
                          ? 'bg-emerald-500 text-slate-950 font-black' 
                          : 'bg-indigo-500 text-white hover:bg-indigo-400 active:scale-95'
                      }`}
                    >
                      {copied ? (lang === 'hi' ? '✓ कॉपी हो गया!' : '✓ Copied!') : (lang === 'hi' ? '📋 कॉपी लिंक' : '📋 Copy Link')}
                    </button>
                  </div>
                </li>
                <li>
                  <strong className="text-white">{lang === 'hi' ? 'अपने मोबाइल या कंप्यूटर पर Google Chrome (या Safari) ब्राउज़र खोलें।' : 'Open Google Chrome (or Safari) browser on your phone or computer.'}</strong>
                </li>
                <li>
                  <strong className="text-white">{lang === 'hi' ? 'इस कॉपी किए गए लिंक को एड्रेस बार में पेस्ट करके ओपन करें।' : 'Paste and open this copied link in the browser address bar.'}</strong>
                </li>
                <li>
                  <strong className="text-white">
                    {lang === 'hi' 
                      ? 'क्रोम के ऊपर दाईं ओर तीन डॉट्स (⁝) पर क्लिक करें और "Add to Home Screen" (या "Install App") चुनें!' 
                      : 'Tap Chrome\'s three dots (⁝) or Safari\'s Share button and select "Add to Home Screen" or "Install App"!'}
                  </strong>
                </li>
              </ol>
            </div>

            <div className="flex flex-col sm:flex-row gap-3.5 pt-2">
              <button
                id="btn-chat-open-app-chrome"
                onClick={() => window.open("https://ais-pre-oekndn5o2x7nqaecqkzdgz-465051665696.asia-east1.run.app", '_blank')}
                className="flex-1 py-3 px-4 bg-gradient-to-r from-cyan-500 via-teal-500 to-emerald-500 text-slate-950 font-black text-xs uppercase tracking-widest rounded-xl transition-all shadow-lg shadow-cyan-500/20 cursor-pointer active:scale-95 hover:brightness-110 text-center flex items-center justify-center gap-2"
              >
                <span>📲 {lang === 'hi' ? 'अभी डायरेक्ट क्रोम में खोलें' : 'Open Directly in Chrome Now'}</span>
                <ExternalLink size={13} />
              </button>
              
              <button
                id="btn-chat-hide-pwa-banner"
                onClick={onMarkInstalled}
                className="px-4 py-3 bg-white/5 hover:bg-white/10 text-slate-400 hover:text-slate-200 rounded-xl text-xs font-bold border border-white/5 cursor-pointer transition-colors"
              >
                {lang === 'hi' ? 'इस संदेश को छुपाएं' : 'Hide this guide'}
              </button>
            </div>
          </div>
        )}

        {messages.map((msg) => {
          const isModel = msg.role === 'model';
          return (
            <div
              key={msg.id}
              className={`flex ${isModel ? 'justify-start' : 'justify-end'} animate-fade-in`}
            >
              <div className={`flex space-x-3 max-w-[85%] ${!isModel ? 'flex-row-reverse space-x-reverse' : ''}`}>
                {/* Avatar Icon */}
                <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 border ${
                  isModel 
                    ? 'bg-[#0c0f17] border-cyan-500/20 text-cyan-400' 
                    : 'bg-indigo-950 border-indigo-500/20 text-indigo-300'
                }`}>
                  {isModel ? <Sparkles size={13} /> : <User size={13} />}
                </div>

                <div className="space-y-1.5">
                  {/* Bubble plate */}
                  <div className={`p-4 rounded-2xl border text-xs leading-relaxed whitespace-pre-wrap ${
                    isModel
                      ? 'bg-white/5 border-white/5 text-slate-100 rounded-tl-none shadow-md'
                      : 'bg-indigo-600/20 border border-indigo-500/30 text-white rounded-tr-none shadow-sm'
                  }`}>
                    {/* Attached image if any */}
                    {msg.imageAttached && (
                      <div className="mb-3 rounded-xl overflow-hidden border border-white/10 max-w-sm max-h-48 bg-black">
                        <img src={msg.imageAttached} alt="Attached Screen Capture" className="w-full h-full object-contain" referrerPolicy="no-referrer" />
                      </div>
                    )}
                    
                    {/* Main text content */}
                    {msg.text}

                    {/* Integrated Speaker Controls / Idea Saver inside model messages */}
                    {isModel && (
                      <div className="mt-3 pt-2.5 border-t border-white/5 flex flex-wrap gap-2 items-center justify-between">
                        <button
                          type="button"
                          onClick={() => handleSpeak(msg.id, msg.text)}
                          className={`inline-flex items-center space-x-1 px-2.5 py-1 rounded-lg border text-[9px] font-black uppercase tracking-widest transition-all cursor-pointer ${
                            speakingId === msg.id
                              ? 'bg-rose-500/10 border-rose-500/30 text-rose-400 animate-pulse'
                              : 'bg-cyan-500/10 hover:bg-cyan-500/20 border-cyan-500/20 text-cyan-400'
                          }`}
                        >
                          {speakingId === msg.id ? <VolumeX size={10} className="mr-0.5" /> : <Volume2 size={10} className="mr-0.5" />}
                          <span>{speakingId === msg.id ? t.stopSpeak : t.speakResponse}</span>
                        </button>

                        {msg.text.includes('Idea') && (
                          <button
                            type="button"
                            onClick={() => handleSaveSuggestedIdea('AI Video Idea', msg.text.slice(0, 150) + '...', 'youtube', 'long')}
                            className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-lg bg-gradient-to-br from-cyan-500 to-blue-600 text-white text-[9px] font-black uppercase tracking-widest hover:opacity-90 transition-opacity cursor-pointer shadow-sm"
                          >
                            <Plus size={9} />
                            <span>{t.savedIdeaBadge}</span>
                          </button>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Grounding Citations */}
                  {msg.groundingChunks && msg.groundingChunks.length > 0 && (
                    <div className="px-2 space-y-1 text-[10px] text-slate-400">
                      <p className="font-bold text-slate-500 flex items-center space-x-1">
                        <span>🔍 {t.sourcesTitle}</span>
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {msg.groundingChunks.map((chunk, idx) => {
                          if (chunk.web) {
                            return (
                              <a
                                key={idx}
                                href={chunk.web.uri}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-lg bg-white/5 border border-white/10 text-cyan-400 hover:border-cyan-400 transition-colors"
                              >
                                <span>{chunk.web.title || 'Source'}</span>
                                <ExternalLink size={8} />
                              </a>
                            );
                          }
                          return null;
                        })}
                      </div>
                    </div>
                  )}

                  {/* Timestamp */}
                  <div className={`text-[8px] text-slate-500 px-1 ${!isModel ? 'text-right' : ''}`}>
                    {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </div>
                </div>
              </div>
            </div>
          );
        })}

        {/* Loading Bubble */}
        {isLoading && (
          <div id="ai-loading-indicator" className="flex justify-start animate-pulse">
            <div className="flex space-x-3 max-w-[80%]">
              <div className="w-8 h-8 rounded-full bg-[#0c0f17] border border-cyan-500/20 text-cyan-400 flex items-center justify-center">
                <Loader2 size={13} className="animate-spin" />
              </div>
              <div className="space-y-1.5">
                <div className="p-4 bg-white/5 border border-white/5 text-slate-400 rounded-2xl rounded-tl-none flex items-center space-x-2 text-xs">
                  <span>{t.aiThinking}</span>
                  <span className="flex space-x-1">
                    <span className="w-1.5 h-1.5 bg-cyan-400 rounded-full animate-bounce"></span>
                    <span className="w-1.5 h-1.5 bg-cyan-400 rounded-full animate-bounce [animation-delay:0.2s]"></span>
                    <span className="w-1.5 h-1.5 bg-cyan-400 rounded-full animate-bounce [animation-delay:0.4s]"></span>
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Dynamic Recommendation Box at Bottom of messages or above input */}
      <div className="px-5 pb-3">
        <div className="bg-gradient-to-br from-cyan-600/90 to-blue-700/90 p-4 rounded-2xl shadow-xl border border-white/10">
          <h4 className="text-[10px] font-black uppercase tracking-wider text-cyan-100 mb-1">{t.recommendedStep}</h4>
          <p className="text-xs font-bold text-white mb-2.5">{t.recStepSub}</p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setInputValue(lang === 'en' ? 'Draft a viral video script for my channel...' : 'यूट्यूब वीडियो के लिए एक वायरल स्क्रिप्ट का ड्राफ्ट बनाओ...')}
              className="flex-1 bg-black/30 hover:bg-black/40 py-1.5 rounded-xl text-[10px] font-bold uppercase tracking-wider text-white transition-all cursor-pointer text-center"
            >
              {t.btnDraftScript}
            </button>
            <button
              type="button"
              onClick={() => setInputValue(lang === 'en' ? 'Explain concrete strategies to maximize thumbnail CTR' : 'मुझे बताएं कि मेरे चैनल का थंबनेल CTR कैसे सुधारा जाए?')}
              className="flex-1 bg-white text-blue-900 py-1.5 rounded-xl text-[10px] font-bold uppercase tracking-wider transition-all cursor-pointer text-center hover:bg-slate-100"
            >
              {t.btnCtrStrategy}
            </button>
          </div>
        </div>
      </div>

      {/* Suggestion pills overlay when chat is empty or fresh */}
      {messages.length <= 1 && (
        <div id="quick-suggestions" className="px-5 pb-4">
          <p className="text-[9px] text-slate-500 mb-2 uppercase tracking-wider font-semibold text-center">{lang === 'en' ? 'Quick Strategy Guides' : 'क्विक स्ट्रेटेजी गाइड्स'}</p>
          <div className="grid grid-cols-2 gap-2 w-full">
            {suggestions.map((s, idx) => (
              <button
                id={`btn-suggestion-${idx}`}
                key={idx}
                type="button"
                onClick={() => handleSuggestionClick(s.prompt)}
                className="p-2.5 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl text-left transition-all group flex items-start space-x-2 cursor-pointer"
              >
                <div className="p-1 rounded-lg bg-black/40 shrink-0">
                  {s.icon}
                </div>
                <div>
                  <h4 className="text-[10px] font-bold text-white group-hover:text-cyan-400 transition-colors">{s.label}</h4>
                  <p className="text-[8px] text-slate-500 mt-0.5 line-clamp-1">{s.prompt}</p>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* NEW: Social Rebuttal Tool Drawer */}
      <div className="px-5 pb-3">
        <div className="border border-indigo-500/30 bg-gradient-to-r from-slate-950 via-[#0D0B1E] to-slate-950 rounded-2xl p-4 shadow-xl">
          <button
            id="btn-toggle-rebuttal-panel"
            type="button"
            onClick={() => setShowRebuttal(!showRebuttal)}
            className="w-full flex items-center justify-between text-xs font-bold text-indigo-300 hover:text-indigo-200 transition-colors cursor-pointer"
          >
            <div className="flex items-center space-x-2">
              <ShieldAlert size={14} className="text-amber-400 animate-pulse" />
              <span>
                {lang === 'hi' 
                  ? '🤫 सोशल रीबूटल: आलोचना या मजाक उड़ाने वालों को गरिमापूर्ण उत्तर दें' 
                  : '🤫 Social Rebuttal: Respond to critics & mockers with absolute dignity'}
              </span>
            </div>
            {showRebuttal ? <ChevronDown size={14} /> : <ChevronUp size={14} />}
          </button>

          {showRebuttal && (
            <div className="mt-4 space-y-3 animate-fade-in border-t border-white/5 pt-3">
              <p className="text-[10px] text-slate-400 leading-relaxed">
                {lang === 'hi'
                  ? 'यदि किसी ने सोशल मीडिया कमेंट में या आमने-सामने आपका मजाक उड़ाया है, तो वह कमेंट यहाँ डालें। हम आपके पसंद के स्टाइल में गरिमापूर्ण उत्तर तैयार करेंगे:'
                  : 'Enter any toxic, mocking, or critical comment you received. We will draft an emotionally intelligent, high-dignity response:'}
              </p>

              <form onSubmit={handleGenerateRebuttal} className="space-y-3">
                <div className="space-y-1">
                  <input
                    id="input-negative-comment"
                    type="text"
                    required
                    value={negComment}
                    onChange={(e) => setNegComment(e.target.value)}
                    placeholder={lang === 'hi' ? 'उदा: "तुम्हारा वीडियो बहुत बोरिंग है!"' : 'e.g., "Your art looks like a kid drew it!"'}
                    className="w-full px-3 py-2 bg-black/60 border border-white/10 rounded-xl text-xs text-white placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
                  />
                </div>

                {/* Style selector pills */}
                <div className="space-y-1.5">
                  <label className="text-[9px] text-slate-500 font-bold uppercase tracking-wider block">
                    {lang === 'hi' ? 'उत्तर देने की शैली चुनें (Choose Style)' : 'Response Flavor'}
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      id="btn-style-polite"
                      type="button"
                      onClick={() => setRebuttalStyle('polite')}
                      className={`py-1.5 px-2 rounded-lg text-[9px] font-extrabold uppercase tracking-wider text-center cursor-pointer transition-all border ${
                        rebuttalStyle === 'polite'
                          ? 'bg-emerald-500/20 border-emerald-500 text-emerald-400 font-black'
                          : 'bg-white/5 border-white/5 text-slate-400 hover:bg-white/10'
                      }`}
                    >
                      😊 {lang === 'hi' ? 'शांत मुस्कान' : 'Polite Smile'}
                    </button>

                    <button
                      id="btn-style-witty"
                      type="button"
                      onClick={() => setRebuttalStyle('witty')}
                      className={`py-1.5 px-2 rounded-lg text-[9px] font-extrabold uppercase tracking-wider text-center cursor-pointer transition-all border ${
                        rebuttalStyle === 'witty'
                          ? 'bg-purple-500/20 border-purple-500 text-purple-400 font-black'
                          : 'bg-white/5 border-white/5 text-slate-400 hover:bg-white/10'
                      }`}
                    >
                      🎭 {lang === 'hi' ? 'हाजिरजवाबी/कॉमेडी' : 'Witty / Comic'}
                    </button>

                    <button
                      id="btn-style-spiritual"
                      type="button"
                      onClick={() => setRebuttalStyle('spiritual')}
                      className={`py-1.5 px-2 rounded-lg text-[9px] font-extrabold uppercase tracking-wider text-center cursor-pointer transition-all border ${
                        rebuttalStyle === 'spiritual'
                          ? 'bg-amber-500/20 border-amber-500 text-amber-400 font-black'
                          : 'bg-white/5 border-white/5 text-slate-400 hover:bg-white/10'
                      }`}
                    >
                      🙏 {lang === 'hi' ? 'आध्यात्मिक भाव' : 'Spiritual'}
                    </button>
                  </div>
                </div>

                <button
                  id="btn-submit-rebuttal"
                  type="submit"
                  className="w-full py-2 px-4 bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 hover:brightness-110 text-white font-extrabold text-[10px] uppercase tracking-widest rounded-xl transition-all shadow-md shadow-indigo-500/20 flex items-center justify-center gap-1.5"
                >
                  <MessageSquare size={12} />
                  <span>{lang === 'hi' ? 'गरिमापूर्ण जवाब जनरेट करें ✨' : 'Generate Dignified Response ✨'}</span>
                </button>
              </form>
            </div>
          )}
        </div>
      </div>

      {/* Message Input Footer Form */}
      <form
        id="chat-input-form"
        onSubmit={handleSubmit}
        className="p-4 bg-[#0c0f17]/90 border-t border-white/10"
      >
        {speechError && (
          <div id="speech-error" className="mb-2.5 p-2 bg-rose-500/10 border border-rose-500/20 text-rose-400 rounded-xl text-[10px] flex justify-between items-center animate-fade-in">
            <span>{speechError}</span>
            <button type="button" onClick={() => setSpeechError(null)} className="text-xs font-bold hover:text-white px-1.5 cursor-pointer">×</button>
          </div>
        )}

        <div className="relative flex items-center">
          <input
            id="input-chat-message"
            type="text"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            disabled={isLoading}
            placeholder={isListening ? (lang === 'en' ? "Listening... Speak now" : "सुन रहा हूँ... बोलिए") : t.placeholderUser}
            className={`w-full pl-4 pr-28 py-3.5 bg-white/5 border rounded-xl text-xs text-white placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-cyan-500/40 focus:border-cyan-500/50 transition-all disabled:opacity-50 ${isListening ? 'border-cyan-400/50 ring-2 ring-cyan-500/20' : 'border-white/10'}`}
          />
          <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center space-x-1.5">
            {/* Language toggle */}
            <button
              id="btn-toggle-speech-lang"
              type="button"
              onClick={() => setSpeechLang(prev => prev === 'hi-IN' ? 'en-US' : 'hi-IN')}
              className="px-1.5 py-1 text-[8px] font-bold rounded bg-white/10 hover:bg-white/20 text-slate-300 transition-all cursor-pointer"
              title={speechLang === 'hi-IN' ? 'Switch to English' : 'हिंदी में बदलें'}
            >
              {speechLang === 'hi-IN' ? t.voiceLangHi : t.voiceLangEn}
            </button>

            {/* Microphone button */}
            <button
              id="btn-voice-input"
              type="button"
              onClick={toggleListening}
              className={`p-2 rounded-xl transition-all flex items-center justify-center cursor-pointer ${
                isListening
                  ? 'bg-red-500 text-white animate-pulse shadow-[0_0_10px_rgba(239,68,68,0.5)]'
                  : 'bg-white/10 hover:bg-white/20 text-slate-300'
              }`}
              title={isListening ? 'Stop Listening' : 'Speak / बोलें'}
            >
              {isListening ? <MicOff size={13} className="animate-pulse" /> : <Mic size={13} />}
            </button>

            {/* Send button */}
            <button
              id="btn-send-message"
              type="submit"
              disabled={!inputValue.trim() || isLoading}
              className="p-2 bg-cyan-500 hover:bg-cyan-400 text-black rounded-xl shadow-lg transition-all disabled:opacity-50 disabled:bg-slate-800 disabled:text-slate-600 cursor-pointer"
            >
              <Send size={13} />
            </button>
          </div>
        </div>
        <p className="text-[8px] text-slate-500 text-center mt-2 leading-relaxed">
          {lang === 'en' 
            ? '*With Screen Sharing active, your current screen capture frame is auto-transmitted and processed by the AI.' 
            : '*स्क्रीन शेयरिंग चालू होने पर आपका वर्तमान स्क्रीन फ्रेम ऑटो-अटैच होकर AI द्वारा विश्लेषित किया जा सकता है।'}
        </p>
      </form>
    </div>
  );
}
