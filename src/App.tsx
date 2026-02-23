/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef, useMemo } from 'react';
import { 
  BrowserRouter as Router, 
  Routes, 
  Route, 
  Navigate, 
  useNavigate,
  Link
} from 'react-router-dom';
import { 
  BookOpen, 
  Users, 
  Settings, 
  LogOut, 
  ChevronLeft, 
  ChevronRight, 
  Mic, 
  Volume2, 
  Download, 
  Trash2, 
  Plus, 
  Upload,
  Moon,
  Sun,
  PanelLeftClose,
  PanelLeftOpen,
  Play,
  Square,
  Save,
  User as UserIcon
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { GoogleGenAI, Modality } from "@google/genai";
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { Document, Page, pdfjs } from 'react-pdf';
import 'react-pdf/dist/Page/AnnotationLayer.css';
import 'react-pdf/dist/Page/TextLayer.css';

pdfjs.GlobalWorkerOptions.workerSrc = `//unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`;

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// --- Types ---
interface User {
  id: number;
  username: string;
  role: 'admin' | 'user';
  photo?: string;
}

interface PDF {
  id: number;
  title: string;
  filename: string;
}

// --- Components ---

const Sidebar = ({ 
  role, 
  onLogout, 
  isCollapsed, 
  setIsCollapsed, 
  sidebarWidth, 
  setSidebarWidth 
}: { 
  role: string; 
  onLogout: () => void;
  isCollapsed: boolean;
  setIsCollapsed: (v: boolean) => void;
  sidebarWidth: number;
  setSidebarWidth: (v: number) => void;
}) => {
  const isResizing = useRef(false);

  const startResizing = (e: React.MouseEvent) => {
    isResizing.current = true;
    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', stopResizing);
  };

  const handleMouseMove = (e: MouseEvent) => {
    if (!isResizing.current) return;
    const newWidth = e.clientX;
    if (newWidth > 150 && newWidth < 500) {
      setSidebarWidth(newWidth);
    }
  };

  const stopResizing = () => {
    isResizing.current = false;
    document.removeEventListener('mousemove', handleMouseMove);
    document.removeEventListener('mouseup', stopResizing);
  };

  return (
    <div 
      className={cn(
        "relative h-screen bg-zinc-900 text-zinc-100 flex flex-col transition-all duration-300 border-r border-zinc-800",
        isCollapsed ? "w-16" : ""
      )}
      style={{ width: isCollapsed ? 64 : sidebarWidth }}
    >
      <div className="p-4 flex items-center justify-between border-b border-zinc-800">
        {!isCollapsed && <span className="font-bold text-lg tracking-tighter">AI READER</span>}
        <button 
          onClick={() => setIsCollapsed(!isCollapsed)}
          className="p-1 hover:bg-zinc-800 rounded"
        >
          {isCollapsed ? <PanelLeftOpen size={20} /> : <PanelLeftClose size={20} />}
        </button>
      </div>

      <nav className="flex-1 p-2 space-y-2">
        <Link to="/" className="flex items-center p-2 hover:bg-zinc-800 rounded gap-3">
          <BookOpen size={20} />
          {!isCollapsed && <span>Library</span>}
        </Link>
        {role === 'admin' && (
          <>
            <Link to="/admin/users" className="flex items-center p-2 hover:bg-zinc-800 rounded gap-3">
              <Users size={20} />
              {!isCollapsed && <span>Users</span>}
            </Link>
            <Link to="/admin/settings" className="flex items-center p-2 hover:bg-zinc-800 rounded gap-3">
              <Settings size={20} />
              {!isCollapsed && <span>Settings</span>}
            </Link>
          </>
        )}
      </nav>

      <div className="p-4 border-t border-zinc-800">
        <button 
          onClick={onLogout}
          className="flex items-center p-2 hover:bg-red-900/30 text-red-400 rounded gap-3 w-full"
        >
          <LogOut size={20} />
          {!isCollapsed && <span>Logout</span>}
        </button>
      </div>

      {!isCollapsed && (
        <div 
          className="absolute right-0 top-0 w-1 h-full cursor-col-resize hover:bg-indigo-500/50 transition-colors"
          onMouseDown={startResizing}
        />
      )}
    </div>
  );
};

const LoginPage = ({ onLogin }: { onLogin: (user: User) => void }) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password })
    });
    const data = await res.json();
    if (data.success) {
      onLogin(data.user);
    } else {
      setError(data.message);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-zinc-950 text-zinc-100">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md p-8 bg-zinc-900 rounded-2xl border border-zinc-800 shadow-2xl"
      >
        <h1 className="text-3xl font-bold mb-6 text-center tracking-tight">Welcome Back</h1>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1 opacity-70">Username</label>
            <input 
              type="text" 
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full p-3 bg-zinc-800 border border-zinc-700 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1 opacity-70">Password</label>
            <input 
              type="password" 
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full p-3 bg-zinc-800 border border-zinc-700 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none"
              required
            />
          </div>
          {error && <p className="text-red-400 text-sm">{error}</p>}
          <button className="w-full py-3 bg-indigo-600 hover:bg-indigo-500 rounded-xl font-semibold transition-colors">
            Sign In
          </button>
        </form>
      </motion.div>
    </div>
  );
};

const Reader = ({ pdf }: { pdf: PDF }) => {
  const [page, setPage] = useState(1);
  const [numPages, setNumPages] = useState<number | null>(null);
  const [isReading, setIsReading] = useState(false);
  const [voice, setVoice] = useState<'Kore' | 'Puck'>('Kore');
  const [isDarkMode, setIsDarkMode] = useState(true);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/wav' });
        const url = URL.createObjectURL(audioBlob);
        setAudioUrl(url);
      };

      mediaRecorder.start();
      setIsRecording(true);
    } catch (err) {
      console.error("Error accessing microphone:", err);
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      mediaRecorderRef.current.stream.getTracks().forEach(track => track.stop());
    }
  };
  const [containerWidth, setContainerWidth] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (containerRef.current) {
      setContainerWidth(containerRef.current.clientWidth);
    }
    const handleResize = () => {
      if (containerRef.current) setContainerWidth(containerRef.current.clientWidth);
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const onDocumentLoadSuccess = ({ numPages }: { numPages: number }) => {
    setNumPages(numPages);
  };

  const handleTTS = async () => {
    if (isReading) {
      setIsReading(false);
      return;
    }

    setIsReading(true);
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash-preview-tts",
        contents: [{ parts: [{ text: `Reading page ${page} of ${pdf.title}.` }] }],
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: voice },
            },
          },
        },
      });

      const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      if (base64Audio) {
        const url = `data:audio/wav;base64,${base64Audio}`;
        setAudioUrl(url);
        const audio = new Audio(url);
        audio.onended = () => setIsReading(false);
        audio.play();
      }
    } catch (e) {
      console.error(e);
      setIsReading(false);
    }
  };

  return (
    <div className={cn(
      "flex-1 flex flex-col transition-colors duration-300",
      isDarkMode ? "bg-zinc-950 text-zinc-100" : "bg-zinc-50 text-zinc-900"
    )}>
      {/* Toolbar */}
      <div className="p-4 border-b border-zinc-800 flex items-center justify-between">
        <h2 className="font-bold truncate max-w-xs">{pdf.title}</h2>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 bg-zinc-800/50 p-1 rounded-lg border border-zinc-700">
            <button 
              onClick={() => setVoice('Kore')}
              className={cn("px-3 py-1 rounded-md text-xs", voice === 'Kore' ? "bg-indigo-600 text-white" : "hover:bg-zinc-700")}
            >
              Male
            </button>
            <button 
              onClick={() => setVoice('Puck')}
              className={cn("px-3 py-1 rounded-md text-xs", voice === 'Puck' ? "bg-indigo-600 text-white" : "hover:bg-zinc-700")}
            >
              Female
            </button>
          </div>
          <button 
            onClick={isRecording ? stopRecording : startRecording}
            className={cn(
              "p-2 rounded-full transition-all",
              isRecording ? "bg-red-600 text-white animate-pulse" : "bg-zinc-800 text-zinc-400 hover:bg-zinc-700"
            )}
            title={isRecording ? "Stop Recording" : "Start Recording"}
          >
            <Play size={20} className={isRecording ? "hidden" : "block"} />
            <Square size={20} className={isRecording ? "block" : "hidden"} />
          </button>
          <button 
            onClick={handleTTS}
            className={cn(
              "p-2 rounded-full transition-all",
              isReading ? "bg-red-600 text-white animate-pulse" : "bg-indigo-600 text-white hover:bg-indigo-500"
            )}
          >
            {isReading ? <Square size={20} /> : <Mic size={20} />}
          </button>
          <button onClick={() => setIsDarkMode(!isDarkMode)} className="p-2 hover:bg-zinc-800 rounded-full">
            {isDarkMode ? <Sun size={20} /> : <Moon size={20} />}
          </button>
        </div>
      </div>

      {/* PDF View Area */}
      <div ref={containerRef} className="flex-1 relative overflow-auto p-4 flex justify-center items-start">
        <Document
          file={`/api/pdf-file/${pdf.filename}`}
          onLoadSuccess={onDocumentLoadSuccess}
          className="shadow-2xl"
          loading={
            <div className="flex items-center justify-center h-96">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-500"></div>
            </div>
          }
        >
          <Page 
            pageNumber={page} 
            width={Math.min(containerWidth - 64, 800)}
            renderTextLayer={true}
            renderAnnotationLayer={true}
          />
        </Document>
      </div>

      {/* Navigation */}
      <div className="p-6 flex items-center justify-center gap-8">
        <button 
          disabled={page === 1}
          onClick={() => setPage(p => Math.max(1, p - 1))}
          className="p-4 hover:bg-zinc-800 rounded-full disabled:opacity-20 transition-colors"
        >
          <ChevronLeft size={48} />
        </button>
        
        <div className="text-6xl font-black tracking-tighter flex items-center gap-6">
          <span className="opacity-20 text-4xl">{"<"}</span>
          {page}
          <span className="opacity-20 text-4xl">{">"}</span>
        </div>

        <button 
          disabled={page === numPages}
          onClick={() => setPage(p => Math.min(numPages || p, p + 1))}
          className="p-4 hover:bg-zinc-800 rounded-full disabled:opacity-20 transition-colors"
        >
          <ChevronRight size={48} />
        </button>
      </div>
      
      {/* Audio Export */}
      {audioUrl && (
        <div className="fixed bottom-24 right-8">
          <a 
            href={audioUrl} 
            download={`page-${page}.wav`}
            className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white px-4 py-2 rounded-full shadow-lg transition-all"
          >
            <Download size={18} />
            <span>Export Audio</span>
          </a>
        </div>
      )}
    </div>
  );
};

const AdminUsers = () => {
  const [users, setUsers] = useState<User[]>([]);
  const [newUsername, setNewUsername] = useState('');
  const [newPassword, setNewPassword] = useState('');

  const fetchUsers = async () => {
    const res = await fetch('/api/users');
    const data = await res.json();
    setUsers(data);
  };

  useEffect(() => { fetchUsers(); }, []);

  const handleAddUser = async (e: React.FormEvent) => {
    e.preventDefault();
    await fetch('/api/users', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: newUsername, password: newPassword })
    });
    setNewUsername('');
    setNewPassword('');
    fetchUsers();
  };

  const handleDelete = async (id: number) => {
    await fetch(`/api/users/${id}`, { method: 'DELETE' });
    fetchUsers();
  };

  return (
    <div className="p-8 max-w-4xl mx-auto">
      <h1 className="text-3xl font-bold mb-8">User Management</h1>
      
      <div className="bg-zinc-900 p-6 rounded-2xl border border-zinc-800 mb-8">
        <h2 className="text-xl font-semibold mb-4">Create New User</h2>
        <form onSubmit={handleAddUser} className="flex gap-4">
          <input 
            type="text" 
            placeholder="Username" 
            value={newUsername}
            onChange={e => setNewUsername(e.target.value)}
            className="flex-1 p-3 bg-zinc-800 border border-zinc-700 rounded-xl outline-none"
          />
          <input 
            type="password" 
            placeholder="Password" 
            value={newPassword}
            onChange={e => setNewPassword(e.target.value)}
            className="flex-1 p-3 bg-zinc-800 border border-zinc-700 rounded-xl outline-none"
          />
          <button className="px-6 bg-indigo-600 hover:bg-indigo-500 rounded-xl font-semibold">
            Add User
          </button>
        </form>
      </div>

      <div className="space-y-4">
        {users.map(user => (
          <div key={user.id} className="flex items-center justify-between p-4 bg-zinc-900 rounded-xl border border-zinc-800">
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 bg-zinc-800 rounded-full flex items-center justify-center">
                <UserIcon size={20} />
              </div>
              <div>
                <p className="font-semibold">{user.username}</p>
                <p className="text-xs opacity-50 uppercase tracking-widest">{user.role}</p>
              </div>
            </div>
            <button 
              onClick={() => handleDelete(user.id)}
              className="p-2 text-red-400 hover:bg-red-900/20 rounded-lg"
            >
              <Trash2 size={20} />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};

const Library = ({ user }: { user: User }) => {
  const [pdfs, setPdfs] = useState<PDF[]>([]);
  const [selectedPdf, setSelectedPdf] = useState<PDF | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const fetchPdfs = async () => {
    const endpoint = user.role === 'admin' ? '/api/pdfs' : `/api/user-pdfs/${user.id}`;
    const res = await fetch(endpoint);
    const data = await res.json();
    setPdfs(data);
  };

  useEffect(() => {
    fetchPdfs();
  }, [user]);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    const formData = new FormData();
    formData.append('pdf', file);
    formData.append('title', file.name.replace('.pdf', ''));

    try {
      const res = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      });
      const data = await res.json();
      if (data.success) {
        fetchPdfs();
      }
    } catch (error) {
      console.error('Upload failed:', error);
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleDeletePdf = async (e: React.MouseEvent, id: number) => {
    e.stopPropagation();
    if (!confirm('Are you sure you want to delete this PDF?')) return;
    
    try {
      await fetch(`/api/pdfs/${id}`, { method: 'DELETE' });
      fetchPdfs();
    } catch (error) {
      console.error('Delete failed:', error);
    }
  };

  if (selectedPdf) {
    return (
      <div className="flex-1 flex flex-col relative">
        <button 
          onClick={() => setSelectedPdf(null)}
          className="absolute top-4 left-4 z-10 p-2 bg-zinc-800 hover:bg-zinc-700 rounded-full text-white shadow-lg"
        >
          <ChevronLeft size={20} />
        </button>
        <Reader pdf={selectedPdf} />
      </div>
    );
  }

  return (
    <div className="p-8 flex-1 overflow-auto bg-zinc-950 text-zinc-100">
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-4xl font-black tracking-tighter">LIBRARY</h1>
        {user.role === 'admin' && (
          <div>
            <input 
              type="file" 
              accept=".pdf" 
              className="hidden" 
              ref={fileInputRef}
              onChange={handleUpload}
            />
            <button 
              onClick={() => fileInputRef.current?.click()}
              disabled={isUploading}
              className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 px-4 py-2 rounded-xl font-semibold transition-all disabled:opacity-50"
            >
              <Upload size={20} className={cn(isUploading && "animate-bounce")} />
              {isUploading ? "Uploading..." : "Upload PDF"}
            </button>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {pdfs.length === 0 && (
          <div className="col-span-full py-20 text-center opacity-30">
            <BookOpen size={64} className="mx-auto mb-4" />
            <p>No books available in your library.</p>
          </div>
        )}
        {pdfs.map(pdf => (
          <motion.div 
            key={pdf.id}
            whileHover={{ y: -5 }}
            onClick={() => setSelectedPdf(pdf)}
            className="bg-zinc-900 p-6 rounded-2xl border border-zinc-800 cursor-pointer hover:border-indigo-500/50 transition-all group relative"
          >
            {user.role === 'admin' && (
              <button 
                onClick={(e) => handleDeletePdf(e, pdf.id)}
                className="absolute top-4 right-4 p-2 bg-red-900/20 text-red-400 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-900/40"
              >
                <Trash2 size={16} />
              </button>
            )}
            <div className="aspect-[3/4] bg-zinc-800 rounded-lg mb-4 flex items-center justify-center group-hover:bg-zinc-700 transition-colors">
              <BookOpen size={48} className="opacity-20" />
            </div>
            <h3 className="font-bold text-lg truncate pr-8">{pdf.title}</h3>
            <p className="text-xs opacity-50 mt-1">PDF Document</p>
          </motion.div>
        ))}
      </div>
    </div>
  );
};

// --- Main App ---

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [sidebarWidth, setSidebarWidth] = useState(260);

  const handleLogout = () => {
    setUser(null);
  };

  if (!user) {
    return <LoginPage onLogin={setUser} />;
  }

  return (
    <Router>
      <div className="flex h-screen bg-zinc-950 text-zinc-100 overflow-hidden">
        <Sidebar 
          role={user.role} 
          onLogout={handleLogout} 
          isCollapsed={isCollapsed}
          setIsCollapsed={setIsCollapsed}
          sidebarWidth={sidebarWidth}
          setSidebarWidth={setSidebarWidth}
        />
        
        <main className="flex-1 flex flex-col overflow-hidden">
          <Routes>
            <Route path="/" element={<Library user={user} />} />
            {user.role === 'admin' && (
              <>
                <Route path="/admin/users" element={<AdminUsers />} />
                <Route path="/admin/settings" element={
                  <div className="p-8">
                    <h1 className="text-3xl font-bold mb-8">Settings</h1>
                    <div className="bg-zinc-900 p-6 rounded-2xl border border-zinc-800 space-y-6">
                      <div>
                        <label className="block text-sm font-medium mb-2 opacity-70">Gemini API Key</label>
                        <input 
                          type="password" 
                          defaultValue={process.env.GEMINI_API_KEY}
                          className="w-full p-3 bg-zinc-800 border border-zinc-700 rounded-xl outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium mb-2 opacity-70">Default Model</label>
                        <select className="w-full p-3 bg-zinc-800 border border-zinc-700 rounded-xl outline-none">
                          <option>gemini-2.5-flash-preview-tts</option>
                          <option>gemini-3-flash-preview</option>
                        </select>
                      </div>
                      <button className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 px-6 py-3 rounded-xl font-semibold">
                        <Save size={20} />
                        Save Configuration
                      </button>
                    </div>
                  </div>
                } />
              </>
            )}
            <Route path="*" element={<Navigate to="/" />} />
          </Routes>
        </main>
      </div>
    </Router>
  );
}
