import React, { useState, useEffect, useRef, useCallback } from "react";
import { createRoot } from "react-dom/client";
import { GoogleGenAI } from "@google/genai";
import { 
  MessageSquare, 
  Settings, 
  Cpu, 
  Download, 
  Music, 
  Image as ImageIcon,
  Minimize2,
  X,
  Maximize2,
  HardDrive,
  Wifi,
  Volume2,
  Battery,
  Monitor,
  Globe,
  RotateCw
} from "lucide-react";

// --- Constants & Types ---
const INITIAL_BYTES = 0;
const INITIAL_BPS = 0; // Bytes Per Second

type AppId = "clicker" | "shop" | "messenger" | "wallpapers" | "about";

interface WindowState {
  id: AppId;
  title: string;
  isOpen: boolean;
  isMinimized: boolean;
  zIndex: number;
  x: number;
  y: number;
  w: number;
  h: number;
}

interface Upgrade {
  id: string;
  name: string;
  cost: number;
  bps: number; // Bytes per second increase
  count: number;
  icon: string;
  desc: string;
}

interface ChatMessage {
  sender: "user" | "bot";
  text: string;
  timestamp: Date;
}

// --- Sound Engine Hook ---
const useAeroSound = () => {
  const audioCtxRef = useRef<AudioContext | null>(null);

  const initAudio = useCallback(() => {
    if (!audioCtxRef.current) {
      const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioContext) {
        audioCtxRef.current = new AudioContext();
      }
    }
    if (audioCtxRef.current?.state === 'suspended') {
      audioCtxRef.current.resume();
    }
  }, []);

  const playSound = useCallback((type: 'click' | 'upgrade' | 'open' | 'close' | 'error' | 'notify') => {
    initAudio();
    const ctx = audioCtxRef.current;
    if (!ctx) return;

    const t = ctx.currentTime;
    const masterGain = ctx.createGain();
    masterGain.connect(ctx.destination);
    masterGain.gain.setValueAtTime(0.3, t); // Master volume

    if (type === 'click') {
      // Glassy tap
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(masterGain);
      
      osc.type = 'sine';
      osc.frequency.setValueAtTime(800, t);
      osc.frequency.exponentialRampToValueAtTime(1200, t + 0.05);
      osc.frequency.exponentialRampToValueAtTime(400, t + 0.1);
      
      gain.gain.setValueAtTime(0, t);
      gain.gain.linearRampToValueAtTime(0.5, t + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.01, t + 0.1);
      
      osc.start(t);
      osc.stop(t + 0.15);
    } 
    else if (type === 'upgrade') {
      // Major triad arpeggio
      const freqs = [523.25, 659.25, 783.99, 1046.50]; // C5, E5, G5, C6
      freqs.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(masterGain);
        
        const start = t + i * 0.05;
        osc.type = 'sine';
        osc.frequency.value = freq;
        
        gain.gain.setValueAtTime(0, start);
        gain.gain.linearRampToValueAtTime(0.3, start + 0.05);
        gain.gain.exponentialRampToValueAtTime(0.01, start + 0.4);
        
        osc.start(start);
        osc.stop(start + 0.5);
      });
    }
    else if (type === 'error') {
      // Low buzz
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(masterGain);
      
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(150, t);
      osc.frequency.linearRampToValueAtTime(100, t + 0.2);
      
      gain.gain.setValueAtTime(0.2, t);
      gain.gain.exponentialRampToValueAtTime(0.01, t + 0.2);
      
      osc.start(t);
      osc.stop(t + 0.25);
    }
    else if (type === 'open') {
      // Swoosh up
      const noiseBuffer = ctx.createBuffer(1, ctx.sampleRate * 0.5, ctx.sampleRate);
      const data = noiseBuffer.getChannelData(0);
      for (let i = 0; i < noiseBuffer.length; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      
      const source = ctx.createBufferSource();
      source.buffer = noiseBuffer;
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      
      source.connect(filter);
      filter.connect(gain);
      gain.connect(masterGain);
      
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(200, t);
      filter.frequency.exponentialRampToValueAtTime(3000, t + 0.3);
      
      gain.gain.setValueAtTime(0, t);
      gain.gain.linearRampToValueAtTime(0.2, t + 0.1);
      gain.gain.linearRampToValueAtTime(0, t + 0.4);
      
      source.start(t);
    }
    else if (type === 'close') {
      // Swoosh down
      const noiseBuffer = ctx.createBuffer(1, ctx.sampleRate * 0.5, ctx.sampleRate);
      const data = noiseBuffer.getChannelData(0);
      for (let i = 0; i < noiseBuffer.length; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      
      const source = ctx.createBufferSource();
      source.buffer = noiseBuffer;
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      
      source.connect(filter);
      filter.connect(gain);
      gain.connect(masterGain);
      
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(3000, t);
      filter.frequency.exponentialRampToValueAtTime(200, t + 0.3);
      
      gain.gain.setValueAtTime(0, t);
      gain.gain.linearRampToValueAtTime(0.2, t + 0.1);
      gain.gain.linearRampToValueAtTime(0, t + 0.4);
      
      source.start(t);
    }
    else if (type === 'notify') {
      // Two tone
      [800, 600].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(masterGain);
        
        const start = t + i * 0.15;
        osc.type = 'sine';
        osc.frequency.value = freq;
        
        gain.gain.setValueAtTime(0, start);
        gain.gain.linearRampToValueAtTime(0.3, start + 0.05);
        gain.gain.exponentialRampToValueAtTime(0.01, start + 0.4);
        
        osc.start(start);
        osc.stop(start + 0.5);
      });
    }

  }, [initAudio]);

  return { playSound, initAudio };
};

// --- Helper Components ---

const GlassButton = ({ children, onClick, className = "", disabled = false }: any) => {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`btn-gloss px-4 py-2 font-bold text-sm cursor-pointer ${disabled ? 'opacity-50 cursor-not-allowed' : ''} ${className}`}
    >
      {children}
    </button>
  );
};

const ProgressBar = ({ value, max }: { value: number; max: number }) => {
  const percent = Math.min(100, Math.max(0, (value / max) * 100));
  return (
    <div className="w-full h-4 bg-gray-200 rounded-full border border-gray-400 overflow-hidden shadow-inner relative">
      <div 
        className="h-full bg-gradient-to-b from-green-300 via-green-500 to-green-600 transition-all duration-300"
        style={{ width: `${percent}%` }}
      />
      {/* Gloss overlay on bar */}
      <div className="absolute top-0 left-0 w-full h-1/2 bg-white opacity-30 rounded-t-full"></div>
    </div>
  );
};

// --- Boot Screen Component ---
const BootScreen = ({ stage }: { stage: number }) => {
  return (
    <div className="fixed inset-0 z-[10000] bg-black flex flex-col items-center justify-center font-sans">
      <div className={`transition-opacity duration-1000 ${stage >= 0 ? 'opacity-100' : 'opacity-0'} flex flex-col items-center`}>
        {/* Logo Icon */}
        <div className="w-24 h-24 mb-8 relative">
           <div className="absolute inset-0 bg-blue-500 rounded-full blur-xl opacity-50 animate-pulse"></div>
           <Globe size={96} className="text-blue-400 relative z-10 drop-shadow-[0_0_15px_rgba(59,130,246,0.8)]" />
        </div>
        
        {/* Main Brand Text */}
        <h1 className="text-4xl md:text-6xl font-bold text-white tracking-wider drop-shadow-lg mb-2">
          Nostalji Merkezi
        </h1>

        {/* Loading Text & Bar (Stage 1) */}
        <div className={`mt-8 transition-opacity duration-500 ${stage >= 1 ? 'opacity-100' : 'opacity-0'} flex flex-col items-center w-64 md:w-96`}>
           <p className="text-gray-300 mb-2 font-mono text-sm">
             Nostalji Merkezi - AeroOne OS başlatılıyor...
           </p>
           <div className="w-full h-2 bg-gray-800 rounded-full overflow-hidden border border-gray-700">
             <div className="h-full bg-gradient-to-r from-blue-600 to-cyan-400 animate-[loading_2s_ease-in-out_infinite] w-1/3 rounded-full shadow-[0_0_10px_rgba(34,211,238,0.5)]"></div>
           </div>
           <p className="text-gray-500 text-xs mt-2">© 2007-2025 Nostalji Merkezi Corp.</p>
        </div>
      </div>

      <style>{`
        @keyframes loading {
          0% { transform: translateX(-100%); }
          100% { transform: translateX(400%); }
        }
      `}</style>
    </div>
  );
};

// --- Main Application ---

const App = () => {
  const { playSound, initAudio } = useAeroSound();
  
  // --- Boot State ---
  // 0: Initial Brand, 1: Loading Bar, 2: Complete (Show Desktop)
  const [bootStage, setBootStage] = useState(0);

  // --- Orientation State ---
  const [isPortrait, setIsPortrait] = useState(false);

  // --- Game State ---
  const [bytes, setBytes] = useState(INITIAL_BYTES);
  const [bps, setBps] = useState(INITIAL_BPS);
  const [wallpaper, setWallpaper] = useState("https://images.unsplash.com/photo-1579546929518-9e396f3cc809?q=80&w=2070&auto=format&fit=crop");
  const [time, setTime] = useState(new Date());

  // --- Upgrades State (Localized) ---
  const [upgrades, setUpgrades] = useState<Upgrade[]>([
    { id: "ram", name: "RAM İndir", cost: 50, bps: 1, count: 0, icon: "💾", desc: "Saniyede +1 Bayt" },
    { id: "cpu", name: "CPU Hız Aşırtma", cost: 250, bps: 5, count: 0, icon: "⚡", desc: "Saniyede +5 Bayt" },
    { id: "gloss", name: "Parlak Kaplama", cost: 1000, bps: 15, count: 0, icon: "✨", desc: "Saniyede +15 Bayt" },
    { id: "fiber", name: "Fiber Optik Kablo", cost: 5000, bps: 50, count: 0, icon: "🌐", desc: "Saniyede +50 Bayt" },
    { id: "server", name: "Özel Sunucu", cost: 20000, bps: 200, count: 0, icon: "🖥️", desc: "Saniyede +200 Bayt" },
  ]);

  // --- Window Management State ---
  // Default sizes calculated based on a safe landscape mobile viewport (approx 640x360 minimum)
  const [windows, setWindows] = useState<WindowState[]>([
    { id: "clicker", title: "DiskBirleştir.exe", isOpen: true, isMinimized: false, zIndex: 1, x: 20, y: 20, w: 300, h: 320 },
    { id: "shop", title: "Yazılım Merkezi", isOpen: false, isMinimized: false, zIndex: 2, x: 330, y: 20, w: 320, h: 320 },
    { id: "messenger", title: "Aero Sohbet", isOpen: false, isMinimized: false, zIndex: 3, x: 50, y: 50, w: 300, h: 300 },
    { id: "wallpapers", title: "RüyaManzaralar", isOpen: false, isMinimized: false, zIndex: 4, x: 100, y: 40, w: 350, h: 320 },
  ]);
  const [topZ, setTopZ] = useState(10);
  
  // --- Dragging State (Pointer API for Touch+Mouse) ---
  const [dragging, setDragging] = useState<{id: string, startX: number, startY: number, initialX: number, initialY: number} | null>(null);

  // --- Chat State (Localized) ---
  const [messages, setMessages] = useState<ChatMessage[]>([
    { sender: "bot", text: "AeroOne OS'e Hoş Geldin! Ben AeroBot. Hadi sistemini optimize edelim! ^_^", timestamp: new Date() }
  ]);
  const [chatInput, setChatInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  // --- Wallpaper Gen State ---
  const [genPrompt, setGenPrompt] = useState("mavi cam dalgalar, frutiger aero");
  const [isGeneratingImg, setIsGeneratingImg] = useState(false);

  // --- Effects ---
  
  // Boot Sequence Effect
  useEffect(() => {
    const timer1 = setTimeout(() => {
      setBootStage(1);
    }, 1500);

    const timer2 = setTimeout(() => {
      setBootStage(2);
      initAudio(); 
    }, 4000);

    return () => {
      clearTimeout(timer1);
      clearTimeout(timer2);
    };
  }, [initAudio]);

  useEffect(() => {
    const checkOrientation = () => {
      setIsPortrait(window.innerHeight > window.innerWidth);
      
      // Auto-resize windows if they are larger than screen on init or rotate
      const safeW = window.innerWidth;
      const safeH = window.innerHeight - 50; // Account for taskbar
      
      setWindows(prev => prev.map(w => {
         let newW = w.w;
         let newH = w.h;
         // If window is bigger than screen, shrink it
         if (newW > safeW) newW = safeW - 20;
         if (newH > safeH) newH = safeH - 20;
         
         // If window is off-screen, pull it back
         let newX = w.x;
         let newY = w.y;
         if (newX + newW > safeW) newX = Math.max(0, safeW - newW);
         if (newY + newH > safeH) newY = Math.max(0, safeH - newH);

         return { ...w, w: newW, h: newH, x: newX, y: newY };
      }));
    };

    checkOrientation();
    window.addEventListener('resize', checkOrientation);
    return () => window.removeEventListener('resize', checkOrientation);
  }, []);

  useEffect(() => {
    const interval = setInterval(() => {
      if (!isPortrait && bootStage === 2) {
        setBytes(prev => prev + bps);
      }
    }, 1000);
    return () => clearInterval(interval);
  }, [bps, isPortrait, bootStage]);

  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isTyping]);

  // --- Handlers (Pointer Events for Touch Support) ---
  
  const handlePointerDown = (e: React.PointerEvent, id: string) => {
    // Prevent default touch actions like scrolling
    e.preventDefault(); 
    e.stopPropagation();
    
    const win = windows.find(w => w.id === id);
    if (!win) return;
    
    bringToFront(id);
    
    // Set Pointer Capture to track this pointer even if it leaves the element
    (e.target as Element).setPointerCapture(e.pointerId);

    setDragging({
      id,
      startX: e.clientX,
      startY: e.clientY,
      initialX: win.x,
      initialY: win.y
    });
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!dragging) return;
    
    e.preventDefault();
    e.stopPropagation();

    const dx = e.clientX - dragging.startX;
    const dy = e.clientY - dragging.startY;
    
    // Constrain to screen bounds logic
    setWindows(prev => prev.map(w => {
      if (w.id === dragging.id) {
        // Simple bounds checking could go here, but free movement is often preferred in OS sims
        return { ...w, x: dragging.initialX + dx, y: dragging.initialY + dy };
      }
      return w;
    }));
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    if (dragging) {
       e.preventDefault();
       (e.target as Element).releasePointerCapture(e.pointerId);
       setDragging(null);
    }
  };

  const bringToFront = (id: string) => {
    const newZ = topZ + 1;
    setTopZ(newZ);
    setWindows(prev => prev.map(w => w.id === id ? { ...w, zIndex: newZ, isMinimized: false } : w));
  };

  const toggleWindow = (id: AppId) => {
    setWindows(prev => {
      const win = prev.find(w => w.id === id);
      if (win?.isOpen && !win.isMinimized && win.zIndex === topZ) {
         playSound('close');
         return prev.map(w => w.id === id ? { ...w, isMinimized: true } : w);
      } else if (win?.isOpen && !win.isMinimized) {
        bringToFront(id);
        return prev;
      } else if (win?.isOpen && win.isMinimized) {
        playSound('open');
        bringToFront(id);
        return prev.map(w => w.id === id ? { ...w, isOpen: true, isMinimized: false } : w);
      } else {
        playSound('open');
        bringToFront(id);
        return prev.map(w => w.id === id ? { ...w, isOpen: true, isMinimized: false } : w);
      }
    });
  };

  const closeWindow = (id: AppId) => {
    playSound('close');
    setWindows(prev => prev.map(w => w.id === id ? { ...w, isOpen: false } : w));
  };

  const buyUpgrade = (upgradeId: string) => {
    const upgrade = upgrades.find(u => u.id === upgradeId);
    if (!upgrade) return;
    if (bytes >= upgrade.cost) {
      playSound('upgrade');
      setBytes(prev => prev - upgrade.cost);
      setBps(prev => prev + upgrade.bps);
      setUpgrades(prev => prev.map(u => 
        u.id === upgradeId 
          ? { ...u, count: u.count + 1, cost: Math.floor(u.cost * 1.5) } 
          : u
      ));
    } else {
      playSound('error');
    }
  };

  const handleDefragClick = () => {
    playSound('click');
    setBytes(prev => prev + 1);
  };

  const handleChatSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;

    playSound('click');
    const userMsg = chatInput;
    setMessages(prev => [...prev, { sender: "user", text: userMsg, timestamp: new Date() }]);
    setChatInput("");
    setIsTyping(true);

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      // System instructions for the persona (Turkish)
      const systemInstruction = "Sen AeroBot adında, 2007 yılından gelme bir sanal asistansın. Frutiger Aero estetiğini, Windows Vista'yı ve parlak teknolojileri çok seviyorsun. :-) xD :P gibi ifadeler kullanıyorsun. Tonun her zaman heyecanlı ve nostaljik. Türkçe konuşuyorsun. Kısa cevaplar ver (50 kelime altı). Web tabanlı bir işletim sistemi simülasyonu içindesin.";
      
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: [
          { role: 'user', parts: [{ text: userMsg }] }
        ],
        config: {
          systemInstruction,
        }
      });
      
      const botReply = response.text || "Üzgünüm, bağlantı sorunları yaşıyorum... :(";
      playSound('notify');
      setMessages(prev => [...prev, { sender: "bot", text: botReply, timestamp: new Date() }]);
    } catch (error) {
      console.error(error);
      playSound('error');
      setMessages(prev => [...prev, { sender: "bot", text: "Hata 404: Esprili cevap bulunamadı. Tekrar dene? :(", timestamp: new Date() }]);
    } finally {
      setIsTyping(false);
    }
  };

  const generateWallpaper = async () => {
    if (!genPrompt.trim()) return;
    playSound('click');
    setIsGeneratingImg(true);
    
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const enhancedPrompt = `Frutiger Aero aesthetic wallpaper, ${genPrompt}, glossy, bokeh, lens flare, bright cyan and green, high resolution, photorealistic masterpiece, 2000s tech style`;
      
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: [{ parts: [{ text: enhancedPrompt }] }],
      });
      
      for (const part of response.candidates?.[0]?.content?.parts || []) {
        if (part.inlineData) {
          const base64Data = part.inlineData.data;
          const mimeType = part.inlineData.mimeType || 'image/png';
          playSound('upgrade'); 
          setWallpaper(`data:${mimeType};base64,${base64Data}`);
          break;
        }
      }
    } catch (err) {
      console.error(err);
      playSound('error');
      alert("Duvar kağıdı oluşturulamadı. Belki daha basit bir tarif denemelisin?");
    } finally {
      setIsGeneratingImg(false);
    }
  };

  // --- Render Functions ---

  const renderTaskbarIcon = (id: AppId, icon: React.ReactNode, label: string) => {
    const win = windows.find(w => w.id === id);
    const isOpen = win?.isOpen;
    const isFocused = isOpen && !win?.isMinimized && win?.zIndex === topZ;

    return (
      <div 
        onClick={() => toggleWindow(id)}
        className={`flex items-center px-4 py-1 mx-1 rounded cursor-pointer transition-all duration-200 select-none
          ${isOpen ? 'bg-white/30 shadow-[inset_0_1px_4px_rgba(0,0,0,0.2)] border border-white/40' : 'hover:bg-white/20'}
          ${isFocused ? 'bg-white/50 border-white/60' : ''}
        `}
      >
        <div className="w-6 h-6 mr-2 flex items-center justify-center text-slate-800 drop-shadow-sm">
          {icon}
        </div>
        <span className="text-white text-sm font-medium drop-shadow-md hidden md:block">
          {label}
        </span>
      </div>
    );
  };

  const renderWindowContent = (win: WindowState) => {
    switch (win.id) {
      case "clicker":
        return (
          <div className="p-4 md:p-6 flex flex-col items-center h-full overflow-y-auto">
            <div className="text-center mb-4">
              <h2 className="text-xl md:text-2xl font-bold text-slate-700 drop-shadow-sm">Sistem Optimizasyonu</h2>
              <p className="text-slate-500 text-xs md:text-sm">Durum: Birleştiriliyor...</p>
            </div>
            
            <button 
              onClick={handleDefragClick}
              className="w-24 h-24 md:w-32 md:h-32 rounded-full bg-gradient-to-br from-green-400 to-green-600 shadow-lg border-4 border-white/50 flex items-center justify-center relative active:scale-95 transition-transform group touch-manipulation"
            >
              <div className="absolute inset-0 rounded-full bg-white/20 animate-pulse"></div>
              <div className="absolute inset-2 rounded-full border border-white/30"></div>
              <HardDrive size={40} className="text-white drop-shadow-md group-hover:rotate-12 transition-transform" />
            </button>
            
            <div className="mt-6 w-full space-y-3">
              <div className="bg-white/50 rounded-lg p-2 md:p-3 border border-white/60 shadow-inner">
                <div className="flex justify-between text-xs md:text-sm font-bold text-slate-700 mb-1">
                  <span>İşlenen Veri</span>
                  <span>{bytes.toLocaleString()} Bayt</span>
                </div>
                <ProgressBar value={bytes % 1000} max={1000} />
              </div>
              <div className="flex justify-between items-center bg-blue-100/50 rounded px-2 md:px-3 py-1 md:py-2 border border-blue-200">
                 <span className="text-xs font-bold text-blue-800">Aktarım Hızı:</span>
                 <span className="text-xs md:text-sm font-mono text-blue-900">{bps}/sn</span>
              </div>
            </div>
          </div>
        );
      
      case "shop":
        return (
          <div className="flex flex-col h-full bg-slate-50">
            <div className="p-3 bg-gradient-to-r from-slate-100 to-slate-200 border-b border-slate-300">
              <h2 className="text-base md:text-lg font-bold text-slate-700 flex items-center">
                <Download className="w-5 h-5 mr-2 text-blue-600" />
                Mevcut Güncellemeler
              </h2>
            </div>
            <div className="flex-1 overflow-y-auto p-3 space-y-3">
              {upgrades.map(u => (
                <div key={u.id} className="bg-white rounded-lg p-2 md:p-3 shadow-sm border border-slate-200 flex items-center hover:shadow-md transition-shadow">
                  <div className="w-8 h-8 md:w-10 md:h-10 rounded bg-gradient-to-br from-blue-100 to-blue-200 flex items-center justify-center text-lg border border-blue-300 mr-2 md:mr-3 shrink-0">
                    {u.icon}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-bold text-slate-800 text-xs md:text-sm truncate">{u.name}</h3>
                    <p className="text-[10px] md:text-xs text-slate-500 truncate">{u.desc}</p>
                    <div className="text-[10px] md:text-xs font-semibold text-green-600">Sahip Olunan: {u.count}</div>
                  </div>
                  <GlassButton 
                    onClick={() => buyUpgrade(u.id)}
                    disabled={bytes < u.cost}
                    className="ml-1 text-[10px] md:text-xs shrink-0"
                  >
                    Yükle<br/>
                    <span className="font-normal opacity-80">{u.cost} B</span>
                  </GlassButton>
                </div>
              ))}
            </div>
          </div>
        );

      case "messenger":
        return (
          <div className="flex flex-col h-full bg-white">
            <div className="flex-1 overflow-y-auto p-3 space-y-3 bg-slate-50">
              {messages.map((m, i) => (
                <div key={i} className={`flex ${m.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[85%] rounded-lg p-2 md:p-3 text-xs md:text-sm shadow-sm border ${
                    m.sender === 'user' 
                      ? 'bg-blue-100 border-blue-200 text-blue-900 rounded-br-none' 
                      : 'bg-white border-slate-200 text-slate-800 rounded-bl-none'
                  }`}>
                    <p>{m.text}</p>
                    <span className="text-[9px] opacity-50 mt-1 block text-right">
                      {m.timestamp.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                    </span>
                  </div>
                </div>
              ))}
              {isTyping && (
                <div className="flex justify-start">
                   <div className="bg-white border border-slate-200 rounded-lg p-2 md:p-3 rounded-bl-none">
                     <div className="flex space-x-1">
                       <div className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce"></div>
                       <div className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce delay-75"></div>
                       <div className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce delay-150"></div>
                     </div>
                   </div>
                </div>
              )}
              <div ref={chatEndRef} />
            </div>
            <form onSubmit={handleChatSubmit} className="p-2 border-t border-slate-200 bg-slate-100 flex gap-2">
              <input 
                type="text" 
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="Bir mesaj yazın..."
                className="flex-1 rounded border border-slate-300 px-3 py-1.5 text-xs md:text-sm focus:outline-none focus:border-blue-400 shadow-inner"
              />
              <GlassButton type="submit" className="text-xs">Gönder</GlassButton>
            </form>
          </div>
        );

      case "wallpapers":
        return (
          <div className="flex flex-col h-full p-3 md:p-4 bg-slate-50">
             <div className="mb-3">
                <label className="block text-[10px] md:text-xs font-bold text-slate-600 mb-1">RÜYA MANZARA OLUŞTURUCU</label>
                <div className="flex gap-2">
                  <input 
                    type="text"
                    value={genPrompt}
                    onChange={(e) => setGenPrompt(e.target.value)}
                    className="flex-1 rounded border border-slate-300 px-3 py-2 text-xs md:text-sm focus:outline-none focus:border-green-400 shadow-inner"
                    placeholder="Hayalindeki masaüstünü tarif et..."
                  />
                  <GlassButton onClick={generateWallpaper} disabled={isGeneratingImg} className="text-xs">
                    {isGeneratingImg ? 'Çalışıyor...' : 'Oluştur'}
                  </GlassButton>
                </div>
             </div>
             <div className="flex-1 border-2 border-slate-200 border-dashed rounded-lg flex items-center justify-center bg-slate-100 overflow-hidden relative">
               {isGeneratingImg ? (
                 <div className="flex flex-col items-center">
                    <div className="animate-spin-slow mb-4">
                       <Cpu className="w-12 h-12 text-blue-400" />
                    </div>
                    <span className="text-slate-400 text-sm animate-pulse">Pikseller işleniyor...</span>
                 </div>
               ) : (
                 <div className="w-full h-full relative group">
                    <img src={wallpaper} className="w-full h-full object-cover" alt="Current Wallpaper" />
                    <div className="absolute inset-0 bg-black/50 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                      <span className="text-white font-bold text-sm">Aktif Duvar Kağıdı</span>
                    </div>
                 </div>
               )}
             </div>
          </div>
        );

      default:
        return <div className="p-4">İçerik bulunamadı</div>;
    }
  };

  const DesktopIcon = ({ id, label, icon }: { id: AppId, label: string, icon: React.ReactNode }) => (
    <div 
      className="desktop-icon flex flex-col items-center w-20 md:w-24 p-2 cursor-pointer mb-2 group text-white drop-shadow-md text-shadow"
      onPointerDown={() => {
        playSound('click');
        toggleWindow(id);
      }}
    >
      <div className="w-10 h-10 md:w-12 md:h-12 mb-1 flex items-center justify-center transition-transform group-hover:scale-105 filter drop-shadow-lg pointer-events-none">
        {icon}
      </div>
      <span className="text-[10px] md:text-xs text-center font-medium leading-tight bg-black/0 rounded px-1 group-hover:bg-blue-900/50 pointer-events-none">{label}</span>
    </div>
  );

  // --- Boot Sequence Rendering ---
  if (bootStage < 2) {
    return <BootScreen stage={bootStage} />;
  }

  // --- Portrait Mode Blocking ---
  if (isPortrait) {
    return (
      <div className="fixed inset-0 z-[9999] bg-gradient-to-br from-blue-900 via-blue-700 to-sky-500 flex items-center justify-center p-6 text-center">
        {/* Frutiger Aero background elements */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute top-[-50%] left-[-50%] w-[200%] h-[200%] bg-white/10 rotate-12 blur-3xl"></div>
          <div className="absolute bottom-0 left-0 w-full h-1/2 bg-gradient-to-t from-black/40 to-transparent"></div>
        </div>

        <div className="relative bg-white/20 backdrop-blur-xl border border-white/40 shadow-[0_0_30px_rgba(0,0,0,0.3),inset_0_1px_0_rgba(255,255,255,0.4)] rounded-2xl p-8 max-w-sm w-full flex flex-col items-center">
          <div className="w-20 h-20 bg-gradient-to-br from-green-400 to-emerald-600 rounded-full flex items-center justify-center shadow-lg border-4 border-white/30 mb-6 animate-pulse">
            <RotateCw size={40} className="text-white drop-shadow-md animate-spin-slow" />
          </div>
          <h1 className="text-2xl font-bold text-white drop-shadow-md mb-2">Lütfen Ekranı Çevirin</h1>
          <p className="text-blue-50 text-sm font-medium drop-shadow leading-relaxed">
            AeroOne OS deneyimi için cihazınızı yatay konuma getirin.
          </p>
          <div className="mt-6 h-1 w-24 bg-white/30 rounded-full overflow-hidden">
             <div className="h-full bg-white/80 w-1/2 animate-[shimmer_2s_infinite]"></div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div 
      className="w-screen h-screen overflow-hidden relative bg-cover bg-center transition-all duration-1000"
      style={{ backgroundImage: `url(${wallpaper})` }}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerLeave={handlePointerUp}
    >
      {/* Scanline Overlay */}
      <div className="absolute inset-0 pointer-events-none scanline opacity-10 z-0"></div>

      {/* Desktop Icons Area */}
      <div className="absolute top-4 left-4 flex flex-col gap-1 z-0">
        <DesktopIcon id="clicker" label="DiskBirleştir.exe" icon={<HardDrive className="w-full h-full text-white" />} />
        <DesktopIcon id="shop" label="Yazılım Merkezi" icon={<Download className="w-full h-full text-white" />} />
        <DesktopIcon id="messenger" label="Aero Sohbet" icon={<MessageSquare className="w-full h-full text-white" />} />
        <DesktopIcon id="wallpapers" label="RüyaManzaralar" icon={<ImageIcon className="w-full h-full text-white" />} />
      </div>

      {/* Windows Area */}
      {windows.map(win => (
        win.isOpen && !win.isMinimized && (
          <div
            key={win.id}
            className="absolute flex flex-col rounded-t-lg shadow-2xl overflow-hidden aero-glass touch-none"
            style={{
              left: win.x,
              top: win.y,
              width: win.w,
              height: win.h,
              zIndex: win.zIndex,
              opacity: win.id === 'wallpapers' ? 0.95 : 0.98
            }}
            onPointerDown={(e) => {
              // Ensure clicking content brings window to front too
              if (!dragging) bringToFront(win.id);
            }}
          >
            {/* Window Title Bar */}
            <div 
              className="h-8 md:h-9 flex items-center justify-between px-2 cursor-grab active:cursor-grabbing bg-white/40 border-b border-white/50 select-none touch-none"
              onPointerDown={(e) => handlePointerDown(e, win.id)}
            >
              <div className="flex items-center space-x-2 pointer-events-none">
                 <div className="w-3 h-3 md:w-4 md:h-4 rounded-sm bg-gradient-to-br from-blue-400 to-blue-600 shadow-sm border border-white/50" />
                 <span className="text-xs md:text-sm font-bold text-slate-800 drop-shadow-sm truncate max-w-[150px]">{win.title}</span>
              </div>
              <div className="flex items-center space-x-2">
                <button 
                  onPointerDown={(e) => { e.stopPropagation(); toggleWindow(win.id); }} 
                  className="p-1.5 hover:bg-white/50 rounded transition-colors group"
                >
                  <Minimize2 size={14} className="text-slate-600 group-hover:text-black" />
                </button>
                <button 
                  onPointerDown={(e) => { e.stopPropagation(); closeWindow(win.id); }}
                  className="p-1.5 hover:bg-red-500 hover:text-white rounded transition-colors group"
                >
                  <X size={14} className="text-slate-600 group-hover:text-white" />
                </button>
              </div>
            </div>

            {/* Window Content */}
            <div className="flex-1 overflow-hidden bg-white/80 relative">
               {renderWindowContent(win)}
            </div>
          </div>
        )
      ))}

      {/* Taskbar */}
      <div className="absolute bottom-0 w-full h-10 md:h-11 taskbar-bg flex items-center justify-between px-2 z-50 border-t border-white/30">
        <div className="flex items-center h-full">
          {/* Start Button */}
          <button 
             className="mr-2 md:mr-4 rounded-r-xl rounded-l-full overflow-hidden shadow-[0_0_10px_rgba(100,255,100,0.5)] transition-all hover:brightness-110 active:scale-95 group"
             onClick={() => playSound('click')}
          >
             <div className="bg-gradient-to-r from-green-600 via-green-500 to-green-600 px-3 md:px-4 py-1 flex items-center border-2 border-green-400/50 rounded-r-xl rounded-l-full relative">
                <div className="absolute top-0 left-0 w-full h-1/2 bg-white/30 rounded-t-full"></div>
                <Globe className="w-4 h-4 md:w-5 md:h-5 text-white mr-1 drop-shadow-md animate-spin-slow group-hover:animate-spin" />
                <span className="font-bold text-white italic drop-shadow pr-1 text-sm md:text-base">Başlat</span>
             </div>
          </button>
          
          <div className="w-[1px] h-6 bg-white/20 mx-1 md:mx-2"></div>

          {/* Taskbar Items */}
          <div className="flex items-center space-x-1 overflow-x-auto no-scrollbar max-w-[50vw]">
            {renderTaskbarIcon('clicker', <HardDrive size={16} />, 'DiskBirleştir')}
            {renderTaskbarIcon('shop', <Download size={16} />, 'Yazılım')}
            {renderTaskbarIcon('messenger', <MessageSquare size={16} />, 'Sohbet')}
            {renderTaskbarIcon('wallpapers', <ImageIcon size={16} />, 'RüyaManzaralar')}
          </div>
        </div>

        {/* Tray */}
        <div className="flex items-center space-x-2 md:space-x-3 px-2 md:px-3 py-1 bg-black/20 rounded-lg border border-white/10 shadow-inner">
           <Volume2 size={12} className="text-white/80 hidden sm:block" />
           <Wifi size={12} className="text-white/80" />
           <Battery size={12} className="text-white/80" />
           <div className="text-white text-xs font-mono ml-2 border-l border-white/20 pl-2">
             {time.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
           </div>
        </div>
      </div>
    </div>
  );
};

const root = createRoot(document.getElementById("root")!);
root.render(<App />);