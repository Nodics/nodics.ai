# ollamaProvider

Local Ollama model provider adapter for Nodics Copilot.

This optional adapter maps the provider-neutral Copilot contract to Ollama. It
owns no prompts, tools, conversations, business policy, or provider selection.
Selecting this module contributes the enabled adapter and loopback defaults.
See [selection by purpose](../copilotProvider/llm/contracts/README.md#selection-by-purpose) for employee and direct
invocations. Override only changed values. An explicit disablement uses
`copilot.providers.adapters.ollama.enabled`.
through `copilot.providers.adapters.ollama.enabled`.

Follow the repository and ancestor instructions, then read the [module instructions](AGENTS.md), [contracts](llm/contracts/README.md) and [examples](llm/examples/README.md). The Framework repository’s root instructions identify the governing nSetup contracts.
