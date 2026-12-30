/**
 * Local LLM Decision Driver for AAAi
 * 
 * Uses local LLMs via direct HTTP (Ollama, LM Studio, OpenAI-compatible)
 * to provide Jev/Laya-compatible decision API via structured prompting.
 * 
 * No API keys required - runs entirely locally.
 */

const http = require('http');
const https = require('https');

// ============================================
// Prompt Templates for Decision Types
// ============================================

const DECISION_PROMPTS = {
    boolean: (instructions, state, criteria, trueDesc, falseDesc) => `
You are a decision engine. Answer the question with a probability (0.0 to 1.0) that the answer is TRUE.

STATE:
${JSON.stringify(state, null, 2)}

QUESTION: ${instructions}
${trueDesc ? `TRUE means: ${trueDesc}` : ''}
${falseDesc ? `FALSE means: ${falseDesc}` : ''}

Respond with ONLY a JSON object:
{
  "probability": 0.XX,
  "reasoning": "brief explanation"
}`,

    choice: (instructions, state, criteria) => `
You are a decision engine. Choose the best option and provide probabilities for all options.

STATE:
${JSON.stringify(state, null, 2)}

QUESTION: ${instructions}

OPTIONS:
${Object.entries(criteria).map(([key, desc]) => `- ${key}: ${desc || 'no description'}`).join('\n')}

Respond with ONLY a JSON object:
{
  "choice": "selected_option_key",
  "probabilities": { "option1": 0.XX, "option2": 0.YY, ... },
  "reasoning": "brief explanation"
}

Probabilities must sum to 1.0.`,

    score: (instructions, state, criteria) => `
You are a decision engine. Score the state on a scale from 0 to ${criteria.length - 1}.

STATE:
${JSON.stringify(state, null, 2)}

QUESTION: ${instructions}

SCALE (0 = lowest, ${criteria.length - 1} = highest):
${criteria.map((c, i) => `${i}: ${c}`).join('\n')}

Respond with ONLY a JSON object:
{
  "score": X.XX,
  "probabilities": { "0": 0.XX, "1": 0.YY, ... },
  "reasoning": "brief explanation"
}

Score is a fractional value between 0 and ${criteria.length - 1}. Probabilities for each level must sum to 1.0.`
};

// ============================================
// HTTP Client for Local LLMs
// ============================================

function callLocalLLM({ baseURL, model, messages, temperature = 0.1, maxTokens = 500, apiKey }) {
    return new Promise((resolve, reject) => {
        const url = new URL(baseURL);
        const isHttps = url.protocol === 'https:';
        const client = isHttps ? https : http;
        
        // Determine endpoint based on URL pattern
        let path = '/api/chat';
        if (baseURL.includes('/v1') || baseURL.includes('1234')) {
            path = '/v1/chat/completions';  // OpenAI-compatible (LM Studio)
        }
        
        const data = JSON.stringify({
            model,
            messages,
            temperature,
            max_tokens: maxTokens,
            stream: false
        });
        
        const headers = {
            'Content-Type': 'application/json',
            'Content-Length': Buffer.byteLength(data)
        };
        
        if (apiKey && apiKey !== 'not-needed') {
            headers['Authorization'] = `Bearer ${apiKey}`;
        }
        
        const options = {
            hostname: url.hostname,
            port: url.port || (isHttps ? 443 : 80),
            path: path,
            method: 'POST',
            headers
        };
        
        const req = client.request(options, (res) => {
            let body = '';
            res.on('data', chunk => body += chunk);
            res.on('end', () => {
                if (res.statusCode >= 400) {
                    reject(new Error(`HTTP ${res.statusCode}: ${body}`));
                    return;
                }
                try {
                    const result = JSON.parse(body);
                    // Handle both Ollama and OpenAI-compatible response formats
                    let content = '';
                    if (result.message?.content) {
                        content = result.message.content;  // Ollama format
                    } else if (result.choices?.[0]?.message?.content) {
                        content = result.choices[0].message.content;  // OpenAI format
                    } else {
                        content = JSON.stringify(result);
                    }
                    resolve(content);
                } catch (e) {
                    reject(new Error(`Parse error: ${e.message}\nBody: ${body.substring(0, 500)}`));
                }
            });
        });
        
        req.on('error', reject);
        req.write(data);
        req.end();
    });
}

// ============================================
// Parse LLM Response
// ============================================

function parseDecisionResponse(response, type) {
    try {
        let jsonStr = response.trim();
        if (jsonStr.startsWith('```json')) {
            jsonStr = jsonStr.replace(/^```json\s*/, '').replace(/\s*```$/, '');
        } else if (jsonStr.startsWith('```')) {
            jsonStr = jsonStr.replace(/^```\s*/, '').replace(/\s*```$/, '');
        }
        const parsed = JSON.parse(jsonStr);
        
        switch (type) {
            case 'boolean':
                if (typeof parsed.probability !== 'number' || parsed.probability < 0 || parsed.probability > 1) {
                    throw new Error('Invalid probability');
                }
                return { probability: parsed.probability, reasoning: parsed.reasoning };
            case 'choice':
                if (!parsed.choice || !parsed.probabilities || typeof parsed.probabilities !== 'object') {
                    throw new Error('Invalid choice response');
                }
                return { choice: parsed.choice, probabilities: parsed.probabilities, reasoning: parsed.reasoning };
            case 'score':
                if (typeof parsed.score !== 'number' || !parsed.probabilities) {
                    throw new Error('Invalid score response');
                }
                return { score: parsed.score, probabilities: parsed.probabilities, reasoning: parsed.reasoning };
        }
    } catch (e) {
        throw new Error(`Failed to parse ${type} response: ${e.message}\nResponse: ${response.substring(0, 500)}`);
    }
}

function getFallbackAnswer(question) {
    switch (question.type) {
        case 'boolean':
            return { type: 'boolean', probability: 0.5, reasoning: 'Parse failed - defaulting to uncertain' };
        case 'choice':
            const keys = question.criteria ? Object.keys(question.criteria) : ['option1'];
            const uniform = 1 / keys.length;
            return { 
                type: 'choice', 
                choice: keys[0], 
                probabilities: Object.fromEntries(keys.map(k => [k, uniform])), 
                reasoning: 'Parse failed - uniform distribution' 
            };
        case 'score':
            const levels = question.criteria?.length || 3;
            return { 
                type: 'score', 
                score: (levels - 1) / 2, 
                probabilities: Object.fromEntries(Array.from({length: levels}, (_, i) => [String(i), 1/levels])), 
                reasoning: 'Parse failed - midpoint' 
            };
    }
}

// ============================================
// Core Decision Function
// ============================================

async function decideLocal(config, state, questions, options = {}) {
    const { 
        temperature = 0.1,
        maxTokens = 500,
        systemPrompt = 'You are a precise decision engine. Output only valid JSON.' 
    } = options;

    const baseURL = config.baseurl || 'http://127.0.0.1:11434';
    const model = config.model || 'llama3.2';
    const apiKey = config.apikey;

    const answers = {};
    const warnings = [];

    for (const [qid, question] of Object.entries(questions)) {
        try {
            const promptFn = DECISION_PROMPTS[question.type];
            if (!promptFn) {
                throw new Error(`Unsupported question type: ${question.type}`);
            }
            
            const prompt = promptFn(question.instructions, state, question.criteria, question.trueDescription, question.falseDescription);
            
            const messages = [
                { role: 'system', content: systemPrompt },
                { role: 'user', content: prompt }
            ];
            
            const response = await callLocalLLM({ baseURL, model, messages, temperature, maxTokens, apiKey });
            const parsed = parseDecisionResponse(response, question.type);
            
            // For score type, ensure score matches probability-weighted mean (AI SDK v7 validation)
            if (question.type === 'score' && parsed.probabilities) {
                const probs = parsed.probabilities;
                let weightedMean = 0;
                for (const [level, prob] of Object.entries(probs)) {
                    weightedMean += parseFloat(level) * prob;
                }
                // Use the weighted mean as the score to pass validation
                parsed.score = Math.round(weightedMean * 100) / 100;  // Round to 2 decimals
            }
            
            answers[qid] = { type: question.type, ...parsed };
            
        } catch (e) {
            warnings.push({ question: qid, message: e.message });
            answers[qid] = getFallbackAnswer(question);
        }
    }

    return {
        answers,
        usage: { inputTokens: 0, outputTokens: 0, totalTokens: 0 },
        warnings,
        rounding: { probabilityDecimals: 2, scoreDecimals: 2 },
        providerMetadata: { local: { confidence: {} } },
        response: { modelId: model, timestamp: new Date() }
    };
}

// ============================================
// Client Factory (compatible with experimental_decide API)
// ============================================

function createLocalDecisionClient(config = {}) {
    return {
        decisionModel: (modelId) => {
            const resolvedModelId = modelId || config.model || 'local-llm';
            return {
                specificationVersion: 'v4',
                provider: 'local',
                modelId: resolvedModelId,
                supportedQuestionTypes: ['boolean', 'choice', 'score'],
                
                async doDecide({ state, questions, abortSignal }) {
                    // Merge config with resolved modelId
                    const mergedConfig = { ...config, model: resolvedModelId };
                    return decideLocal(mergedConfig, state, questions, {
                        temperature: config.temperature,
                        maxTokens: config.maxTokens
                    });
                }
            };
        }
    };
}

// ============================================
// Convenience Factories
// ============================================

/**
 * Create Ollama decision client
 * Can be called as: createOllamaDecisionClient(modelName, baseURL, options)
 * Or with config object: createOllamaDecisionClient({ model, baseurl, ...options })
 */
function createOllamaDecisionClient(modelName, baseURL, options = {}) {
    // Support both calling conventions
    let config;
    if (typeof modelName === 'object' && modelName !== null) {
        // Called with config object: createOllamaDecisionClient({ model, baseurl, ... })
        config = modelName;
    } else {
        // Called with positional args: createOllamaDecisionClient(modelName, baseURL, options)
        config = { model: modelName, baseurl: baseURL, ...options };
    }
    return createLocalDecisionClient(config);
}

/**
 * Create LM Studio decision client
 */
function createLMStudioDecisionClient(modelName, baseURL, options = {}) {
    let config;
    if (typeof modelName === 'object' && modelName !== null) {
        config = modelName;
    } else {
        config = { model: modelName, baseurl: baseURL, ...options };
    }
    return createLocalDecisionClient(config);
}

/**
 * Create OpenAI-compatible decision client
 */
function createOpenAICompatibleDecisionClient(modelName, baseURL, apiKey, options = {}) {
    let config;
    if (typeof modelName === 'object' && modelName !== null) {
        config = modelName;
    } else {
        config = { model: modelName, baseurl: baseURL, apikey: apiKey, ...options };
    }
    return createLocalDecisionClient(config);
}

module.exports = {
    decideLocal,
    createLocalDecisionClient,
    createOllamaDecisionClient,
    createLMStudioDecisionClient,
    createOpenAICompatibleDecisionClient,
    DECISION_PROMPTS,
    parseDecisionResponse
};