/**
 * Jev (TypeSafe) Integration for AAAi
 * 
 * Provides typed decision-making via the @ai-sdk/typesafe-ai provider
 * using AI SDK's experimental_decide API.
 * 
 * API key can be passed via config.apikey or environment variables:
 * TYPESAFE_AI_API_KEY or TYPESAFE_API_KEY
 */

const { createTypeSafeAi, typeSafeAi } = require('@ai-sdk/typesafe-ai');
const { experimental_decide } = require('ai');

/**
 * Resolve API key from config or environment
 * @param {Object} config - Config object (may contain apikey, baseurl, headers)
 * @returns {string|undefined} API key or undefined
 */
function resolveApiKey(config) {
    return config?.apikey ?? process.env.TYPESAFE_AI_API_KEY ?? process.env.TYPESAFE_API_KEY;
}

/**
 * Create a TypeSafe client from config
 * @param {Object} config - Config object
 * @param {string} [config.apikey] - API key (optional, falls back to env)
 * @param {string} [config.baseurl] - Custom base URL
 * @param {Object} [config.headers] - Additional headers
 * @returns {Object} TypeSafe client instance
 */
function createJevClient(config = {}) {
    return createTypeSafeAi({
        apiKey: resolveApiKey(config),
        baseURL: config.baseurl,
        headers: config.headers,
        fetch: config.fetch,
    });
}

/**
 * Default TypeSafe client (uses environment variables)
 */
const defaultJevClient = typeSafeAi;

/**
 * Model aliases for Jev
 */
const JEV_MODELS = {
    LATEST: 'jev-latest',
    LTS: 'jev-1.16.0',
    PREVIEW: 'jev-preview',
    V1_13: 'jev-1.13.0',
    V1_14: 'jev-1.14.0',
};

/**
 * Run a Jev decision with one or more questions
 * 
 * @param {Object} params - Decision parameters
 * @param {Object|string} params.state - State/context for the decision (string or JSON object)
 * @param {Object} params.questions - Question definitions
 * @param {string} [params.model='jev-latest'] - Model alias to use
 * @param {Object} [params.client] - Custom TypeSafe client (defaults to defaultJevClient)
 * @param {Object} [params.config] - Config object with apikey, baseurl, headers (alternative to client)
 * @returns {Promise<Object>} Decision result with answers, usage, and metadata
 * 
 * @example
 * const result = await jevDecide({
 *   state: 'User wants to cancel subscription',
 *   questions: {
 *     refund: { type: 'boolean', instructions: 'Asking for refund?' },
 *     sentiment: { type: 'choice', instructions: 'User sentiment?', criteria: { positive: null, neutral: null, negative: null } }
 *   },
 *   config: { apikey: 'your-api-key' }
 * });
 * console.log(result.answers.refund.probability); // 0.0 - 1.0
 * console.log(result.answers.sentiment.choice);   // 'positive' | 'neutral' | 'negative'
 */
async function jevDecide({ state, questions, model = JEV_MODELS.LATEST, client, config = {} }) {
    const jejClient = client ?? createJevClient(config);
    const result = await experimental_decide({
        model: jejClient.decisionModel(model),
        state,
        questions,
    });
    return result;
}

/**
 * Convenience: Ask a single boolean question
 * @param {string} question - The question to ask
 * @param {Object|string} state - Context/state
 * @param {Object} [options] - Options
 * @param {string} [options.model] - Model alias
 * @param {Object} [options.client] - Custom client
 * @param {Object} [options.config] - Config with apikey, baseurl, headers
 * @returns {Promise<number>} Probability (0.0 - 1.0)
 */
async function jevBoolean(question, state, options = {}) {
    const { model, client, config = {}, ...rest } = options;
    const jejClient = client ?? createJevClient(config);
    const result = await experimental_decide({
        model: jejClient.decisionModel(model ?? JEV_MODELS.LATEST),
        state,
        questions: {
            answer: { type: 'boolean', instructions: question },
        },
    });
    return result.answers.answer.probability;
}

/**
 * Convenience: Ask a single choice question
 * @param {string} question - The question to ask
 * @param {Object} criteria - Choice criteria (object with keys as choices)
 * @param {Object|string} state - Context/state
 * @param {Object} [options] - Options
 * @returns {Promise<{choice: string, probabilities: Object}>}
 */
async function jevChoice(question, criteria, state, options = {}) {
    const { model, client, config = {}, ...rest } = options;
    const jejClient = client ?? createJevClient(config);
    const result = await experimental_decide({
        model: jejClient.decisionModel(model ?? JEV_MODELS.LATEST),
        state,
        questions: {
            answer: { type: 'choice', instructions: question, criteria },
        },
    });
    return {
        choice: result.answers.answer.choice,
        probabilities: result.answers.answer.probabilities,
    };
}

/**
 * Convenience: Ask a single score question
 * @param {string} question - The question to ask
 * @param {string[]} criteria - Ordered criteria array (low to high)
 * @param {Object|string} state - Context/state
 * @param {Object} [options] - Options
 * @returns {Promise<{score: number, legend: Object}>}
 */
async function jevScore(question, criteria, state, options = {}) {
    const { model, client, config = {}, ...rest } = options;
    const jejClient = client ?? createJevClient(config);
    const result = await experimental_decide({
        model: jejClient.decisionModel(model ?? JEV_MODELS.LATEST),
        state,
        questions: {
            answer: { type: 'score', instructions: question, criteria },
        },
    });
    return {
        score: result.answers.answer.score,
        legend: result.providerMetadata?.typesafe?.legend?.answer ?? {},
    };
}

/**
 * Support ticket triage - specialized helper
 * @param {string} ticketText - The support ticket content
 * @param {Object} [options] - Options
 * @returns {Promise<Object>} Triage result
 */
async function jevTriage(ticketText, options = {}) {
    const { model, client, config = {}, ...rest } = options;
    const jejClient = client ?? createJevClient(config);
    return experimental_decide({
        model: jejClient.decisionModel(model ?? JEV_MODELS.LATEST),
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
                    general: null,
                },
            },
        },
    });
}

/**
 * Content moderation - specialized helper
 * @param {string} content - Content to moderate
 * @param {Object} [options] - Options
 * @returns {Promise<Object>} Moderation result
 */
async function jevModerate(content, options = {}) {
    const { model, client, config = {}, ...rest } = options;
    const jejClient = client ?? createJevClient(config);
    return experimental_decide({
        model: jejClient.decisionModel(model ?? JEV_MODELS.LATEST),
        state: { text: content, context: 'user-generated content' },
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
}

/**
 * Agent loop decision - should agent continue?
 * @param {Object} params - Agent context
 * @param {string} params.task - Task description
 * @param {string} params.progress - Current progress
 * @param {string[]} params.availableTools - Available tool names
 * @param {Object} [options] - Options
 * @returns {Promise<Object>} Agent decision
 */
async function jevAgentDecide({ task, progress, availableTools }, options = {}) {
    const { model, client, config = {}, ...rest } = options;
    const jejClient = client ?? createJevClient(config);
    return experimental_decide({
        model: jejClient.decisionModel(model ?? JEV_MODELS.LATEST),
        state: { task, progress, availableTools },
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
}

module.exports = {
    createJevClient,
    defaultJevClient,
    JEV_MODELS,
    jevDecide,
    jevBoolean,
    jevChoice,
    jevScore,
    jevTriage,
    jevModerate,
    jevAgentDecide,
};