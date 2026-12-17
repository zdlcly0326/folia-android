"use strict";

// shared/aiGenerationOptions.cjs
// User-facing AI generation options shared by every runtime that asks a model for a song theme or a
// lyric segmentation: the browser client (which stores the settings), the Vercel handlers, and the
// Cloudflare Worker. This is the .cjs mirror for Electron's main process.
//
// Two options travel with each request:
// - lightOnlyTheme: ask for the light theme only and copy it into the dark slot, so a listener who
//   never uses dark mode does not pay output tokens for a second theme.
// - a custom system prompt, replacing the built-in one. The response schema is still appended by
//   the caller, so a custom prompt cannot break the JSON contract by omission alone.

/** Longest custom prompt accepted from a request body; longer text is cut, not rejected. */
const MAX_CUSTOM_PROMPT_CHARS = 20000;

const LIGHT_ONLY_THEME_NOTE = `

OVERRIDE — READ CAREFULLY: The user only uses LIGHT mode. Generate ONLY the light theme.
Return a JSON object with a single "light" key and NO "dark" key, even if the instructions or
schema above mention two themes. Everything else (name, description, colors, wordColors,
lyricsIcons) follows the light-theme rules above.`;

/** A custom prompt from a request body, or null where there is none worth using. */
const readCustomPrompt = (value) => {
    if (typeof value !== 'string') return null;
    const trimmed = value.trim();
    return trimmed ? trimmed.slice(0, MAX_CUSTOM_PROMPT_CHARS) : null;
};

/**
 * The generation options a theme/segmentation request body carries. Unknown or malformed fields
 * read as the defaults, so an older client keeps working against a newer server and vice versa.
 */
const readAiGenerationOptions = (body) => ({
    lightOnlyTheme: Boolean(body && body.lightOnlyTheme),
    customThemePrompt: readCustomPrompt(body && body.customThemePrompt),
    customSegmentationPrompt: readCustomPrompt(body && body.customSegmentationPrompt),
    // 不传 = 现状（分词抑制、主题不抑制）；false 两者都抑制，true 两者都思考。
    thinkingEnabled: body && typeof body.thinkingEnabled === 'boolean' ? body.thinkingEnabled : undefined,
});

/** The system prompt to send: the custom one where given, plus the light-only override. */
const resolveThemeSystemPrompt = (defaultPrompt, options) => {
    const base = (options && options.customThemePrompt) || defaultPrompt;
    return options && options.lightOnlyTheme ? `${base}${LIGHT_ONLY_THEME_NOTE}` : base;
};

/** The segmentation system prompt to send: the custom one where given. */
const resolveSegmentationSystemPrompt = (defaultPrompt, options) => (
    (options && options.customSegmentationPrompt) || defaultPrompt
);

/**
 * A copy of a dual-theme JSON schema with the dark half removed, so structured output does not
 * force the model to generate it anyway. The original is left untouched.
 */
const lightOnlyThemeSchema = (schema) => {
    if (!schema || typeof schema !== 'object' || !schema.properties || !schema.properties.dark) {
        return schema;
    }
    const copy = JSON.parse(JSON.stringify(schema));
    delete copy.properties.dark;
    if (Array.isArray(copy.required)) {
        copy.required = copy.required.filter((key) => key !== 'dark');
    }
    return copy;
};

/**
 * A parsed theme answer with the dark slot filled from the light one where the model returned
 * light only (or a bare theme object). Anything else passes through untouched.
 */
const expandLightOnlyTheme = (parsed) => {
    if (!parsed || typeof parsed !== 'object') return parsed;
    if (parsed.light && !parsed.dark) {
        return { ...parsed, dark: JSON.parse(JSON.stringify(parsed.light)) };
    }
    if (!parsed.light && !parsed.dark && parsed.backgroundColor) {
        return { light: parsed, dark: JSON.parse(JSON.stringify(parsed)) };
    }
    return parsed;
};

/** The schema block appended after a custom theme prompt, matching the built-in prompt's tail. */
const themeSchemaPromptSuffix = (schema) => `
Response MUST be a valid JSON object. Do not include markdown formatting like \`\`\`json. Just the raw JSON.

JSON Schema:
${JSON.stringify(schema, null, 2)}`;

module.exports = {
    MAX_CUSTOM_PROMPT_CHARS,
    LIGHT_ONLY_THEME_NOTE,
    readCustomPrompt,
    readAiGenerationOptions,
    resolveThemeSystemPrompt,
    resolveSegmentationSystemPrompt,
    lightOnlyThemeSchema,
    expandLightOnlyTheme,
    themeSchemaPromptSuffix,
};
