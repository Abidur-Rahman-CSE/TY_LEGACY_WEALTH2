export interface Message {
  id: string;
  role: 'user' | 'model';
  content: string;
  image?: string;
  groundingChunks?: Array<{
    web?: {
      title: string;
      uri: string;
    };
  }>;
  timestamp: string;
}

export interface RequestLog {
  id: string;
  type: string;
  prompt: string;
  status: 'success' | 'error';
  latency: number;
  timestamp: string;
  tokensUsed: number;
}

export interface MetricData {
  totalTokens: number;
  requestsCount: number;
  averageLatencyMs: number;
  lastRequests: RequestLog[];
}

export type ActiveTab = 'chat' | 'studio' | 'dashboard';
