/**
 * Jev Integration Examples for AAAi
 * 
 * Uses @ai-sdk/typesafe-ai with AI SDK v6's experimental_decide API
 * Requires: TYPESAFE_AI_API_KEY or TYPESAFE_API_KEY environment variable
 */

import { createTypeSafeAi, typeSafeAi } from '@ai-sdk/typesafe-ai';
import { experimental_decide } from 'ai';

// ============================================
// Setup: Create TypeSafe client
// ============================================

// Option A: Default client (reads TYPESAFE_AI_API_KEY from env)
const typesafe = typeSafeAi;

// Option B: Custom client with explicit config (recommended for production)
const customTypesafe = createTypeSafeAi({
  apiKey: process.env.TYPESAFE_AI_API_KEY ?? process.env.TYPESAFE_API_KEY,
  // baseURL: 'https://api.typesafe.ai/v1', // default
  // headers: { 'X-Custom-Header': 'value' },
  // fetch: customFetch, // if needed
});

// ============================================
// Example 1: Support Ticket Triage
// ============================================

interface TriageResult {
  requestsRefund: { probability: number };
  severity: { score: number; legend: Record<number, string> };
  department: { choice: string; probabilities: Record<string, number> };
  confidence: Record<string, number>;
}

async function triageSupportTicket(ticketText: string): Promise<TriageResult> {
  const result = await experimental_decide({
    model: customTypesafe.decisionModel('jev-latest'), // or 'jev-1.16.0' for LTS
    state: ticketText,
    questions: {
      requestsRefund: {
        type: 'boolean',
        instructions: 'Is the customer explicitly asking for money back or a refund?',
        trueDescription: 'Customer wants money returned',
        falseDescription: 'Customer is not asking for a refund',
      },
      severity: {
        type: 'score',
        instructions: 'How urgent/severe is this issue from the customer perspective?',
        criteria: [
          'Cosmetic or minor annoyance',
          'Workaround exists but inconvenient',
          'Blocking workflow, no workaround',
          'Critical: data loss, security, or revenue impact',
        ],
      },
      department: {
        type: 'choice',
        instructions: 'Which team should handle this ticket?',
        criteria: {
          billing: { includes: ['refund', 'charge', 'invoice', 'payment', 'billing', 'subscription'] },
          technical: { includes: ['bug', 'crash', 'error', 'broken', 'not working', 'api', 'integration'] },
          account: { includes: ['login', 'password', 'access', 'permission', 'account', 'profile'] },
          sales: { includes: ['upgrade', 'downgrade', 'plan', 'pricing', 'trial', 'demo'] },
          general: null, // catch-all
        },
      },
    },
  });

  return {
    requestsRefund: result.answers.requestsRefund,
    severity: {
      score: result.answers.severity.score,
      legend: result.providerMetadata?.typesafe?.legend?.severity ?? {},
    },
    department: {
      choice: result.answers.department.choice,
      probabilities: result.answers.department.probabilities ?? {},
    },
    confidence: result.providerMetadata?.typesafe?.confidence ?? {},
  };
}

// ============================================
// Example 2: Content Moderation Decision
// ============================================

interface ModerationResult {
  isToxic: { probability: number };
  severity: { score: number };
  action: { choice: 'allow' | 'flag' | 'block' | 'review' };
}

async function moderateContent(content: string): Promise<ModerationResult> {
  const result = await experimental_decide({
    model: customTypesafe.decisionModel('jev-latest'),
    state: { text: content, context: 'user-generated comment' },
    questions: {
      isToxic: {
        type: 'boolean',
        instructions: 'Does this content contain hate speech, harassment, violence, or illegal activity?',
        trueDescription: 'Contains policy-violating content',
        falseDescription: 'Safe content',
      },
      severity: {
        type: 'score',
        instructions: 'How severe is the violation?',
        criteria: ['Borderline', 'Clear violation', 'Severe/egregious'],
      },
      action: {
        type: 'choice',
        instructions: 'What action should be taken?',
        criteria: {
          allow: 'Content is safe',
          flag: 'Borderline - flag for review but allow',
          review: 'Likely violation - hold for human review',
          block: 'Clear violation - block immediately',
        },
      },
    },
  });

  return {
    isToxic: result.answers.isToxic,
    severity: result.answers.severity,
    action: result.answers.action,
  };
}

// ============================================
// Example 3: Agent Loop Decision (continue vs stop)
// ============================================

interface AgentDecision {
  continueWorking: { probability: number };
  nextAction: { choice: string };
}

async function shouldAgentContinue(
  taskDescription: string,
  currentProgress: string,
  availableTools: string[]
): Promise<AgentDecision> {
  const result = await experimental_decide({
    model: customTypesafe.decisionModel('jev-latest'),
    state: {
      task: taskDescription,
      progress: currentProgress,
      availableTools,
    },
    questions: {
      continueWorking: {
        type: 'boolean',
        instructions: 'Should the agent take another step to complete the task?',
        trueDescription: 'Task incomplete, more work needed',
        falseDescription: 'Task complete or blocked',
      },
      nextAction: {
        type: 'choice',
        instructions: 'What should the agent do next?',
        criteria: {
          use_tool: 'Call one of the available tools',
          ask_user: 'Need clarification from user',
          report_complete: 'Task is done',
          report_blocked: 'Cannot proceed without external help',
        },
      },
    },
  });

  return {
    continueWorking: result.answers.continueWorking,
    nextAction: result.answers.nextAction,
  };
}

// ============================================
// Example 4: Structured State with JSON Parts
// ============================================

interface OrderDecision {
  approve: { probability: number };
  riskLevel: { score: number };
  requiresReview: { probability: number };
}

async function evaluateOrder(order: {
  id: string;
  customerId: string;
  items: Array<{ sku: string; qty: number; price: number }>;
  shippingAddress: { country: string; region: string };
  paymentMethod: { type: string; last4: string };
  history: { previousOrders: number; chargebacks: number; returns: number };
}): Promise<OrderDecision> {
  const result = await experimental_decide({
    model: customTypesafe.decisionModel('jev-latest'),
    state: {
      type: 'json',
      value: order, // JSON objects/arrays sent natively
    },
    questions: {
      approve: {
        type: 'boolean',
        instructions: 'Should this order be approved for fulfillment?',
        trueDescription: 'Approve order',
        falseDescription: 'Reject or hold order',
      },
      riskLevel: {
        type: 'score',
        instructions: 'What is the fraud/risk level of this order?',
        criteria: ['Very low', 'Low', 'Medium', 'High', 'Very high'],
      },
      requiresReview: {
        type: 'boolean',
        instructions: 'Does this order require manual human review?',
        trueDescription: 'Flag for manual review',
        falseDescription: 'Auto-process',
      },
    },
  });

  return {
    approve: result.answers.approve,
    riskLevel: result.answers.riskLevel,
    requiresReview: result.answers.requiresReview,
  };
}

// ============================================
// Usage Example
// ============================================

async function main() {
  // Example 1: Support triage
  const ticket = `
    Hi, I was charged twice for my subscription renewal on Jan 15th.
    I see two charges of $49.99 on my credit card statement.
    Please refund the duplicate charge immediately.
  `;

  const triage = await triageSupportTicket(ticket);
  console.log('=== Support Triage ===');
  console.log(`Refund requested: ${(triage.requestsRefund.probability * 100).toFixed(1)}%`);
  console.log(`Severity: ${triage.severity.score}/3 (${triage.severity.legend[triage.severity.score] ?? 'N/A'})`);
  console.log(`Department: ${triage.department.choice} (${Object.entries(triage.department.probabilities).map(([k, v]) => `${k}: ${(v * 100).toFixed(0)}%`).join(', ')})`);
  console.log(`Confidence:`, triage.confidence);

  // Example 2: Content moderation
  const moderation = await moderateContent('This product is terrible and the company sucks!');
  console.log('\n=== Content Moderation ===');
  console.log(`Toxic: ${(moderation.isToxic.probability * 100).toFixed(1)}%`);
  console.log(`Severity: ${moderation.severity.score}/2`);
  console.log(`Action: ${moderation.action.choice}`);

  // Example 3: Agent loop
  const agent = await shouldAgentContinue(
    'Create a new user account and send welcome email',
    'Created user in database, need to send email',
    ['send_email', 'create_user', 'query_db']
  );
  console.log('\n=== Agent Decision ===');
  console.log(`Continue: ${(agent.continueWorking.probability * 100).toFixed(1)}%`);
  console.log(`Next action: ${agent.nextAction.choice}`);

  // Example 4: Order evaluation
  const orderDecision = await evaluateOrder({
    id: 'ORD-12345',
    customerId: 'CUST-789',
    items: [{ sku: 'PRO-001', qty: 2, price: 29.99 }],
    shippingAddress: { country: 'US', region: 'CA' },
    paymentMethod: { type: 'visa', last4: '4242' },
    history: { previousOrders: 12, chargebacks: 0, returns: 1 },
  });
  console.log('\n=== Order Evaluation ===');
  console.log(`Approve: ${(orderDecision.approve.probability * 100).toFixed(1)}%`);
  console.log(`Risk level: ${orderDecision.riskLevel.score}/4`);
  console.log(`Requires review: ${(orderDecision.requiresReview.probability * 100).toFixed(1)}%`);
}

// Run if executed directly
if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch(console.error);
}

export {
  triageSupportTicket,
  moderateContent,
  shouldAgentContinue,
  evaluateOrder,
  type TriageResult,
  type ModerationResult,
  type AgentDecision,
  type OrderDecision,
};