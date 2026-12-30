/**
 * Unified Decision API Examples
 * 
 * Shows how to use the same interface with different backends:
 * - Jev (TypeSafe)
 * - Laya Studio
 * - Laya AI
 * - Self-hosted Laya
 * - AI Gateway (Vercel)
 * 
 * Run: npx tsx examples/decision-unified.ts
 */

import aaai from '../index.js';

const ai = aaai();

// ============================================
// Example 1: Promise-based API (recommended)
// ============================================

async function promiseApiExamples() {
    console.log('=== Promise-based API ===\n');

    const ticket = `
        Hi, I was charged twice for my subscription on Jan 15th.
        Two charges of $49.99 on my card. Please refund the duplicate.
    `;

    // --- Jev (TypeSafe) ---
    console.log('--- Jev (TypeSafe) ---');
    try {
        const result = await ai.decision.triage(ticket, { 
            model: 'JEV_LATEST',
            config: { apikey: process.env.TYPESAFE_AI_API_KEY }
        });
        printTriageResult(result);
    } catch (e) {
        console.log('Error:', e.message);
    }

    // --- Laya Studio ---
    console.log('\n--- Laya Studio ---');
    try {
        const result = await ai.decision.triage(ticket, { 
            model: 'LAYA_ENGLISH',
            config: { apikey: process.env.LAYA_STUDIO_API_KEY }
        });
        printTriageResult(result);
    } catch (e) {
        console.log('Error:', e.message);
    }

    // --- Laya AI ---
    console.log('\n--- Laya AI ---');
    try {
        const result = await ai.decision.triage(ticket, { 
            model: 'LAYA_AI_ENGLISH',
            config: { apikey: process.env.LAYA_AI_API_KEY }
        });
        printTriageResult(result);
    } catch (e) {
        console.log('Error:', e.message);
    }

    // --- Self-hosted Laya ---
    console.log('\n--- Self-hosted Laya ---');
    try {
        const result = await ai.decision.triage(ticket, { 
            model: 'LAYA_SELF_ENGLISH',
            config: { baseurl: 'http://localhost:8000/v1', apikey: process.env.LAYA_API_KEY }
        });
        printTriageResult(result);
    } catch (e) {
        console.log('Error:', e.message);
    }

    // --- AI Gateway ---
    console.log('\n--- AI Gateway (Vercel) ---');
    try {
        const result = await ai.decision.triage(ticket, { 
            model: 'GATEWAY_LAYA',
            config: { gatewayOnly: ['boundless'] }
        });
        printTriageResult(result);
    } catch (e) {
        console.log('Error:', e.message);
    }
}

function printTriageResult(result) {
    console.log(`Refund: ${(result.answers.requestsRefund.probability * 100).toFixed(1)}%`);
    console.log(`Severity: ${result.answers.severity.score}/3 (${result.answers.severity.legend?.[Math.round(result.answers.severity.score)] ?? 'N/A'})`);
    console.log(`Department: ${result.answers.department.choice}`);
    console.log(`  Probabilities:`, result.answers.department.probabilities);
    console.log(`  Confidence: ${result.answers.department.confidence ?? 'N/A'}`);
}

// ============================================
// Example 2: Core decide() with full control
// ============================================

async function coreDecideExample() {
    console.log('\n=== Core decide() ===\n');

    const result = await ai.decision.decide({
        state: {
            orderId: 'ORD-12345',
            customer: { id: 'CUST-789', tier: 'premium', previousOrders: 12 },
            items: [{ sku: 'PRO-001', qty: 2, price: 29.99 }],
            payment: { type: 'visa', last4: '4242', riskScore: 0.1 },
        },
        questions: {
            approve: { 
                type: 'boolean', 
                instructions: 'Approve this order for fulfillment?' 
            },
            riskLevel: { 
                type: 'score', 
                instructions: 'Fraud risk level?', 
                criteria: ['Very Low', 'Low', 'Medium', 'High', 'Critical'] 
            },
            queue: { 
                type: 'choice', 
                instructions: 'Which processing queue?', 
                criteria: { 
                    auto: 'Auto-approve, low risk', 
                    review: 'Manual review needed', 
                    reject: 'High risk, reject' 
                } 
            },
        },
        model: 'JEV_LTS',  // Pin to LTS for production
        config: { apikey: process.env.TYPESAFE_AI_API_KEY }
    });

    console.log('Approve:', (result.answers.approve.probability * 100).toFixed(1) + '%');
    console.log('Risk Level:', result.answers.riskLevel.score.toFixed(2), '/ 4');
    console.log('  Legend:', result.answers.riskLevel.legend);
    console.log('Queue:', result.answers.queue.choice);
    console.log('  Probabilities:', result.answers.queue.probabilities);
    console.log('  Confidence:', result.answers.queue.confidence);
}

// ============================================
// Example 3: Quick helpers
// ============================================

async function quickHelpersExample() {
    console.log('\n=== Quick Helpers ===\n');

    const userMessage = "I want to cancel my subscription and get a refund for the unused portion!";

    // Boolean decision
    const refundProb = await ai.decision.decideBoolean(
        'Is the user asking for a refund?',
        userMessage,
        { model: 'JEV_LATEST', config: { apikey: process.env.TYPESAFE_AI_API_KEY } }
    );
    console.log(`Refund requested: ${(refundProb * 100).toFixed(1)}%`);

    // Choice decision
    const { choice, probabilities, confidence } = await ai.decision.decideChoice(
        'What is the user sentiment?',
        { positive: null, neutral: null, negative: null },
        userMessage,
        { model: 'LAYA_ENGLISH', config: { apikey: process.env.LAYA_STUDIO_API_KEY } }
    );
    console.log(`Sentiment: ${choice} (confidence: ${confidence ?? 'N/A'})`);
    console.log(`  Probabilities:`, probabilities);

    // Score decision
    const { score, legend } = await ai.decision.decideScore(
        'How urgent is this request?',
        ['Low', 'Medium', 'High', 'Critical'],
        userMessage,
        { model: 'GATEWAY_JEV' }
    );
    console.log(`Urgency: ${score.toFixed(2)}/3`);
    console.log(`  Legend:`, legend);
}

// ============================================
// Example 4: Agent loop decision
// ============================================

async function agentLoopExample() {
    console.log('\n=== Agent Loop Decision ===\n');

    const decision = await ai.decision.agentDecide({
        task: 'Create user account and send welcome email',
        progress: 'User created in database, need to send welcome email',
        availableTools: ['send_email', 'create_user', 'query_db', 'log_event']
    }, { model: 'JEV_LATEST', config: { apikey: process.env.TYPESAFE_AI_API_KEY } });

    console.log('Continue working:', (decision.answers.continueWorking.probability * 100).toFixed(1) + '%');
    console.log('Next action:', decision.answers.nextAction.choice);
    console.log('  Probabilities:', decision.answers.nextAction.probabilities);
}

// ============================================
// Example 5: Callback-based API (AAAi compatible)
// ============================================

function callbackApiExample() {
    console.log('\n=== Callback-based API (decisionPrompt) ===\n');

    const config = {
        provider: 'jev',
        model: 'jev-latest',
        apikey: process.env.TYPESAFE_AI_API_KEY
    };

    const state = 'User wants to cancel subscription';
    const questions = {
        cancel: { type: 'boolean', instructions: 'User wants to cancel?' }
    };

    ai.decisionPrompt(config, state, questions, (err, result, raw) => {
        if (err) {
            console.log('Error:', err);
            return;
        }
        console.log('Cancel probability:', (result.answers.cancel.probability * 100).toFixed(1) + '%');
    });
}

// ============================================
// Example 6: Using model definitions
// ============================================

function modelDefinitionsExample() {
    console.log('\n=== Model Definitions ===\n');

    // Get provider definition for Jev
    const jevDef = ai.getProviderDefinition('jev');
    console.log('Jev Provider:');
    console.log('  Models:', jevDef.models);
    console.log('  Properties:', jevDef.properties.map(p => p.name).join(', '));

    // Get provider definition for Laya
    const layaDef = ai.getProviderDefinition('laya');
    console.log('\nLaya Provider:');
    console.log('  Models:', layaDef.models);
    console.log('  Properties:', layaDef.properties.map(p => p.name).join(', '));

    // Get provider definition for Gateway
    const gatewayDef = ai.getProviderDefinition('gateway');
    console.log('\nGateway Provider:');
    console.log('  Models:', gatewayDef.models);
    console.log('  Properties:', gatewayDef.properties.map(p => p.name).join(', '));
}

// ============================================
// Run all examples
// ============================================

async function main() {
    await promiseApiExamples();
    await coreDecideExample();
    await quickHelpersExample();
    await agentLoopExample();
    callbackApiExample();
    modelDefinitionsExample();
}

main().catch(console.error);