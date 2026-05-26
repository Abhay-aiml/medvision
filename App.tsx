
import React, { useState, useRef, useEffect, useCallback } from 'react';
import { 
  Activity, Upload, History, FileText, AlertCircle, CheckCircle2, ChevronRight, Zap, 
  ShieldCheck, Clock, X, Download, Database, Eye, Crosshair, Printer, Link as LinkIcon, 
  Plus, Trash2, Layers, Search, Settings, MoreVertical, LogOut, Ban, User, Palette, 
  Type as TypeIcon, Info, Menu, ChevronLeft, Camera, RefreshCw, Smartphone,
  MessageSquare, Send, Bot, User as UserIcon, Lock, Mail, ArrowRight, PlayCircle
} from 'lucide-react';
import { analyzeMedicalImage, startMedicalChat } from './geminiService';
import { generateDiagnosticPDF, BatchReportItem } from './reportService';
import { AnalysisResult, ScanHistory, UrgencyLevel, MedicalFinding, UserSettings, ThemeType, TextStyleType, ChatMessage } from './types';
import * as db from './dbService';
import { supabase } from './supabaseService';

// --- Auth Component ---

const AuthOverlay: React.FC<{ onDemoLogin: () => void }> = ({ onDemoLogin }) => {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<boolean>(false);

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSuccess(false);

    try {
      if (isLogin) {
        const { error: signInError } = await supabase.auth.signInWithPassword({ email, password });
        if (signInError) {
          if (signInError.message.includes("confirm your email")) {
            throw new Error("Verification Required: Please check your email inbox to confirm your account.");
          }
          if (signInError.message.includes("Invalid login credentials")) {
            throw new Error("Invalid Credentials: The clinical ID or security token provided is unrecognized.");
          }
          throw signInError;
        }
      } else {
        const { data, error: signUpError } = await supabase.auth.signUp({ email, password });
        if (signUpError) throw signUpError;
        
        if (data.user && data.session === null) {
          setSuccess(true);
        }
      }
    } catch (err: any) {
      setError(err.message || "An unexpected authentication failure occurred.");
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="fixed inset-0 z-[500] flex items-center justify-center bg-slate-50 p-6">
        <div className="w-full max-w-md bg-white border border-slate-200 rounded-[32px] shadow-2xl p-12 text-center animate-in zoom-in duration-300">
          <div className="inline-flex p-4 bg-emerald-50 text-emerald-600 rounded-full mb-6">
            <Mail className="w-8 h-8" />
          </div>
          <h2 className="text-2xl font-black text-slate-900 mb-4 tracking-tight">Verification Sent</h2>
          <p className="text-slate-500 text-sm leading-relaxed mb-8">
            A confirmation link has been dispatched to <span className="font-bold text-slate-800">{email}</span>. Please authorize your clinical account.
          </p>
          <div className="space-y-3">
            <button 
              onClick={() => { setSuccess(false); setIsLogin(true); }}
              className="w-full py-4 bg-slate-900 text-white font-bold rounded-xl text-xs uppercase tracking-widest hover:bg-black transition-all"
            >
              Return to Login
            </button>
            <button 
              onClick={onDemoLogin}
              className="w-full py-4 bg-blue-600/10 text-blue-600 font-bold rounded-xl text-xs uppercase tracking-widest hover:bg-blue-600/20 transition-all flex items-center justify-center gap-2"
            >
              <PlayCircle className="w-4 h-4" /> Skip Verification (Demo Mode)
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-[500] flex items-center justify-center bg-slate-50 p-6 overflow-hidden">
      <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-blue-100/50 rounded-full blur-[100px] animate-pulse"></div>
      <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-indigo-100/50 rounded-full blur-[100px] animate-pulse [animation-delay:2s]"></div>
      
      <div className="w-full max-w-md bg-white border border-slate-200 rounded-[32px] shadow-2xl p-8 sm:p-12 relative z-10 animate-in fade-in zoom-in duration-500">
        <div className="text-center mb-10">
          <div className="inline-flex p-4 bg-blue-600 rounded-[22px] shadow-lg shadow-blue-600/30 mb-6">
            <Activity className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-3xl font-black text-slate-900 tracking-tighter uppercase italic">MedVision <span className="text-blue-600">AI</span></h1>
          <p className="text-slate-500 text-[10px] font-black uppercase tracking-[0.3em] mt-2 text-center">Clinical Diagnostic Portal</p>
        </div>

        <form onSubmit={handleAuth} className="space-y-5">
          <div className="space-y-1.5">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Clinical ID</label>
            <div className="relative">
              <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input 
                type="email" 
                required
                value={email}
                onChange={e => setEmail(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-11 py-3.5 text-sm focus:border-blue-500 focus:ring-4 focus:ring-blue-500/5 outline-none transition-all placeholder:text-slate-300 font-medium"
                placeholder="clinician@hospital.org"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Security Token</label>
            <div className="relative">
              <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input 
                type="password" 
                required
                minLength={6}
                value={password}
                onChange={e => setPassword(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-11 py-3.5 text-sm focus:border-blue-500 focus:ring-4 focus:ring-blue-500/5 outline-none transition-all placeholder:text-slate-300 font-medium"
                placeholder="Min. 6 characters"
              />
            </div>
          </div>

          {error && (
            <div className="p-4 bg-rose-50 border border-rose-100 rounded-xl text-rose-600 text-[11px] font-bold flex items-start gap-3 animate-in slide-in-from-top-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" /> 
              <span>{error}</span>
            </div>
          )}

          <div className="pt-2 space-y-3">
            <button 
              type="submit" 
              disabled={loading}
              className="w-full py-4 bg-blue-600 text-white font-black rounded-xl hover:bg-blue-700 shadow-xl shadow-blue-600/20 transition-all active:scale-95 disabled:opacity-50 text-[11px] uppercase tracking-[0.2em] flex items-center justify-center gap-2"
            >
              {loading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <>{isLogin ? "Initialize Session" : "Register Credentials"} <ArrowRight className="w-4 h-4" /></>}
            </button>

            <button 
              type="button"
              onClick={onDemoLogin}
              className="w-full py-4 bg-slate-900 text-white font-black rounded-xl hover:bg-black transition-all text-[11px] uppercase tracking-[0.2em] flex items-center justify-center gap-2 shadow-xl shadow-slate-900/10"
            >
              <PlayCircle className="w-4 h-4" /> Quick Demo Access
            </button>
          </div>
        </form>

        <div className="mt-8 text-center border-t border-slate-100 pt-6">
          <button 
            onClick={() => { setIsLogin(!isLogin); setError(null); }}
            className="text-[10px] font-black text-slate-400 hover:text-blue-600 transition-colors uppercase tracking-[0.2em]"
          >
            {isLogin ? "No clinical account? Request access" : "Already registered? Login"}
          </button>
        </div>
      </div>
      
      <div className="fixed bottom-8 left-0 right-0 text-center px-6">
        <p className="text-[9px] font-black text-slate-300 uppercase tracking-[0.4em]">HIPAA SECURE • ENCRYPTED PIPELINE • AI GOVERNANCE ACTIVE</p>
      </div>
    </div>
  );
};

// --- Chat Component ---

const MedicalChatBot: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  activeReport?: AnalysisResult;
}> = ({ isOpen, onClose, activeReport }) => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isTyping]);

  const handleSend = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!input.trim() || isTyping) return;

    const userMsg: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      text: input,
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setIsTyping(true);

    try {
      const chatHistory = messages.map(m => ({
        role: m.role,
        parts: [{ text: m.text }]
      }));
      chatHistory.push({ role: 'user', parts: [{ text: input }] });

      const stream = await startMedicalChat(chatHistory, activeReport);
      
      let fullText = '';
      const modelMsgId = (Date.now() + 1).toString();
      
      setMessages(prev => [...prev, {
        id: modelMsgId,
        role: 'model',
        text: '',
        timestamp: new Date()
      }]);

      for await (const chunk of stream) {
        fullText += chunk.text;
        setMessages(prev => prev.map(m => m.id === modelMsgId ? { ...m, text: fullText } : m));
      }
    } catch (err) {
      setMessages(prev => [...prev, {
        id: Date.now().toString(),
        role: 'model',
        text: "I apologize, but I am experiencing a connectivity issue with the clinical neural network. Please try again shortly.",
        timestamp: new Date()
      }]);
    } finally {
      setIsTyping(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed bottom-6 right-6 z-[200] w-full max-w-[400px] h-[600px] bg-white border border-slate-200 rounded-[32px] shadow-2xl flex flex-col overflow-hidden animate-in slide-in-from-bottom-8 duration-300">
      <div className="p-5 border-b border-slate-100 bg-blue-600 text-white flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-white/10 rounded-xl">
            <Bot className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold tracking-tight">Clinical Assistant</h3>
            <div className="flex items-center gap-1.5">
              <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></div>
              <span className="text-[10px] font-bold uppercase tracking-widest text-blue-100">
                {activeReport ? 'Analyzing Active Report' : 'Medical Knowledge Mode'}
              </span>
            </div>
          </div>
        </div>
        <button onClick={onClose} className="p-2 hover:bg-white/10 rounded-full transition-colors">
          <X className="w-5 h-5" />
        </button>
      </div>

      <div ref={scrollRef} className="flex-1 overflow-y-auto p-6 space-y-6 bg-slate-50/50 custom-scrollbar">
        {messages.length === 0 && (
          <div className="h-full flex flex-col items-center justify-center text-center p-8 space-y-4">
            <div className="p-4 bg-blue-50 text-blue-600 rounded-full">
              <MessageSquare className="w-8 h-8" />
            </div>
            <div>
              <p className="text-sm font-bold text-slate-800">How can I assist your diagnosis today?</p>
              <p className="text-xs text-slate-500 mt-2 leading-relaxed">
                I can interpret the active report, explain anatomical findings, or provide general medical clarifications.
              </p>
            </div>
            {activeReport && (
              <button 
                onClick={() => setInput(`Can you explain the findings in this ${activeReport.scanType} scan?`)}
                className="text-[10px] font-bold text-blue-600 border border-blue-200 bg-white px-3 py-1.5 rounded-lg hover:bg-blue-50 transition-all"
              >
                "Explain the active scan findings"
              </button>
            )}
          </div>
        )}
        {messages.map((m) => (
          <div key={m.id} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`flex gap-3 max-w-[85%] ${m.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}>
              <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${m.role === 'user' ? 'bg-slate-200 text-slate-600' : 'bg-blue-600 text-white shadow-lg shadow-blue-600/20'}`}>
                {m.role === 'user' ? <UserIcon className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
              </div>
              <div className={`p-4 rounded-2xl text-xs leading-relaxed font-medium ${
                m.role === 'user' 
                ? 'bg-white border border-slate-200 text-slate-800 rounded-tr-none shadow-sm' 
                : 'bg-white border border-blue-100 text-slate-700 rounded-tl-none shadow-sm border-l-4 border-l-blue-600'
              }`}>
                {m.text}
              </div>
            </div>
          </div>
        ))}
        {isTyping && (
          <div className="flex justify-start">
            <div className="flex gap-3 items-center bg-white border border-slate-100 p-3 rounded-2xl shadow-sm">
              <div className="flex gap-1">
                <div className="w-1.5 h-1.5 bg-blue-600 rounded-full animate-bounce"></div>
                <div className="w-1.5 h-1.5 bg-blue-600 rounded-full animate-bounce [animation-delay:0.2s]"></div>
                <div className="w-1.5 h-1.5 bg-blue-600 rounded-full animate-bounce [animation-delay:0.4s]"></div>
              </div>
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Assistant Thinking...</span>
            </div>
          </div>
        )}
      </div>

      <form onSubmit={handleSend} className="p-4 border-t border-slate-100 bg-white flex gap-2">
        <input 
          type="text" 
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about findings, anatomy, or pathology..."
          className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-xs font-medium outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-500 transition-all"
        />
        <button 
          disabled={!input.trim() || isTyping}
          className="p-2.5 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-all disabled:opacity-50 active:scale-95 shadow-lg shadow-blue-600/20"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
};

// --- App Sub-components ---

const CameraModal: React.FC<{
  onCapture: (base64: string) => void;
  onClose: () => void;
}> = ({ onCapture, onClose }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [facingMode, setFacingMode] = useState<'user' | 'environment'>('environment');

  const startCamera = async (mode: 'user' | 'environment') => {
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
    }

    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({ 
        video: { 
          facingMode: mode,
          width: { ideal: 1920 },
          height: { ideal: 1080 }
        } 
      });
      setStream(mediaStream);
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
      }
      setError(null);
    } catch (err) {
      setError("Camera access denied or unavailable.");
    }
  };

  useEffect(() => {
    startCamera(facingMode);
    return () => {
      stream?.getTracks().forEach(track => track.stop());
    };
  }, [facingMode]);

  const toggleCamera = () => {
    setFacingMode(prev => prev === 'user' ? 'environment' : 'user');
  };

  const capture = () => {
    if (videoRef.current) {
      const canvas = document.createElement('canvas');
      canvas.width = videoRef.current.videoWidth;
      canvas.height = videoRef.current.videoHeight;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        if (facingMode === 'user') {
          ctx.translate(canvas.width, 0);
          ctx.scale(-1, 1);
        }
        ctx.drawImage(videoRef.current, 0, 0);
        const data = canvas.toDataURL('image/jpeg', 0.95);
        onCapture(data);
      }
    }
  };

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center bg-slate-900/90 backdrop-blur-md p-4 sm:p-6">
      <div className="w-full max-w-2xl bg-white rounded-2xl overflow-hidden shadow-2xl flex flex-col max-h-[90vh]">
        <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-50 rounded-lg text-blue-600">
              <Camera className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-slate-800 tracking-tight">Clinical Scan Capture</h3>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-full transition-colors text-slate-400">
            <X className="w-5 h-5" />
          </button>
        </div>
        
        <div className="flex-1 bg-black relative flex items-center justify-center overflow-hidden">
          {error ? (
            <div className="p-10 text-center text-white">
              <AlertCircle className="w-12 h-12 text-rose-500 mx-auto mb-4" />
              <p className="font-semibold">{error}</p>
              <button onClick={() => startCamera(facingMode)} className="mt-6 px-6 py-2 bg-blue-600 rounded-xl font-bold">Retry Initialization</button>
            </div>
          ) : (
            <video ref={videoRef} autoPlay playsInline className={`max-w-full max-h-full ${facingMode === 'user' ? 'scale-x-[-1]' : ''}`} />
          )}

          <div className="absolute inset-0 border-[30px] sm:border-[60px] border-black/30 pointer-events-none">
             <div className="w-full h-full border-2 border-dashed border-white/40 rounded-lg"></div>
          </div>
          
          <div className="absolute bottom-6 left-0 right-0 flex justify-center items-center gap-8">
            <button onClick={toggleCamera} className="p-3 bg-white/20 backdrop-blur-xl rounded-full text-white border border-white/30 hover:bg-white/30 transition-all active:scale-90" title="Switch Camera">
              <RefreshCw className="w-6 h-6" />
            </button>
            <button onClick={capture} disabled={!!error} className="w-16 h-16 rounded-full border-4 border-white flex items-center justify-center bg-blue-600 shadow-xl hover:scale-105 active:scale-95 transition-all disabled:opacity-50 ring-4 ring-blue-600/20">
              <div className="w-10 h-10 rounded-full bg-white/10 border-2 border-white/20"></div>
            </button>
            <div className="w-12" />
          </div>
        </div>
        
        <div className="p-4 bg-slate-50 text-center shrink-0 border-t border-slate-100">
          <p className="text-[11px] text-slate-500 font-bold uppercase tracking-wider">Ensure uniform lighting for high-confidence diagnostics</p>
        </div>
      </div>
    </div>
  );
};

const DiagnosticOverlay: React.FC<{ findings: MedicalFinding[] }> = ({ findings }) => {
  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden rounded-xl">
      {findings.map((finding, idx) => {
        if (!finding.boundingBox) return null;
        const [ymin, xmin, ymax, xmax] = finding.boundingBox;
        const top = ymin / 10;
        const left = xmin / 10;
        const width = (xmax - xmin) / 10;
        const height = (ymax - ymin) / 10;

        const colors = {
          'Severe': 'border-rose-500 bg-rose-500/5 shadow-[0_0_15px_rgba(244,63,94,0.3)]',
          'Moderate': 'border-amber-500 bg-amber-500/5 shadow-[0_0_15px_rgba(245,158,11,0.3)]',
          'Mild': 'border-blue-500 bg-blue-500/5 shadow-[0_0_15px_rgba(59,130,246,0.3)]',
          'Normal': 'border-emerald-500 bg-emerald-500/5 shadow-[0_0_15px_rgba(16,185,129,0.3)]',
        };

        return (
          <div key={idx} className={`absolute border-2 rounded transition-all duration-1000 ${colors[finding.severity] || colors['Normal']}`} style={{ top: `${top}%`, left: `${left}%`, width: `${width}%`, height: `${height}%` }}>
            <div className="absolute -top-6 left-0 whitespace-nowrap bg-white text-[10px] font-bold px-2 py-0.5 rounded shadow-sm border border-slate-200 text-slate-700 flex items-center gap-1.5">
              <span className={`w-1.5 h-1.5 rounded-full ${finding.severity === 'Severe' ? 'bg-rose-500' : 'bg-emerald-500'}`}></span>
              {finding.area}
            </div>
          </div>
        );
      })}
    </div>
  );
};

const SettingsPanel: React.FC<{
  settings: UserSettings;
  onUpdate: (s: Partial<UserSettings>) => void;
  onClose: () => void;
  onLogout: () => void;
}> = ({ settings, onUpdate, onClose, onLogout }) => {
  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 sm:p-6">
      <div className="w-full max-w-lg bg-white border border-slate-200 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh] animate-in fade-in zoom-in duration-200">
        <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-50 rounded-lg">
              <User className="w-5 h-5 text-blue-600" />
            </div>
            <h2 className="text-lg font-bold text-slate-800 tracking-tight">System Settings</h2>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-full transition-colors text-slate-400">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 sm:p-8 space-y-8 custom-scrollbar">
          <section className="space-y-4">
            <h3 className="text-[11px] font-bold text-slate-400 uppercase tracking-widest flex items-center gap-2">
              <User className="w-3.5 h-3.5" /> Clinician Profile
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-600 ml-0.5">Full Name</label>
                <input type="text" value={settings.userName} onChange={(e) => onUpdate({ userName: e.target.value })} className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-800 focus:ring-2 focus:ring-blue-100 focus:border-blue-500 outline-none transition-all" />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-600 ml-0.5">Clinical Title</label>
                <input type="text" value={settings.userRole} onChange={(e) => onUpdate({ userRole: e.target.value })} className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-800 focus:ring-2 focus:ring-blue-100 focus:border-blue-500 outline-none transition-all" />
              </div>
            </div>
          </section>

          <section className="space-y-4">
            <h3 className="text-[11px] font-bold text-slate-400 uppercase tracking-widest flex items-center gap-2">
              <Info className="w-3.5 h-3.5" /> Diagnostic Parameters
            </h3>
            <label className="flex items-center justify-between p-4 bg-slate-50 border border-slate-200 rounded-xl cursor-pointer hover:border-blue-400 transition-all">
              <div className="space-y-0.5">
                <p className="text-sm font-bold text-slate-800">Enhanced Clinical Depth</p>
                <p className="text-[11px] text-slate-500 font-medium">Synthesize deeper pathological insights from imagery</p>
              </div>
              <input type="checkbox" checked={settings.enhancedDetail} onChange={(e) => onUpdate({ enhancedDetail: e.target.checked })} className="w-5 h-5 accent-blue-600 cursor-pointer" />
            </label>
          </section>

          <div className="pt-6 border-t border-slate-100">
            <button 
              onClick={onLogout}
              className="w-full py-3.5 bg-rose-50 text-rose-600 border border-rose-100 rounded-xl font-bold text-xs uppercase tracking-widest hover:bg-rose-100 transition-all flex items-center justify-center gap-2"
            >
              <LogOut className="w-4 h-4" /> Terminate Session
            </button>
          </div>
        </div>

        <div className="p-6 border-t border-slate-100 bg-slate-50/50">
          <button onClick={onClose} className="w-full py-3.5 bg-blue-600 text-white font-bold rounded-xl hover:bg-blue-700 transition-all shadow-lg shadow-blue-600/10 text-sm">Update Profile</button>
        </div>
      </div>
    </div>
  );
};

const Sidebar: React.FC<{
  batch: BatchItem[];
  history: ScanHistory[];
  settings: UserSettings;
  onSelectItem: (id: string) => void;
  onClearHistory: () => void;
  onClearQueue: () => void;
  activeId: string | null;
  onDeleteHistory: (id: string) => void;
  isBatchAnalyzing: boolean;
  onOpenSettings: () => void;
  onClose?: () => void;
  userEmail?: string;
}> = ({ batch, history, settings, onSelectItem, onClearHistory, onClearQueue, activeId, onDeleteHistory, isBatchAnalyzing, onOpenSettings, onClose, userEmail }) => (
  <div className="w-full bg-white flex flex-col h-full overflow-hidden border-r border-slate-200">
    <div className="p-6 border-b border-slate-100 bg-slate-50/30">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-2.5">
          <div className="p-2 bg-blue-600 rounded-lg shadow-md">
            <Activity className="w-4 h-4 text-white" />
          </div>
          <h1 className="text-lg font-bold tracking-tight text-slate-900">MedVision <span className="text-blue-600 font-medium">AI</span></h1>
        </div>
        {onClose && (
          <button onClick={onClose} className="lg:hidden p-2 text-slate-400 hover:text-slate-600">
            <X className="w-5 h-5" />
          </button>
        )}
      </div>
      
      <div className="relative group">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 group-focus-within:text-blue-500 transition-colors" />
        <input 
          type="text" 
          placeholder="Search clinical records..." 
          className="w-full bg-white border border-slate-200 rounded-xl py-2.5 pl-10 pr-4 text-xs font-medium text-slate-600 focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-500 transition-all"
        />
      </div>
    </div>

    <div className="flex-1 overflow-y-auto px-4 py-6 space-y-8 custom-scrollbar">
      {batch.length > 0 && (
        <section className="animate-in slide-in-from-left duration-200">
          <div className="flex items-center justify-between mb-4 px-2">
            <h3 className="text-[11px] font-bold text-slate-400 uppercase tracking-widest flex items-center gap-2">
              <Layers className="w-3.5 h-3.5" /> Queue
            </h3>
            <div className="flex items-center gap-2">
               <button onClick={onClearQueue} className={`text-[10px] font-bold transition-colors flex items-center gap-1 ${isBatchAnalyzing ? 'text-rose-500' : 'text-slate-400 hover:text-rose-500'}`}>{isBatchAnalyzing ? <><Ban className="w-3 h-3" /> Stop</> : 'Clear'}</button>
              <span className="text-[10px] bg-blue-50 text-blue-600 px-2 py-0.5 rounded-md font-bold">{batch.length}</span>
            </div>
          </div>
          <div className="space-y-2">
            {batch.map(item => (
              <div key={item.id} onClick={() => { onSelectItem(item.id); if(onClose) onClose(); }} className={`group p-3 rounded-xl border transition-all cursor-pointer ${activeId === item.id ? 'bg-blue-50 border-blue-200 shadow-sm' : 'bg-white border-transparent hover:bg-slate-50'}`}>
                <div className="flex gap-3">
                  <div className="w-10 h-10 rounded-lg overflow-hidden bg-slate-100 relative shrink-0 border border-slate-100">
                    <img src={item.url} className="w-full h-full object-cover" />
                    {item.isProcessing && <div className="absolute inset-0 bg-white/80 flex items-center justify-center"><Clock className="w-3.5 h-3.5 text-blue-600 animate-spin" /></div>}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className={`text-xs font-bold truncate ${activeId === item.id ? 'text-blue-900' : 'text-slate-800'}`}>{item.result?.primaryDiagnosis || (item.isProcessing ? 'Analyzing...' : 'Pending')}</p>
                    <p className="text-[10px] text-slate-500 font-medium truncate">{item.fileName}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      <section>
        <div className="flex items-center justify-between mb-4 px-2">
          <h3 className="text-[11px] font-bold text-slate-400 uppercase tracking-widest flex items-center gap-2">
            <History className="w-3.5 h-3.5" /> Clinical Vault
          </h3>
          <button onClick={onClearHistory} className="text-[10px] font-bold text-slate-400 hover:text-rose-500 transition-colors">Clear All</button>
        </div>
        <div className="space-y-2">
          {history.length === 0 ? (
            <div className="px-2 py-12 text-center border-2 border-dashed border-slate-100 rounded-2xl">
              <Database className="w-8 h-8 text-slate-200 mx-auto mb-3" />
              <p className="text-[11px] font-semibold text-slate-400 leading-relaxed">Vault currently empty</p>
            </div>
          ) : (
            history.map(item => (
              <div key={item.id} onClick={() => { onSelectItem(item.id); if(onClose) onClose(); }} className={`group relative p-3 rounded-xl border transition-all cursor-pointer ${activeId === item.id ? 'bg-blue-50 border-blue-200' : 'bg-white border-transparent hover:bg-slate-50'}`}>
                <div className="flex gap-3">
                  <div className="w-10 h-10 rounded-lg overflow-hidden bg-slate-100 shrink-0 border border-slate-100">
                    <img src={item.imageUrl} className="w-full h-full object-cover" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between">
                      <p className={`text-xs font-bold truncate ${activeId === item.id ? 'text-blue-900' : 'text-slate-800'}`}>{item.result.primaryDiagnosis}</p>
                      <span className={`w-1.5 h-1.5 rounded-full ${item.result.urgency === 'CRITICAL' ? 'bg-rose-50 shadow-[0_0_8px_rgba(244,63,94,0.5)]' : 'bg-slate-300'}`}></span>
                    </div>
                    <p className="text-[10px] text-slate-500 font-medium">{new Date(item.result.timestamp).toLocaleDateString()}</p>
                  </div>
                </div>
                <button onClick={(e) => { e.stopPropagation(); onDeleteHistory(item.id); }} className="absolute -right-1 -top-1 p-1 bg-white text-slate-400 rounded-full opacity-0 group-hover:opacity-100 transition-opacity hover:bg-rose-50 hover:text-rose-600 border border-slate-200 shadow-sm"><X className="w-3 h-3" /></button>
              </div>
            ))
          )}
        </div>
      </section>
    </div>

    <div className="p-5 border-t border-slate-100 bg-slate-50/30 flex items-center justify-between">
      <button onClick={onOpenSettings} className="flex items-center gap-3 group text-left max-w-[80%]">
        <div className="w-10 h-10 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-slate-400 group-hover:text-blue-600 group-hover:border-blue-200 transition-all shadow-sm shrink-0">
          <User className="w-5 h-5" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-xs font-bold text-slate-800 truncate">{settings.userName}</p>
          <p className="text-[9px] text-slate-400 font-bold truncate uppercase tracking-tighter">{userEmail || settings.userRole}</p>
        </div>
      </button>
      <button onClick={onOpenSettings} className="p-2.5 hover:bg-white border border-transparent hover:border-slate-200 rounded-lg text-slate-400 hover:text-slate-600 transition-all">
        <Settings className="w-4 h-4" />
      </button>
    </div>
  </div>
);

interface BatchItem {
  id: string;
  url: string;
  fileName: string;
  result: AnalysisResult | null;
  isProcessing: boolean;
  error?: string;
}

const App: React.FC = () => {
  const [session, setSession] = useState<any>(null);
  const [isDemoMode, setIsDemoMode] = useState(false);
  const [batch, setBatch] = useState<BatchItem[]>([]);
  const [history, setHistory] = useState<ScanHistory[]>([]);
  const [isBatchAnalyzing, setIsBatchAnalyzing] = useState(false);
  const [focusedId, setFocusedId] = useState<string | null>(null);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [showDetailedInfo, setShowDetailedInfo] = useState(false);
  const [isSidebarVisible, setIsSidebarVisible] = useState(window.innerWidth >= 1024);
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const [isChatOpen, setIsChatOpen] = useState(false);
  
  const [settings, setSettings] = useState<UserSettings>(() => {
    const saved = localStorage.getItem('medvision_settings');
    return saved ? JSON.parse(saved) : {
      userName: 'Dr. Clinician',
      userRole: 'Staff Radiologist',
      theme: 'hospital-light',
      textStyle: 'standard',
      enhancedDetail: true
    };
  });

  const fileInputRef = useRef<HTMLInputElement>(null);
  const stopSignalRef = useRef<boolean>(false);

  useEffect(() => {
    localStorage.setItem('medvision_settings', JSON.stringify(settings));
  }, [settings]);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) setSession(session);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session) {
        setSession(session);
        setIsDemoMode(false);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    const loadData = async () => {
      try {
        const savedScans = await db.getAllScans();
        setHistory(savedScans);
      } catch (err) {
        console.error("Failed to load clinical vault", err);
      }
    };
    if (session || isDemoMode) loadData();
    
    const handleResize = () => {
      if (window.innerWidth < 1024) setIsSidebarVisible(false);
      else setIsSidebarVisible(true);
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [session, isDemoMode]);

  const handleDemoLogin = () => {
    setIsDemoMode(true);
    setSession({ 
      user: { 
        id: 'DEMO_USER', 
        email: 'guest@medvision.demo' 
      } 
    });
  };

  const addImageToBatch = (url: string, fileName: string = 'scan_upload.img') => {
    const newItem = {
      id: Math.random().toString(36).substring(7),
      url,
      fileName,
      result: null,
      isProcessing: false
    };
    setBatch(prev => [...prev, newItem]);
    setFocusedId(newItem.id);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const filesArray = Array.from(e.target.files || []);
    filesArray.forEach((file: File) => {
      const reader = new FileReader();
      reader.onloadend = () => addImageToBatch(reader.result as string, file.name);
      reader.readAsDataURL(file);
    });
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleCameraCapture = (base64: string) => {
    addImageToBatch(base64, `Camera_Scan_${new Date().getTime()}.jpg`);
    setIsCameraOpen(false);
  };

  const analyzeBatch = async () => {
    if (isBatchAnalyzing) return;
    setIsBatchAnalyzing(true);
    stopSignalRef.current = false;
    
    const itemsToProcess = batch.filter(item => !item.result && !item.isProcessing);
    
    for (const item of itemsToProcess) {
      if (stopSignalRef.current) break;

      setBatch(prev => prev.map(i => i.id === item.id ? { ...i, isProcessing: true } : i));
      try {
        const base64Data = item.url.split(',')[1];
        const mimeType = item.url.split(';')[0].split(':')[1] || 'image/jpeg';
        const analysisResponse = await analyzeMedicalImage(base64Data, mimeType, settings.enhancedDetail);
        
        if (stopSignalRef.current) break;

        if (!analysisResponse.isMedicalScan) {
           setBatch(prev => prev.map(i => i.id === item.id ? { ...i, error: "Clinical verification failure: Image provided is not recognized as a valid medical scan.", isProcessing: false } : i));
           continue;
        }

        const histItem: ScanHistory = {
          id: item.id,
          imageUrl: item.url,
          result: analysisResponse as AnalysisResult,
          fileName: item.fileName
        };
        
        await db.saveScan(histItem);
        setBatch(prev => prev.map(i => i.id === item.id ? { ...i, result: analysisResponse as AnalysisResult, isProcessing: false } : i));
        setHistory(prev => [histItem, ...prev]);
      } catch (err: any) {
        if (stopSignalRef.current) break;
        setBatch(prev => prev.map(i => i.id === item.id ? { ...i, error: "Critical engine failure. Check network integrity and biometric data.", isProcessing: false } : i));
      }
    }
    setIsBatchAnalyzing(false);
  };

  const clearHistory = async () => {
    if (confirm("Permanently purge archival records and clear clinical vault?")) {
      await db.clearAllScans();
      setHistory([]);
    }
  };

  const deleteHistoryItem = async (id: string) => {
    await db.deleteScan(id);
    setHistory(prev => prev.filter(i => i.id !== id));
    if (focusedId === id) setFocusedId(null);
  };

  const removeItem = useCallback((id: string) => {
    setBatch(prev => prev.filter(i => i.id !== id));
    if (focusedId === id) setFocusedId(null);
  }, [focusedId]);

  const clearQueue = () => {
    if (isBatchAnalyzing) {
      if (confirm("Abort active analysis stream and clear diagnostic queue?")) {
        stopSignalRef.current = true;
        setBatch([]);
        setFocusedId(null);
      }
    } else {
      setBatch([]);
      setFocusedId(null);
    }
  };

  const downloadReport = () => {
    const analyzed = batch.filter(item => item.result) as any[];
    if (analyzed.length > 0) {
      generateDiagnosticPDF(analyzed.map(i => ({ result: i.result, imageUrl: i.url })));
    } else if (historyItem) {
      generateDiagnosticPDF([{ result: historyItem.result, imageUrl: historyItem.imageUrl }]);
    }
  };

  const handleLogout = async () => {
    if (!isDemoMode) await supabase.auth.signOut();
    setSession(null);
    setIsDemoMode(false);
    setHistory([]);
    setBatch([]);
    setFocusedId(null);
  };

  const updateSettings = (partial: Partial<UserSettings>) => {
    setSettings(prev => ({ ...prev, ...partial }));
  };

  if (!session) {
    return <AuthOverlay onDemoLogin={handleDemoLogin} />;
  }

  const batchItem = batch.find(i => i.id === focusedId);
  const historyItem = history.find(i => i.id === focusedId);
  const activeItem = batchItem || historyItem;

  const getThemeClasses = () => {
    switch (settings.theme) {
      case 'clinical-dark': return 'bg-slate-900 text-slate-100 selection:bg-blue-500/30';
      case 'neon-pulse': return 'bg-black text-emerald-400 selection:bg-emerald-500/30';
      default: return 'bg-slate-50 text-slate-900 selection:bg-blue-100';
    }
  };

  const getTextStyleClasses = () => {
    switch (settings.textStyle) {
      case 'compact': return 'text-xs';
      case 'accessible': return 'text-base leading-relaxed tracking-wide font-medium';
      default: return 'text-sm font-medium';
    }
  };

  return (
    <div className={`min-h-screen flex transition-all duration-300 ${getThemeClasses()} ${getTextStyleClasses()}`}>
      {isSettingsOpen && (
        <SettingsPanel 
          settings={settings} 
          onUpdate={updateSettings} 
          onClose={() => setIsSettingsOpen(false)} 
          onLogout={handleLogout}
        />
      )}

      {isCameraOpen && (
        <CameraModal onCapture={handleCameraCapture} onClose={() => setIsCameraOpen(false)} />
      )}

      <MedicalChatBot 
        isOpen={isChatOpen} 
        onClose={() => setIsChatOpen(false)} 
        activeReport={activeItem?.result}
      />

      {!isChatOpen && (
        <button 
          onClick={() => setIsChatOpen(true)}
          className="fixed bottom-6 right-6 z-[100] p-4 bg-blue-600 text-white rounded-full shadow-2xl shadow-blue-600/40 hover:scale-110 active:scale-95 transition-all flex items-center justify-center border-4 border-white"
        >
          <MessageSquare className="w-6 h-6" />
          {activeItem?.result && (
            <div className="absolute -top-1 -right-1 w-4 h-4 bg-emerald-500 border-2 border-white rounded-full animate-pulse"></div>
          )}
        </button>
      )}

      {isSidebarVisible && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 lg:hidden animate-in fade-in duration-300" onClick={() => setIsSidebarVisible(false)}/>
      )}

      <div className={`fixed lg:static inset-y-0 left-0 z-50 transition-all duration-500 overflow-hidden shadow-2xl lg:shadow-none bg-white ${isSidebarVisible ? 'w-80 translate-x-0' : 'w-0 -translate-x-full lg:translate-x-0'}`}>
        <Sidebar 
          batch={batch} 
          history={history} 
          settings={settings}
          onSelectItem={setFocusedId} 
          onClearHistory={clearHistory}
          onClearQueue={clearQueue}
          activeId={focusedId}
          onDeleteHistory={deleteHistoryItem}
          isBatchAnalyzing={isBatchAnalyzing}
          onOpenSettings={() => setIsSettingsOpen(true)}
          onClose={() => setIsSidebarVisible(false)}
          userEmail={session.user.email}
        />
      </div>

      <div className="flex-1 flex flex-col min-w-0 max-h-screen">
        <header className="h-16 border-b border-slate-200 bg-white/90 backdrop-blur-md flex items-center justify-between px-4 sm:px-8 shrink-0 z-40 professional-shadow">
          <div className="flex items-center gap-2 sm:gap-5">
            <button onClick={() => setIsSidebarVisible(!isSidebarVisible)} className="p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-500 hover:text-blue-600 hover:border-blue-200 transition-all shadow-sm">
              {isSidebarVisible ? <ChevronLeft className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
            <div className="flex items-center gap-2">
              <button onClick={() => fileInputRef.current?.click()} className="flex items-center gap-2 px-3 sm:px-4 py-2 bg-blue-600 text-white rounded-xl text-xs font-bold hover:bg-blue-700 transition-all shadow-md shadow-blue-600/10 active:scale-95 shrink-0">
                <Upload className="w-3.5 h-3.5" /> <span className="hidden sm:inline">Gallery</span>
              </button>
              <button onClick={() => setIsCameraOpen(true)} className="flex items-center gap-2 px-3 sm:px-4 py-2 bg-white text-slate-600 border border-slate-200 rounded-xl text-xs font-bold hover:bg-slate-50 transition-all shadow-sm active:scale-95 shrink-0">
                <Camera className="w-3.5 h-3.5" /> <span className="hidden sm:inline">Camera</span>
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-4">
            <div className="hidden md:flex flex-col items-end pr-4 border-r border-slate-100">
              <span className={`text-[9px] font-black uppercase tracking-widest ${isBatchAnalyzing ? 'text-blue-500' : 'text-emerald-500'}`}>
                {isBatchAnalyzing ? 'Analysis Pipeline' : 'Engine Ready'}
              </span>
              <span className="text-xs text-slate-400 font-bold max-w-[150px] truncate">{session.user.email}</span>
            </div>
            {activeItem && (
               <button onClick={() => setFocusedId(null)} className="flex items-center gap-2 px-3 py-1.5 bg-slate-50 border border-slate-200 text-slate-500 rounded-lg text-xs font-bold hover:bg-rose-50 hover:text-rose-600 hover:border-rose-200 transition-all">
                <LogOut className="w-3.5 h-3.5" /> <span className="hidden xs:inline">Exit</span>
              </button>
            )}
            <button onClick={downloadReport} disabled={!activeItem?.result} className="p-2.5 bg-slate-50 border border-slate-200 text-slate-500 rounded-xl hover:text-blue-600 hover:border-blue-200 transition-all disabled:opacity-30 shadow-sm" title="Print Clinical Report">
              <Printer className="w-4 h-4" />
            </button>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto overflow-x-hidden relative scroll-smooth custom-scrollbar">
          <div className="p-4 sm:p-10">
            {activeItem ? (
              <div className="max-w-6xl mx-auto space-y-8 sm:space-y-10 animate-in fade-in duration-500">
                {batchItem?.error ? (
                  <div className="p-8 sm:p-16 bg-white border border-rose-100 rounded-3xl flex flex-col items-center text-center shadow-xl">
                    <AlertCircle className="w-16 h-16 text-rose-500 mb-6" />
                    <h3 className="text-xl font-bold text-slate-800 mb-2">Diagnostic Exception</h3>
                    <p className="text-slate-500 text-sm max-w-md leading-relaxed mb-8">{batchItem.error}</p>
                    <button onClick={() => removeItem(activeItem.id)} className="px-10 py-4 bg-rose-600 text-white font-bold rounded-xl text-xs uppercase tracking-wider hover:bg-rose-700 shadow-lg shadow-rose-600/10 transition-all active:scale-95">Clear Record</button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 sm:gap-10">
                    <div className="xl:col-span-7 space-y-6 sm:space-y-8">
                      <div className="relative group rounded-2xl overflow-hidden border border-slate-200 bg-white professional-shadow">
                        <div className="scanner-line"></div>
                        <img src={batchItem?.url || historyItem?.imageUrl} className={`w-full h-auto object-contain min-h-[400px] sm:min-h-[500px] transition-all duration-700 ${batchItem?.isProcessing ? 'brightness-75 blur-[2px]' : ''}`} />
                        {activeItem.result && <DiagnosticOverlay findings={activeItem.result.findings} />}
                        <div className="absolute top-4 sm:top-6 left-4 sm:left-6 flex gap-2">
                          <span className="px-3 py-1.5 bg-white/95 backdrop-blur-md border border-slate-200 rounded-lg text-[10px] font-bold text-blue-600 uppercase tracking-widest shadow-sm">{activeItem.result?.scanType || 'Clinical Stream'}</span>
                        </div>
                        {batchItem?.isProcessing && (
                          <div className="absolute inset-0 flex flex-col items-center justify-center gap-6 bg-white/40 backdrop-blur-md">
                            <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
                            <div className="text-center">
                              <h4 className="text-slate-800 font-bold text-sm tracking-tight">Deconstructing Voxel Layer...</h4>
                              <p className="text-slate-500 text-[10px] font-black mt-1 uppercase tracking-widest animate-pulse">Neural engine operational</p>
                            </div>
                          </div>
                        )}
                      </div>

                      <div className="p-6 sm:p-10 bg-white border border-slate-200 rounded-3xl shadow-sm">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
                          <h4 className="text-[11px] font-bold text-slate-400 uppercase tracking-widest flex items-center gap-2"><FileText className="w-4 h-4" /> Clinical Synthesis</h4>
                          {activeItem.result && (
                            <button onClick={() => setShowDetailedInfo(!showDetailedInfo)} className={`flex items-center justify-center gap-2 px-4 py-2 rounded-xl text-[10px] font-bold transition-all shadow-sm ${showDetailedInfo ? 'bg-blue-600 text-white shadow-blue-600/20' : 'bg-slate-50 text-slate-500 hover:text-slate-800 border border-slate-100'}`}>
                              <Info className="w-4 h-4" /> {showDetailedInfo ? "Hide Pathological Deep-Dive" : "Detailed Pathological Depth"}
                            </button>
                          )}
                        </div>
                        {activeItem.result ? (
                          <div className="space-y-8">
                            <p className="text-slate-700 text-sm leading-relaxed font-medium border-l-4 border-blue-100 pl-6 py-2 italic bg-blue-50/20 rounded-r-xl">"{activeItem.result.clinicalNarrative}"</p>
                            {showDetailedInfo && activeItem.result.detailedPathology && (
                              <div className="mt-8 p-6 sm:p-8 bg-slate-50 border border-slate-200 rounded-2xl animate-in slide-in-from-bottom-4 duration-300">
                                <h5 className="text-[11px] font-bold text-blue-600 uppercase tracking-widest mb-4 flex items-center gap-2"><Smartphone className="w-4 h-4" /> Physiological Assessment</h5>
                                <p className="text-slate-600 text-sm leading-relaxed mb-6">{activeItem.result.detailedPathology}</p>
                                {activeItem.result.anatomicalReference && (
                                  <div className="mt-4 pt-6 border-t border-slate-200 flex items-center gap-3 text-slate-400">
                                    <Database className="w-4 h-4" />
                                    <span className="text-[10px] font-black uppercase tracking-widest">Anatomical Marker: {activeItem.result.anatomicalReference}</span>
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        ) : (
                          <div className="h-32 flex flex-col items-center justify-center text-slate-300 gap-3">
                             <Zap className="w-8 h-8 opacity-20" />
                             <span className="font-bold text-xs uppercase tracking-widest">Awaiting Analysis Stream...</span>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="xl:col-span-5 space-y-6 sm:space-y-8">
                      {activeItem.result ? (
                        <div className="space-y-6 sm:space-y-8 sticky top-6 sm:top-8">
                          <div className="bg-white border border-slate-200 p-6 sm:p-10 rounded-3xl shadow-sm relative overflow-hidden transition-all hover:border-slate-300">
                            <div className="absolute top-0 right-0 w-40 h-40 bg-blue-50/40 blur-3xl rounded-full translate-x-10 -translate-y-10"></div>
                            <div className="flex items-center justify-between mb-10 relative z-10">
                              <div className={`px-4 py-1.5 rounded-xl text-[10px] font-black border uppercase tracking-widest shadow-sm ${activeItem.result.urgency === 'CRITICAL' ? 'bg-rose-50 text-rose-600 border-rose-100 animate-pulse' : 'bg-slate-50 text-slate-500 border-slate-100'}`}>
                                {activeItem.result.urgency} Action Protocol
                              </div>
                              <div className="text-right">
                                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">Certainty</p>
                                <p className="text-3xl font-bold text-blue-600 tracking-tight">{activeItem.result.confidenceScore}%</p>
                              </div>
                            </div>
                            <h2 className="text-3xl font-bold text-slate-800 mb-2 leading-tight tracking-tight uppercase border-b border-slate-50 pb-4">{activeItem.result.primaryDiagnosis}</h2>
                            <p className="text-[11px] text-slate-400 font-bold mb-10 uppercase tracking-[0.2em]">{activeItem.result.scanType} Reconstruction</p>
                            <div className="space-y-5">
                              <h5 className="text-[11px] font-bold text-slate-400 uppercase tracking-widest flex items-center gap-2 mb-6"><Crosshair className="w-4 h-4" /> Biometric Findings</h5>
                              {activeItem.result.findings.map((f, i) => (
                                <div key={i} className="p-5 rounded-2xl bg-slate-50 border border-slate-100 hover:border-blue-100 transition-all group/finding">
                                  <div className="flex items-center justify-between mb-2">
                                    <span className="text-slate-800 text-xs font-bold uppercase tracking-wider">{f.area}</span>
                                    <span className={`text-[10px] font-black px-2.5 py-1 rounded-lg ${f.severity === 'Severe' ? 'text-rose-600 bg-rose-50 shadow-sm' : 'text-emerald-600 bg-emerald-50 shadow-sm'}`}>{f.severity}</span>
                                  </div>
                                  <p className="text-slate-500 text-[12px] leading-relaxed font-medium">{f.observation}</p>
                                </div>
                              ))}
                            </div>
                            <button onClick={() => setIsChatOpen(true)} className="mt-8 w-full py-4 bg-slate-50 border border-slate-200 rounded-2xl flex items-center justify-center gap-3 text-xs font-bold text-slate-600 hover:bg-blue-50 hover:border-blue-200 hover:text-blue-600 transition-all group">
                              <MessageSquare className="w-4 h-4 group-hover:scale-110 transition-transform" /> Discuss Findings with AI Assistant
                            </button>
                          </div>
                          <div className="bg-gradient-to-br from-blue-600 to-blue-800 p-8 sm:p-10 rounded-3xl shadow-xl shadow-blue-600/20 text-white">
                            <h5 className="text-[11px] font-bold text-blue-100 uppercase tracking-widest mb-8 flex items-center gap-3"><Zap className="w-5 h-5 fill-current" /> Tactical Recommendations</h5>
                            <ul className="space-y-6">
                              {activeItem.result.recommendations.map((rec, i) => (
                                <li key={i} className="flex gap-4 text-[13px] font-medium">
                                  <div className="w-6 h-6 rounded-lg bg-white/10 flex items-center justify-center shrink-0 mt-0.5 border border-white/20">
                                    <ChevronRight className="w-4 h-4 text-blue-200" />
                                  </div>
                                  <span className="leading-relaxed">{rec}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        </div>
                      ) : (
                        <div className="h-full flex flex-col items-center justify-center p-10 sm:p-16 text-center border-2 border-dashed border-slate-200 rounded-3xl bg-white shadow-sm">
                          <div className="p-8 bg-slate-50 rounded-3xl border border-slate-100 mb-8 shadow-inner"><Eye className="w-12 h-12 text-slate-200" /></div>
                          <h4 className="text-slate-800 font-bold mb-4 text-xl tracking-tight">Ready for Assessment</h4>
                          <p className="text-slate-400 text-xs font-medium leading-relaxed max-w-xs mx-auto mb-10">The multimodal clinical engine is idling. Deploy diagnostic pass to deconstruct imagery.</p>
                          <button onClick={analyzeBatch} disabled={isBatchAnalyzing} className="w-full py-5 bg-blue-600 text-white font-bold rounded-2xl flex items-center justify-center gap-4 hover:bg-blue-700 transition-all shadow-xl shadow-blue-600/10 active:scale-95 disabled:opacity-50">
                            <Zap className="w-5 h-5 fill-current" /> Initialize Diagnosis
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="min-h-[70vh] flex flex-col items-center justify-center text-center max-w-3xl mx-auto py-12 animate-in fade-in zoom-in duration-700">
                <div className="relative mb-16">
                  <div className="absolute inset-0 bg-blue-600 blur-[120px] opacity-10"></div>
                  <div className="relative p-12 sm:p-16 bg-white border border-slate-100 rounded-[60px] shadow-2xl scale-110"><Crosshair className="w-20 h-20 text-blue-600" /></div>
                </div>
                <h2 className="text-5xl sm:text-7xl font-black text-slate-900 mb-6 tracking-tight italic uppercase drop-shadow-sm">MedVision <span className="text-blue-600 font-light lowercase">suite</span></h2>
                <p className="text-slate-500 text-base sm:text-lg font-medium leading-relaxed mb-16 max-w-xl mx-auto px-4">Enterprise clinical imaging pipeline. Precise anatomical mapping with advanced multimodal synthesis for next-generation diagnostics.</p>
                <div className="flex flex-col sm:flex-row gap-5 w-full max-w-md px-6">
                  <button onClick={() => fileInputRef.current?.click()} className="flex-1 px-8 py-5 bg-blue-600 text-white font-bold rounded-2xl hover:bg-blue-700 transition-all shadow-2xl shadow-blue-600/10 active:scale-95 text-xs uppercase tracking-widest">Open Gallery</button>
                  <button onClick={() => setIsCameraOpen(true)} className="flex-1 px-8 py-5 bg-white text-slate-800 border border-slate-200 font-bold rounded-2xl hover:bg-slate-50 transition-all active:scale-95 text-xs uppercase tracking-widest">Camera Scan</button>
                </div>
              </div>
            )}
          </div>
        </main>

        <footer className="h-10 border-t border-slate-200 bg-white flex items-center justify-between px-4 sm:px-10 text-[9px] font-black text-slate-300 tracking-[0.2em] shrink-0 uppercase italic overflow-hidden">
          <div className="flex gap-4 sm:gap-10">
            <span className="flex items-center gap-2 whitespace-nowrap text-emerald-500 font-black"><div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></div> {isDemoMode ? 'DEMO_STANDALONE_MODE' : 'CLOUD_LINK_ACTIVE'}</span>
            <span className="hidden sm:flex items-center gap-2 whitespace-nowrap"><div className="w-1.5 h-1.5 rounded-full bg-slate-300"></div> MedVision AI v5.2</span>
            <span className="hidden lg:flex items-center gap-2 font-mono whitespace-nowrap uppercase">ID_{session.user.id.slice(0,8)}</span>
          </div>
          <div className="text-blue-600 flex items-center gap-2 whitespace-nowrap"><ShieldCheck className="w-3.5 h-3.5" /> <span className="hidden xs:inline">HIPAA_SECURE_NODE</span></div>
        </footer>
      </div>

      <input type="file" multiple ref={fileInputRef} onChange={handleFileUpload} className="hidden" accept="image/*" />
    </div>
  );
};

export default App;
