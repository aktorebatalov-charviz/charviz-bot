/**
 * Agent Status API — inspired by samwang0723/agent-office protocol
 *
 * POST /api/agent-status  — agent reports its current state
 * GET  /api/agent-status  — office polls all statuses
 *
 * Real agents (Mastra / orchestrator) can call POST to update their
 * status in the virtual office visualization in real time.
 *
 * Payload: { id, status, task?, progress?, model?, tokensUsed? }
 * Status:  "working" | "thinking" | "idle" | "blocked" | "reviewing"
 */

import { NextRequest, NextResponse } from 'next/server';

// In-memory store (survives request, resets on server restart)
// Replace with Redis (Upstash) once UPSTASH_REDIS_URL is set
export type AgentStatusValue = 'working' | 'thinking' | 'idle' | 'blocked' | 'reviewing';

export interface AgentStatusEntry {
  id: string;
  status: AgentStatusValue;
  task: string;
  progress: number;      // 0–100
  model?: string;
  tokensUsed?: number;
  updatedAt: number;     // Date.now()
}

const store = new Map<string, AgentStatusEntry>();

// Auto-expire entries older than 5 minutes
function cleanStale() {
  const cutoff = Date.now() - 5 * 60 * 1000;
  for (const [key, val] of store) {
    if (val.updatedAt < cutoff) store.delete(key);
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json() as Partial<AgentStatusEntry>;
    if (!body.id || !body.status) {
      return NextResponse.json({ error: 'id и status обязательны' }, { status: 400 });
    }
    const VALID: AgentStatusValue[] = ['working','thinking','idle','blocked','reviewing'];
    if (!VALID.includes(body.status)) {
      return NextResponse.json({ error: `status должен быть одним из: ${VALID.join(', ')}` }, { status: 400 });
    }

    cleanStale();
    store.set(body.id, {
      id:         body.id,
      status:     body.status,
      task:       body.task       ?? '',
      progress:   body.progress   ?? 0,
      model:      body.model,
      tokensUsed: body.tokensUsed,
      updatedAt:  Date.now(),
    });

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: 'Неверный JSON' }, { status: 400 });
  }
}

export async function GET() {
  cleanStale();
  const statuses = Object.fromEntries(store);
  return NextResponse.json({ statuses, count: store.size });
}
