# nodeCache AI Contracts

See the [module guide](../../README.md) for supported behavior and the [module contract](../../AGENTS.md) for ownership and extension rules.

Use these files for rules that are more specific than root `AGENTS.md` and the module `AGENTS.md`, especially extension boundaries, override expectations, testing rules, security constraints, and generated-artifact responsibilities.

Use the installed client's missing-key result to distinguish absence from a
stored JSON primitive. A present value without a valid revision cannot be
overwritten by a versioned operation. A channel-wide invalidation uses its
canonical prefix throughout the shared client.
