/**
 * Decision Prompt - Unified interface for System One decision models
 * 
 * Supports: Jev (TypeSafe), Laya (Convai) via AI SDK's experimental_decide
 * Follows AAAi driver pattern: config, state, questions, callback
 */

module.exports = function (config, state, questions, callback, extra) {
    var args = {
        model: null,
        state: state,
        questions: questions,
    };

    var processResponse = function(response) {};
    if (config.trackCallback) {
        processResponse = function(response) {
            var usage = response.usage;
            if (!usage) {
                usage = { inputTokens: 0, outputTokens: 0, totalTokens: 0 };
            }
            var trackingData = {
                config: config,
                inputTokens: usage.inputTokens,
                outputTokens: usage.outputTokens,
                totalTokens: usage.totalTokens,
                cachedInputTokens: 0,
                reasoningTokens: 0,
            };
            if (response.totalUsage) {
                if (response.totalUsage.cachedInputTokens) {
                    trackingData.cachedInputTokens = response.totalUsage.cachedInputTokens;
                }
                if (response.totalUsage.reasoningTokens) {
                    trackingData.reasoningTokens = response.totalUsage.reasoningTokens;
                }
            }
            config.trackCallback(trackingData);
        };
    }

    // Handle extra options
    if (extra) {
        const copyProps = [
            "maxOutputTokens",
            "maxRetries",
            "headers",
            "abortSignal",
            "providerOptions",
        ];
        for (var i = 0; i < copyProps.length; ++i) {
            var propName = copyProps[i];
            if (extra[propName]) {
                args[propName] = extra[propName];
            } else if (extra[propName.toLowerCase()]) {
                args[propName] = extra[propName.toLowerCase()];
            }
        }
    }

    const modelCheck = function(args, config, callback) {
        if (!args.model) {
            callback("Model '" + config.model + "' not found for provider '" + config.provider + "'.", null);
            return false;
        }
        return true;
    };

    const handlers = {
        //-------------------------------------------------------------------------------------------
        // JEV (TypeSafe) Decision Driver
        //-------------------------------------------------------------------------------------------
        "jev": function (config, state, questions, callback) {
            import('@ai-sdk/typesafe-ai').then((module) => {
                const { createTypeSafeAi, typeSafeAi } = module;
                import('ai').then((aiModule) => {
                    const { experimental_decide } = aiModule;

                    // Create TypeSafe client from config
                    const apiKey = config.apikey || process.env.TYPESAFE_AI_API_KEY || process.env.TYPESAFE_API_KEY;
                    const baseURL = config.baseurl || 'https://api.typesafe.ai/v1';
                    const headers = config.headers;

                    const typesafeClient = createTypeSafeAi({
                        apiKey: apiKey,
                        baseURL: baseURL,
                        headers: headers,
                    });

                    args.model = typesafeClient.decisionModel(config.model);

                    if (modelCheck(args, config, callback)) {
                        experimental_decide(args).then((result) => {
                            // Normalize result for consistent interface
                            const normalized = normalizeDecisionResult(result, 'typesafe');
                            callback(null, normalized, result);
                            processResponse(result);
                        }).catch((error) => {
                            callback(error.message, null);
                        });
                    }
                }).catch((error) => {
                    callback(error.message, null);
                });
            }).catch((error) => {
                callback(error.message, null);
            });
        },

        //-------------------------------------------------------------------------------------------
        // LAYA (Convai) Decision Driver - Laya Studio
        //-------------------------------------------------------------------------------------------
        "laya": function (config, state, questions, callback) {
            import('@ai-sdk/typesafe-ai').then((module) => {
                const { createTypeSafeAi } = module;
                import('ai').then((aiModule) => {
                    const { experimental_decide } = aiModule;

                    // Create Laya client from config (uses same TypeSafe client, different endpoint)
                    const apiKey = config.apikey || process.env.LAYA_STUDIO_API_KEY;
                    const baseURL = config.baseurl || 'https://api.laya.studio/v1';
                    const headers = config.headers;

                    const layaClient = createTypeSafeAi({
                        apiKey: apiKey,
                        baseURL: baseURL,
                        headers: headers,
                    });

                    args.model = layaClient.decisionModel(config.model);

                    if (modelCheck(args, config, callback)) {
                        experimental_decide(args).then((result) => {
                            const normalized = normalizeDecisionResult(result, 'laya');
                            callback(null, normalized, result);
                            processResponse(result);
                        }).catch((error) => {
                            callback(error.message, null);
                        });
                    }
                }).catch((error) => {
                    callback(error.message, null);
                });
            }).catch((error) => {
                callback(error.message, null);
            });
        },

        //-------------------------------------------------------------------------------------------
        // LAYA AI (laya-ai.pro) Decision Driver
        //-------------------------------------------------------------------------------------------
        "laya-ai": function (config, state, questions, callback) {
            import('@ai-sdk/typesafe-ai').then((module) => {
                const { createTypeSafeAi } = module;
                import('ai').then((aiModule) => {
                    const { experimental_decide } = aiModule;

                    const apiKey = config.apikey || process.env.LAYA_AI_API_KEY;
                    const baseURL = config.baseurl || 'https://laya-ai.pro/api/v1';
                    const headers = config.headers;

                    const layaClient = createTypeSafeAi({
                        apiKey: apiKey,
                        baseURL: baseURL,
                        headers: headers,
                    });

                    args.model = layaClient.decisionModel(config.model);

                    if (modelCheck(args, config, callback)) {
                        experimental_decide(args).then((result) => {
                            const normalized = normalizeDecisionResult(result, 'laya');
                            callback(null, normalized, result);
                            processResponse(result);
                        }).catch((error) => {
                            callback(error.message, null);
                        });
                    }
                }).catch((error) => {
                    callback(error.message, null);
                });
            }).catch((error) => {
                callback(error.message, null);
            });
        },

        //-------------------------------------------------------------------------------------------
        // Self-hosted LAYA Decision Driver
        //-------------------------------------------------------------------------------------------
        "laya-self": function (config, state, questions, callback) {
            import('@ai-sdk/typesafe-ai').then((module) => {
                const { createTypeSafeAi } = module;
                import('ai').then((aiModule) => {
                    const { experimental_decide } = aiModule;

                    const apiKey = config.apikey || process.env.LAYA_API_KEY || ''; // Empty string for no-auth servers
                    const baseURL = config.baseurl || 'http://127.0.0.1:8000/v1';
                    const headers = config.headers;

                    const layaClient = createTypeSafeAi({
                        apiKey: apiKey,
                        baseURL: baseURL,
                        headers: headers,
                    });

                    args.model = layaClient.decisionModel(config.model);

                    if (modelCheck(args, config, callback)) {
                        experimental_decide(args).then((result) => {
                            const normalized = normalizeDecisionResult(result, 'laya');
                            callback(null, normalized, result);
                            processResponse(result);
                        }).catch((error) => {
                            callback(error.message, null);
                        });
                    }
                }).catch((error) => {
                    callback(error.message, null);
                });
            }).catch((error) => {
                callback(error.message, null);
            });
        },
    
        //-------------------------------------------------------------------------------------------
        // Local LLM Decision Driver (Ollama, LM Studio, etc.)
        //-------------------------------------------------------------------------------------------
        "local": function (config, state, questions, callback) {
            import('ai').then((aiModule) => {
                const { experimental_decide } = aiModule;
                import('./decisionLocal.js').then((localModule) => {
                    const { createLocalDecisionClient } = localModule;
                    
                    // Determine which local provider to use
                    let localClient;
                    if (config.provider === 'local-ollama' || config.ollamaModel) {
                        const { createOllamaDecisionClient } = localModule;
                        localClient = createOllamaDecisionClient(
                            config.ollamaModel || config.model,
                            config.baseurl || 'http://127.0.0.1:11434',
                            { temperature: config.temperature, maxTokens: config.maxTokens }
                        );
                    } else if (config.provider === 'local-lmstudio' || config.lmstudioModel) {
                        const { createOpenAICompatibleDecisionClient } = localModule;
                        localClient = createOpenAICompatibleDecisionClient(
                            config.lmstudioModel || config.model,
                            config.baseurl || 'http://127.0.0.1:1234/v1',
                            config.apikey || 'not-needed',
                            { temperature: config.temperature, maxTokens: config.maxTokens }
                        );
                    } else {
                        // Generic: use model from config or default to Ollama
                        const { createOllamaDecisionClient } = localModule;
                        localClient = createOllamaDecisionClient(
                            config.model || 'llama3.2',
                            config.baseurl || 'http://127.0.0.1:11434',
                            { temperature: config.temperature, maxTokens: config.maxTokens }
                        );
                    }
                    
                    args.model = localClient.decisionModel(config.model);
                    
                    if (modelCheck(args, config, callback)) {
                        experimental_decide(args).then((result) => {
                            const normalized = normalizeDecisionResult(result, 'local');
                            callback(null, normalized, result);
                            processResponse(result);
                        }).catch((error) => {
                            callback(error.message, null);
                        });
                    }
                }).catch((error) => {
                    callback(error.message, null);
                });
            }).catch((error) => {
                callback(error.message, null);
            });
        },
    
        //-------------------------------------------------------------------------------------------
        // AI Gateway Decision Driver (Vercel/Neon)
        //-------------------------------------------------------------------------------------------
        "gateway": function (config, state, questions, callback) {
            import('ai').then((aiModule) => {
                const { experimental_decide } = aiModule;

                // Gateway uses model string directly, no client needed
                // Model format: "typesafe-ai/jev-latest", "convaiinnovations/laya", "liquid/d1"
                args.model = config.model;

                // Gateway-specific options
                if (config.gatewayOnly) {
                    args.providerOptions = {
                        gateway: { only: config.gatewayOnly }
                    };
                }

                if (modelCheck(args, config, callback)) {
                    experimental_decide(args).then((result) => {
                        const normalized = normalizeDecisionResult(result, 'gateway');
                        callback(null, normalized, result);
                        processResponse(result);
                    }).catch((error) => {
                        callback(error.message, null);
                    });
                }
            }).catch((error) => {
                callback(error.message, null);
            });
        },
    };

    // Resolve provider from config
    var provider = config.provider || "jev";
    if (handlers[provider]) {
        handlers[provider](config, state, questions, callback);
    } else {
        callback("Decision provider '" + provider + "' not recognized. Supported: " + Object.keys(handlers).join(", "), null);
    }
};

/**
 * Normalize decision result across providers for consistent interface
 * @param {Object} result - Raw result from experimental_decide
 * @param {string} provider - Provider name ('typesafe', 'laya', 'gateway')
 * @returns {Object} Normalized result
 */
function normalizeDecisionResult(result, provider) {
    const answers = {};
    for (const [qid, answer] of Object.entries(result.answers)) {
        answers[qid] = {
            type: answer.type,
            // Boolean/noul probability (both map to probability)
            probability: answer.probability ?? answer.noul,
            // Choice
            choice: answer.choice,
            probabilities: answer.probabilities,
            // Score
            score: answer.score,
            // Provider-specific metadata
            legend: result.providerMetadata?.[provider]?.legend?.[qid],
            confidence: result.providerMetadata?.[provider]?.confidence?.[qid],
            actionProbability: result.providerMetadata?.[provider]?.actionProbability?.[qid],
        };
    }
    return {
        answers: answers,
        usage: result.usage,
        warnings: result.warnings,
        rounding: result.rounding,
        providerMetadata: result.providerMetadata,
        response: result.response,
    };
}