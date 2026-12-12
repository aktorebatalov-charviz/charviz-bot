# AI OFFICE — Исследование рынка и архитектура
**Phase 0 · December 12, 2026**
**Project:** AI OFFICE — цифровая организация Resti
**Owner:** Aktore

---

## 1. Контекст и цели

AI OFFICE — полноценная цифровая организация с ИИ-директорами, отделами и сотрудниками.
Цель — не чат-бот и не демо-дашборд, а работающая корпоративная система, в которой агенты
выполняют профессиональные задачи, координируют работу и предоставляют CEO проверяемые результаты.

---

## 2. Исследование рынка (июль–декабрь 2026)

Исследование проведено на основе официальной документации, GitHub-репозиториев и публичных технических обзоров.
Все звёздные рейтинги и версии — из доступных источников на дату исследования.
Непроверенные показатели помечены ⚠️.

---

### 2.1 Agent Orchestration Frameworks

#### LangGraph
- **Репозиторий:** github.com/langchain-ai/langgraph
- **Версия (на дату исследования):** Python 1.2.19 (октябрь 2026), TypeScript @langchain/langgraph 1.5.1
- **Статус:** Production-ready, стабильный с версии 1.0 (октябрь 2025)
- **Архитектура:** Граф выполнения. Узлы — агенты, рёбра — переходы. Поддерживает подграфы, параллельное выполнение, циклы с условиями.
- **Ключевые возможности (v1.2):**
  - Graceful shutdown с сохранением чекпоинтов
  - Per-node timeouts и error handlers
  - `TimeoutPolicy` для run и idle таймаутов
  - `RunControl` — возобновление выполнения с чекпоинта
  - Durable execution (задача переживает перезапуск)
  - Human-in-the-loop через interrupt-узлы
  - Streaming (token-by-token и event-based)
- **Преимущества:** Зрелая экосистема, максимальный контроль потока, проверен в production
- **Недостатки:** Высокий порог вхождения, Python-первичен (JS портирован), связан с LangChain
- **Стоимость:** MIT (open source), LangGraph Cloud — платный managed
- **Оценка интеграции:** Высокая, особенно для Python-бэкенда. Для TypeScript стек — сложнее.

#### CrewAI
- **Репозиторий:** github.com/joaomdmoura/crewAI
- **Звёзды:** ~35,400 ⚠️ (сторонние данные, апрель 2026)
- **Статус:** Active development, MIT, production-ready для бизнес-пайплайнов
- **Архитектура:** Role-based. Agents + Tasks + Crew. Последовательное и параллельное выполнение.
- **Ключевые возможности:**
  - Декларативное определение ролей и задач
  - Встроенный memory (краткосрочная + долгосрочная + сущностная)
  - Delegation between agents
  - Process: sequential, hierarchical, consensus
  - Human input в любой точке
- **Преимущества:** Быстрый старт, понятная role-based модель, подходит для бизнес-процессов
- **Недостатки:** Меньше контроля над потоком чем LangGraph, Python-only
- **Стоимость:** MIT, CrewAI Enterprise — платный
- **Оценка интеграции:** Средняя. Хорошо для автономных рабочих процессов.

#### AG2 (бывший AutoGen)
- **Репозиторий:** github.com/ag2ai/ag2
- **Звёзды:** ~48,400 ⚠️ (сторонние данные)
- **Статус:** Community fork. Microsoft перевёл оригинальный AutoGen в maintenance mode (февраль 2026), активная разработка — в AG2.
- **Архитектура:** Conversational multi-agent. Агенты общаются через сообщения, могут выполнять код.
- **Ключевые возможности:**
  - Code execution (Python, Bash)
  - GroupChat с модерацией
  - Human-in-the-loop
  - RAG-агенты
- **Преимущества:** Сильный в code-execution сценариях, большое сообщество
- **Недостатки:** Python-only, conversational overhead для нон-конверсационных задач
- **Стоимость:** Apache 2.0
- **Оценка интеграции:** Средняя. Полезен для R&D и code-execution задач.

#### OpenAI Agents SDK
- **Репозиторий:** github.com/openai/openai-agents-python
- **Статус:** Successor to Swarm. По данным источников — pre-1.0 как на Python, так и на TypeScript (август 2026 ⚠️)
- **Архитектура:** Handoffs (передача управления), Agents-as-tools (вызов агента как инструмента)
- **Ключевые возможности:**
  - Guardrails (input/output validation)
  - Session persistence
  - Tracing built-in
  - Subagents preview (апрель 2026)
- **Преимущества:** Официальный SDK от OpenAI, хорошая документация
- **Недостатки:** Не стабилизирован, привязан к OpenAI Responses API, Python-first
- **Стоимость:** MIT (open source), использование требует OpenAI API
- **Оценка интеграции:** Средняя. Не предпочтителен при использовании Anthropic как основного провайдера.

---

### 2.2 Claude Agent SDK (Anthropic)

- **Документация:** code.claude.com/docs/en/agent-sdk/overview
- **Статус:** Production. Развивается как часть Claude Code платформы.
- **Архитектура:** Subagent-based. Claude Code SDK с поддержкой агентского разделения.
- **Ключевые возможности:**
  - Вложенность субагентов: до 3 уровней (настраивается через env)
  - Параллельные субагенты: 20+ одновременно (настраивается)
  - Изолированный context per subagent
  - Dynamic workflows: Claude пишет JS-скрипт оркестрации, который выполняется по субагентам
  - Managed Agents (platform.claude.com): coordinator delegates within one session, 1 уровень
- **Преимущества:** Официальный Anthropic инструмент, тесная интеграция с Claude моделями
- **Недостатки:** Работает внутри Claude Code экосистемы, менее удобен как standalone библиотека
- **Оценка интеграции:** Высокая для Claude Code-based workflows. Не прямой API.

---

### 2.3 TypeScript-Native Agent Frameworks

#### Mastra
- **Репозиторий:** github.com/mastra-ai/mastra
- **Звёзды:** 30,159 (GitHub, 12 декабря 2026 — верифицировано)
- **Forks:** 3,211
- **Последнее обновление:** 12 декабря 2026 (активная разработка)
- **Версия:** Устанавливается через `npm create mastra@latest`
- **Архитектура:** TypeScript-first. Primitives: agents, workflows, RAG, integrations, evals. LLM routing через Vercel AI SDK (поддерживает Anthropic, OpenAI, Gemini, Llama).
- **Ключевые возможности:**
  - Typed tools (TypeScript functions с validation)
  - Workflow engine (DAG-based)
  - Built-in RAG с векторным поиском
  - Agent memory
  - Evals framework
  - Integration clients (type-safe API wrappers)
- **Преимущества:** TypeScript-native, активная разработка, сильная типизация, работает с любым LLM
- **Недостатки:** Менее зрелый чем LangGraph, документация продолжает развиваться
- **Стоимость:** Apache 2.0 (open source)
- **Оценка интеграции:** ВЫСОКАЯ. Оптимален для Next.js TypeScript стека.

#### Vercel AI SDK
- **Документация:** vercel.com/docs/ai-sdk, ai-sdk.dev
- **Версия:** v6 / v7 (июнь 2026 ⚠️)
- **Архитектура:** Primitives layer: `generateText`, `streamText`, `useChat`. Работает с React, Next.js, Node.js.
- **Ключевые возможности:**
  - Провайдер-агностик (Anthropic, OpenAI, Google, и др.)
  - Tool calls с TypeScript типизацией
  - Streaming из коробки
  - Generative UI
  - Vercel Workflow SDK (Vercel-specific, durable execution)
- **Преимущества:** Лучший выбор для AI-функций в Next.js приложении, официально поддерживается Vercel
- **Недостатки:** Workflow SDK привязан к Vercel, тяжёлые multi-agent паттерны требуют дополнительных инструментов
- **Стоимость:** MIT (SDK), Vercel Cloud — платный
- **Оценка интеграции:** ВЫСОКАЯ как нижний LLM-слой. Mastra строится поверх него.

---

### 2.4 Memory Systems

#### pgvector (PostgreSQL)
- **Репозиторий:** github.com/pgvector/pgvector
- **Статус:** Production-stable, встроен в Supabase, Neon, Railway
- **Архитектура:** PostgreSQL extension. Векторные индексы IVFFlat и HNSW.
- **Преимущества:** Единая БД для реляционных и векторных данных, нет зависимости от внешнего сервиса
- **Недостатки:** Менее масштабируем при очень больших корпусах (>10M векторов)
- **Оценка:** РЕКОМЕНДОВАН для AI OFFICE (разумный масштаб)

#### Mem0
- **Репозиторий:** github.com/mem0ai/mem0
- **Звёзды:** ~59,000–65,000 ⚠️ (сторонние данные, конфликтуют)
- **Архитектура:** Экстракция фактов из диалогов → вектор БД. Граф бэкенд доступен.
- **Оценка:** Хорошая опция для managed agent memory. Дополнительная зависимость.

#### Zep / Graphiti
- **Репозиторий:** github.com/getzep/zep
- **Архитектура:** Временной граф знаний. LLM извлекает сущности и связи, хранит с временными метками.
- **Оценка:** Сильнее Mem0 для задач где важно КОГДА что-то произошло. Сложнее в настройке.

---

### 2.5 Observability

#### Langfuse
- **Репозиторий:** github.com/langfuse/langfuse
- **Лицензия:** MIT (open source). Acquired by ClickHouse (январь 2026), остался open source.
- **Архитектура:** Трейсинг LLM-вызовов, сессии, scoring, evaluation.
- **Преимущества:** Self-hostable, бесплатно, provider-agnostic
- **Недостатки:** Нужна отдельная инфраструктура при self-hosting
- **Оценка:** РЕКОМЕНДОВАН. Единственный полноценный open source вариант.

#### LangSmith
- **Статус:** Proprietary, cloud/enterprise. Только SDK open source.
- **Оценка:** Не предпочтителен (vendor lock-in, закрытый).

---

## 3. Архитектура AI OFFICE

### 3.1 Принципиальная схема

```
┌─────────────────────────────────────────────────────────┐
│                   CEO DASHBOARD                         │
│              Next.js Web Application                    │
└───────────────────────┬─────────────────────────────────┘
                        │ HTTP / SSE / WebSocket
┌───────────────────────▼─────────────────────────────────┐
│                 API GATEWAY (Next.js)                   │
│         Auth · Rate Limiting · Request Routing          │
└──────┬─────────┬────────┬────────┬────────┬─────────────┘
       │         │        │        │        │
┌──────▼──┐ ┌───▼───┐ ┌──▼───┐ ┌──▼───┐ ┌──▼──────────┐
│CHIEF OF │ │  CTO  │ │ COO  │ │ CMO  │ │  ...8 more  │
│  STAFF  │ │ Agent │ │ Agent│ │ Agent│ │  Directors  │
│Orchestr.│ └───┬───┘ └──┬───┘ └──┬───┘ └─────────────┘
└──────┬──┘     │        │        │
       │   ┌────▼─────────▼────────▼────────────────────┐
       │   │            AGENT ENGINE                     │
       │   │  Task Queue (BullMQ) · Model Gateway        │
       │   │  Tool Registry · Approval Center            │
       └───►  Communication Bus (Events)                 │
           └────────────────────┬───────────────────────┘
                                │
           ┌────────────────────▼───────────────────────┐
           │             DATA LAYER                      │
           │  PostgreSQL + pgvector · Redis              │
           │  Agent Registry · Memory · Task History     │
           │  Audit Log · Knowledge Base                 │
           └────────────────────────────────────────────┘
```

### 3.2 Agent Engine — детальная схема

```
Задача поступает от CEO
        │
        ▼
┌───────────────┐
│  Chief of     │  → Анализирует задачу
│  Staff (CoS)  │  → Определяет отдел(ы)
│               │  → Создаёт Task Record в БД
└───────┬───────┘
        │
        ▼
┌───────────────┐
│  Task Queue   │  BullMQ / Redis
│  (BullMQ)     │  Приоритет · Задержка · Повтор
└───────┬───────┘
        │
        ▼
┌───────────────┐
│  Director     │  Director Agent (Claude API)
│  Agent        │  → Получает задачу и контекст
│               │  → Определяет сотрудника(ов)
│               │  → Декомпозирует на подзадачи
└───────┬───────┘
        │
        ▼
┌───────────────┐
│  Specialist   │  Worker Agent (Claude API)
│  Agent(s)     │  → Выполняет конкретную задачу
│               │  → Использует инструменты
│               │  → Сохраняет в Memory
└───────┬───────┘
        │
  [Approval Required?]
        │
        ├──YES──► Approval Center → CEO → Continue/Reject
        │
        └──NO───► 
┌───────────────┐
│  Reviewer     │  CQA Agent (отдельный Claude instance)
│  Agent (CQA)  │  → Проверяет качество результата
│               │  → Или возвращает на доработку
└───────┬───────┘
        │
        ▼
┌───────────────┐
│  Result       │  → Сохранение в БД
│  Delivery     │  → Уведомление CEO
│               │  → Обновление Morning Briefing
└───────────────┘
```

### 3.3 Уровни автономии

| Уровень | Действия | Требует |
|---------|----------|---------|
| LEVEL 1 — Autonomous | Исследования, анализ, документы, внутренние отчёты | Ничего |
| LEVEL 2 — Approval | Изменение данных, внешние обязательства, отправка клиентам | Директор |
| LEVEL 3 — CEO Auth | Финансовые операции, удаление данных, production-изменения | Aktore |

### 3.4 Model Gateway

Каждая задача маршрутизируется к подходящей модели:

| Задача | Модель | Причина |
|--------|--------|---------|
| Стратегия, сложный анализ | claude-opus-5-5 | Максимальный reasoning |
| Разработка, код | claude-sonnet-5-5 | Лучший код-баланс |
| Исследование, веб-поиск | claude-sonnet-5-5 + tools | Скорость + качество |
| Классификация, routing | claude-haiku-5-5 | Скорость, стоимость |
| Верификация, проверка | Независимый instance | Независимый взгляд |
| Fallback | claude-sonnet-5-5 | Доступность |

---

## 4. Организационная иерархия (кратко)

```
CEO: Aktore
  └── Chief of Staff (Orchestrator)
        ├── CTO → 10 сотрудников (разработка, архитектура)
        ├── COO → 7 сотрудников (операции, процессы)
        ├── CMO → 10 сотрудников (маркетинг, дизайн, тексты)
        ├── CCO → 6 сотрудников (продажи, клиенты)
        ├── CAO → 7 сотрудников (аналитика, BI)
        ├── CMI → 6 сотрудников (рыночная разведка)
        ├── CPO → 6 сотрудников (продукт, инновации)
        ├── CQA → 6 сотрудников (качество, аудит)
        └── R&D → 6 сотрудников (исследования, AI)
```
Итого: 1 CEO + 1 CoS + 9 директоров + 64 специалиста = **75 агентов**

---

## 5. Данные и хранилище

### PostgreSQL Schema (основные таблицы)

```
agents              — реестр всех агентов
departments         — отделы
tasks               — задачи (история)
task_steps          — шаги выполнения задачи
messages            — коммуникации между агентами
memories            — персональная и корпоративная память
memory_embeddings   — векторные эмбеддинги (pgvector)
approvals           — запросы на согласование
audit_logs          — журнал всех действий
briefings           — утренние совещания
knowledge_base      — корпоративная база знаний
agent_metrics       — метрики эффективности агентов
integrations        — внешние интеграции
```

---

## 6. Веб-приложение

20 страниц CEO-дашборда. Технологии:
- Next.js (TypeScript) + React
- Tailwind CSS
- Server-Sent Events для real-time статусов
- Shadcn/ui как компонентная база
- Dark/Light theme

---

## 7. Безопасность

- RBAC: только CEO имеет доступ к Level 3 действиям
- Агенты изолированы — не могут напрямую вызывать друг друга без Task Bus
- Prompt injection protection: внешний контент обрабатывается как данные, не инструкции
- Все API-ключи в environment variables, не в коде
- Аудит лог каждого действия агента
- Rate limiting на уровне API Gateway
- Возможность остановить одного агента или весь офис

---

## 8. Выводы Phase 0

**Выбранный стек:** TypeScript + Next.js + Vercel AI SDK + Mastra + PostgreSQL + pgvector + BullMQ + Redis + Langfuse

**Ключевые решения:**
1. TypeScript по всему стеку — единый язык, сильная типизация
2. Mastra как agent framework — TypeScript-native, 30K+ stars, активная разработка
3. Anthropic Claude как основная LLM — Model Gateway позволяет добавить OpenAI как fallback
4. PostgreSQL + pgvector вместо отдельного vector store — проще, надёжнее
5. BullMQ для очередей задач — проверен в production, TypeScript API
6. Langfuse для observability — open source, self-hostable
7. Кастомная оркестрация поверх Mastra — не используем LangGraph (Python-first) или OpenAI SDK (vendor lock-in)

**Phase 1 начинается после этого документа.**

---

*Документ составлен: 12 декабря 2026*
*Ревизии фиксируются в git*
