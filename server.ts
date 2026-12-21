import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';
import {
  AGENT_SYSTEM_INSTRUCTIONS,
  buildProjectContextPrompt,
  determineTeamOrder,
  safeExtractJson,
} from './src/lib/prompts.ts';
import type {
  AgentTurnPayload,
  MatrixEntry,
  MethodologyArtifact,
  SingleAgentReply,
  SpecialistAgentId,
  SynthesisArtifact,
} from './src/types/research.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MODEL_NAME = 'gemini-helium';

const app = express();
app.use(express.json({ limit: '4mb' }));

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY_MISSING');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function getResponseSchema(agentId: SpecialistAgentId): Record<string, unknown> {
  if (agentId === 'agen1') {
    return {
      type: 'object',
      properties: {
        reply: { type: 'string' },
        methodology: {
          type: 'object',
          nullable: true,
          properties: {
            summary: { type: 'string' },
            methodologyType: { type: 'string' },
            methodologyRationale: { type: 'string' },
            researchQuestions: { type: 'array', items: { type: 'string' } },
            objectives: { type: 'array', items: { type: 'string' } },
            conceptualFramework: { type: 'string' },
            variables: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  name: { type: 'string' },
                  role: { type: 'string' },
                  indicators: { type: 'string' },
                },
                required: ['name', 'role', 'indicators'],
              },
            },
            roadmap: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  phase: { type: 'string' },
                  duration: { type: 'string' },
                  activities: { type: 'string' },
                  output: { type: 'string' },
                },
                required: ['phase', 'duration', 'activities', 'output'],
              },
            },
          },
          required: [
            'summary',
            'methodologyType',
            'methodologyRationale',
            'researchQuestions',
            'objectives',
            'conceptualFramework',
            'variables',
            'roadmap',
          ],
        },
      },
      required: ['reply'],
    };
  }

  if (agentId === 'agen2') {
    return {
      type: 'object',
      properties: {
        reply: { type: 'string' },
        matrixEntries: {
          type: 'array',
          nullable: true,
          items: {
            type: 'object',
            properties: {
              id: { type: 'string' },
              citationKey: { type: 'string' },
              authorSource: { type: 'string' },
              year: { type: 'string' },
              method: { type: 'string' },
              keyFindings: { type: 'string' },
              limitationsGap: { type: 'string' },
            },
            required: [
              'id',
              'citationKey',
              'authorSource',
              'year',
              'method',
              'keyFindings',
              'limitationsGap',
            ],
          },
        },
      },
      required: ['reply'],
    };
  }

  if (agentId === 'agen3') {
    return {
      type: 'object',
      properties: {
        reply: { type: 'string' },
        synthesis: {
          type: 'object',
          nullable: true,
          properties: {
            consensus: { type: 'array', items: { type: 'string' } },
            contradictions: { type: 'array', items: { type: 'string' } },
            researchGaps: { type: 'array', items: { type: 'string' } },
            hypotheses: { type: 'array', items: { type: 'string' } },
            criticalAnalysis: { type: 'string' },
          },
          required: ['consensus', 'contradictions', 'researchGaps', 'hypotheses', 'criticalAnalysis'],
        },
      },
      required: ['reply'],
    };
  }

  return {
    type: 'object',
    properties: {
      reply: { type: 'string' },
      draftMarkdown: { type: 'string', nullable: true },
    },
    required: ['reply'],
  };
}

function normalizeAgentReply(
  agentId: SpecialistAgentId,
  rawText: string
): SingleAgentReply {
  const parsed = safeExtractJson(rawText);
  if (!parsed) {
    return {
      agentId,
      reply: rawText.trim() || 'Agen selesai memproses namun tidak mengembalikan teks.',
    };
  }

  const reply =
    typeof parsed.reply === 'string' && parsed.reply.trim()
      ? parsed.reply.trim()
      : 'Pembaruan artefak telah selesai disusun.';

  const result: SingleAgentReply = { agentId, reply };

  if (agentId === 'agen1' && parsed.methodology && typeof parsed.methodology === 'object') {
    result.methodology = parsed.methodology as MethodologyArtifact;
  }
  if (agentId === 'agen2' && Array.isArray(parsed.matrixEntries)) {
    result.matrixEntries = parsed.matrixEntries.filter(
      (entry): entry is MatrixEntry =>
        Boolean(entry && typeof entry === 'object' && 'authorSource' in entry)
    );
  }
  if (agentId === 'agen3' && parsed.synthesis && typeof parsed.synthesis === 'object') {
    result.synthesis = parsed.synthesis as SynthesisArtifact;
  }
  if (agentId === 'agen4' && typeof parsed.draftMarkdown === 'string' && parsed.draftMarkdown.trim()) {
    result.draftMarkdown = parsed.draftMarkdown.trim();
  }

  return result;
}

async function runSingleGeminiAgent(
  ai: GoogleGenAI,
  agentId: SpecialistAgentId,
  payload: AgentTurnPayload
): Promise<SingleAgentReply> {
  const contextPrompt = buildProjectContextPrompt(payload);
  const systemInstruction = AGENT_SYSTEM_INSTRUCTIONS[agentId];

  let lastError: unknown;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const interaction = await ai.interactions.create({
        model: MODEL_NAME,
        input: contextPrompt,
        system_instruction: systemInstruction,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: getResponseSchema(agentId),
        },
        generation_config: {
          thinking_level: 'medium',
        },
      });

      const rawText = interaction.output_text ?? '';
      return normalizeAgentReply(agentId, rawText);
    } catch (err) {
      lastError = err;
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes('API_KEY') || msg.includes('PERMISSION_DENIED') || msg.includes('403')) {
        throw err;
      }
      if (attempt === 0) {
        await new Promise((r) => setTimeout(r, 700));
      }
    }
  }
  throw lastError;
}

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    geminiConfigured: Boolean(process.env.GEMINI_API_KEY),
    model: MODEL_NAME,
  });
});

app.post('/api/chat', async (req, res) => {
  try {
    const body = req.body as Partial<AgentTurnPayload> | undefined;
    if (!body || typeof body.userMessage !== 'string' || !body.userMessage.trim()) {
      res.status(400).json({ error: 'Pesan pengguna tidak boleh kosong.' });
      return;
    }

    const validTargets = new Set(['semua', 'agen1', 'agen2', 'agen3', 'agen4']);
    const targetAgent =
      typeof body.targetAgent === 'string' && validTargets.has(body.targetAgent)
        ? (body.targetAgent as AgentTurnPayload['targetAgent'])
        : 'semua';

    const payload: AgentTurnPayload = {
      targetAgent,
      userMessage: body.userMessage.trim().slice(0, 12000),
      project: {
        title: typeof body.project?.title === 'string' ? body.project.title.slice(0, 400) : '',
        researchType: body.project?.researchType ?? 'Riset Akademik/Jurnal',
        sources: Array.isArray(body.project?.sources) ? body.project.sources.slice(0, 40) : [],
        matrix: Array.isArray(body.project?.matrix) ? body.project.matrix.slice(0, 60) : [],
        methodology: body.project?.methodology ?? null,
        synthesis: body.project?.synthesis ?? null,
        draftMarkdown:
          typeof body.project?.draftMarkdown === 'string'
            ? body.project.draftMarkdown.slice(0, 30000)
            : '',
      },
      history: Array.isArray(body.history) ? body.history.slice(-12) : [],
    };

    const ai = getGeminiClient();
    const sequence: SpecialistAgentId[] =
      targetAgent === 'semua' ? determineTeamOrder(payload.userMessage) : [targetAgent];

    const replies: SingleAgentReply[] = [];
    const rollingProject = { ...payload.project };
    const rollingHistory = [...payload.history];

    for (const agentId of sequence) {
      const turnPayload: AgentTurnPayload = {
        ...payload,
        targetAgent: agentId,
        project: rollingProject,
        history: rollingHistory,
      };

      const agentReply = await runSingleGeminiAgent(ai, agentId, turnPayload);
      replies.push(agentReply);

      if (agentReply.methodology) {
        rollingProject.methodology = agentReply.methodology;
      }
      if (agentReply.matrixEntries && agentReply.matrixEntries.length > 0) {
        rollingProject.matrix = agentReply.matrixEntries;
      }
      if (agentReply.synthesis) {
        rollingProject.synthesis = agentReply.synthesis;
      }
      if (agentReply.draftMarkdown) {
        rollingProject.draftMarkdown = agentReply.draftMarkdown;
      }

      rollingHistory.push({
        role: 'assistant',
        agentId,
        content: agentReply.reply,
      });
    }

    res.json({
      replies,
      usedProvider: 'gemini',
      modelName: MODEL_NAME,
    });
  } catch (err) {
    const rawMsg = err instanceof Error ? err.message : 'Terjadi kesalahan pada server.';
    if (rawMsg === 'GEMINI_API_KEY_MISSING') {
      res.status(503).json({
        error:
          'GEMINI_API_KEY belum tersedia di server. Silakan periksa Settings > Secrets atau beralih ke mode Endpoint Lokal Offline.',
      });
      return;
    }
    if (rawMsg.includes('API_KEY_INVALID') || rawMsg.includes('PERMISSION_DENIED') || rawMsg.includes('403')) {
      res.status(403).json({
        error:
          'Kunci Gemini API tidak valid atau tidak memiliki izin. Silakan periksa di panel Settings > Secrets.',
      });
      return;
    }
    if (rawMsg.includes('RESOURCE_EXHAUSTED') || rawMsg.includes('429')) {
      res.status(429).json({
        error:
          'Batas kuota Gemini API sedang tercapai. Tunggu beberapa saat atau gunakan Endpoint Lokal Offline.',
      });
      return;
    }
    res.status(500).json({
      error: `Gagal memproses permintaan AI: ${rawMsg}`,
    });
  }
});

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';
  const distPath = path.resolve(__dirname, 'dist');

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else if (fs.existsSync(distPath)) {
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`RisetFlow server berjalan di http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Gagal menjalankan server RisetFlow:', err);
  process.exit(1);
});
