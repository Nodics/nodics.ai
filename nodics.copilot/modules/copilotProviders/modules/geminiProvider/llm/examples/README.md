# Gemini adapter examples

To use this adapter, enable `copilot.providers.adapters.gemini.enabled` and select `gemini` for the intended consumer. The adapter already references `env:GEMINI_API_KEY`. Supply that credential to the backend at launch. Override `credential.secretRef` only when the deployment resolves the secret elsewhere.
