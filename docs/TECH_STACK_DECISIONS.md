# TECH_STACK_DECISIONS — AI OFFICE
**Phase 0 · December 12, 2026**
**Статус: УТВЕРЖДЕНО, готово к Phase 1**

---

## Финальный стек

### Платформа

```
Next.js 15 (TypeScript)
├── App Router
├── React 19
├── API Routes (backend)
├── Server Actions (mutations)
└── Server-Sent Events (real-time)
```

**Почему Next.js, а не чистый Node.js бэкенд:**
- Единая кодовая база для frontend + backend
- Vercel AI SDK интегрируется первоклассно
- Streaming из коробки
- Не нужен отдельный Express/Fastify сервер

---

### Agent Framework: Mastra + Custom Orchestration

```
Слои агентной системы:
┌─────────────────────────────┐
│  Custom Orchestration       │  Chief of Staff, директора, routing
│  (наш код поверх Mastra)    │
├─────────────────────────────┤
│  Mastra                     │  Agent primitives, tools, workflows, RAG, evals
│  (mastra-ai/mastra)         │
├─────────────────────────────┤
│  Vercel AI SDK              │  LLM calls, streaming, tool execution
│  (ai package)               │
├─────────────────────────────┤
│  Anthropic API              │  Claude claude-opus-5-5 / claude-sonnet-5-5 / claude-haiku-5-5
│  + OpenAI fallback          │
└─────────────────────────────┘
```

**Почему не LangGraph:**
- Python-first; TypeScript порт хуже поддерживается
- Высокий порог вхождения для команды разработки
- Привязка к LangChain экосистеме
- Overkill для старта — сложнее кастомизировать оргструктуру

**Почему не OpenAI Agents SDK:**
- Pre-1.0 статус как на Python, так и на TypeScript (август 2026 ⚠️)
- По умолчанию привязан к OpenAI, нам нужен Anthropic
- Менее зрелый чем Mastra для TypeScript

**Почему Mastra:**
- TypeScript-native, 30,159 GitHub stars (верифицировано 12.12.2026)
- Активно разрабатывается (обновлён 12.12.2026)
- Поддерживает Anthropic через Vercel AI SDK
- Workflow engine + RAG + evals в одном пакете
- Нет vendor lock-in на конкретный LLM провайдер
- Маленький, понятный API — легко расширять

---

### LLM: Model Gateway

```typescript
// Концепция Model Gateway
type TaskType =
  | 'strategic_analysis'   // claude-opus-5-5
  | 'code_development'     // claude-sonnet-5-5
  | 'research_web'         // claude-sonnet-5-5 + tools
  | 'document_writing'     // claude-sonnet-5-5
  | 'classification'       // claude-haiku-5-5
  | 'quick_response'       // claude-haiku-5-5
  | 'verification'         // независимый instance
  | 'fallback';            // claude-sonnet-5-5

function selectModel(taskType: TaskType): ModelConfig { ... }
```

**Fallback цепочка:**
1. claude-opus-5-5 → claude-sonnet-5-5 → claude-haiku-5-5 при перегрузке
2. OpenAI GPT-4o как крайний fallback (опционально, добавляется позже)

---

### База данных: PostgreSQL (Neon) + Drizzle ORM

**Почему Neon:**
- Serverless PostgreSQL — платишь за использование
- pgvector из коробки
- Database branching (разные ветки для dev/staging/prod)
- TypeScript-совместимый connection pooling

**Почему Drizzle ORM:**
- TypeScript-first, нет рантайм overhead
- SQL-like синтаксис — понятен разработчикам
- Быстрее Prisma в edge-окружениях
- Schema migrations встроены

**Схема (основные таблицы):**
```sql
-- Реестр агентов
agents (id, name, role, department_id, model, instructions, tools,
        status, created_at, updated_at)

-- Отделы
departments (id, name, director_agent_id, description)

-- Задачи
tasks (id, title, description, status, priority, level,
       created_by, assigned_to, department_id,
       created_at, started_at, completed_at, deadline)

-- Шаги выполнения задачи (детальный лог)
task_steps (id, task_id, agent_id, action, result, model_used,
            tokens_input, tokens_output, cost, timestamp)

-- Сообщения между агентами
messages (id, sender_id, recipient_id, task_id, type, priority,
          content, attachments, status, timestamp)

-- Память агентов (многоуровневая)
memories (id, agent_id, scope, content, source, confidence,
          created_at, expires_at)

-- Векторные эмбеддинги памяти
memory_embeddings (id, memory_id, embedding vector(1536),
                   model_used, created_at)

-- Запросы на согласование
approvals (id, task_id, agent_id, action, description, risk_level,
           justification, status, requested_at, resolved_at, resolved_by)

-- Аудит лог
audit_logs (id, actor_id, action, resource_type, resource_id,
            details, ip, timestamp)

-- Утренние совещания
briefings (id, date, status, sections jsonb, completed_at)

-- Метрики агентов
agent_metrics (id, agent_id, period, tasks_completed, tasks_failed,
               avg_quality_score, total_tokens, total_cost, updated_at)
```

---

### Task Queue: BullMQ + Redis

```
Redis (Upstash serverless) ← хранит очереди
BullMQ ← TypeScript API для очередей

Очереди:
├── chief-of-staff     — входящие задачи от CEO
├── director:{dept}    — задачи для каждого директора (9 очередей)
├── specialist:{id}    — задачи для конкретных сотрудников
├── approvals          — задачи, ожидающие согласования
├── briefing           — утренние брифинги
└── dead-letter        — задачи с критическими ошибками
```

**Настройки надёжности:**
- Retry: exponential backoff, до 3 попыток
- Timeout: 5 минут per задача для агентов, 30 сек для routing
- Concurrency: не более 5 агентов параллельно на отдел (настраивается)
- Dead letter queue: задачи которые не удалось выполнить 3 раза
- Rate limiting: лимит вызовов моделей на отдел/час

---

### Real-time: Server-Sent Events (SSE)

**Почему не WebSocket:**
- SSE проще — только сервер → клиент
- Нет проблем с прокси и firewall
- Next.js поддерживает SSE через Response.body / ReadableStream
- Для AI Office достаточно: клиент только читает статусы

```
CEO Dashboard (браузер)
        ↑
        │  SSE stream
        │  /api/stream/tasks
        │  /api/stream/notifications
        │
Next.js (сервер)
        │
        │  Polling Redis Pub/Sub
        │
Redis ← BullMQ events
```

---

### Auth: Auth.js v5

Один пользователь (CEO). Простая конфигурация:
- Email magic link или GitHub OAuth
- JWT session
- Middleware защита всех /api и /dashboard роутов

---

### Observability: Langfuse (self-hosted или cloud free tier)

```
Langfuse traces:
├── Каждый вызов Claude API
├── Tool executions
├── Task start/end
├── Memory reads/writes
└── Approval requests
```

**Интеграция:** Mastra + Langfuse SDK. Пишем wrapper вокруг Model Gateway.

---

### UI: Shadcn/ui + Tailwind CSS v4

**Почему shadcn/ui:**
- Не библиотека а коллекция копируемых компонентов
- Нет version lock-in
- TypeScript-first
- Доступность (a11y) из коробки
- Легко кастомизировать под корпоративный стиль

**Дизайн-система AI OFFICE:**
- Primary: тёмная тема (Dark mode default)
- Accent: Resti lime green `#C5F23A` (сохраняем брендинг)
- Typography: Inter
- Charts: Recharts (TypeScript-friendly)
- Icons: Lucide Icons

---

### Deployment: Railway

**Почему Railway:**
- PostgreSQL addon (не нужен отдельный Neon аккаунт)
- Redis addon
- Next.js из коробки
- Дешевле Vercel для persistence workloads
- Docker-based deployment
- Нет cold starts (в отличие от serverless)

**Альтернатива:** Vercel (только frontend/API) + Neon + Upstash (если Railway не устраивает)

---

## Структура проекта

```
ai-office/  (внутри charviz-bot репозитория или новый репозиторий)
├── src/
│   ├── app/                    — Next.js App Router pages
│   │   ├── (auth)/             — login
│   │   ├── (dashboard)/        — CEO dashboard pages
│   │   │   ├── page.tsx        — Executive Dashboard
│   │   │   ├── organization/   — структура организации
│   │   │   ├── tasks/          — Task Center
│   │   │   ├── approvals/      — Approval Center
│   │   │   ├── briefing/       — Morning Briefing
│   │   │   ├── agents/         — реестр агентов
│   │   │   ├── analytics/      — аналитика
│   │   │   ├── intelligence/   — Resti + Market Intelligence
│   │   │   ├── studio/         — Marketing Studio
│   │   │   └── settings/       — настройки
│   │   └── api/
│   │       ├── tasks/          — Task API
│   │       ├── agents/         — Agent API
│   │       ├── approvals/      — Approval API
│   │       ├── stream/         — SSE endpoints
│   │       └── webhooks/       — входящие вебхуки
│   │
│   ├── agents/                 — Agent definitions
│   │   ├── chief-of-staff.ts   — Оркестратор
│   │   ├── departments/
│   │   │   ├── cto/            — CTO + 10 сотрудников
│   │   │   ├── coo/            — COO + 7 сотрудников
│   │   │   ├── cmo/            — CMO + 10 сотрудников
│   │   │   ├── cco/            — CCO + 6 сотрудников
│   │   │   ├── cao/            — CAO + 7 сотрудников
│   │   │   ├── cmi/            — CMI + 6 сотрудников
│   │   │   ├── cpo/            — CPO + 6 сотрудников
│   │   │   ├── cqa/            — CQA + 6 сотрудников
│   │   │   └── rnd/            — R&D + 6 сотрудников
│   │   └── registry.ts         — Agent Registry
│   │
│   ├── engine/                 — Agent Engine
│   │   ├── orchestrator.ts     — Chief of Staff logic
│   │   ├── model-gateway.ts    — Model selection
│   │   ├── task-runner.ts      — Task execution
│   │   ├── approval-gate.ts    — Approval checking
│   │   ├── quality-check.ts    — CQA integration
│   │   └── workers/            — BullMQ workers
│   │
│   ├── memory/                 — Memory system
│   │   ├── store.ts            — Save/retrieve memories
│   │   ├── search.ts           — Vector search
│   │   └── levels.ts           — Agent/Dept/Company/etc
│   │
│   ├── tools/                  — Agent tools
│   │   ├── web-search.ts
│   │   ├── document-writer.ts
│   │   ├── code-executor.ts
│   │   └── resti-connector.ts
│   │
│   ├── db/                     — Database
│   │   ├── schema.ts           — Drizzle schema
│   │   ├── migrations/
│   │   └── queries/
│   │
│   └── lib/                    — Utilities
│       ├── auth.ts
│       ├── queue.ts            — BullMQ setup
│       ├── redis.ts
│       └── langfuse.ts
│
├── docs/                       — Phase 0 documents (этот каталог)
├── tests/                      — Integration tests
├── package.json
├── drizzle.config.ts
├── next.config.ts
└── .env.example
```

---

## Контроль стоимости

| Компонент | Оценочная стоимость/месяц |
|-----------|--------------------------|
| Claude API (Sonnet-5-5, ~500K tokens/день) | $50–150 |
| PostgreSQL (Neon free/starter) | $0–19 |
| Redis (Upstash free tier) | $0–10 |
| Langfuse (self-hosted или free cloud) | $0 |
| Railway hosting | $5–20 |
| **Итого (оценка)** | **$55–200/мес** |

Лимиты по умолчанию (настраиваются):
- Не более 5 агентов параллельно
- Не более 100K tokens/задача
- Hard limit: $50/день на API вызовы
- Alert at: $30/день

---

## Риски и митигации

| Риск | Вероятность | Митигация |
|------|-------------|-----------|
| Агенты зацикливаются | Средняя | Максимальный счётчик шагов на задачу (20), dead letter queue |
| Высокие затраты на API | Средняя | Daily budget limit, cheapest model for routing |
| Mastra API меняется | Низкая | Wrapper layer изолирует наш код от API Mastra |
| Claude API недоступен | Низкая | OpenAI fallback в Model Gateway |
| Агент выполняет Level 3 действие | Низкая | RBAC проверка перед каждым действием, approval gate |
| Prompt injection из внешних данных | Средняя | Всё внешнее содержимое — данные, не инструкции; sandbox для tool calls |

---

## Phase 1 — Следующие шаги

1. Создать Next.js проект (`npx create-next-app@latest ai-office`)
2. Настроить Drizzle + Neon
3. Создать схему БД
4. Auth.js v5 (magic link для CEO)
5. Базовый дизайн-система (Tailwind + Shadcn)
6. Executive Dashboard (skeleton)
7. Agent Registry (CRUD)
8. Первый рабочий агент: Chief of Staff принимает задачу и возвращает план

**После Phase 1:** агенты-директора, Task Center, Approval Center.

---

*Документ составлен: 12 декабря 2026*
*Следующий: Phase 1 — Foundation*
