# copilotProvider

Provider-neutral Copilot model selection, validation, routing, usage, resilience, and invocation capability.

This is the single provider-neutral service authority. Its
`DefaultCopilotProviderService` resolves effective layered configuration,
validates adapter metadata and capabilities, invokes standard or streaming
handlers, and returns normalized results. It contains no vendor transport.
Customer guidance can resolve a unique enabled loopback chat adapter through
the same resolver, with an explicit capability adapter taking priority.

Profiles must exist explicitly: a misspelled or inherited object-property name
is rejected before transport. Requests declaring tools require an adapter that
advertises tool calling. The provider-neutral preflight enforces the configured
message and request-byte bounds on both standard and streaming entrypoints.
These checks do not authorize tools; the owning policy and domain remain the
authorization authorities.

Missing token counts are `null`, never invented zeroes. Normalized usage includes
`state: MEASURED` only when input, output, and total token counts are known;
otherwise it is `UNKNOWN`. Known zero remains zero. This state describes
measurement, not budget settlement, price, or an enterprise allowance.

See [provider setup and verification](llm/examples/provider-setup-and-verification.md)
for the local Ollama journey, failures, customization, and validation commands.

[Usage and budgets](llm/examples/usage-and-budgets.md) requires a persisted
Enterprise pool and Employee allocation before a business model call. The
tenant-period journal owns reservations, measured and pending settlement, and
usage history. [Budget administration](llm/examples/allocation-administration.md)
covers recurring creation for an enterprise, one employee or all eligible
employees. It also covers current-period adjustments and their separate grants.

The Framework's `platformBudget` Init release seeds the default Enterprise pool
and the Platform administrator allocation only in the tenant resolved by
Profile. On first startup, Profile supplies its Init authority partition until
its own Init release creates the Enterprise. The budget installer checks the
persisted Enterprise and administrator before inserting anything. Other
enterprises use governed budget administration after startup.

[Usage insights and reconciliation](llm/examples/usage-insights-and-reconciliation.md)
adds current-period daily/ranked aggregates, scoped call inspection and opt-in
private measurement receipts. Administrators can reconcile a retained reservation
only from a verified receipt, with explicit confirmation and atomic audit.
Calls without measured evidence remain held; no estimated refund is permitted.

Follow the repository and ancestor instructions, then read the [module instructions](AGENTS.md), [contracts](llm/contracts/README.md) and [examples](llm/examples/README.md). The Framework repository’s root instructions identify the governing nSetup contracts.

All four HTTP adapters use the selected connection's deadline through response-body consumption. Streaming reads count received bytes and stop when the configured limit is exceeded. Provider HTTP requests reject redirects. The neutral dispatcher makes one attempt against the selected adapter per reservation. A provider failure proceeds through the existing accounting and reconciliation flow.

The selected adapter owns its connection deadline, response size and streaming capability. The dispatcher enforces the shared message count and request-byte limits on ordinary and streaming calls. Connection checks return the bounded status, model and adapter projection. Model output never authorizes a domain operation.
