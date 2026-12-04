# copilotProviders

This module groups the Copilot provider capability and its adapters.

This is the pure Copilot provider-family group, equivalent to `nCache`. It owns
composition and shared guidance but no runtime provider service.

- `copilotProvider` is the provider-neutral capability and owns selection,
  validation, profiles, limits, routing, usage and invocation.
- `mockProvider` supplies deterministic in-process test behavior.
- `ollamaProvider` supplies local Ollama HTTP, streaming and health behavior.
- `openAiProvider`, `claudeProvider` and `geminiProvider` supply the external adapters. Each owns its transport, model defaults and credential reference.

Selecting this group loads the neutral capability, Mock, OpenAI, Claude and Gemini.
Select `ollamaProvider` separately when deploying a local Ollama process.
The three external adapters default to disabled. Enable and select an external
adapter for the intended consumer and provision its credential at launch.

For implementation rules, read this module `AGENTS.md` after the root-to-leaf ancestor `AGENTS.md` chain. For exact contracts and examples, read this module `llm/` guidance and the relevant global contracts under [nSetup](../../../nodics.foundation/modules/nSetup/llm/ai-enablement-index.md).
