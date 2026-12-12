// Core agent type definitions for AI OFFICE

export type AgentStatus = 'active' | 'working' | 'waiting' | 'suspended' | 'error';
export type TaskStatus =
  | 'pending' | 'routing' | 'assigned' | 'in_progress'
  | 'waiting_approval' | 'review' | 'completed' | 'failed' | 'cancelled';
export type TaskLevel = 'autonomous' | 'approval' | 'ceo_auth';
export type TaskPriority = 'low' | 'normal' | 'high' | 'urgent';
export type MemoryScope = 'agent' | 'department' | 'company' | 'project' | 'decision' | 'client';

export type ModelId =
  | 'claude-opus-5-5'
  | 'claude-sonnet-5-5'
  | 'claude-haiku-5-5'
  | 'gpt-4o'
  | 'gpt-4o-mini';

export type TaskType =
  | 'strategic_analysis'
  | 'code_development'
  | 'research_web'
  | 'document_writing'
  | 'data_analysis'
  | 'market_research'
  | 'design_creative'
  | 'sales_strategy'
  | 'quality_review'
  | 'classification'
  | 'quick_response'
  | 'verification';

// ─── Agent Definition ─────────────────────────────────────────────────────────

export interface AgentDefinition {
  slug: string;
  name: string;
  role: string;
  department: string;
  reportsTo: string; // agent slug
  model: ModelId;
  emoji: string;
  color: string;
  description: string;
  capabilities: string[];
  systemInstructions: string;
  tools: string[];
  taskLevel: TaskLevel;
  subAgents?: string[]; // slugs of direct reports
}

// ─── Task ─────────────────────────────────────────────────────────────────────

export interface TaskRequest {
  title: string;
  description: string;
  priority?: TaskPriority;
  deadline?: string;
  context?: Record<string, unknown>;
}

export interface TaskResult {
  taskId: string;
  status: TaskStatus;
  summary: string;
  details: unknown;
  artifacts?: TaskArtifact[];
  tokensUsed: number;
  cost: number;
  completedAt: string;
}

export interface TaskArtifact {
  type: 'document' | 'analysis' | 'code' | 'presentation' | 'data';
  title: string;
  content: string;
  mimeType?: string;
}

// ─── Routing ──────────────────────────────────────────────────────────────────

export interface RoutingDecision {
  department: string;
  director: string;
  reasoning: string;
  estimatedSteps: number;
  requiresMultipleDepts: boolean;
  collaboratingDepts?: string[];
  taskLevel: TaskLevel;
}

// ─── Approval ─────────────────────────────────────────────────────────────────

export interface ApprovalRequest {
  taskId: string;
  requestingAgent: string;
  action: string;
  description: string;
  riskLevel: 'low' | 'medium' | 'high' | 'critical';
  justification: string;
  risks: string[];
}

// ─── Memory ───────────────────────────────────────────────────────────────────

export interface MemoryItem {
  id: string;
  agentSlug?: string;
  departmentId?: string;
  scope: MemoryScope;
  title?: string;
  content: string;
  source?: string;
  confidence: number;
  tags: string[];
  createdAt: string;
}

export interface MemorySearchResult extends MemoryItem {
  similarity: number;
}

// ─── Department ───────────────────────────────────────────────────────────────

export interface Department {
  id: string;
  name: string;
  director: string; // agent slug
  description: string;
  employees: string[]; // agent slugs
  color: string;
  emoji: string;
}

// ─── Briefing ─────────────────────────────────────────────────────────────────

export interface BriefingSection {
  department: string;
  director: string;
  completed: string[];
  pending: string[];
  issues: string[];
  opportunities: string[];
  ceoDecisionNeeded: string[];
}

export interface MorningBriefing {
  id: string;
  date: string;
  status: 'pending' | 'gathering' | 'ready';
  sections: Record<string, BriefingSection>;
  completedAt?: string;
}

// ─── Model Gateway ────────────────────────────────────────────────────────────

export interface ModelConfig {
  model: ModelId;
  maxTokens: number;
  temperature: number;
  reasoning: string;
}

// ─── SSE Events ───────────────────────────────────────────────────────────────

export type SSEEventType =
  | 'task_created'
  | 'task_updated'
  | 'task_completed'
  | 'task_failed'
  | 'agent_status_changed'
  | 'approval_requested'
  | 'approval_resolved'
  | 'briefing_ready'
  | 'notification';

export interface SSEEvent {
  type: SSEEventType;
  data: unknown;
  timestamp: string;
}
