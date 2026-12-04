# ollamaProvider

Local Ollama model provider adapter for Nodics Copilot.

This optional adapter maps the provider-neutral Copilot contract to Ollama. It
owns no prompts, tools, conversations, business policy, or provider selection.
Selecting this module contributes the enabled Ollama adapter. It uses a loopback
endpoint by default. Employee Copilot derives Ollama when it is the sole
eligible local transport. An enabled employee Copilot API supplies that
operation's admission. Direct consumers without a capability binding use
the shared provider execution policy. Override only a model, endpoint or
selection that differs from the resolved composition.

Switching to a different adapter is an explicit choice under
`copilot.providers.default.adapter`. Ollama also supports explicit disablement
through `copilot.providers.adapters.ollama.enabled`.

Follow the repository and ancestor instructions, then read the [module instructions](AGENTS.md), [contracts](llm/contracts/README.md) and [examples](llm/examples/README.md). The Framework repository’s root instructions identify the governing nSetup contracts.
