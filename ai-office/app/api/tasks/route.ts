import { NextRequest, NextResponse } from 'next/server';
import { routeTask } from '@/engine/orchestrator';
import type { TaskRequest } from '@/types/agent';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json() as TaskRequest;

    if (!body.title || !body.description) {
      return NextResponse.json({ error: 'title и description обязательны' }, { status: 400 });
    }

    // Only route (don't execute) — execution requires DB + API key
    const routing = await routeTask(body);

    return NextResponse.json({
      success: true,
      routing,
      message: `Задача направлена в отдел ${routing.department.toUpperCase()}`,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Внутренняя ошибка';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function GET() {
  return NextResponse.json({
    tasks: [],
    total: 0,
    note: 'Подключи DATABASE_URL для хранения задач',
  });
}
