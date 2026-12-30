/**
 * Unified Decision Module for AAAi
 * 
 * Promise-based wrapper around decisionPrompt with unified interface
 * for Jev, Laya (Studio/AI/Self-hosted), and AI Gateway.
 * 
 * Usage:
 *   const aaai = require('aaai')();
 *   const result = await aaai.decision.decide({...});
 */

const { experimental_decide } = require('ai');

// ============================================
// Provider Client Factories
// ============================================

/** Create Jev (TypeSafe) client */
function createJevClient(config = {}) {
    const { createTypeSafeAi } = require('@ai-sdk/typesafe-ai');
    return createTypeSafeAi({
        apiKey: config.apikey ?? process.env.TYPESAFE_AI_API_KEY ?? process.env.TYPESAFE_API_KEY,
        baseURL: config.baseurl ?? 'https://api.typesafe.ai/v1',
        headers: config.headers,
        fetch: config.fetch,
    });
}

/** Create Laya Studio client */
function createLayaStudioClient(config = {}) {
    const { createTypeSafeAi } = require('@ai-sdk/typesafe-ai');
    return createTypeSafeAi({
        apiKey: config.apikey ?? process.env.LAYA_STUDIO_API_KEY,
        baseURL: config.baseurl ?? 'https://api.laya.studio/v1',
        headers: config.headers,
        fetch: config.fetch,
    });
}

/** Create Laya AI client */
function createLayaAIClient(config = {}) {
    const { createTypeSafeAi } = require('@ai-sdk/typesafe-ai');
    return createTypeSafeAi({
        apiKey: config.apikey ?? process.env.LAYA_AI_API_KEY,
        baseURL: config.baseurl ?? 'https://laya-ai.pro/api/v1',
        headers: config.headers,
        fetch: config.fetch,
    });
}

/** Create self-hosted Laya client */
function createLayaSelfHostedClient(config = {}) {
    const { createTypeSafeAi } = require('@ai-sdk/typesafe-ai');
    return createTypeSafeAi({
        apiKey: config.apikey ?? process.env.LAYA_API_KEY ?? '', // Empty string for no-auth servers
        baseURL: config.baseurl ?? 'http://127.0.0.1:8000/v1',
        headers: config.headers,
        fetch: config.fetch,
    });
}

/** Create generic System One client */
function createSystemOneClient(config = {}) {
    const { createTypeSafeAi } = require('@ai-sdk/typesafe-ai');
    return createTypeSafeAi({
        apiKey: config.apikey,
        baseURL: config.baseurl,
        headers: config.headers,
        fetch: config.fetch,
    });
}

/** Create local Ollama decision client */
function createOllamaDecisionClient(config = {}) {
    const { createOllamaDecisionClient: createClient } = require('./decisionLocal');
    // Support both config object and positional args
    return createClient(config);
}

/** Create local LM Studio decision client */
function createLMStudioDecisionClient(config = {}) {
    const { createLMStudioDecisionClient: createClient } = require('./decisionLocal');
    return createClient(config);
}

// ============================================
// Model Aliases
// ============================================

const DECISION_MODELS = {
    // Jev (TypeSafe)
    JEV_LATEST: { provider: 'jev', model: 'jev-latest', clientFactory: createJevClient },
    JEV_LTS: { provider: 'jev', model: 'jev-1.16.0', clientFactory: createJevClient },
    JEV_PREVIEW: { provider: 'jev', model: 'jev-preview', clientFactory: createJevClient },
    JEV_1_13: { provider: 'jev', model: 'jev-1.13.0', clientFactory: createJevClient },
    JEV_1_14: { provider: 'jev', model: 'jev-1.14.0', clientFactory: createJevClient },

    // Laya Studio
    LAYA_ENGLISH: { provider: 'laya', model: 'laya-english', clientFactory: createLayaStudioClient },
    LAYA_MULTILINGUAL: { provider: 'laya', model: 'laya-multilingual', clientFactory: createLayaStudioClient },
    LAYA_TYPED: { provider: 'laya', model: 'laya/typed-decisions', clientFactory: createLayaStudioClient },

    // Laya AI (laya-ai.pro)
    LAYA_AI_ENGLISH: { provider: 'laya-ai', model: 'laya-english', clientFactory: createLayaAIClient },
    LAYA_AI_MULTILINGUAL: { provider: 'laya-ai', model: 'laya-multilingual', clientFactory: createLayaAIClient },
    LAYA_AI_JEV_LATEST: { provider: 'laya-ai', model: 'jev-latest', clientFactory: createLayaAIClient },
    LAYA_AI_JEV_PREVIEW: { provider: 'laya-ai', model: 'jev-preview', clientFactory: createLayaAIClient },
    LAYA_AI_JEV_LTS: { provider: 'laya-ai', model: 'jev-1.16.0', clientFactory: createLayaAIClient },
    LAYA_AI_MERCURY: { provider: 'laya-ai', model: 'mercury-decide', clientFactory: createLayaAIClient },

    // Self-hosted Laya
    LAYA_SELF_ENGLISH: { provider: 'laya-self', model: 'english', clientFactory: createLayaSelfHostedClient },
    LAYA_SELF_MULTILINGUAL: { provider: 'laya-self', model: 'multilingual', clientFactory: createLayaSelfHostedClient },
    LAYA_SELF_TYPED: { provider: 'laya-self', model: 'typed-decisions', clientFactory: createLayaSelfHostedClient },

    // AI Gateway
    GATEWAY_JEV: { provider: 'gateway', model: 'typesafe-ai/jev-latest', clientFactory: null },
    GATEWAY_JEV_LTS: { provider: 'gateway', model: 'typesafe-ai/jev-1.16.0', clientFactory: null },
    GATEWAY_LAYA: { provider: 'gateway', model: 'convaiinnovations/laya', clientFactory: null },
    GATEWAY_LAYA_FREE: { provider: 'gateway', model: 'convaiinnovations/laya-free', clientFactory: null },
    GATEWAY_LIQUID: { provider: 'gateway', model: 'liquid/d1', clientFactory: null },

    // Local LLM (Ollama)
    LOCAL_OLLAMA_QWEN: { provider: 'local', model: 'qwen3-coder:latest', clientFactory: createOllamaDecisionClient },
    LOCAL_OLLAMA_LLAMA: { provider: 'local', model: 'llama3.2', clientFactory: createOllamaDecisionClient },
    LOCAL_OLLAMA_MISTRAL: { provider: 'local', model: 'mistral', clientFactory: createOllamaDecisionClient },
    LOCAL_OLLAMA_GEMMA: { provider: 'local', model: 'gemma2', clientFactory: createOllamaDecisionClient },

    // Local LLM (LM Studio)
    LOCAL_LMSTUDIO: { provider: 'local', model: 'local-model', clientFactory: createLMStudioDecisionClient },

    // Generic Local
    LOCAL_DEFAULT: { provider: 'local', model: 'llama3.2', clientFactory: createOllamaDecisionClient },
};

// ============================================
// Core Decision Function (Promise-based)
// ============================================

/**
 * Run a decision with unified interface
 * 
 * @param {Object} params
 * @param {Object|string} params.state - State/context (string, JSON, or array of parts)
 * @param {Object} params.questions - Question map: { id: { type, instructions?, criteria? } }
 * @param {string|Object} params.model - Model alias (from DECISION_MODELS) or custom { provider, model, clientFactory }
 * @param {Object} [params.config] - Config for client factory (apikey, baseurl, headers, gatewayOnly)
 * @param {Object} [params.client] - Pre-created client (bypasses factory)
 * @returns {Promise<Object>} Normalized result
 */
async function decide({ state, questions, model, config = {}, client }) {
    // Resolve model specification
    let spec;
    if (typeof model === 'string') {
        spec = DECISION_MODELS[model];
        if (!spec) throw new Error(`Unknown model alias: ${model}. Available: ${Object.keys(DECISION_MODELS).join(', ')}`);
    } else {
        spec = model; // Custom spec: { provider, model, clientFactory }
    }

    // Create or use client (not needed for gateway)
    let decisionClient = client;
    if (!decisionClient && spec.clientFactory) {
        decisionClient = spec.clientFactory(config);
    }

    // Prepare args for experimental_decide
    const args = {
        model: spec.clientFactory ? decisionClient.decisionModel(spec.model) : spec.model,
        state,
        questions,
    };

    // Add gateway-specific options
    if (spec.provider === 'gateway' && config.gatewayOnly) {
        args.providerOptions = { gateway: { only: config.gatewayOnly } };
    }

    // Add extra options from config
    if (config.maxOutputTokens) args.maxOutputTokens = config.maxOutputTokens;
    if (config.maxRetries) args.maxRetries = config.maxRetries;
    if (config.headers) args.headers = config.headers;
    if (config.abortSignal) args.abortSignal = config.abortSignal;
    if (config.providerOptions) args.providerOptions = { ...args.providerOptions, ...config.providerOptions };

    const result = await experimental_decide(args);
    return normalizeResult(result, spec.provider);
}

/**
 * Normalize result across providers
 */
function normalizeResult(result, provider) {
    const answers = {};
    for (const [qid, answer] of Object.entries(result.answers)) {
        answers[qid] = {
            type: answer.type,
            probability: answer.probability ?? answer.noul,
            choice: answer.choice,
            probabilities: answer.probabilities,
            score: answer.score,
            legend: result.providerMetadata?.[provider]?.legend?.[qid],
            confidence: result.providerMetadata?.[provider]?.confidence?.[qid],
            actionProbability: result.providerMetadata?.[provider]?.actionProbability?.[qid],
        };
    }
    return {
        answers,
        usage: result.usage,
        warnings: result.warnings,
        rounding: result.rounding,
        providerMetadata: result.providerMetadata,
        response: result.response,
    };
}

// ============================================
// Convenience Helpers
// ============================================

async function decideBoolean(question, state, options = {}) {
    const result = await decide({
        state,
        questions: { answer: { type: 'boolean', instructions: question } },
        model: options.model ?? 'JEV_LATEST',
        config: options.config,
        client: options.client,
    });
    return result.answers.answer.probability;
}

async function decideChoice(question, criteria, state, options = {}) {
    const result = await decide({
        state,
        questions: { answer: { type: 'choice', instructions: question, criteria } },
        model: options.model ?? 'JEV_LATEST',
        config: options.config,
        client: options.client,
    });
    return {
        choice: result.answers.answer.choice,
        probabilities: result.answers.answer.probabilities,
        confidence: result.answers.answer.confidence,
    };
}

async function decideScore(question, criteria, state, options = {}) {
    const result = await decide({
        state,
        questions: { answer: { type: 'score', instructions: question, criteria } },
        model: options.model ?? 'JEV_LATEST',
        config: options.config,
        client: options.client,
    });
    return {
        score: result.answers.answer.score,
        legend: result.answers.answer.legend,
        confidence: result.answers.answer.confidence,
    };
}

// ============================================
// Specialized Helpers (work with any backend)
// ============================================

async function triage(ticketText, options = {}) {
    return decide({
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
                instructions: 'How urgent/severe is this issue?',
                criteria: [
                    'Cosmetic or minor annoyance',
                    'Workaround exists but inconvenient',
                    'Blocking workflow, no workaround',
                    'Critical: data loss, security, or revenue impact',
                ],
            },
            department: {
                type: 'choice',
                instructions: 'Which team should handle this?',
                criteria: {
                    billing: { includes: ['refund', 'charge', 'invoice', 'payment', 'billing', 'subscription'] },
                    technical: { includes: ['bug', 'crash', 'error', 'broken', 'not working', 'api', 'integration'] },
                    account: { includes: ['login', 'password', 'access', 'permission', 'account', 'profile'] },
                    sales: { includes: ['upgrade', 'downgrade', 'plan', 'pricing', 'trial', 'demo'] },
                    general: null,
                },
            },
        },
        model: options.model ?? 'JEV_LATEST',
        config: options.config,
        client: options.client,
    });
}

async function moderate(content, options = {}) {
    return decide({
        state: { text: content, context: 'user-generated content' },
        questions: {
            isToxic: {
                type: 'boolean',
                instructions: 'Does this contain hate, harassment, violence, or illegal activity?',
                trueDescription: 'Policy-violating content',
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
        model: options.model ?? 'JEV_LATEST',
        config: options.config,
        client: options.client,
    });
}

async function agentDecide({ task, progress, availableTools }, options = {}) {
    return decide({
        state: { task, progress, availableTools },
        questions: {
            continueWorking: {
                type: 'boolean',
                instructions: 'Should the agent take another step?',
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
        model: options.model ?? 'JEV_LATEST',
        config: options.config,
        client: options.client,
    });
}

// ============================================
// Callback-based API (compatible with decisionPrompt)
// ============================================

function decisionPrompt(config, state, questions, callback, extra) {
    // Convert callback to promise and back for compatibility
    decide({
        state,
        questions,
        model: config.model,
        config: { ...config, ...extra },
    })
    .then(result => callback(null, result, result))
    .catch(err => callback(err.message, null));
}

// Attach model aliases and factories for advanced use
decisionPrompt.DECISION_MODELS = DECISION_MODELS;
decisionPrompt.createJevClient = createJevClient;
decisionPrompt.createLayaStudioClient = createLayaStudioClient;
decisionPrompt.createLayaAIClient = createLayaAIClient;
decisionPrompt.createLayaSelfHostedClient = createLayaSelfHostedClient;
decisionPrompt.createSystemOneClient = createSystemOneClient;

module.exports = {
    // Core
    decide,
    decisionPrompt, // callback-based for AAAi compatibility

    // Convenience
    decideBoolean,
    decideChoice,
    decideScore,

    // Specialized
    triage,
    moderate,
    agentDecide,

    // Factories
    createJevClient,
    createLayaStudioClient,
    createLayaAIClient,
    createLayaSelfHostedClient,
    createSystemOneClient,

    // Registry
    DECISION_MODELS,
};