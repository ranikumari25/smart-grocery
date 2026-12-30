const crypto = require("crypto");

const DEFAULT_GEMINI_MODEL = "gemini-3.5-flash-lite";

function getGeminiModel() {
    return (process.env.GEMINI_MODEL || DEFAULT_GEMINI_MODEL).trim();
}

function getGeminiApiKey() {
    return (process.env.GEMINI_API_KEY || "").trim();
}

function getGeminiKeyFingerprint(apiKey = getGeminiApiKey()) {
    if (!apiKey) {
        return "MISSING";
    }

    return crypto.createHash("sha256").update(apiKey).digest("hex");
}

function logGeminiDiagnostics(context) {
    const model = getGeminiModel();
    const fingerprint = getGeminiKeyFingerprint();

    console.log(
        `[Gemini Config][${context}] model=${model} keyFingerprint=${fingerprint}`
    );
}

module.exports = {
    getGeminiModel,
    getGeminiApiKey,
    getGeminiKeyFingerprint,
    logGeminiDiagnostics
};
