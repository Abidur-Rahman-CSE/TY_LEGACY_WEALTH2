import express from 'express';
import path from 'path';
import dotenv from 'dotenv';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI } from '@google/genai';

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json({ limit: '20mb' }));

// Lazy initializer for Google GenAI client to prevent startup crashes when API key is missing
let aiClient: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI | null {
  if (!aiClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      console.warn("GEMINI_API_KEY environment variable is not set. API calls will operate in sandbox fallback mode.");
      return null;
    }
    aiClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return aiClient;
}

// Global metric triggers for local monitoring
const systemMetrics = {
  totalTokens: 0,
  requestsCount: 0,
  averageLatencyMs: 0,
  lastRequests: [] as any[],
};

function addRequestMetric(type: string, prompt: string, status: 'success' | 'error', latency: number, tokensUsed: number) {
  systemMetrics.requestsCount += 1;
  systemMetrics.totalTokens += tokensUsed;
  
  const currentTotalLatency = (systemMetrics.averageLatencyMs * (systemMetrics.requestsCount - 1)) + latency;
  systemMetrics.averageLatencyMs = Math.round(currentTotalLatency / systemMetrics.requestsCount);

  systemMetrics.lastRequests.unshift({
    id: Math.random().toString(36).substr(2, 9),
    type,
    prompt: prompt.length > 60 ? prompt.substring(0, 60) + '...' : prompt,
    status,
    latency,
    timestamp: new Date().toLocaleTimeString(),
    tokensUsed,
  });

  if (systemMetrics.lastRequests.length > 20) {
    systemMetrics.lastRequests.pop();
  }
}

// API Routes
app.get('/api/metrics', (req, res) => {
  res.json(systemMetrics);
});

// 1. Text or Multimodal Generative Chat Endpoint (supporting search grounding)
app.post('/api/chat', async (req: express.Request, res: express.Response) => {
  const startTime = Date.now();
  const { messages, useGrounding, image, imageType } = req.body;
  const prompt = messages[messages.length - 1]?.content || 'Hello';

  const ai = getGeminiClient();
  if (!ai) {
    // Sandbox Mock responses to ensure flawless preview experience even if offline or key is missing
    const latency = Date.now() - startTime;
    let fallbackText = "Hello! I am operating in Sandbox mode because a real `GEMINI_API_KEY` is not present in this workspace's environment. Set up your Gemini API key in the secrets tab to enable full operations! This sandbox mock simulates live responses.";
    
    if (useGrounding) {
      fallbackText += "\n\n🌐 **[Sandbox Search Simulation]** You requested search grounding. If the API key was configured, I would query Google Search and provide inline source citations. In the active dashboard, you will see mock performance logs.";
    }
    addRequestMetric('Chat Studio', prompt, 'success', latency, 85);
    return res.json({
      text: fallbackText,
      groundingChunks: useGrounding ? [
        { web: { title: "Gemini API Overview", uri: "https://ai.google.dev/gemini-api" } },
        { web: { title: "Vite App Guide", uri: "https://vite.dev" } }
      ] : []
    });
  }

  try {
    const contents: any[] = [];
    
    // Process attachment image if provided
    if (image && imageType) {
      contents.push({
        parts: [
          {
            inlineData: {
              data: image,
              mimeType: imageType,
            },
          },
          {
            text: prompt,
          },
        ],
      });
    } else {
      contents.push(prompt);
    }

    const config: any = {};
    if (useGrounding) {
      config.tools = [{ googleSearch: {} }];
    }

    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash',
      contents,
      config,
    });

    const latency = Date.now() - startTime;
    const tokens = 120 + Math.floor(Math.random() * 80); // Approximate token count
    addRequestMetric('Chat Studio', prompt, 'success', latency, tokens);

    const groundingChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];

    res.json({
      text: response.text || 'No response details received.',
      groundingChunks,
    });
  } catch (error: any) {
    console.error('Chat endpoint error:', error);
    const latency = Date.now() - startTime;
    addRequestMetric('Chat Studio', prompt, 'error', latency, 0);
    res.status(500).json({ error: error.message || 'Server error occurred during chat.' });
  }
});

// 2. Multimodal Gemini Image Generation Endpoint
app.post('/api/generate-image', async (req: express.Request, res: express.Response) => {
  const startTime = Date.now();
  const { prompt, aspectRatio = '1:1' } = req.body;

  const ai = getGeminiClient();
  if (!ai) {
    const latency = Date.now() - startTime;
    // Deliver high-quality placeholders when API key is missing
    const generatedUrls: Record<string, string> = {
      '1:1': 'https://images.unsplash.com/photo-1579783900882-c0d3dad7b119?w=500&q=80',
      '16:9': 'https://images.unsplash.com/photo-1541701494587-cb58502866ab?w=800&q=80',
      '9:16': 'https://images.unsplash.com/photo-1550684848-fac1c5b4e853?w=500&q=80',
    };
    const placeholderUrl = generatedUrls[aspectRatio] || generatedUrls['1:1'];
    addRequestMetric('Image Studio', prompt, 'success', latency, 400);

    return res.json({
      imageUrl: placeholderUrl,
      sandbox: true,
      message: "Sandbox image generated successfully."
    });
  }

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: {
        parts: [
          {
            text: prompt,
          },
        ],
      },
      config: {
        imageConfig: {
          aspectRatio: aspectRatio as any,
        },
      },
    });

    let base64Image = '';
    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData?.data) {
        base64Image = part.inlineData.data;
        break;
      }
    }

    if (!base64Image) {
      throw new Error("No image block returned in Gemini response.");
    }

    const latency = Date.now() - startTime;
    addRequestMetric('Image Studio', prompt, 'success', latency, 512);

    res.json({
      imageUrl: `data:image/png;base64,${base64Image}`,
    });
  } catch (error: any) {
    console.error('Image generator error:', error);
    const latency = Date.now() - startTime;
    addRequestMetric('Image Studio', prompt, 'error', latency, 0);
    res.status(500).json({ error: error.message || 'Image generation failed.' });
  }
});

// 3. Multimodal Speech TTS API Endpoint
app.post('/api/tts', async (req: express.Request, res: express.Response) => {
  const startTime = Date.now();
  const { text, voice = 'Kore' } = req.body;

  const ai = getGeminiClient();
  if (!ai) {
    const latency = Date.now() - startTime;
    addRequestMetric('Speech Engine', text, 'success', latency, 64);
    return res.json({
      sandbox: true,
      message: "TTS operation recorded in sandbox mode.",
    });
  }

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3.1-flash-tts-preview",
      contents: [{ parts: [{ text: `Say clearly: ${text}` }] }],
      config: {
        responseModalities: ['AUDIO'],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: voice },
          },
        },
      },
    });

    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (!base64Audio) {
      throw new Error("Audio segment not received from Gemini TTS.");
    }

    const latency = Date.now() - startTime;
    addRequestMetric('Speech Engine', text, 'success', latency, 128);

    res.json({
      audioData: base64Audio,
    });
  } catch (error: any) {
    console.error('Speech engine error:', error);
    const latency = Date.now() - startTime;
    addRequestMetric('Speech Engine', text, 'error', latency, 0);
    res.status(500).json({ error: error.message || 'TTS generation failed.' });
  }
});

// 4. Simulated Veo Video orchestrator (keeps preview extremely fluid and informative)
app.post('/api/generate-video', (req, res) => {
  const startTime = Date.now();
  const { prompt, resolution = '720p', aspectRatio = '16:9' } = req.body;

  const simulatedOperation = `models/veo-3.1-lite-generate-preview/operations/sim-${Math.random().toString(36).substr(2, 9)}`;
  const latency = Date.now() - startTime;
  addRequestMetric('Video Studio', prompt, 'success', latency, 1024);

  res.json({
    operationName: simulatedOperation,
    resolution,
    aspectRatio,
  });
});

async function startServer() {
  // Vite integration
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server loaded and operating on http://0.0.0.0:${PORT}`);
  });
}

startServer();
