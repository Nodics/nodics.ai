# OpenAI adapter examples

To use this adapter, enable `copilot.providers.adapters.openai.enabled` and select `openai` for the intended consumer. The adapter already references `env:OPENAI_API_KEY`. Supply that credential to the backend at launch. Override `credential.secretRef` only when the deployment resolves the secret elsewhere.

For photo metadata, create a dedicated profile with `structuredOutput: true`, `maximumOutputTokens: 1200`, and `imageDetail: "high"`; select it only in the owning feature. Preserve unrelated assistant selectors. Test malformed photos and provider failures through the feature recovery path.
