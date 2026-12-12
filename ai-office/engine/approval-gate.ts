import type { ApprovalRequest, TaskLevel } from '@/types/agent';

export type ApprovalStatus = 'pending' | 'approved' | 'rejected';

export interface ApprovalDecision {
  status: ApprovalStatus;
  notes?: string;
  decidedAt?: Date;
  decidedBy?: string;
}

// Rules for what requires approval
const APPROVAL_RULES: Record<string, TaskLevel> = {
  // Always autonomous
  research: 'autonomous',
  analysis: 'autonomous',
  document: 'autonomous',
  report: 'autonomous',
  search: 'autonomous',
  summarize: 'autonomous',

  // Requires director approval
  send_email: 'approval',
  create_task: 'approval',
  update_client: 'approval',
  commit_code: 'approval',
  deploy_staging: 'approval',

  // Requires CEO authorization
  delete_data: 'ceo_auth',
  deploy_production: 'ceo_auth',
  financial_transaction: 'ceo_auth',
  bulk_delete: 'ceo_auth',
  external_api_write: 'ceo_auth',
};

export function classifyAction(action: string): TaskLevel {
  const lower = action.toLowerCase();

  for (const [keyword, level] of Object.entries(APPROVAL_RULES)) {
    if (lower.includes(keyword)) return level;
  }

  // Keywords that always escalate
  if (/delete|удал|уничтож/.test(lower)) return 'ceo_auth';
  if (/production|prod\b/.test(lower)) return 'ceo_auth';
  if (/отправ|send|email|письм/.test(lower)) return 'approval';
  if (/изменить|update|обновить/.test(lower)) return 'approval';

  return 'autonomous';
}

export function formatApprovalRequest(req: ApprovalRequest): string {
  const riskEmoji = req.riskLevel === 'high' ? '🔴' : req.riskLevel === 'medium' ? '🟡' : '🟢';

  return `
${riskEmoji} ЗАПРОС НА ОДОБРЕНИЕ

**Действие:** ${req.action}
**Агент:** ${req.requestingAgent}
**Уровень риска:** ${req.riskLevel}

**Описание:**
${req.description}

**Обоснование:**
${req.justification}

**Риски:**
${req.risks.map(r => `• ${r}`).join('\n')}
  `.trim();
}

export function isAutoApproved(req: ApprovalRequest): boolean {
  // Low-risk research tasks are auto-approved
  return req.riskLevel === 'low' && req.requestingAgent !== 'ceo_auth';
}
