# installer Examples

Examples in this folder are scoped to installed-runtime Application Builder
operations.

Reserved examples may cover safe status output, preflight summaries, support
bundle summaries, and Axis-facing operation metadata. Do not include executable
frontend code or commands that mutate a customer workspace without the matching
backend API contract.

For the selected Local project, use the workspace root already registered by
the runtime. An explicit `installer.applicationBuilder.workspace.allowedRoots`
list replaces that default. Open a read-only plan through the owner's
permission and review the source and dependencies. To expose generation,
supply the Installer launch opt-in, the trusted experience checkout, and the
approved presets through the [scope contract](../contracts/installer-api-scope-contract.md#qualified-local-generation-and-reversal-k04).
