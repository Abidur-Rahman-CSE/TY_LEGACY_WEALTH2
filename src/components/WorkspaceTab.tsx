import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Send, Globe, Camera, Image as ImageIcon, Volume2, VolumeX, Sparkles, 
  Trash2, X, RefreshCw, Layers, ExternalLink, HelpCircle
} from 'lucide-react';
import { Message } from '../types';

interface WorkspaceTabProps {
  onAddLog: (type: string, prompt: string, status: 'success' | 'error', latency: number, tokens: number) => void;
  triggerMetricReload: () => void;
}

export default function WorkspaceTab({ onAddLog, triggerMetricReload }: WorkspaceTabProps) {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'default-1',
      role: 'model',
      content: 'Welcome to your Gemini Creative Space! Ask a prompt, attach an image to analyze, or toggle Search Grounding to fetch live web details in high fidelity.',
      timestamp: new Date().toLocaleTimeString(),
    },
  ]);
  const [inputPrompt, setInputPrompt] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [useGrounding, setUseGrounding] = useState(false);
  const [voicePlayback, setVoicePlayback] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);
  
  // Camera & Image handling
  const [cameraActive, setCameraActive] = useState(false);
  const [attachedImage, setAttachedImage] = useState<string | null>(null);
  const [attachedMimeType, setAttachedMimeType] = useState<string | null>(null);
  
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const chatBottomRef = useRef<HTMLDivElement | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  // Auto-scroll on new messages
  useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Handle Drag-and-Drop Image attachments
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = () => {
    setIsDragOver(false);
  };

  const processFile = (file: File) => {
    if (!file.type.startsWith('image/')) {
      alert('Only image attachments are allowed in this multimodal playground.');
      return;
    }
    const reader = new FileReader();
    reader.onload = (event) => {
      if (event.target?.result) {
        setAttachedImage(event.target.result as string);
        setAttachedMimeType(file.type);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      processFile(e.target.files[0]);
    }
  };

  // Real-time camera actions
  const startCamera = async () => {
    try {
      setCameraActive(true);
      const stream = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480 } });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
      }
    } catch (err) {
      console.error('Camera capture error:', err);
      alert('Camera access denied or unavailable. Grant camera permission in your browser.');
      setCameraActive(false);
    }
  };

  const stopCamera = () => {
    if (videoRef.current?.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach(track => track.stop());
    }
    setCameraActive(false);
  };

  const capturePhoto = () => {
    if (videoRef.current) {
      const canvas = document.createElement('canvas');
      canvas.width = 640;
      canvas.height = 480;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.scale(-1, 1); // Flip horizontally for standard mirror view
        ctx.drawImage(videoRef.current, -canvas.width, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL('image/jpeg');
        setAttachedImage(dataUrl);
        setAttachedMimeType('image/jpeg');
      }
      stopCamera();
    }
  };

  // Submit Prompt to server-side Gemini chat Proxy
  const handleSendMessage = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!inputPrompt.trim() && !attachedImage) return;

    const userPrompt = inputPrompt;
    const base64ImageBody = attachedImage ? attachedImage.split(',')[1] : null;
    const mimeTypeBody = attachedMimeType;
    
    setInputPrompt('');
    setAttachedImage(null);
    setAttachedMimeType(null);

    const userMessage: Message = {
      id: Math.random().toString(36).substr(2, 9),
      role: 'user',
      content: userPrompt || 'Analyzed attachment',
      image: attachedImage || undefined,
      timestamp: new Date().toLocaleTimeString(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setIsGenerating(true);

    const startTime = Date.now();

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: [{ role: 'user', content: userPrompt }],
          useGrounding,
          image: base64ImageBody,
          imageType: mimeTypeBody,
        }),
      });

      const data = await res.json();
      const endTime = Date.now();
      const elapsed = endTime - startTime;

      if (!res.ok) throw new Error(data.error || 'Server processing error');

      const modelMessage: Message = {
        id: Math.random().toString(36).substr(2, 9),
        role: 'model',
        content: data.text,
        groundingChunks: data.groundingChunks || [],
        timestamp: new Date().toLocaleTimeString(),
      };

      setMessages((prev) => [...prev, modelMessage]);
      onAddLog('Chat Studio', userPrompt || 'Multimodal analysis', 'success', elapsed, data.text.length / 4);
      triggerMetricReload();

      // Audio TTS Readout if voice toggle is active
      if (voicePlayback) {
        getTTSVoice(data.text);
      }
    } catch (err: any) {
      console.error(err);
      const modelError: Message = {
        id: Math.random().toString(36).substr(2, 9),
        role: 'model',
        content: `⚠️ Generation Error: ${err.message || 'Check your Gemini key / server configs.'}`,
        timestamp: new Date().toLocaleTimeString(),
      };
      setMessages((prev) => [...prev, modelError]);
    } finally {
      setIsGenerating(false);
    }
  };

  // Speech synthesizer loader
  const getTTSVoice = async (textToSpeak: string) => {
    try {
      const res = await fetch('/api/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: textToSpeak.substring(0, 300) }), // truncate standard voice size
      });
      const data = await res.json();
      
      if (!res.ok) return;

      if (data.audioData) {
        const audioBlob = b64toBlob(data.audioData, 'audio/pcm');
        const audioUrl = URL.createObjectURL(audioBlob);
        if (audioRef.current) {
          audioRef.current.src = audioUrl;
          audioRef.current.play();
        }
      }
    } catch (error) {
      console.error('Speech synthesis failure:', error);
    }
  };

  // Helper utility to decode base64 pcm array to blob elements
  const b64toBlob = (b64Data: string, contentType = '', sliceSize = 512) => {
    const byteCharacters = atob(b64Data);
    const byteArrays = [];
    for (let offset = 0; offset < byteCharacters.length; offset += sliceSize) {
      const slice = byteCharacters.slice(offset, offset + sliceSize);
      const byteNumbers = new Array(slice.length);
      for (let i = 0; i < slice.length; i++) {
        byteNumbers[i] = slice.charCodeAt(i);
      }
      const byteArray = new Uint8Array(byteNumbers);
      byteArrays.push(byteArray);
    }
    return new Blob(byteArrays, { type: contentType });
  };

  const clearChat = () => {
    setMessages([
      {
        id: 'default-1',
        role: 'model',
        content: 'Workspace cleared. Ask your question here!',
        timestamp: new Date().toLocaleTimeString(),
      },
    ]);
  };

  return (
    <div className="flex-1 flex flex-col h-full bg-zinc-900 border-r border-zinc-800">
      {/* Audio Element placeholder */}
      <audio ref={audioRef} className="hidden" />

      {/* Header bar */}
      <header className="px-8 py-5 border-b border-zinc-800 bg-zinc-950 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-violet-500/10 border border-violet-500/20 rounded-lg text-violet-400">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-sans font-semibold text-white text-base">Interactive Playground</h2>
            <p className="font-mono text-[10px] text-zinc-500">Dual Multimodal + Google Web Grounding Panel</p>
          </div>
        </div>

        {/* Global Toolbar */}
        <div className="flex items-center gap-3">
          <button
            onClick={() => setUseGrounding(!useGrounding)}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg border text-xs font-medium cursor-pointer transition-all duration-300 ${
              useGrounding
                ? 'bg-gradient-to-r from-violet-600 to-indigo-600 border-indigo-500 text-white shadow-lg shadow-indigo-500/20'
                : 'bg-zinc-900/50 border-zinc-800/80 text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800'
            }`}
          >
            <Globe className="w-4 h-4" />
            <span>Search Grounding</span>
          </button>

          <button
            onClick={() => setVoicePlayback(!voicePlayback)}
            className={`p-2 rounded-lg border transition-all cursor-pointer duration-300 ${
              voicePlayback
                ? 'bg-violet-900/20 border-violet-500/40 text-violet-400'
                : 'bg-zinc-900/50 border-zinc-800/80 text-zinc-400 hover:text-zinc-200'
            }`}
            title="Read out response via TTS"
          >
            {voicePlayback ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>

          <button
            onClick={clearChat}
            className="p-2 bg-zinc-900/50 border border-zinc-800/80 rounded-lg text-zinc-400 hover:text-red-400 hover:border-red-950/50 hover:bg-red-950/10 cursor-pointer transition-all duration-200"
            title="Reset sandbox Chat log"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Main interactive area with Dragzone */}
      <div 
        className={`flex-1 overflow-y-auto px-8 py-6 flex flex-col gap-6 relative transition-colors ${
          isDragOver ? 'bg-zinc-950/60 border-2 border-dashed border-violet-500/50' : ''
        }`}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        <AnimatePresence initial={false}>
          {messages.map((msg) => (
            <motion.div
              key={msg.id}
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.35 }}
              className={`flex flex-col gap-2 max-w-[85%] ${
                msg.role === 'user' ? 'self-end items-end' : 'self-start items-start'
              }`}
            >
              <div
                className={`p-4 rounded-2xl flex flex-col gap-3 shadow-md ${
                  msg.role === 'user'
                    ? 'bg-gradient-to-br from-violet-600 to-indigo-600 text-white border border-indigo-500/30 rounded-tr-sm'
                    : 'bg-zinc-950 border border-zinc-800/80 text-zinc-200 rounded-tl-sm'
                }`}
              >
                {/* Render payload attachments if present */}
                {msg.image && (
                  <div className="relative rounded-lg overflow-hidden border border-black/30 max-w-[280px]">
                    <img src={msg.image} alt="user selection" className="w-full object-cover max-h-[180px]" />
                  </div>
                )}
                
                {/* Message body text */}
                <p className="font-sans text-sm leading-relaxed whitespace-pre-wrap">{msg.content}</p>

                {/* Grounding web resources / sources list */}
                {msg.groundingChunks && msg.groundingChunks.length > 0 && (
                  <div className="border-t border-zinc-800/50 pt-2.5 mt-1 flex flex-col gap-1.5">
                    <span className="font-mono text-[9px] uppercase text-zinc-500 tracking-wider flex items-center gap-1">
                      <Globe className="w-2.5" /> Cited Search Sources
                    </span>
                    <div className="flex flex-wrap gap-2">
                      {msg.groundingChunks.map((chunk, idx) => (
                        chunk.web && (
                          <a
                            key={idx}
                            href={chunk.web.uri}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 py-1 px-2 rounded-lg flex items-center gap-1.5 transition-all text-xs text-violet-400 font-medium"
                          >
                            <span className="max-w-[120px] truncate">{chunk.web.title}</span>
                            <ExternalLink className="w-3" />
                          </a>
                        )
                      ))}
                    </div>
                  </div>
                )}
              </div>
              <span className="font-mono text-[9px] text-zinc-600 px-1">{msg.timestamp}</span>
            </motion.div>
          ))}
        </AnimatePresence>

        {isGenerating && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex items-center gap-3 bg-zinc-950 border border-zinc-800/80 p-4 rounded-xl self-start"
          >
            <RefreshCw className="w-4 h-4 text-violet-400 animate-spin" />
            <span className="font-sans text-xs text-zinc-400">Gemini streaming generation...</span>
          </motion.div>
        )}

        <div ref={chatBottomRef} />
      </div>

      {/* Camera Panel overlay if open */}
      <AnimatePresence>
        {cameraActive && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-black/80 z-50 flex items-center justify-center p-8"
          >
            <div className="bg-zinc-950 border border-zinc-800 rounded-2xl overflow-hidden p-6 max-w-lg w-full flex flex-col gap-4">
              <div className="flex justify-between items-center">
                <h3 className="font-sans font-semibold text-white">Camera Interface</h3>
                <button onClick={stopCamera} className="p-1 rounded-lg hover:bg-zinc-800 text-zinc-400">
                  <X className="w-5" />
                </button>
              </div>
              <div className="relative rounded-xl overflow-hidden bg-black aspect-video flex items-center justify-center border border-zinc-800">
                <video ref={videoRef} className="w-full transform -scale-x-100" />
              </div>
              <div className="flex gap-3 justify-end mt-2">
                <button 
                  onClick={stopCamera} 
                  className="px-4 py-2 border border-zinc-800 text-zinc-400 rounded-xl hover:bg-zinc-900 cursor-pointer"
                >
                  Cancel
                </button>
                <button 
                  onClick={capturePhoto} 
                  className="px-5 py-2 bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 rounded-xl font-medium text-white shadow-lg shadow-indigo-500/20 cursor-pointer"
                >
                  Capture Snippet
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Input panel Form */}
      <div className="px-8 py-5 border-t border-zinc-800 bg-zinc-950 flex flex-col gap-4">
        {/* Attachment preview row */}
        {attachedImage && (
          <motion.div 
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="flex items-center gap-3 bg-zinc-900/60 border border-zinc-800 p-2.5 rounded-xl self-start"
          >
            <img src={attachedImage} alt="attachment thumb" className="w-10 h-10 object-cover rounded-lg border border-black/40" />
            <div className="flex flex-col">
              <span className="font-sans text-[11px] text-zinc-300">multimodal_image.png</span>
              <span className="font-mono text-[9px] uppercase text-zinc-500">JPEG Raw Image</span>
            </div>
            <button 
              onClick={() => { setAttachedImage(null); setAttachedMimeType(null); }}
              className="p-1 hover:bg-zinc-800 rounded text-zinc-400 hover:text-zinc-200 ml-4 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </motion.div>
        )}

        <form onSubmit={handleSendMessage} className="flex gap-3 items-center">
          <div className="flex-1 bg-zinc-900 border border-zinc-800 hover:border-zinc-700/80 rounded-xl px-4 py-3 flex items-center justify-between gap-3 transition-colors duration-200">
            <input
              type="text"
              placeholder={isGenerating ? "Gemini is building response..." : "Ask anything, or drop an image..."}
              value={inputPrompt}
              onChange={(e) => setInputPrompt(e.target.value)}
              disabled={isGenerating}
              className="flex-1 bg-transparent text-sm text-zinc-200 placeholder-zinc-500 focus:outline-none"
            />

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="p-1.5 hover:bg-zinc-800 rounded-lg text-zinc-400 hover:text-zinc-200 cursor-pointer transition-colors"
                title="Upload local image"
              >
                <ImageIcon className="w-4.5 h-4.5" />
              </button>
              <button
                type="button"
                onClick={startCamera}
                className="p-1.5 hover:bg-zinc-800 rounded-lg text-zinc-400 hover:text-zinc-200 cursor-pointer transition-colors"
                title="Capture camera snippet"
              >
                <Camera className="w-4.5 h-4.5" />
              </button>
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileChange}
                accept="image/*"
                className="hidden"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={(!inputPrompt.trim() && !attachedImage) || isGenerating}
            className="bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white p-3.5 rounded-xl font-medium tracking-wide flex items-center justify-center shadow-lg shadow-indigo-500/20 disabled:from-zinc-800 disabled:to-zinc-800 disabled:text-zinc-500 disabled:shadow-none transition-all duration-300 shrink-0 cursor-pointer"
          >
            <Send className="w-4.5 h-4.5" />
          </button>
        </form>

        <div className="flex items-center gap-1.5 text-[10px] text-zinc-500 px-1 font-mono">
          <HelpCircle className="w-3.5" />
          <span>Supports Drag-and-drop or manual selection. Multimodal payloads run through server-side proxy secure configurations.</span>
        </div>
      </div>
    </div>
  );
}
