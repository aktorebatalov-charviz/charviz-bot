# TECHNOLOGY_COMPARISON — AI OFFICE
**Phase 0 · December 12, 2026**

Все данные из публичных источников. ⚠️ = данные сторонних обзоров, не верифицированы напрямую.

---

## Сравнение: Agent Orchestration Frameworks

| Параметр | LangGraph | CrewAI | AG2 | OpenAI Agents SDK | Claude Agent SDK | Mastra |
|----------|-----------|--------|-----|-------------------|------------------|--------|
| **Язык** | Python + JS | Python | Python | Python + JS | TypeScript/Python | TypeScript |
| **Версия** | 1.2.19 (Oct 2026) | ~0.9x | n/a | pre-1.0 ⚠️ | Встроен в Claude Code | latest |
| **GitHub Stars** | >40K ⚠️ | ~35K ⚠️ | ~48K ⚠️ | n/a | n/a | 30,159 ✓ |
| **Лицензия** | MIT | MIT | Apache 2.0 | MIT | Anthropic ToS | Apache 2.0 |
| **Архитектура** | Graph / DAG | Role-based | Conversational | Handoffs | Subagent-based | Workflow/Agent primitives |
| **Durable execution** | ✅ (1.0+) | ⚠️ ограничено | ❌ | ✅ | Частично | ✅ (workflow engine) |
| **Human-in-the-loop** | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| **TypeScript-native** | ⚠️ портирован | ❌ | ❌ | ✅ (python-first) | Частично | ✅ |
| **Multi-LLM** | ✅ | ✅ | ✅ | ⚠️ (default OpenAI) | ❌ (Claude only) | ✅ |
| **Built-in memory** | ❌ (внешний) | ✅ базовая | ✅ базовая | ✅ базовая | Частично | ✅ |
| **Built-in RAG** | ❌ | ❌ | ✅ | ❌ | ❌ | ✅ |
| **Observability** | LangSmith | ❌ | ❌ | Built-in tracing | ❌ | ✅ (evals) |
| **Vendor lock-in** | LangChain | Нет | MS зависимость | OpenAI | Anthropic | Нет |
| **Порог вхождения** | Высокий | Низкий | Средний | Средний | Средний | Средний |
| **Production зрелость** | Высокая | Средняя | Средняя | Средняя | Высокая | Растёт |
| **Сообщество** | Очень большое | Большое | Большое | Среднее | Малое | Растёт |
| **Последнее обновление** | Октябрь 2026 | Активно | Активно | Активно | Активно | 12 дек 2026 ✓ |

---

## Сравнение: Memory Systems

| Параметр | pgvector | Mem0 | Zep/Graphiti | Letta (MemGPT) |
|----------|----------|------|--------------|----------------|
| **Тип** | PostgreSQL extension | Managed/OSS | Temporal knowledge graph | OS-style tiered |
| **Stars** | >12K ✓ | ~59-65K ⚠️ | n/a | n/a |
| **Лицензия** | PostgreSQL | Apache 2.0 | Apache 2.0 | Apache 2.0 |
| **Self-hosting** | ✅ | ✅ | ✅ | ✅ |
| **Managed cloud** | Supabase/Neon | ✅ | ✅ | ✅ |
| **Semantic search** | ✅ | ✅ | ✅ | ✅ |
| **Temporal awareness** | ⚠️ ручная | ⚠️ ограничена | ✅ | ✅ |
| **Graph relations** | ❌ | ⚠️ beta | ✅ | ❌ |
| **Доп. зависимость** | Нет (в PostgreSQL) | Да | Да | Да |
| **Оценка для AI OFFICE** | **ПЕРВЫЙ ВЫБОР** | Второй | Опция для будущего | Нет |

**Решение:** pgvector внутри основной PostgreSQL. Нет дополнительных сервисов, проще поддержка.

---

## Сравнение: Task Queue

| Параметр | BullMQ | Inngest | Temporal | pg-boss |
|----------|--------|---------|---------|---------|
| **Язык** | TypeScript/JS | TypeScript/JS | Go/multi | TypeScript/JS |
| **Зависимость** | Redis | Нет (или self-host) | Отдельный сервер | PostgreSQL |
| **Durable** | ✅ | ✅ | ✅ | ✅ |
| **Delay/schedule** | ✅ | ✅ | ✅ | ✅ |
| **Retry/backoff** | ✅ | ✅ | ✅ | ✅ |
| **Dashboard** | Bull Board | ✅ встроен | ✅ встроен | ❌ |
| **Stars GitHub** | ~15K ✓ | ~8K ✓ | ~12K ✓ | ~2K ✓ |
| **Сложность** | Низкая | Низкая | Высокая | Низкая |
| **Оценка** | **ПЕРВЫЙ ВЫБОР** | Второй | Слишком сложный | Опция |

**Решение:** BullMQ + Redis (Upstash для managed или self-hosted). Проверен в production.

---

## Сравнение: Observability

| Параметр | Langfuse | LangSmith | Arize Phoenix | OpenObserve |
|----------|----------|-----------|---------------|-------------|
| **Open source** | ✅ MIT | ❌ (SDK MIT) | ✅ Apache 2.0 | ✅ AGPL 3.0 |
| **Self-hosting** | ✅ | ❌ Enterprise | ✅ | ✅ |
| **LLM tracing** | ✅ | ✅ | ✅ | ✅ |
| **Evaluation** | ✅ | ✅ | ✅ | ⚠️ |
| **Provider-agnostic** | ✅ | ⚠️ LangChain focus | ✅ | ✅ |
| **Owned by** | ClickHouse (jan 2026) | LangChain | Arize AI | OpenObserve |
| **Оценка** | **ПЕРВЫЙ ВЫБОР** | Нет (закрытый) | Второй | Нет |

---

## Сравнение: Database

| Параметр | PostgreSQL (Neon) | PostgreSQL (Supabase) | PlanetScale | MongoDB |
|----------|--------------------|----------------------|-------------|---------|
| **pgvector** | ✅ | ✅ | ❌ | ⚠️ Atlas |
| **Serverless** | ✅ | ✅ | ✅ | ✅ |
| **Free tier** | ✅ 10GB | ✅ 500MB | ✅ | ✅ |
| **TypeScript ORM** | Prisma/Drizzle | Prisma/Drizzle | Prisma | Mongoose |
| **Branching** | ✅ | ❌ | ✅ | ❌ |
| **Edge** | ✅ Neon serverless | ⚠️ | ❌ | ❌ |
| **Оценка** | **ПЕРВЫЙ ВЫБОР** | Второй | Нет pgvector | Нет |

**Решение:** Neon (PostgreSQL serverless). Branching для разработки, pgvector из коробки.

---

## Сравнение: Frontend Framework

| Параметр | Next.js 15/16 | Remix | SvelteKit | Nuxt 3 |
|----------|---------------|-------|-----------|--------|
| **TypeScript** | ✅ | ✅ | ✅ | ✅ |
| **SSR/SSG** | ✅ | ✅ | ✅ | ✅ |
| **API Routes** | ✅ | ✅ | ✅ | ✅ |
| **AI SDK совместимость** | ✅ первоклассная | ✅ | ⚠️ | ⚠️ |
| **Экосистема** | Огромная | Большая | Средняя | Средняя |
| **Деплой** | Vercel, Railway, self | Fly.io, Railway | Cloudflare, Railway | Vercel, Railway |
| **Оценка** | **ПЕРВЫЙ ВЫБОР** | Второй | Нет | Нет |

---

## Сравнение: Auth

| Параметр | Auth.js v5 (NextAuth) | Clerk | Supabase Auth | Custom JWT |
|----------|----------------------|-------|---------------|------------|
| **Бесплатно** | ✅ | ⚠️ 10K MAU | ⚠️ 50K MAU | ✅ |
| **Self-hosted** | ✅ | ❌ | ❌ | ✅ |
| **Next.js** | ✅ первоклассная | ✅ | ✅ | ✅ |
| **RBAC** | ✅ кастомная | ✅ | ✅ | ✅ |
| **Сложность** | Средняя | Низкая | Низкая | Высокая |
| **Оценка** | **ПЕРВЫЙ ВЫБОР** | Второй | Третий | Нет |

**Решение:** Auth.js v5. Нет vendor lock-in, single user (CEO) = trivial auth.

---

## Итоговая матрица выбора

| Категория | Выбор | Причина |
|-----------|-------|---------|
| Framework | Next.js 15 + TypeScript | Экосистема, AI SDK, SSR |
| Agent orchestration | Mastra + кастомная оркестрация | TypeScript-native, 30K stars, активная разработка |
| LLM primary | Anthropic Claude (claude-sonnet-5-5) | Высокое качество, Anthropic экосистема |
| LLM routing | Model Gateway (кастомный) | Выбор модели по типу задачи, fallback |
| Database | PostgreSQL via Neon | pgvector, branching, serverless |
| ORM | Drizzle ORM | TypeScript-first, production-ready |
| Task queue | BullMQ + Redis | Проверен, TypeScript API |
| Memory | pgvector (в основной БД) | Нет лишних зависимостей |
| Auth | Auth.js v5 | Self-hosted, Next.js native |
| Real-time | Server-Sent Events (SSE) | Просто, надёжно, Next.js поддерживает |
| Observability | Langfuse | Open source, self-hostable |
| UI components | Shadcn/ui + Tailwind | Копируемые компоненты, нет lock-in |
| CSS | Tailwind CSS v4 | TypeScript-friendly, production |
| Deployment | Railway или Vercel | Простота, PostgreSQL addon |

---

*Документ составлен: 12 декабря 2026*
