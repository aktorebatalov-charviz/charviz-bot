import {
  pgTable, text, integer, real, boolean,
  timestamp, jsonb, uuid, vector, pgEnum,
  serial, varchar, index,
} from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';

// ─── Enums ────────────────────────────────────────────────────────────────────

export const agentStatusEnum = pgEnum('agent_status', [
  'active', 'working', 'waiting', 'suspended', 'error',
]);

export const taskStatusEnum = pgEnum('task_status', [
  'pending', 'routing', 'assigned', 'in_progress',
  'waiting_approval', 'review', 'completed', 'failed', 'cancelled',
]);

export const taskLevelEnum = pgEnum('task_level', [
  'autonomous',    // Level 1 — no approval needed
  'approval',      // Level 2 — director approval
  'ceo_auth',      // Level 3 — CEO must authorize
]);

export const taskPriorityEnum = pgEnum('task_priority', [
  'low', 'normal', 'high', 'urgent',
]);

export const messagetypeEnum = pgEnum('message_type', [
  'task_assignment', 'task_update', 'research_result',
  'approval_request', 'warning', 'escalation',
  'recommendation', 'completed_result', 'error_report',
]);

export const approvalStatusEnum = pgEnum('approval_status', [
  'pending', 'approved', 'rejected', 'needs_revision',
]);

export const memoryScopeEnum = pgEnum('memory_scope', [
  'agent', 'department', 'company', 'project', 'decision', 'client',
]);

// ─── Departments ──────────────────────────────────────────────────────────────

export const departments = pgTable('departments', {
  id: text('id').primaryKey(), // 'cto', 'coo', 'cmo', etc.
  name: text('name').notNull(),
  description: text('description'),
  directorAgentId: text('director_agent_id'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// ─── Agents ───────────────────────────────────────────────────────────────────

export const agents = pgTable('agents', {
  id: uuid('id').primaryKey().defaultRandom(),
  slug: text('slug').unique().notNull(), // 'cto', 'chief-of-staff', 'mrr-tracker'
  name: text('name').notNull(),
  role: text('role').notNull(),
  departmentId: text('department_id').references(() => departments.id),
  reportsTo: text('reports_to'), // agent slug
  model: text('model').notNull().default('claude-sonnet-5-5'),
  systemInstructions: text('system_instructions').notNull(),
  tools: jsonb('tools').$type<string[]>().default([]),
  status: agentStatusEnum('status').default('active').notNull(),
  capabilities: jsonb('capabilities').$type<string[]>().default([]),
  currentTaskId: uuid('current_task_id'),
  taskLevel: taskLevelEnum('task_level').default('autonomous').notNull(),
  emoji: text('emoji').default('🤖'),
  color: text('color').default('#5BC6F2'),
  instructionsVersion: integer('instructions_version').default(1).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// ─── Tasks ────────────────────────────────────────────────────────────────────

export const tasks = pgTable('tasks', {
  id: uuid('id').primaryKey().defaultRandom(),
  title: text('title').notNull(),
  description: text('description').notNull(),
  status: taskStatusEnum('status').default('pending').notNull(),
  priority: taskPriorityEnum('priority').default('normal').notNull(),
  level: taskLevelEnum('level').default('autonomous').notNull(),
  createdBy: text('created_by').default('ceo').notNull(), // 'ceo' or agent slug
  assignedDepartment: text('assigned_department').references(() => departments.id),
  assignedAgent: text('assigned_agent'), // agent slug
  parentTaskId: uuid('parent_task_id'),
  result: jsonb('result'),
  errorMessage: text('error_message'),
  stepCount: integer('step_count').default(0).notNull(),
  maxSteps: integer('max_steps').default(20).notNull(),
  totalTokensUsed: integer('total_tokens_used').default(0),
  totalCost: real('total_cost').default(0),
  deadline: timestamp('deadline'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  startedAt: timestamp('started_at'),
  completedAt: timestamp('completed_at'),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// ─── Task Steps ───────────────────────────────────────────────────────────────

export const taskSteps = pgTable('task_steps', {
  id: uuid('id').primaryKey().defaultRandom(),
  taskId: uuid('task_id').references(() => tasks.id, { onDelete: 'cascade' }).notNull(),
  agentSlug: text('agent_slug').notNull(),
  action: text('action').notNull(),
  input: jsonb('input'),
  result: jsonb('result'),
  modelUsed: text('model_used'),
  tokensInput: integer('tokens_input').default(0),
  tokensOutput: integer('tokens_output').default(0),
  cost: real('cost').default(0),
  durationMs: integer('duration_ms'),
  success: boolean('success').default(true).notNull(),
  timestamp: timestamp('timestamp').defaultNow().notNull(),
});

// ─── Messages ─────────────────────────────────────────────────────────────────

export const messages = pgTable('messages', {
  id: uuid('id').primaryKey().defaultRandom(),
  senderId: text('sender_id').notNull(), // agent slug or 'ceo'
  recipientId: text('recipient_id').notNull(), // agent slug or 'ceo'
  taskId: uuid('task_id').references(() => tasks.id),
  type: messagetypeEnum('type').notNull(),
  priority: taskPriorityEnum('priority').default('normal').notNull(),
  subject: text('subject'),
  content: jsonb('content').notNull(),
  attachments: jsonb('attachments').$type<string[]>().default([]),
  readAt: timestamp('read_at'),
  timestamp: timestamp('timestamp').defaultNow().notNull(),
});

// ─── Memory ───────────────────────────────────────────────────────────────────

export const memories = pgTable('memories', {
  id: uuid('id').primaryKey().defaultRandom(),
  agentSlug: text('agent_slug'), // null = company-wide
  departmentId: text('department_id'),
  scope: memoryScopeEnum('scope').notNull(),
  title: text('title'),
  content: text('content').notNull(),
  source: text('source'), // 'task:uuid', 'ceo:direct', 'research', etc.
  confidence: real('confidence').default(1.0), // 0-1
  tags: jsonb('tags').$type<string[]>().default([]),
  expiresAt: timestamp('expires_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const memoryEmbeddings = pgTable('memory_embeddings', {
  id: uuid('id').primaryKey().defaultRandom(),
  memoryId: uuid('memory_id').references(() => memories.id, { onDelete: 'cascade' }).notNull(),
  embedding: vector('embedding', { dimensions: 1536 }),
  modelUsed: text('model_used').default('text-embedding-3-small'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// ─── Approvals ────────────────────────────────────────────────────────────────

export const approvals = pgTable('approvals', {
  id: uuid('id').primaryKey().defaultRandom(),
  taskId: uuid('task_id').references(() => tasks.id).notNull(),
  requestingAgent: text('requesting_agent').notNull(),
  action: text('action').notNull(),
  description: text('description').notNull(),
  riskLevel: text('risk_level').default('medium').notNull(), // low/medium/high/critical
  justification: text('justification'),
  risks: jsonb('risks').$type<string[]>().default([]),
  status: approvalStatusEnum('status').default('pending').notNull(),
  ceoNotes: text('ceo_notes'),
  requestedAt: timestamp('requested_at').defaultNow().notNull(),
  resolvedAt: timestamp('resolved_at'),
});

// ─── Briefings ────────────────────────────────────────────────────────────────

export const briefings = pgTable('briefings', {
  id: uuid('id').primaryKey().defaultRandom(),
  date: text('date').notNull(), // 'YYYY-MM-DD'
  status: text('status').default('pending').notNull(), // pending/gathering/ready
  sections: jsonb('sections').default({}),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  completedAt: timestamp('completed_at'),
});

// ─── Audit Logs ───────────────────────────────────────────────────────────────

export const auditLogs = pgTable('audit_logs', {
  id: uuid('id').primaryKey().defaultRandom(),
  actorSlug: text('actor_slug').notNull(), // agent slug or 'ceo'
  action: text('action').notNull(),
  resourceType: text('resource_type'), // 'task', 'agent', 'memory', etc.
  resourceId: text('resource_id'),
  details: jsonb('details'),
  level: taskLevelEnum('level').default('autonomous'),
  timestamp: timestamp('timestamp').defaultNow().notNull(),
});

// ─── Agent Metrics ────────────────────────────────────────────────────────────

export const agentMetrics = pgTable('agent_metrics', {
  id: uuid('id').primaryKey().defaultRandom(),
  agentSlug: text('agent_slug').notNull(),
  period: text('period').notNull(), // 'YYYY-MM-DD' or 'YYYY-MM'
  tasksCompleted: integer('tasks_completed').default(0),
  tasksFailed: integer('tasks_failed').default(0),
  avgQualityScore: real('avg_quality_score'),
  avgDurationMs: integer('avg_duration_ms'),
  totalTokens: integer('total_tokens').default(0),
  totalCost: real('total_cost').default(0),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// ─── Relations ────────────────────────────────────────────────────────────────

export const agentsRelations = relations(agents, ({ one, many }) => ({
  department: one(departments, {
    fields: [agents.departmentId],
    references: [departments.id],
  }),
  tasks: many(tasks),
}));

export const tasksRelations = relations(tasks, ({ one, many }) => ({
  steps: many(taskSteps),
  approval: one(approvals, {
    fields: [tasks.id],
    references: [approvals.taskId],
  }),
  messages: many(messages),
}));

export const memoriesRelations = relations(memories, ({ many }) => ({
  embeddings: many(memoryEmbeddings),
}));
