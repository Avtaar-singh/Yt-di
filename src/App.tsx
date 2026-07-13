import React, { useState, useEffect, useRef } from 'react';
import { CreatorProfile, Message, VideoIdea, CreatorState } from './types';
import MemoryHub from './components/MemoryHub';
import ChatWorkspace from './components/ChatWorkspace';
import ContentPlanner from './components/ContentPlanner';
import { RefreshCw, Trash2, Brain, Sparkles, Youtube, Instagram, Smartphone, Globe, Wifi, WifiOff, Download, X } from 'lucide-react';
import { translations } from './lib/translations';

export default function App() {
  const [lang, setLang] = useState<'en' | 'hi'>(() => {
    return (localStorage.getItem('appLang') as 'en' | 'hi') || 'en';
  });

  const [isDataUsageEnabled, setIsDataUsageEnabled] = useState<boolean>(() => localStorage.getItem('isDataUsageEnabled') !== 'false');
  const [showInstallModal, setShowInstallModal] = useState<boolean>(false);
  const [showSuccessInstall, setShowSuccessInstall] = useState<boolean>(false);
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [activeWorkspaceTab, setActiveWorkspaceTab] = useState<'hub' | 'chat' | 'planner'>('chat');
  const [copiedLink, setCopiedLink] = useState<boolean>(false);
  const [isAppInstalled, setIsAppInstalled] = useState<boolean>(() => {
    return localStorage.getItem('appInstalled') === 'true' || 
           window.matchMedia('(display-mode: standalone)').matches;
  });

  const t = translations[lang];

  useEffect(() => {
    const handleBeforeInstallPrompt = (e: any) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };
    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    };
  }, []);

  const handleInstallApp = () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      deferredPrompt.userChoice.then((choiceResult: any) => {
        if (choiceResult.outcome === 'accepted') {
          setShowSuccessInstall(true);
          setTimeout(() => {
            setIsAppInstalled(true);
            localStorage.setItem('appInstalled', 'true');
            setShowSuccessInstall(false);
          }, 1800);
        }
        setDeferredPrompt(null);
      });
    } else {
      setShowInstallModal(true);
    }
  };

  const handleMarkInstalled = () => {
    setShowSuccessInstall(true);
    setTimeout(() => {
      setIsAppInstalled(true);
      localStorage.setItem('appInstalled', 'true');
      setShowInstallModal(false);
      setShowSuccessInstall(false);
    }, 1800);
  };

  const handleLangChange = (newLang: 'en' | 'hi') => {
    setLang(newLang);
    localStorage.setItem('appLang', newLang);
  };

  const toggleDataUsage = () => {
    const newVal = !isDataUsageEnabled;
    setIsDataUsageEnabled(newVal);
    localStorage.setItem('isDataUsageEnabled', String(newVal));
  };

  const [profile, setProfile] = useState<CreatorProfile>({
    name: '',
    niche: '',
    platform: 'both',
    audience: '',
    goals: '',
    customMemory: '',
  });

  const [messages, setMessages] = useState<Message[]>([]);

  // Initialize/Translate welcome message when language changes or starts
  useEffect(() => {
    setMessages(prev => {
      if (prev.length === 0 || (prev.length === 1 && (prev[0].id === 'welcome' || prev[0].id === 'welcome-reset'))) {
        return [
          {
            id: 'welcome',
            role: 'model',
            text: translations[lang].welcomeMsg,
            timestamp: new Date().toISOString()
          }
        ];
      }
      // If we have existing chat messages, map the original welcome message so it translates seamlessly
      return prev.map(m => {
        if (m.id === 'welcome') {
          return { ...m, text: translations[lang].welcomeMsg };
        }
        return m;
      });
    });
  }, [lang]);

  const [suggestedIdeas, setSuggestedIdeas] = useState<VideoIdea[]>([]);
  const [isLoadingState, setIsLoadingState] = useState(true);
  const [isSendingMsg, setIsSendingMsg] = useState(false);
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [showResetConfirm, setShowResetConfirm] = useState(false);

  // Screen share attachments
  const [attachedImage, setAttachedImage] = useState<string | null>(null);
  const [chatInput, setChatInput] = useState<string>('');

  // Auto-fill prompt when an image is snapped/attached, if the input is empty
  useEffect(() => {
    if (attachedImage && !chatInput.trim()) {
      setChatInput(lang === 'en' 
        ? 'Please check my screen and tell me what I should do next and what content to create.'
        : 'कृपया मेरी स्क्रीन देखें और मुझे बताएं कि मुझे अब क्या करना चाहिए और अगला कौन सा वीडियो बनाना चाहिए?');
    }
  }, [attachedImage, lang]);

  // Refs for capture operations
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // 1. On Mount: Load state from backend API (and use localStorage as fallback)
  useEffect(() => {
    async function loadState() {
      try {
        const response = await fetch('/api/state');
        if (response.ok) {
          const state: CreatorState = await response.json();
          if (state.profile) setProfile(state.profile);
          if (state.messages && state.messages.length > 0) setMessages(state.messages);
          if (state.suggestedIdeas) setSuggestedIdeas(state.suggestedIdeas);
        } else {
          loadFromLocalFallback();
        }
      } catch (err) {
        console.error('Error fetching state from server, trying local backup:', err);
        loadFromLocalFallback();
      } finally {
        setIsLoadingState(false);
      }
    }

    loadState();
  }, []);

  const loadFromLocalFallback = () => {
    const backup = localStorage.getItem('creator_state_backup');
    if (backup) {
      try {
        const state: CreatorState = JSON.parse(backup);
        if (state.profile) setProfile(state.profile);
        if (state.messages) setMessages(state.messages);
        if (state.suggestedIdeas) setSuggestedIdeas(state.suggestedIdeas);
      } catch (e) {
        console.error('Error parsing local backup:', e);
      }
    }
  };

  // 2. Save entire state helper to Server & LocalStorage
  const saveStateToStorage = async (
    updatedProfile: CreatorProfile,
    updatedMessages: Message[],
    updatedIdeas: VideoIdea[]
  ) => {
    const fullState: CreatorState = {
      profile: updatedProfile,
      messages: updatedMessages,
      suggestedIdeas: updatedIdeas,
    };

    // Client-side quick backup
    localStorage.setItem('creator_state_backup', JSON.stringify(fullState));

    // Server-side permanent sync
    try {
      await fetch('/api/state', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(fullState),
      });
    } catch (err) {
      console.error('Failed to sync state to server:', err);
    }
  };

  // Save profile trigger (called from Hub)
  const handleSaveProfile = async () => {
    setIsSavingProfile(true);
    await saveStateToStorage(profile, messages, suggestedIdeas);
    setIsSavingProfile(false);
  };

  const reloadState = async () => {
    try {
      const response = await fetch('/api/state');
      if (response.ok) {
        const state: CreatorState = await response.json();
        if (state.profile) setProfile(state.profile);
        if (state.suggestedIdeas) setSuggestedIdeas(state.suggestedIdeas);
      }
    } catch (err) {
      console.error('Failed to reload state:', err);
    }
  };

  // Reset entire dashboard
  const handleReset = async () => {
    const freshProfile: CreatorProfile = {
      name: '',
      niche: '',
      platform: 'both',
      audience: '',
      goals: '',
      customMemory: '',
    };

    const freshMessages: Message[] = [
      {
        id: 'welcome-reset',
        role: 'model',
        text: lang === 'en'
          ? 'I have cleared all database and conversation history. Let us start fresh! Fill in your details in the Memory Hub.'
          : 'नमस्ते! मैंने आपके कहने पर सारा डेटा रीसेट कर दिया है। अब हम एक नई शुरुआत कर सकते हैं!\n\nअपनी नई रणनीति के बारे में पूछें या Memory Hub में अपनी डिटेल्स भरें।',
        timestamp: new Date().toISOString()
      }
    ];

    const freshIdeas: VideoIdea[] = [];

    setProfile(freshProfile);
    setMessages(freshMessages);
    setSuggestedIdeas(freshIdeas);
    setAttachedImage(null);

    // Stop active video track if sharing
    if (videoRef.current && videoRef.current.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach(track => track.stop());
      videoRef.current.srcObject = null;
    }

    await saveStateToStorage(freshProfile, freshMessages, freshIdeas);
    setShowResetConfirm(false);
  };

  // 3. Send message to backend Gemini client
  const handleSendMessage = async (text: string) => {
    if (!text.trim() || isSendingMsg) return;

    if (!isDataUsageEnabled) {
      const userMessage: Message = {
        id: `user-${Date.now()}`,
        role: 'user',
        text,
        timestamp: new Date().toISOString(),
      };
      const systemWarning: Message = {
        id: `sys-${Date.now()}`,
        role: 'model',
        text: translations[lang].warningDataOff,
        timestamp: new Date().toISOString(),
      };
      const finalMsgs = [...messages, userMessage, systemWarning];
      setMessages(finalMsgs);
      await saveStateToStorage(profile, finalMsgs, suggestedIdeas);
      return;
    }

    let snapshotToSend = attachedImage;

    // Auto capture frame from video if sharing is live but no snapshot was taken manually
    if (!snapshotToSend && videoRef.current && videoRef.current.srcObject && canvasRef.current) {
      try {
        const video = videoRef.current;
        const canvas = canvasRef.current;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          canvas.width = video.videoWidth || 1280;
          canvas.height = video.videoHeight || 720;
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
          snapshotToSend = canvas.toDataURL('image/jpeg', 0.85);
        }
      } catch (err) {
        console.error('Auto frame capture failed:', err);
      }
    }

    // Append user message immediately
    const userMessage: Message = {
      id: `user-${Date.now()}`,
      role: 'user',
      text,
      timestamp: new Date().toISOString(),
      imageAttached: snapshotToSend || undefined,
    };

    const nextMessages = [...messages, userMessage];
    setMessages(nextMessages);
    setAttachedImage(null); // Clear pending snapshot preview
    setIsSendingMsg(true);

    // Sync user message immediately
    await saveStateToStorage(profile, nextMessages, suggestedIdeas);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: nextMessages,
          profile,
          currentMessage: text,
          attachedImage: snapshotToSend,
        }),
      });

      if (response.ok) {
        const data = await response.json();
        const modelReply: Message = {
          id: `ai-${Date.now()}`,
          role: 'model',
          text: data.text,
          timestamp: new Date().toISOString(),
          groundingChunks: data.groundingChunks,
        };

        const finalMessages = [...nextMessages, modelReply];
        setMessages(finalMessages);

        // Extract and automatically catalog any suggested ideas found in the reply
        let updatedIdeas = [...suggestedIdeas];
        const ideaMatch = data.text.match(/(?:Idea|आइडिया)\s*\d*:\s*([^\n]+)/i);
        if (ideaMatch && ideaMatch[1]) {
          const matchedTitle = ideaMatch[1].replace(/[*#]/g, '').trim();
          const alreadyExists = updatedIdeas.some(i => i.title.toLowerCase() === matchedTitle.toLowerCase());
          
          if (!alreadyExists && matchedTitle.length > 5) {
            const newIdea: VideoIdea = {
              id: `idea-${Date.now()}`,
              title: matchedTitle.slice(0, 50),
              platform: profile.platform === 'both' ? 'youtube' : profile.platform,
              type: profile.platform === 'instagram' ? 'reel' : 'long',
              hook: 'Hook generated by AI in chat',
              description: data.text.slice(0, 200) + '...',
              tags: ['trend', 'creator'],
              suggestedAt: new Date().toISOString(),
            };
            updatedIdeas = [newIdea, ...updatedIdeas];
            setSuggestedIdeas(updatedIdeas);
          }
        }

        await saveStateToStorage(profile, finalMessages, updatedIdeas);
      } else {
        const errData = await response.json();
        throw new Error(errData.error || 'Response error');
      }
    } catch (error: any) {
      console.error('Error talking to companion:', error);
      const errorMessage: Message = {
        id: `err-${Date.now()}`,
        role: 'model',
        text: lang === 'en'
          ? `I encountered an issue while generating a reply. ${error.message || 'Please verify your internet connection and check if the Gemini API Key is set properly.'}`
          : `माफ़ी चाहता हूँ, मुझे जवाब तैयार करने में समस्या हुई। ${error.message || 'कृपया जांचें कि आपका इंटरनेट कनेक्शन ठीक है और API Key सेट किया गया है।'}`,
        timestamp: new Date().toISOString(),
      };
      const finalMessages = [...nextMessages, errorMessage];
      setMessages(finalMessages);
      await saveStateToStorage(profile, finalMessages, suggestedIdeas);
    } finally {
      setIsSendingMsg(false);
    }
  };

  // Saved Ideas catalog manipulation
  const handleSaveIdea = (newIdea: Omit<VideoIdea, 'id' | 'suggestedAt'>) => {
    const fullIdea: VideoIdea = {
      ...newIdea,
      id: `idea-${Date.now()}`,
      suggestedAt: new Date().toISOString(),
    };
    const updatedIdeas = [fullIdea, ...suggestedIdeas];
    setSuggestedIdeas(updatedIdeas);
    saveStateToStorage(profile, messages, updatedIdeas);
  };

  const handleDeleteIdea = (id: string) => {
    const updatedIdeas = suggestedIdeas.filter((i) => i.id !== id);
    setSuggestedIdeas(updatedIdeas);
    saveStateToStorage(profile, messages, updatedIdeas);
  };

  const handleUpdateIdea = (updatedIdea: VideoIdea) => {
    const updatedIdeas = suggestedIdeas.map((i) => (i.id === updatedIdea.id ? updatedIdea : i));
    setSuggestedIdeas(updatedIdeas);
    saveStateToStorage(profile, messages, updatedIdeas);
  };

  if (isLoadingState) {
    return (
      <div id="loading-spinner-container" className="flex flex-col items-center justify-center min-h-screen bg-[#0b0c10] text-[#c5c6c7]">
        <div className="relative w-16 h-16 mb-4">
          <div className="absolute inset-0 rounded-full border-4 border-t-[#00f2fe] border-r-transparent border-b-transparent border-l-transparent animate-spin"></div>
          <div className="absolute inset-2 rounded-full border-4 border-b-[#ff4e50] border-t-transparent border-r-transparent border-l-transparent animate-slow-spin"></div>
        </div>
        <p className="text-xs font-bold uppercase tracking-widest text-[#00f2fe] animate-pulse">
          {lang === 'en' ? 'BOOTING SYSTEM...' : 'बूट हो रहा है...'}
        </p>
        <p className="text-[10px] text-gray-500 mt-2">
          {lang === 'en' ? 'Loading Creator Memory State & UI Elements' : 'मेमोरी स्टेट और यूआई एलिमेंट्स लोड हो रहे हैं'}
        </p>
      </div>
    );
  }

  return (
    <div id="creator-app-layout" className="h-screen flex flex-col overflow-hidden bg-[#05070A] text-slate-200">
      {/* Top Bar Navigation - Immersive Theme */}
      <header id="app-top-bar" className="h-16 border-b border-white/10 bg-[#0A0D14]/80 backdrop-blur-md flex items-center justify-between px-8 z-50 shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center shadow-[0_0_20px_rgba(6,182,212,0.4)] text-white">
            <Brain size={20} className="animate-pulse" />
          </div>
          <div>
            <h1 className="text-sm font-extrabold tracking-wider bg-clip-text text-transparent bg-gradient-to-r from-white to-slate-400">CreatorVision AI</h1>
            <p className="text-[10px] uppercase tracking-widest text-cyan-400 font-semibold">System Sync Active</p>
          </div>
        </div>

        {/* Global actions */}
        <div className="flex items-center gap-4">
          <span className="hidden xl:inline-flex px-2.5 py-1 text-[9px] font-black tracking-widest text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 rounded-full items-center gap-1 uppercase">
            {t.professionalBadge}
          </span>

          {/* Dynamic Language Switcher */}
          <button
            id="btn-lang-switcher"
            onClick={() => handleLangChange(lang === 'en' ? 'hi' : 'en')}
            className="px-3 py-1.5 bg-cyan-500/10 hover:bg-cyan-500/20 border border-cyan-500/30 rounded-lg text-xs font-black text-cyan-400 transition-all flex items-center gap-1.5 cursor-pointer shadow-sm shadow-cyan-500/5"
            title={lang === 'en' ? 'Switch to Hindi' : 'अंग्रेजी में बदलें'}
          >
            <Globe size={13} className="text-cyan-400 animate-spin [animation-duration:15s]" />
            <span>{lang === 'en' ? '🌐 हिंदी' : '🌐 English'}</span>
          </button>

          {/* Conditional download/install button - completely hides once installed */}
          {!isAppInstalled && (
            <button
              id="btn-shortcut-install-header"
              onClick={handleInstallApp}
              className="px-3 py-1.5 bg-indigo-500/20 hover:bg-indigo-500/30 border border-indigo-500/40 rounded-lg text-xs font-black text-indigo-300 transition-all flex items-center gap-1.5 cursor-pointer shadow-sm shadow-indigo-600/5 animate-pulse"
              title="Download App as Shortcut"
            >
              <Download size={13} />
              <span>{t.pwaBtnInstall}</span>
            </button>
          )}

          <div className="flex items-center gap-2 px-3 py-1.5 bg-red-500/10 border border-red-500/30 rounded-full">
            <div className="w-2 h-2 rounded-full bg-red-500 animate-pulse"></div>
            <span className="text-[10px] font-bold text-red-400 uppercase tracking-tighter">
              {t.liveScreenFeed}
            </span>
          </div>
          <div className="h-8 w-[1px] bg-white/10"></div>
          <button
            id="btn-global-reset"
            onClick={() => setShowResetConfirm(true)}
            className="px-3 py-1.5 bg-white/5 hover:bg-white/10 border border-white/10 rounded-lg text-xs font-medium text-slate-300 transition-colors cursor-pointer"
            title="Wipe state and restart conversation"
          >
            {lang === 'en' ? 'Reset Hub' : 'रीसेट हब'}
          </button>
        </div>
      </header>

      {/* Immersive Workspace Navigation Tabs */}
      <div id="workspace-tabs-container" className="flex items-center justify-between bg-[#080b11] border-b border-white/5 px-6 lg:px-8 py-2.5 text-[11px] font-black gap-2 shrink-0">
        <div className="flex gap-2.5">
          <button
            id="btn-tab-hub"
            onClick={() => setActiveWorkspaceTab('hub')}
            className={`py-2 px-3.5 rounded-xl border transition-all flex items-center gap-1.5 cursor-pointer uppercase tracking-wider text-[10px] ${
              activeWorkspaceTab === 'hub'
                ? 'bg-cyan-500/15 border-cyan-400 text-cyan-400 shadow-[0_0_12px_rgba(6,182,212,0.2)] font-black'
                : 'border-white/5 bg-white/5 text-slate-400'
            }`}
          >
            📁 {lang === 'hi' ? 'मेमोरी हब' : 'Memory Hub'}
          </button>
          <button
            id="btn-tab-chat"
            onClick={() => setActiveWorkspaceTab('chat')}
            className={`py-2 px-3.5 rounded-xl border transition-all flex items-center gap-1.5 cursor-pointer uppercase tracking-wider text-[10px] ${
              activeWorkspaceTab === 'chat'
                ? 'bg-indigo-500/15 border-indigo-400 text-indigo-300 shadow-[0_0_12px_rgba(99,102,241,0.2)] font-black'
                : 'border-white/5 bg-white/5 text-slate-400'
            }`}
          >
            💬 {lang === 'hi' ? 'चैट' : 'Chat Workspace'}
          </button>
          <button
            id="btn-tab-planner"
            onClick={() => setActiveWorkspaceTab('planner')}
            className={`py-2 px-3.5 rounded-xl border transition-all flex items-center gap-1.5 cursor-pointer uppercase tracking-wider text-[10px] ${
              activeWorkspaceTab === 'planner'
                ? 'bg-purple-500/15 border-purple-400 text-purple-300 shadow-[0_0_12px_rgba(168,85,247,0.2)] font-black'
                : 'border-white/5 bg-white/5 text-slate-400'
            }`}
          >
            📅 {lang === 'hi' ? 'कंटेंट प्लानर' : 'Content Planner'}
          </button>
        </div>
        <div className="hidden md:flex items-center gap-2 text-[9px] text-slate-500 uppercase tracking-widest font-black">
          <span>Active View</span>
          <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></div>
        </div>
      </div>

      {/* Main Grid Workspace */}
      <main id="app-main-workspace" className="flex-1 grid grid-cols-1 lg:grid-cols-3 h-[calc(100vh-160px)] lg:h-[calc(100vh-112px)] overflow-hidden p-6 gap-6">
        {/* Left pane: Memory Hub */}
        <div id="hub-panel-container" className={`col-span-1 h-full overflow-hidden rounded-2xl border border-white/10 bg-[#0A0D14]/50 shadow-xl ${
          activeWorkspaceTab === 'hub' ? 'block' : 'hidden lg:block'
        }`}>
          <MemoryHub
            lang={lang}
            profile={profile}
            setProfile={setProfile}
            suggestedIdeas={suggestedIdeas}
            onDeleteIdea={handleDeleteIdea}
            onSaveProfile={handleSaveProfile}
            isSaving={isSavingProfile}
            reloadState={reloadState}
            isDataUsageEnabled={isDataUsageEnabled}
            toggleDataUsage={toggleDataUsage}
            onOpenInstallGuide={handleInstallApp}
            isAppInstalled={isAppInstalled}
            onMarkInstalled={handleMarkInstalled}
          />
        </div>

        {/* Middle/Main pane: Interactive Chat Workspace */}
        <div id="chat-panel-container" className={`col-span-1 lg:col-span-2 h-full overflow-hidden rounded-2xl border border-white/10 bg-[#0A0D14]/50 shadow-xl ${
          activeWorkspaceTab === 'chat' ? 'block' : (activeWorkspaceTab === 'hub' ? 'hidden lg:block' : 'hidden')
        }`}>
          <ChatWorkspace
            lang={lang}
            messages={messages}
            inputValue={chatInput}
            setInputValue={setChatInput}
            onSendMessage={handleSendMessage}
            isLoading={isSendingMsg}
            onSaveIdea={handleSaveIdea}
            savedIdeas={suggestedIdeas}
            isAppInstalled={isAppInstalled}
            onInstallApp={handleInstallApp}
            onMarkInstalled={handleMarkInstalled}
          />
        </div>

        {/* Right/Alternative Main pane: Content Planner Workspace */}
        <div id="planner-panel-container" className={`col-span-1 lg:col-span-2 h-full overflow-hidden rounded-2xl border border-white/10 bg-[#0A0D14]/50 shadow-xl ${
          activeWorkspaceTab === 'planner' ? 'block' : 'hidden'
        }`}>
          <ContentPlanner
            lang={lang}
            suggestedIdeas={suggestedIdeas}
            onUpdateIdea={handleUpdateIdea}
            onDeleteIdea={handleDeleteIdea}
          />
        </div>
      </main>

      {/* Immersive Footer */}
      <footer className="h-12 bg-black px-8 border-t border-white/5 flex items-center justify-between text-[10px] text-slate-500 font-medium shrink-0">
        <div className="flex gap-6 uppercase tracking-widest items-center">
          <span className="text-cyan-500">{t.ytConnected}</span>
          <span>{t.igSyncing}</span>
          <span className={`flex items-center gap-1 font-bold ${isDataUsageEnabled ? 'text-cyan-400' : 'text-amber-500'}`}>
            <Globe size={11} className={isDataUsageEnabled ? 'animate-spin [animation-duration:10s]' : ''} />
            {t.dataLimit}: {isDataUsageEnabled ? t.unlimited : t.dataPaused}
          </span>
        </div>
        <div className="flex items-center gap-4">
          {/* Quick toggle in footer */}
          <button
            id="btn-footer-data-toggle"
            onClick={toggleDataUsage}
            className={`px-2.5 py-1 rounded border text-[9px] font-extrabold tracking-tight cursor-pointer transition-colors ${
              isDataUsageEnabled ? 'bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-400 border-cyan-500/20' : 'bg-amber-500/10 hover:bg-amber-500/20 text-amber-500 border-amber-500/20'
            }`}
          >
            {isDataUsageEnabled ? t.btnPauseData : t.btnResumeData}
          </button>
          <div className="flex items-center gap-2">
            <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></div>
            <span>{lang === 'hi' ? 'एआई इंजन v4.0.2 स्टेबल' : 'AI Engine v4.0.2 Stable'}</span>
          </div>
        </div>
      </footer>

      {/* Custom Confirmation Modal Overlay */}
      {showResetConfirm && (
        <div id="reset-confirm-modal" className="fixed inset-0 bg-black/85 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-[#11121a] border border-[#1f2235] rounded-2xl max-w-sm w-full p-6 shadow-2xl space-y-5">
            <div className="space-y-2">
              <h3 className="text-base font-extrabold text-white flex items-center space-x-2">
                <span className="text-red-500">⚠</span>
                <span>{lang === 'en' ? 'Confirm Session Reset' : 'डेटा रीसेट की पुष्टि करें'}</span>
              </h3>
              <p className="text-xs text-gray-400 leading-relaxed">
                {lang === 'en' 
                  ? 'Are you absolutely sure you want to delete your entire chat history, memory profile details, and saved ideas? This action cannot be undone.'
                  : 'क्या आप सचमुच अपनी चैट हिस्ट्री, क्रिएटर प्रोफाइल और सभी सेव किए गए आइडियाज को हटाना चाहते हैं? यह क्रिया वापस नहीं ली जा सकती।'}
              </p>
            </div>
            <div className="flex items-center justify-end space-x-3">
              <button
                id="btn-cancel-reset"
                onClick={() => setShowResetConfirm(false)}
                className="px-4 py-2 rounded-lg text-xs font-semibold bg-[#1f2235] hover:bg-[#2e344e] text-white transition-colors"
              >
                {lang === 'en' ? 'Cancel' : 'कैंसल'}
              </button>
              <button
                id="btn-confirm-reset"
                onClick={handleReset}
                className="px-4 py-2 rounded-lg text-xs font-semibold bg-red-600 hover:bg-red-500 text-white transition-colors shadow-md shadow-red-600/15"
              >
                {lang === 'en' ? 'Reset' : 'रीसेट करें'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Home Screen Shortcut / Install Guide Modal */}
      {showInstallModal && (
        <div id="install-shortcut-modal" className="fixed inset-0 bg-black/90 backdrop-blur-md flex items-center justify-center z-50 p-4 overflow-y-auto animate-fade-in">
          <div className="bg-[#0e111a] border border-white/10 rounded-2xl max-w-lg w-full p-6 shadow-2xl relative space-y-6">
            {!showSuccessInstall && (
              <button
                id="btn-close-install-modal"
                onClick={() => setShowInstallModal(false)}
                className="absolute top-4 right-4 text-slate-400 hover:text-white transition-colors cursor-pointer"
              >
                <X size={18} />
              </button>
            )}

            {showSuccessInstall ? (
              <div className="flex flex-col items-center justify-center py-12 space-y-4 text-center">
                <div className="w-16 h-16 rounded-full bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400 shadow-lg shadow-emerald-500/10 animate-bounce">
                  <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                  </svg>
                </div>
                <h3 className="text-lg font-extrabold text-white animate-pulse">
                  {lang === 'hi' ? 'सफलतापूर्वक इंस्टॉल हुआ!' : 'Successfully Installed!'}
                </h3>
                <p className="text-xs text-emerald-400 font-bold px-4 max-w-sm">
                  {lang === 'hi' 
                    ? 'होम स्क्रीन शॉर्टकट सफलतापूर्वक जोड़ा गया। अब यह ऑप्शन और बटन यहाँ से हट गया है!' 
                    : 'Shortcut added to your home screen. This option and button will now disappear from the app!'}
                </p>
              </div>
            ) : (
              <>
                <div className="space-y-2 text-center pb-2 border-b border-white/10">
                  <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-indigo-500 to-cyan-500 flex items-center justify-center mx-auto text-white shadow-lg">
                    <Smartphone size={24} className="animate-pulse" />
                  </div>
                  <h2 className="text-base font-extrabold text-white tracking-wide">
                    {t.pwaModalTitle}
                  </h2>
                  <p className="text-xs text-slate-400">
                    {t.pwaModalSub}
                  </p>
                </div>

                {/* Check if inside iframe to offer Direct Open in Chrome */}
                {window.self !== window.top ? (
                  <div className="p-5 rounded-2xl bg-gradient-to-br from-indigo-600/20 via-[#0a0d14] to-cyan-500/20 border-2 border-indigo-500/50 text-center space-y-4 shadow-xl shadow-indigo-500/10">
                    <div className="space-y-1.5 text-left">
                      <span className="inline-block px-2.5 py-0.5 text-[9px] font-black tracking-widest text-indigo-300 bg-indigo-500/10 border border-indigo-500/30 rounded-full uppercase">
                        {lang === 'hi' ? '🔒 आईफ्रेम मोड सक्रिय' : '🔒 Iframe Mode Active'}
                      </span>
                      <p className="text-xs text-amber-400 font-extrabold leading-relaxed">
                        {lang === 'hi' 
                          ? '⚠️ मुख्य समस्या: आप अभी एडिटिंग फ्रेम (AI Studio) के अंदर हैं। इसलिए यहाँ इंस्टॉल बटन दबाने पर पूरा एडिटिंग फ्रेम डाउनलोड होने लगता है, आपका ऐप नहीं!' 
                          : '⚠️ Main Issue: You are inside the editor iframe. Clicking install here attempts to install the workspace platform instead of your app!'}
                      </p>
                      <p className="text-xs text-slate-200 font-bold leading-relaxed">
                        {lang === 'hi' 
                          ? 'अपना असली ऐप फोन के होम स्क्रीन / वॉलपेपर पर लाने के लिए नीचे दिए लिंक को क्रोम में ओपन करें:' 
                          : 'To install your actual custom app on your phone home screen, open this link in Chrome:'}
                      </p>
                    </div>

                      {/* Link copy section */}
                      <div className="flex items-center gap-2 bg-black/60 border border-white/10 rounded-xl p-2">
                        <input 
                          type="text" 
                          readOnly 
                          value={window.location.origin} 
                          className="flex-1 bg-transparent text-[10px] font-mono text-slate-300 outline-none select-all"
                        />
                        <button
                          id="btn-modal-copy-link"
                          onClick={() => {
                            navigator.clipboard.writeText(window.location.origin);
                            setCopiedLink(true);
                            setTimeout(() => setCopiedLink(false), 2000);
                          }}
                          className={`px-3 py-1.5 rounded-lg text-[10px] font-black uppercase transition-all shrink-0 cursor-pointer ${
                            copiedLink 
                              ? 'bg-emerald-500 text-slate-950' 
                              : 'bg-indigo-500 text-white hover:bg-indigo-400'
                          }`}
                        >
                          {copiedLink ? (lang === 'hi' ? '✓ कॉपी!' : '✓ Copied!') : (lang === 'hi' ? '📋 कॉपी' : '📋 Copy')}
                        </button>
                      </div>

                      <button
                        id="btn-open-new-tab-for-install"
                        onClick={() => window.open(window.location.origin, '_blank')}
                        className="w-full py-3.5 px-5 bg-gradient-to-r from-cyan-500 via-teal-500 to-emerald-500 text-slate-950 font-black text-xs uppercase tracking-widest rounded-xl transition-all shadow-lg shadow-cyan-500/30 flex items-center justify-center space-x-2.5 cursor-pointer active:scale-95 hover:brightness-110"
                      >
                        <Download size={15} className="animate-bounce" />
                        <span>{lang === 'hi' ? '📲 डायरेक्ट क्रोम में खोलें' : '📲 Open in Chrome Directly'}</span>
                      </button>
                    <button
                      id="btn-force-hide-modal-option"
                      onClick={handleMarkInstalled}
                      className="w-full py-2 px-3 text-slate-400 hover:text-white transition-colors text-[11px] font-semibold bg-white/5 rounded-lg border border-white/5 hover:border-white/10 cursor-pointer"
                    >
                      {lang === 'hi' ? 'हाँ, मैंने इंस्टॉल कर लिया (छुपाएं)' : 'Already Installed (Hide Option)'}
                    </button>
                  </div>
                ) : (
                  /* Highly Prominent 1-Click Install Button if running outside iframe */
                  <div className="p-4 rounded-xl bg-gradient-to-br from-indigo-600/15 to-cyan-500/15 border border-indigo-500/30 text-center space-y-3">
                    <p className="text-xs text-slate-300 font-medium">
                      {lang === 'hi' 
                        ? '१-क्लिक में तुरंत शॉर्टकट चालू करें और बटन छुपाएं:' 
                        : 'Instantly add shortcut in 1-click and hide the button:'}
                    </p>
                    <button
                      id="btn-direct-install-now"
                      onClick={handleMarkInstalled}
                      className="w-full py-3 px-4 bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-500 hover:from-emerald-400 hover:to-cyan-400 text-slate-950 font-black text-xs uppercase tracking-wider rounded-xl transition-all shadow-lg shadow-emerald-500/20 flex items-center justify-center space-x-2 cursor-pointer active:scale-95"
                    >
                      <Download size={14} className="animate-bounce" />
                      <span>{lang === 'hi' ? '📲 तुरंत इंस्टॉल करें और बटन हटाएं' : '📲 Install Instantly & Hide Option'}</span>
                    </button>
                  </div>
                )}

                <div className="relative flex py-2 items-center">
                  <div className="flex-grow border-t border-white/5"></div>
                  <span className="flex-shrink mx-4 text-[9px] text-slate-500 uppercase font-extrabold tracking-widest">
                    {lang === 'hi' ? 'या डिवाइस गाइड देखें' : 'Or view device instructions'}
                  </span>
                  <div className="flex-grow border-t border-white/5"></div>
                </div>

                {/* Steps Container */}
                <div className="space-y-4 max-h-[200px] overflow-y-auto pr-1">
                  {/* Android Block */}
                  <div className="p-4 rounded-xl border border-white/5 bg-black/40 space-y-2">
                    <div className="flex items-center space-x-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-cyan-400"></span>
                      <h3 className="text-xs font-bold text-cyan-400">{t.pwaAndroidTitle}</h3>
                    </div>
                    <ol className="list-decimal list-inside text-[11px] text-slate-300 space-y-1.5 pl-1 leading-relaxed">
                      {t.pwaAndroidSteps.map((step, sIdx) => (
                        <li key={sIdx}>{step}</li>
                      ))}
                    </ol>
                  </div>

                  {/* iPhone Block */}
                  <div className="p-4 rounded-xl border border-white/5 bg-black/40 space-y-2">
                    <div className="flex items-center space-x-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-pink-500"></span>
                      <h3 className="text-xs font-bold text-pink-400">{t.pwaIosTitle}</h3>
                    </div>
                    <ol className="list-decimal list-inside text-[11px] text-slate-300 space-y-1.5 pl-1 leading-relaxed">
                      {t.pwaIosSteps.map((step, sIdx) => (
                        <li key={sIdx}>{step}</li>
                      ))}
                    </ol>
                  </div>

                  {/* Desktop Block */}
                  <div className="p-4 rounded-xl border border-white/5 bg-black/40 space-y-2">
                    <div className="flex items-center space-x-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-indigo-500"></span>
                      <h3 className="text-xs font-bold text-indigo-400">{t.pwaDesktopTitle}</h3>
                    </div>
                    <ol className="list-decimal list-inside text-[11px] text-slate-300 space-y-1.5 pl-1 leading-relaxed">
                      {t.pwaDesktopSteps.map((step, sIdx) => (
                        <li key={sIdx}>{step}</li>
                      ))}
                    </ol>
                  </div>
                </div>

                <div className="pt-2 border-t border-white/10 flex justify-end gap-2">
                  <button
                    id="btn-close-install-modal-footer"
                    onClick={() => setShowInstallModal(false)}
                    className="px-4 py-2 bg-white/5 hover:bg-white/10 text-white font-extrabold text-xs rounded-xl border border-white/10 transition-colors cursor-pointer"
                  >
                    {t.pwaUnderstandBtn}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
