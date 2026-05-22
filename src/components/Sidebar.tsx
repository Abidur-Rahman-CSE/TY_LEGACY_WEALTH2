import { Sparkles, MessageSquare, Wand2, BarChart2, Cpu, FileClock, Dot } from 'lucide-react';
import { ActiveTab } from '../types';

interface SidebarProps {
  activeTab: ActiveTab;
  setActiveTab: (tab: ActiveTab) => void;
  latency: number;
}

export default function Sidebar({ activeTab, setActiveTab, latency }: SidebarProps) {
  const navItems = [
    { id: 'chat' as ActiveTab, name: 'Interactive Workspace', icon: MessageSquare, desc: 'Multimodal Chat & Search Grounding' },
    { id: 'studio' as ActiveTab, name: 'Generative Studio', icon: Wand2, desc: 'Image, Audio & Video Gen' },
    { id: 'dashboard' as ActiveTab, name: 'Analytics & Performance', icon: BarChart2, desc: 'Bento Grid System Metrics' },
  ];

  return (
    <aside className="w-80 bg-zinc-950 border-r border-zinc-800 text-zinc-300 flex flex-col justify-between p-6">
      <div className="flex flex-col gap-8">
        {/* Branding header */}
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-gradient-to-tr from-violet-600 to-indigo-600 rounded-xl shadow-lg shadow-indigo-500/10">
            <Sparkles className="w-5 h-5 text-white animate-pulse" />
          </div>
          <div>
            <h1 className="font-sans font-bold tracking-tight text-white text-base">Gemini Workstation</h1>
            <p className="font-mono text-[10px] text-zinc-500 uppercase tracking-widest leading-none">v3.5 Multimodal</p>
          </div>
        </div>

        {/* Navigation Items */}
        <nav className="flex flex-col gap-2">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-start gap-3.5 p-3.5 rounded-xl text-left transition-all duration-300 relative overflow-hidden group ${
                  isActive
                    ? 'bg-zinc-900 border border-zinc-800 text-white shadow-xl shadow-black/40'
                    : 'hover:bg-zinc-900/50 text-zinc-400 hover:text-zinc-200 border border-transparent'
                }`}
              >
                {isActive && (
                  <div className="absolute left-0 top-0 bottom-0 w-1 bg-gradient-to-b from-violet-500 to-indigo-500 rounded-r" />
                )}
                <Icon className={`w-5 h-5 mt-0.5 min-w-[20px] transition-transform duration-300 group-hover:scale-105 ${
                  isActive ? 'text-violet-400' : 'text-zinc-500 group-hover:text-zinc-300'
                }`} />
                <div className="flex flex-col">
                  <span className="font-sans font-medium text-sm leading-tight">{item.name}</span>
                  <span className="text-[11px] text-zinc-500 mt-0.5 font-normal leading-tight">{item.desc}</span>
                </div>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Footer statistics and system logs */}
      <div className="flex flex-col gap-4 border-t border-zinc-800/80 pt-6">
        <div className="p-4 bg-zinc-900/30 border border-zinc-800/50 rounded-xl flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="relative">
              <Cpu className="w-4 h-4 text-emerald-400" />
              <span className="absolute -top-1 -right-1 w-2 h-2 bg-emerald-500 rounded-full animate-ping" />
            </div>
            <div className="flex flex-col">
              <span className="font-sans font-medium text-xs text-zinc-300">System Connected</span>
              <span className="font-mono text-[9px] text-zinc-500 uppercase tracking-wider">AIS Sandboxed Node</span>
            </div>
          </div>
          <div className="flex flex-col items-end">
            <span className="font-mono text-xs text-zinc-300">{latency}ms</span>
            <span className="font-mono text-[8px] text-zinc-500 uppercase">PING</span>
          </div>
        </div>

        <div className="flex items-center justify-between text-[11px] text-zinc-500 px-1 font-mono">
          <span className="flex items-center">
            <Dot className="w-4 h-4 text-emerald-500 -ml-1.5 animate-pulse" /> Live Feedback
          </span>
          <span className="flex items-center gap-1">
            <FileClock className="w-3" /> May 2026
          </span>
        </div>
      </div>
    </aside>
  );
}
