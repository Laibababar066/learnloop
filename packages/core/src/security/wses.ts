export type WsesStatus = 'Verified' | 'Implemented' | 'Partially Implemented' | 'Planned';

export interface WsesRequirement {
  id: `SR-${string}`;
  title: string;
  component: string;
  weight: number;
  status: WsesStatus;
}

export interface WsesComponentRank {
  component: string;
  score: number;
  verified: number;
  implemented: number;
  partial: number;
  planned: number;
  requirements: number;
}

export interface WsesResult {
  overallScore: number;
  weightedCoverage: number;
  totalRequirements: number;
  components: WsesComponentRank[];
}

const STATUS_SCORE: Record<WsesStatus, number> = {
  Verified: 1,
  Implemented: 0.75,
  'Partially Implemented': 0.5,
  Planned: 0,
};

export const WSES_REQUIREMENTS: WsesRequirement[] = [
  { id: 'SR-01', title: 'Argon2id password protection', component: 'Authentication', weight: 3, status: 'Implemented' },
  { id: 'SR-02', title: 'Hashed, expiring OTP verification', component: 'Authentication', weight: 3, status: 'Implemented' },
  { id: 'SR-03', title: 'Rate limiting and lockout', component: 'Authentication', weight: 3, status: 'Verified' },
  { id: 'SR-04', title: 'Secure password reset', component: 'Authentication', weight: 3, status: 'Implemented' },
  { id: 'SR-05', title: 'DB-backed secure sessions', component: 'Authentication', weight: 3, status: 'Implemented' },
  { id: 'SR-06', title: 'CSRF origin and token protection', component: 'Web Security', weight: 3, status: 'Verified' },
  { id: 'SR-07', title: 'Role-based access control', component: 'Authorization', weight: 3, status: 'Implemented' },
  { id: 'SR-08', title: 'Object-level authorization', component: 'Authorization', weight: 3, status: 'Verified' },
  { id: 'SR-09', title: 'Zod input validation', component: 'Web Security', weight: 3, status: 'Verified' },
  { id: 'SR-10', title: 'Output encoding and CSP', component: 'Web Security', weight: 3, status: 'Verified' },
  { id: 'SR-11', title: 'Parameterized Prisma queries', component: 'Database', weight: 3, status: 'Verified' },
  { id: 'SR-12', title: 'Security response headers', component: 'Web Security', weight: 3, status: 'Verified' },
  { id: 'SR-13', title: 'Upload type and magic-byte validation', component: 'Storage', weight: 3, status: 'Verified' },
  { id: 'SR-14', title: 'Private randomized storage', component: 'Storage', weight: 3, status: 'Verified' },
  { id: 'SR-15', title: 'Malware scan and quarantine hook', component: 'Storage', weight: 3, status: 'Implemented' },
  { id: 'SR-16', title: 'Signed entitled downloads', component: 'Storage', weight: 3, status: 'Implemented' },
  { id: 'SR-17', title: 'Watermarked page-limited previews', component: 'Storage', weight: 3, status: 'Partially Implemented' },
  { id: 'SR-18', title: 'Server-side pricing', component: 'Transactions', weight: 2, status: 'Implemented' },
  { id: 'SR-19', title: 'Payment idempotency', component: 'Transactions', weight: 2, status: 'Implemented' },
  { id: 'SR-20', title: 'Transaction state machine', component: 'Transactions', weight: 3, status: 'Implemented' },
  { id: 'SR-21', title: 'Append-only ledger', component: 'Transactions', weight: 3, status: 'Implemented' },
  { id: 'SR-22', title: 'Review eligibility uniqueness', component: 'Trust & Reviews', weight: 2, status: 'Implemented' },
  { id: 'SR-23', title: 'Review anomaly flagging', component: 'Trust & Reviews', weight: 2, status: 'Planned' },
  { id: 'SR-24', title: 'Messaging authorization and limits', component: 'Messaging', weight: 3, status: 'Implemented' },
  { id: 'SR-25', title: 'Reporting flow', component: 'Moderation', weight: 3, status: 'Implemented' },
  { id: 'SR-26', title: 'Privacy and account deletion', component: 'Privacy', weight: 2, status: 'Implemented' },
  { id: 'SR-27', title: 'Tamper-evident audit chain', component: 'Audit', weight: 3, status: 'Implemented' },
  { id: 'SR-28', title: 'Separated TOTP admin app', component: 'Administration', weight: 3, status: 'Implemented' },
  { id: 'SR-29', title: 'Secret and error handling', component: 'Operations', weight: 3, status: 'Verified' },
  { id: 'SR-30', title: 'Dependency and static analysis', component: 'Operations', weight: 3, status: 'Partially Implemented' },
  { id: 'SR-31', title: 'Enumeration resistance', component: 'Authorization', weight: 2, status: 'Implemented' },
  { id: 'SR-32', title: 'Student verification', component: 'Administration', weight: 3, status: 'Implemented' },
];

export function calculateWses(requirements: WsesRequirement[] = WSES_REQUIREMENTS): WsesResult {
  const totalWeight = requirements.reduce((sum, item) => sum + item.weight, 0);
  const earnedWeight = requirements.reduce((sum, item) => sum + item.weight * STATUS_SCORE[item.status], 0);
  const weightedCoverage = totalWeight === 0 ? 0 : earnedWeight / totalWeight;

  const names = [...new Set(requirements.map((item) => item.component))];
  const components = names.map((component) => {
    const items = requirements.filter((item) => item.component === component);
    const componentWeight = items.reduce((sum, item) => sum + item.weight, 0);
    const componentEarned = items.reduce((sum, item) => sum + item.weight * STATUS_SCORE[item.status], 0);
    const count = (status: WsesStatus) => items.filter((item) => item.status === status).length;
    return {
      component,
      score: componentWeight === 0 ? 0 : componentEarned / componentWeight,
      verified: count('Verified'),
      implemented: count('Implemented'),
      partial: count('Partially Implemented'),
      planned: count('Planned'),
      requirements: items.length,
    };
  }).sort((a, b) => b.score - a.score || a.component.localeCompare(b.component));

  return {
    overallScore: Math.round(weightedCoverage * 100),
    weightedCoverage,
    totalRequirements: requirements.length,
    components,
  };
}
