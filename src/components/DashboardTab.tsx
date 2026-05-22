import React from 'react';
import { 
  Terminal, ShieldCheck, Activity, Layers, Coins, Clock, CheckCircle2, 
  ArrowUpRight, MonitorPlay, Sparkles, AlertCircle
} from 'lucide-react';
import { MetricData } from '../types';

interface DashboardTabProps {
  metrics: MetricData;
}

export default function DashboardTab({ metrics }: DashboardTabProps) {
  // Compute standard baseline ratios
  const tokenCostEstimate = (metrics.totalTokens * 0.000075).toFixed(5);
  const successRate = metrics.lastRequests.length > 0 
    ? Math.round((metrics.lastRequests.filter(r => r.status === 'success').length / metrics.lastRequests.length) * 100)
    : 100;

  return (
    <div className="flex-1 flex flex-col h-full bg-zinc-90 w overflow-hidden">
      {/* Header element */}
      <header className="px-8 py-5 border-b border-zinc-805 bg-zinc-950 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-emerald-500/10 border border-emerald-500/20 rounded-lg text-emerald-400">
            <Activity className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-sans font-semibold text-white text-base">Analytics & Telemetry</h2>
            <p className="font-mono text-[10px] text-zinc-500">Live Workspace Token Tracking & Performance Metrics</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="font-mono text-[10px] uppercase text-zinc-500">Operational node</span>
          <div className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
        </div>
      </header>

      {/* Main dashboard viewport */}
      <div className="flex-1 overflow-y-auto p-8 flex flex-col gap-8">
        {/* Metric Cards Bento Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {/* Card 1: Total Tokens */}
          <div className="bg-zinc-950 border border-zinc-800 p-5 rounded-2xl flex items-center justify-between shadow-xl relative overflow-hidden group">
            <div className="absolute right-0 bottom-0 translate-x-3 translate-y-3 opacity-5 group-hover:opacity-10 transition duration-300">
              <Coins className="w-24 h-24 text-violet-400" />
            </div>
            <div className="flex flex-col gap-1.5 z-10">
              <span className="font-mono text-[10px] uppercase text-zinc-500 tracking-wider">Tokens Consumed</span>
              <span className="font-mono text-2xl font-bold text-white tracking-tight">{metrics.totalTokens.toLocaleString()}</span>
              <span className="font-sans text-[11px] text-zinc-500">Estimated cost: ${tokenCostEstimate}</span>
            </div>
            <div className="p-3 bg-violet-600/10 rounded-xl text-violet-400 z-10">
              <Coins className="w-5 h-5" />
            </div>
          </div>

          {/* Card 2: Total Requests */}
          <div className="bg-zinc-950 border border-zinc-800 p-5 rounded-2xl flex items-center justify-between shadow-xl relative overflow-hidden group">
            <div className="absolute right-0 bottom-0 translate-x-3 translate-y-3 opacity-5 group-hover:opacity-10 transition duration-300">
              <Layers className="w-24 h-24 text-indigo-400" />
            </div>
            <div className="flex flex-col gap-1.5 z-10">
              <span className="font-mono text-[10px] uppercase text-zinc-500 tracking-wider">Studio Processes</span>
              <span className="font-mono text-2xl font-bold text-white tracking-tight">{metrics.requestsCount}</span>
              <span className="font-sans text-[11px] text-zinc-500">Multimodal threads triggered</span>
            </div>
            <div className="p-3 bg-indigo-600/10 rounded-xl text-indigo-400 z-10">
              <Layers className="w-5 h-5" />
            </div>
          </div>

          {/* Card 3: Avg Latency */}
          <div className="bg-zinc-950 border border-zinc-800 p-5 rounded-2xl flex items-center justify-between shadow-xl relative overflow-hidden group">
            <div className="absolute right-0 bottom-0 translate-x-3 translate-y-3 opacity-5 group-hover:opacity-10 transition duration-300">
              <Clock className="w-24 h-24 text-emerald-400" />
            </div>
            <div className="flex flex-col gap-1.5 z-10">
              <span className="font-mono text-[10px] uppercase text-zinc-500 tracking-wider">Average Latency</span>
              <span className="font-mono text-2xl font-bold text-white tracking-tight">{metrics.averageLatencyMs} <span className="text-xs font-normal text-zinc-400">ms</span></span>
              <span className="font-sans text-[11px] text-zinc-500">Live socket proxy turnaround</span>
            </div>
            <div className="p-3 bg-emerald-600/10 rounded-xl text-emerald-400 z-10">
              <Clock className="w-5 h-5" />
            </div>
          </div>

          {/* Card 4: Success Rate */}
          <div className="bg-zinc-950 border border-zinc-800 p-5 rounded-2xl flex items-center justify-between shadow-xl relative overflow-hidden group">
            <div className="absolute right-0 bottom-0 translate-x-3 translate-y-3 opacity-5 group-hover:opacity-10 transition duration-300">
              <ShieldCheck className="w-24 h-24 text-teal-400" />
            </div>
            <div className="flex flex-col gap-1.5 z-10">
              <span className="font-mono text-[10px] uppercase text-zinc-500 tracking-wider">Task Success Rate</span>
              <span className="font-mono text-2xl font-bold text-white tracking-tight">{successRate}%</span>
              <span className="font-sans text-[11px] text-zinc-500">Operational sandbox validation</span>
            </div>
            <div className="p-3 bg-teal-600/10 rounded-xl text-teal-400 z-10">
              <ShieldCheck className="w-5 h-5" />
            </div>
          </div>
        </div>

        {/* Middle row: Latency Chart SVG drawing and system info */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Latency History Graph */}
          <div className="lg:col-span-8 bg-zinc-950 border border-zinc-800 p-6 rounded-2xl flex flex-col gap-4 shadow-xl">
            <div className="flex justify-between items-center">
              <div>
                <h3 className="font-sans font-semibold text-white text-sm">Engine Latency Trends</h3>
                <p className="font-sans text-xs text-zinc-500 mt-0.5">Real-time tracker of Gemini API turnaround delays (all queries)</p>
              </div>
              <span className="font-mono text-[9px] uppercase tracking-wider bg-zinc-9 w border border-zinc-850 px-2 py-1 rounded text-zinc-400">API Turner Logs</span>
            </div>

            {/* Custom Interactive SVG Latency Trendline */}
            <div className="h-48 w-full mt-4 bg-zinc-900/10 rounded-2xl border border-zinc-850 flex items-center justify-center relative overflow-hidden p-6 select-none">
              {metrics.lastRequests.length > 1 ? (
                <svg className="w-full h-full overflow-visible" viewBox="0 0 100 100" preserveAspectRatio="none">
                  <defs>
                    <linearGradient id="latencyGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#8b5cf6" stopOpacity="0.2"/>
                      <stop offset="100%" stopColor="#8b5cf6" stopOpacity="0.0"/>
                    </linearGradient>
                  </defs>
                  
                  {/* Background lines */}
                  <line x1="0" y1="25" x2="100" y2="25" stroke="#27272a" strokeWidth="0.5" strokeDasharray="3 3" />
                  <line x1="0" y1="50" x2="100" y2="50" stroke="#27272a" strokeWidth="0.5" strokeDasharray="3 3" />
                  <line x1="0" y1="75" x2="100" y2="75" stroke="#27272a" strokeWidth="0.5" strokeDasharray="3 3" />

                  {/* SVG line plotter helper based on mock data spacing */}
                  {(() => {
                    const lats = metrics.lastRequests.map(r => r.latency).reverse();
                    const maxLat = Math.max(...lats, 1000);
                    const steps = lats.length - 1;
                    const points = lats.map((val, idx) => {
                      const x = (idx / steps) * 100;
                      // scale y coordinate between 10 (top) and 90 (bottom)
                      const y = 90 - ((val / maxLat) * 80);
                      return `${x},${y}`;
                    }).join(' ');

                    const closedPoints = `0,100 ${points} 100,100`;

                    return (
                      <>
                        <polygon points={closedPoints} fill="url(#latencyGrad)" />
                        <polyline points={points} fill="none" stroke="#8b5cf6" strokeWidth="1.5" className="drop-shadow-[0_2px_8px_rgba(139,92,246,0.5)]" />
                      </>
                    );
                  })()}
                </svg>
              ) : (
                <div className="flex flex-col items-center gap-2 text-center">
                  <Activity className="w-8 h-8 text-zinc-700 animate-pulse" />
                  <span className="font-sans text-xs text-zinc-600">Collecting latency metrics. Initiate queries to populate graph chart.</span>
                </div>
              )}
            </div>
          </div>

          {/* Sandbox configuration details */}
          <div className="lg:col-span-4 bg-zinc-950 border border-zinc-800 p-6 rounded-2xl flex flex-col justify-between shadow-xl">
            <div>
              <h3 className="font-sans font-semibold text-white text-sm">Platform Credentials</h3>
              <p className="font-sans text-xs text-zinc-500 mt-0.5">Workspace integration state</p>
            </div>

            <div className="flex flex-col gap-4 mt-6">
              <div className="p-3 bg-zinc-900/30 border border-zinc-850 rounded-xl flex items-center justify-between">
                <span className="font-mono text-[10px] text-zinc-400">GEMINI_API_KEY</span>
                {process.env.GEMINI_API_KEY ? (
                  <span className="font-mono text-[9px] uppercase tracking-wide bg-emerald-950/25 border border-emerald-900/20 px-2 py-0.5 rounded text-emerald-400">Configured</span>
                ) : (
                  <span className="font-mono text-[9px] uppercase tracking-wide bg-amber-950/25 border border-amber-900/20 px-2 py-0.5 rounded text-amber-400">Sandbox node</span>
                )}
              </div>

              <div className="p-3 bg-zinc-900/30 border border-zinc-850 rounded-xl flex items-center justify-between">
                <span className="font-mono text-[10px] text-zinc-400">APPLET INGRESS</span>
                <span className="font-mono text-[10px] text-violet-400 font-medium">PORT 3000 (Proxy)</span>
              </div>

              <div className="p-3 bg-zinc-900/30 border border-zinc-850 rounded-xl flex items-center justify-between">
                <span className="font-mono text-[10px] text-zinc-400">VITE MODULES</span>
                <span className="font-mono text-[10px] text-zinc-400">Fast Dev Bundle</span>
              </div>
            </div>

            <div className="mt-6 p-3 bg-violet-950/10 border border-violet-950/30 rounded-xl flex items-start gap-2.5">
              <Sparkles className="w-4 h-4 text-violet-400 shrink-0 mt-0.5 animate-pulse" />
              <p className="font-sans text-[10px] text-zinc-500 leading-normal">
                AI Studio automatically parses server-side tokens and outputs tracking telemetry metrics into this secure sandbox dashboard.
              </p>
            </div>
          </div>
        </div>

        {/* Bottom row: Live Request logs */}
        <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-6 shadow-xl flex flex-col gap-4">
          <div className="flex items-center justify-between border-b border-zinc-850 pb-4">
            <div>
              <h3 className="font-sans font-semibold text-white text-sm">System Execution Logs</h3>
              <p className="font-sans text-xs text-zinc-500">Live audit trails of API payloads proxied in this session</p>
            </div>
            <Terminal className="text-zinc-650 w-5 h-5" />
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-zinc-850 font-mono text-[10px] uppercase text-zinc-500 tracking-wider">
                  <th className="pb-3 font-medium">Session ID</th>
                  <th className="pb-3 font-medium">Module Type</th>
                  <th className="pb-3 font-medium">Payload Prompt Snippet</th>
                  <th className="pb-3 font-medium">Transit Status</th>
                  <th className="pb-3 font-medium">Latency Delay (ms)</th>
                  <th className="pb-3 font-medium">Token Weight</th>
                  <th className="pb-3 font-medium">Local Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-850/40 text-zinc-300">
                {metrics.lastRequests.length > 0 ? (
                  metrics.lastRequests.map((req) => (
                    <tr key={req.id} className="hover:bg-zinc-900/10 transition">
                      <td className="py-3 font-mono text-zinc-500">{req.id}</td>
                      <td className="py-3 font-sans font-medium">{req.type}</td>
                      <td className="py-3 max-w-sm truncate text-zinc-400 pr-4">{req.prompt}</td>
                      <td className="py-3">
                        {req.status === 'success' ? (
                          <span className="inline-flex items-center gap-1 bg-emerald-950/20 border border-emerald-900/30 text-emerald-400 font-medium px-2 py-0.5 rounded-full text-[10px]">
                            <CheckCircle2 className="w-3" /> Success
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 bg-red-950/20 border border-red-900/30 text-red-400 font-medium px-2 py-0.5 rounded-full text-[10px]">
                            <AlertCircle className="w-3" /> Failed
                          </span>
                        )}
                      </td>
                      <td className="py-3 font-mono font-medium text-white">{req.latency}ms</td>
                      <td className="py-3 font-mono text-zinc-400">{req.tokensUsed > 0 ? req.tokensUsed : '-'}</td>
                      <td className="py-3 font-mono text-zinc-500">{req.timestamp}</td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-zinc-600 font-sans">
                      Platform logs empty. Initiate a Multimodal Chat prompt or compile synthetic assets in the Media Studio.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
