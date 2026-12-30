module.exports = function (provider) {
        const handlers = {
        //-------------------------------------------------------------------------------------------
        // OLLAMA AI text prompt driver
        "ollama": function () {
            return require("./definitions/ollama.json");
        },
        //-------------------------------------------------------------------------------------------
        // OPENAI text prompt driver
        "openai": function () {
            return require("./definitions/openai.json");
        },
        //-------------------------------------------------------------------------------------------
        // OPENAI text prompt driver
        "openai-compatible": function () {
            return require("./definitions/openai-compatible.json");
        },
        //-------------------------------------------------------------------------------------------
        // LM Studio (OpenAI-compatible) text prompt driver
        "lmstudio": function () {
            return require("./definitions/lmstudio.json");
        },
        //-------------------------------------------------------------------------------------------
        // google text prompt driver
        "google": function () {
            return require("./definitions/google.json");
        },
        //-------------------------------------------------------------------------------------------
        // google vextex text prompt driver - documentation says this should work with service accounts
        "google-vertex": function () {
            return require("./definitions/google.json");
        },
        //-------------------------------------------------------------------------------------------
        // Anthropic text prompt driver
        "anthropic": function ()  {
            return require("./definitions/anthropic.json");
        },
        //-------------------------------------------------------------------------------------------
        // Groq text prompt driver
        "groq": function () {
             return require("./definitions/groq.json");
        },
        //-------------------------------------------------------------------------------------------
        // Hugging Face text prompt driver
        "huggingface": function () {
             return require("./definitions/huggingface.json");
        },
        //-------------------------------------------------------------------------------------------
        // XAI text prompt driver
        "xai": function () {
             return require("./definitions/xai.json");
        },
        //-------------------------------------------------------------------------------------------
        // Mistral  text prompt driver
        "mistral": function () {
             return require("./definitions/mistral.json");
        },
        //-------------------------------------------------------------------------------------------
        // Runware  text prompt driver
        "runware": function () {
             return require("./definitions/runware.json");
        },
        //-------------------------------------------------------------------------------------------
        // ElevenLabs speech provider
        "elevenlabs": function () {
             return require("./definitions/elevenlabs.json");
        },
        //-------------------------------------------------------------------------------------------
        // Jev (TypeSafe) decision provider
        "jev": function () {
             return require("./definitions/jev.json");
        },
        //-------------------------------------------------------------------------------------------
        // Laya (Convai) decision provider - Laya Studio
        "laya": function () {
             return require("./definitions/laya.json");
        },
        //-------------------------------------------------------------------------------------------
        // Laya AI decision provider (laya-ai.pro)
        "laya-ai": function () {
             return require("./definitions/laya-ai.json");
        },
        //-------------------------------------------------------------------------------------------
        // Self-hosted Laya decision provider
        "laya-self": function () {
             return require("./definitions/laya-self.json");
        },
        //-------------------------------------------------------------------------------------------
        // AI Gateway decision provider (Vercel/Neon)
        "gateway": function () {
             return require("./definitions/gateway.json");
        },
        //-------------------------------------------------------------------------------------------
        // Local LLM decision provider (Ollama, LM Studio, etc.)
        "local": function () {
             return require("./definitions/local.json");
        }
    };
    if( provider == "" )
        provider = "ollama";
    // Resolve the provider and call the specific dynamic handler
    if (handlers[provider]) {
        return handlers[provider]();
    } else {
        return { "error" : `Provider ${provider} not recognized as supported`};
    }
};
