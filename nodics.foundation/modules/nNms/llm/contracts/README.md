# nNms AI Contracts

See the [module guide](../../README.md) for supported behavior and the [module contract](../../AGENTS.md) for ownership and extension rules.

Use these files for rules that are more specific than root `AGENTS.md` and the module `AGENTS.md`, especially extension boundaries, override expectations, testing rules, security constraints, and generated-artifact responsibilities.

## Health observations

Use only the locally issued nEvent request. Verify the module, local node,
registered peer, active monitor and original observed state before execution
and after negotiation. Await the serialized operation and propagate failure.
Never use a caller's event fields or startup announcement as authority for a
transfer. A runtime principal alone proves no physical node binding. Keep
the notification informational unless that independent mapping is provided.
