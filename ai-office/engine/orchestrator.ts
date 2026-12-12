import { generateText } from 'ai';
import { getAnthropicModel } from './model-gateway';
import { getAgent } from '@/agents/registry';
import type {
  TaskRequest,
  TaskResult,
  RoutingDecision,
  ApprovalRequest,
  AgentDefinition,
  TaskLevel,
} from '@/types/agent';

// ─── Routing prompt ──────────────────────────────────────────────────────────

function buildRoutingPrompt(task: TaskRequest): string {
  return `Ты — Chief of Staff AI OFFICE. Проанализируй запрос CEO и определи маршрутизацию.

ЗАПРОС:
Заголовок: ${task.title}
Описание: ${task.description}
Приоритет: ${task.priority ?? 'normal'}
${task.context ? `Контекст: ${JSON.stringify(task.context)}` : ''}

ОТДЕЛЫ:
- cto: Технический (разработка, код, архитектура)
- coo: Операционный (процессы, координация)
- cmo: Маркетинговый (КП, презентации, тексты)
- cco: Продажи/клиенты (стратегия продаж)
- cao: Аналитический (метрики, MRR, данные)
- cmi: Рыночная разведка (исследование компаний)
- cpo: Продуктовый (Resti roadmap, UX)
- cqa: Качество (верификация, аудит)
- rnd: R&D (AI-исследования, технологии)

УРОВНИ:
- autonomous: исследования, анализ, документы — выполняй сам
- approval: изменение данных, обязательства — требует директора
- ceo_auth: финансы, production, удаление — только CEO

Верни только JSON:
{
  "department": "dept_id",
  "director": "director_slug",
  "taskLevel": "autonomous|approval|ceo_auth",
  "reasoning": "краткое объяснение",
  "estimatedSteps": 3,
  "requiresMultipleDepts": false,
  "collaboratingDepts": []
}`;
}

// ─── Routing ─────────────────────────────────────────────────────────────────

export async function routeTask(task: TaskRequest): Promise<RoutingDecision> {
  const { text } = await generateText({
    model: getAnthropicModel('strategic_analysis'),
    prompt: buildRoutingPrompt(task),
    maxOutputTokens: 512,
  });

  try {
    const raw = text.trim().replace(/^```json\s*/i, '').replace(/```\s*$/, '');
    const parsed = JSON.parse(raw);

    return {
      department: parsed.department ?? 'coo',
      director: parsed.director ?? 'coo',
      taskLevel: (parsed.taskLevel ?? 'autonomous') as TaskLevel,
      reasoning: parsed.reasoning ?? '',
      estimatedSteps: parsed.estimatedSteps ?? 3,
      requiresMultipleDepts: parsed.requiresMultipleDepts ?? false,
      collaboratingDepts: parsed.collaboratingDepts ?? [],
    };
  } catch {
    return {
      department: 'coo',
      director: 'coo',
      taskLevel: 'approval',
      reasoning: 'Не удалось разобрать маршрутизацию — направлено в COO',
      estimatedSteps: 3,
      requiresMultipleDepts: false,
    };
  }
}

// ─── Task execution ──────────────────────────────────────────────────────────

async function executeWithAgent(
  agent: AgentDefinition,
  task: TaskRequest,
  routing: RoutingDecision,
): Promise<TaskResult> {
  const startedAt = Date.now();

  const prompt = `${agent.systemInstructions}

---

ЗАДАЧА: ${task.title}

${task.description}

КОНТЕКСТ: ${routing.reasoning}
ПРИОРИТЕТ: ${task.priority ?? 'normal'}
${task.deadline ? `ДЕДЛАЙН: ${task.deadline}` : ''}

Дай конкретный практически применимый результат на русском языке.`;

  const { text, usage } = await generateText({
    model: getAnthropicModel('code_development'),
    prompt,
    maxOutputTokens: 4096,
  });

  const durationMs = Date.now() - startedAt;
  const totalTokens = usage?.totalTokens ?? 0;

  return {
    taskId: crypto.randomUUID(),
    status: 'completed',
    summary: text.slice(0, 200),
    details: {
      fullResult: text,
      agentSlug: agent.slug,
      department: agent.department,
      model: agent.model,
      durationMs,
    },
    tokensUsed: totalTokens,
    cost: totalTokens * 0.000003,
    completedAt: new Date().toISOString(),
  };
}

// ─── Approval helpers ─────────────────────────────────────────────────────────

export function needsApproval(routing: RoutingDecision): boolean {
  return routing.taskLevel === 'approval' || routing.taskLevel === 'ceo_auth';
}

export function buildApprovalRequest(
  task: TaskRequest,
  routing: RoutingDecision,
): ApprovalRequest {
  return {
    taskId: crypto.randomUUID(),
    requestingAgent: 'chief-of-staff',
    action: task.title,
    description: task.description,
    riskLevel: routing.taskLevel === 'ceo_auth' ? 'high' : 'medium',
    justification: routing.reasoning,
    risks: routing.taskLevel === 'ceo_auth'
      ? ['Операция требует авторизации CEO', 'Необратимые изменения возможны']
      : ['Изменение данных или внешних обязательств'],
  };
}

// ─── Main entry point ─────────────────────────────────────────────────────────

export async function processTask(task: TaskRequest): Promise<{
  routing: RoutingDecision;
  result?: TaskResult;
  approvalRequired?: ApprovalRequest;
}> {
  const routing = await routeTask(task);

  if (needsApproval(routing)) {
    const approvalRequest = buildApprovalRequest(task, routing);
    return { routing, approvalRequired: approvalRequest };
  }

  const agent = getAgent(routing.director);
  if (!agent) {
    throw new Error(`Agent not found: ${routing.director}`);
  }

  const result = await executeWithAgent(agent, task, routing);
  return { routing, result };
}

// ─── Morning briefing ─────────────────────────────────────────────────────────

export async function orchestrateMorningBriefing(): Promise<string> {
  const now = new Date();
  const dateStr = now.toLocaleDateString('ru-RU', {
    timeZone: 'Asia/Almaty',
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
  const timeStr = now.toLocaleTimeString('ru-RU', {
    timeZone: 'Asia/Almaty',
    hour: '2-digit',
    minute: '2-digit',
  });

  const { text } = await generateText({
    model: getAnthropicModel('strategic_analysis'),
    prompt: `Ты — Chief of Staff AI OFFICE. Подготовь утренний брифинг для CEO Aktore.

Дата: ${dateStr}
Время: ${timeStr} (Алматы)

Формат:
1. СТАТУС СИСТЕМЫ — работа агентов, активные задачи
2. RESTI INTELLIGENCE — ключевые метрики CRM
3. ПРИОРИТЕТЫ ДНЯ — 3 главных задачи
4. РЕКОМЕНДАЦИИ — что сделать сегодня

Будь конкретным. Если данных нет — так и скажи.
Пиши на русском. Максимум 300 слов.`,
    maxOutputTokens: 1024,
  });

  return text;
}
