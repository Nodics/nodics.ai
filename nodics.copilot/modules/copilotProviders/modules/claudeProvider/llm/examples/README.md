# Claude adapter examples

To use this adapter, enable `copilot.providers.adapters.claude.enabled` and select `claude` for the intended consumer. The adapter already references `env:ANTHROPIC_API_KEY`. Supply that credential to the backend at launch. Override `credential.secretRef` only when the deployment resolves the secret elsewhere.
