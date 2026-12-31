const { tool } = require("ai");
const { z } = require("zod");
const { createTypeSafeAi } = require('@ai-sdk/typesafe-ai');

module.exports = function () {
    const getProviderDefinition = require("./getProviderDefinition"); 
    const getModelDefinition = require("./getModelDefinition");
    const listModels = require("./listModels");
    const textPrompt = require("./textPrompt"); 
    const imagePrompt = require("./imagePrompt"); 
    const speechPrompt = require("./speechPrompt"); 
    const transcribePrompt = require("./transcribePrompt"); 
    const filesLoad = require("./filesLoad");
    const streamTextPrompt = require("./streamTextPrompt");
    const makeImageResultSaver = require('./saveImageResults');
    const makeSpeechResultSaver = require('./saveSpeechResults');
    const jev = require('./jev');
    const decisionPrompt = require('./decisionPrompt');
    const decision = require('./decision');
    const decisionLocal = require('./decisionLocal');
        const listProviders = function () {
            // Currently support providers
            return [
                "ollama",
                "openai",
                "openai-compatible",
                "lmstudio",
                "google",
                "google-vertex",
                "anthropic",
                "groq",
                "huggingface",
                "xai",
                "mistral",
                "runware",
                "elevenlabs",
                "jev",
                "laya",
                "laya-ai",
                "laya-self",
                "gateway",
                "local"
            ];
        };
    const ai = {
        textPrompt: textPrompt ,
        streamTextPrompt : streamTextPrompt,
        imagePrompt: imagePrompt ,
        speechPrompt: speechPrompt ,
        transcribePrompt: transcribePrompt,
        filesLoad: filesLoad ,
        listModels: listModels,
        listProviders: listProviders,
        getProviderDefinition: getProviderDefinition,
        getModelDefinition: getModelDefinition,
        makeImageResultSaver: makeImageResultSaver,
        makeSpeechResultSaver: makeSpeechResultSaver,
        tool: tool,
        z: z,
        jev: jev,
        decisionPrompt: decisionPrompt,
        decision: decision,
        decisionLocal: decisionLocal,
        createTypeSafeAi: createTypeSafeAi
    };
    return ai;
};
