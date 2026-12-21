import {
  AGENT_SYSTEM_INSTRUCTIONS,
  buildProjectContextPrompt,
  determineTeamOrder,
  safeExtractJson,
} from './prompts.ts';
import type {
  AgentTurnPayload,
  AgentTurnResponse,
  MatrixEntry,
  MethodologyArtifact,
  ProviderConfig,
  SingleAgentReply,
  SpecialistAgentId,
  SynthesisArtifact,
} from '../types/research.ts';

function normalizeBaseUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim().replace(/\/+$/, '');
  if (!trimmed) return 'http://localhost:11434/v1';
  if (!/^https?:\/\//i.test(trimmed)) {
    return `http://${trimmed}`;
  }
  return trimmed;
}

export function isValidLocalEndpointUrl(rawUrl: string): boolean {
  try {
    const url = new URL(normalizeBaseUrl(rawUrl));
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
}

export async function testLocalEndpointConnection(
  config: ProviderConfig
): Promise<{ ok: boolean; models: string[]; message: string }> {
  const baseUrl = normalizeBaseUrl(config.localEndpoint);
  if (!isValidLocalEndpointUrl(baseUrl)) {
    return {
      ok: false,
      models: [],
      message: 'Format URL tidak valid. Gunakan awalan http:// atau https://',
    };
  }

  const headers: Record<string, string> = {};
  if (config.localApiKey.trim()) {
    headers.Authorization = `Bearer ${config.localApiKey.trim()}`;
  }

  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 5500);

  try {
    const res = await fetch(`${baseUrl}/models`, {
      method: 'GET',
      headers,
      signal: controller.signal,
    });
    window.clearTimeout(timeout);

    if (!res.ok) {
      return {
        ok: false,
        models: [],
        message: `Endpoint merespons status HTTP ${res.status}. Periksa URL dan konfigurasi server lokal.`,
      };
    }

    const data = (await res.json()) as { data?: Array<{ id?: string }>; models?: Array<{ name?: string }> };
    const modelIds = [
      ...(Array.isArray(data?.data) ? data.data.map((m) => m.id || '').filter(Boolean) : []),
      ...(Array.isArray(data?.models) ? data.models.map((m) => m.name || '').filter(Boolean) : []),
    ];

    return {
      ok: true,
      models: modelIds,
      message:
        modelIds.length > 0
          ? `Terhubung! Ditemukan ${modelIds.length} model lokal.`
          : 'Terhubung ke endpoint lokal.',
    };
  } catch (err) {
    window.clearTimeout(timeout);
    const isAbort = err instanceof DOMException && err.name === 'AbortError';
    return {
      ok: false,
      models: [],
      message: isAbort
        ? 'Koneksi timeout. Pastikan Ollama / llama-server sedang berjalan.'
        : 'Gagal menghubungi endpoint lokal. Pastikan server aktif dan mengizinkan CORS (misal OLLAMA_ORIGINS="*").',
    };
  }
}

function parseLocalReply(agentId: SpecialistAgentId, rawText: string): SingleAgentReply {
  const parsed = safeExtractJson(rawText);
  if (!parsed) {
    return {
      agentId,
      reply: rawText.trim() || 'Model lokal tidak mengembalikan respons teks.',
    };
  }

  const reply =
    typeof parsed.reply === 'string' && parsed.reply.trim()
      ? parsed.reply.trim()
      : rawText.trim();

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

export async function runLocalMultiAgentTurn(
  config: ProviderConfig,
  payload: AgentTurnPayload,
  signal?: AbortSignal
): Promise<AgentTurnResponse> {
  const baseUrl = normalizeBaseUrl(config.localEndpoint);
  if (!isValidLocalEndpointUrl(baseUrl)) {
    throw new Error('URL Endpoint Lokal tidak valid.');
  }
  const model = config.localModel.trim();
  if (!model) {
    throw new Error('Nama model lokal belum diisi pada Pengaturan Endpoint Lokal.');
  }

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (config.localApiKey.trim()) {
    headers.Authorization = `Bearer ${config.localApiKey.trim()}`;
  }

  const sequence: SpecialistAgentId[] =
    payload.targetAgent === 'semua'
      ? determineTeamOrder(payload.userMessage)
      : [payload.targetAgent];

  const replies: SingleAgentReply[] = [];
  const rollingProject = { ...payload.project };
  const rollingHistory = [...payload.history];

  for (const agentId of sequence) {
    const contextPrompt = buildProjectContextPrompt({
      ...payload,
      targetAgent: agentId,
      project: rollingProject,
      history: rollingHistory,
    });

    const response = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers,
      signal,
      body: JSON.stringify({
        model,
        messages: [
          {
            role: 'system',
            content:
              AGENT_SYSTEM_INSTRUCTIONS[agentId] +
              '\nPENTING: Keluarkan HANYA objek JSON murni tanpa awalan atau akhiran teks markdown.',
          },
          {
            role: 'user',
            content: contextPrompt,
          },
        ],
        temperature: 0.3,
      }),
    });

    if (!response.ok) {
      const text = await response.text().catch(() => '');
      throw new Error(
        `Endpoint lokal mengembalikan HTTP ${response.status}${text ? `: ${text.slice(0, 180)}` : ''}`
      );
    }

    const data = (await response.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const rawContent = data?.choices?.[0]?.message?.content ?? '';
    const parsed = parseLocalReply(agentId, rawContent);
    replies.push(parsed);

    if (parsed.methodology) rollingProject.methodology = parsed.methodology;
    if (parsed.matrixEntries && parsed.matrixEntries.length > 0) {
      rollingProject.matrix = parsed.matrixEntries;
    }
    if (parsed.synthesis) rollingProject.synthesis = parsed.synthesis;
    if (parsed.draftMarkdown) rollingProject.draftMarkdown = parsed.draftMarkdown;

    rollingHistory.push({
      role: 'assistant',
      agentId,
      content: parsed.reply,
    });
  }

  return {
    replies,
    usedProvider: 'local',
    modelName: model,
  };
}
