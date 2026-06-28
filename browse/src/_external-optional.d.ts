/**
 * Ambient declarations for OPTIONAL, lazily-imported external modules that the
 * verification spine does not require. Each is loaded via dynamic `import()` on
 * a feature path that is deferred / out-of-scope:
 *   - sharp: screenshot downscaling for oversize captures (optional polish)
 *   - @huggingface/transformers: ONNX prompt-injection classifier (deferred; per
 *     gstack it can't dlopen from a compiled bun binary anyway)
 *   - @ngrok/ngrok: pair-agent tunnel (out of scope for verification)
 * These declarations satisfy tsc without pulling the heavy packages into deps.
 * Install the real package later if/when the corresponding feature is enabled.
 */
declare module 'sharp';
declare module '@huggingface/transformers';
declare module '@ngrok/ngrok';
