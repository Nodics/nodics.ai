# copilotProviders examples

Follow the `nCache/cache + provider adapters` pattern:

```text
copilotProviders
├── copilotProvider
├── mockProvider
├── ollamaProvider
├── openAiProvider
├── claudeProvider
└── geminiProvider
```

The group requires the neutral capability, mock and the three external adapters.
A deployment selects Ollama separately. Add further adapters as siblings. Never add a vendor conditional
to `copilotProvider` or a transport service to this group.
