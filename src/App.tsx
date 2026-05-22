import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import Sidebar from './components/Sidebar';
import WorkspaceTab from './components/WorkspaceTab';
import StudioTab from './components/StudioTab';
import DashboardTab from './components/DashboardTab';
import { ActiveTab, MetricData, RequestLog } from './types';

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('chat');
  const [pingLatency, setPingLatency] = useState(0);

  // Global Session Metrics
  const [metrics, setMetrics] = useState<MetricData>({
    totalTokens: 0,
    requestsCount: 0,
    averageLatencyMs: 0,
    lastRequests: [],
  });

  // Fetch performance indicators from server API endpoint
  const loadPerformanceMetrics = async () => {
    try {
      const startTime = Date.now();
      const res = await fetch('/api/metrics');
      const data = await res.json();
      const elapsed = Date.now() - startTime;
      
      setPingLatency(elapsed);
      setMetrics(data);
    } catch (err) {
      console.warn("Metrics readout failed. Operates in disconnected template state.");
    }
  };

  // Poll metrics on mount to maintain live telemetry indicators
  useEffect(() => {
    loadPerformanceMetrics();
    const interval = setInterval(loadPerformanceMetrics, 6000);
    return () => clearInterval(interval);
  }, []);

  // Update client logs instantly for smoother feedback loop
  const handleAddNewLog = (type: string, prompt: string, status: 'success' | 'error', latency: number, tokens: number) => {
    const newLog: RequestLog = {
      id: Math.random().toString(36).substr(2, 9),
      type,
      prompt: prompt.length > 65 ? prompt.substring(0, 65) + '...' : prompt,
      status,
      latency,
      timestamp: new Date().toLocaleTimeString(),
      tokensUsed: tokens,
    };

    setMetrics((prev) => {
      const updatedRequests = [newLog, ...prev.lastRequests].slice(0, 20);
      const newCount = prev.requestsCount + 1;
      const currentTotalTokens = prev.totalTokens + tokens;
      const currentAvgLatency = Math.round(((prev.averageLatencyMs * prev.requestsCount) + latency) / newCount);

      return {
        totalTokens: currentTotalTokens,
        requestsCount: newCount,
        averageLatencyMs: currentAvgLatency,
        lastRequests: updatedRequests,
      };
    });
  };

  return (
    <div className="flex w-screen h-screen bg-zinc-950 font-sans text-zinc-300 overflow-hidden select-none">
      {/* Sidebar navigation column */}
      <Sidebar 
        activeTab={activeTab} 
        setActiveTab={setActiveTab} 
        latency={pingLatency} 
      />

      {/* Main rendering canvas with transition hooks */}
      <main className="flex-1 overflow-hidden relative flex flex-col h-full bg-zinc-900 border-l border-zinc-800">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            className="w-full h-full flex flex-col overflow-hidden"
            initial={{ opacity: 0, filter: 'blur(4px)' }}
            animate={{ opacity: 1, filter: 'blur(0px)' }}
            exit={{ opacity: 0, filter: 'blur(4px)' }}
            transition={{ duration: 0.25, ease: 'easeOut' }}
          >
            {activeTab === 'chat' && (
              <WorkspaceTab 
                onAddLog={handleAddNewLog} 
                triggerMetricReload={loadPerformanceMetrics} 
              />
            )}
            {activeTab === 'studio' && (
              <StudioTab 
                onAddLog={handleAddNewLog} 
                triggerMetricReload={loadPerformanceMetrics} 
              />
            )}
            {activeTab === 'dashboard' && (
              <DashboardTab 
                metrics={metrics} 
              />
            )}
          </motion.div>
        </AnimatePresence>
      </main>
    </div>
  );
}
