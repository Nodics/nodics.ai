# nNms AI Examples

See the [module guide](../../README.md) for supported behavior and the [module contract](../../AGENTS.md) for ownership and extension rules.

Prefer small examples that show proper layered customization, configuration overrides, service extension, schema/router changes, tests, and documentation updates without modifying unrelated Nodics code.

## Recovering a peer

The source check in `test/nodeMonitoringRoutes.test.js` dispatches through
the actual nEvent emitter with simulated transport. An unavailable peer gets
one claim after an independent grant. A failed return leaves the original work
available for the next successful probe. Reusing the request, copying it or
changing the registered peer while grants are pending cannot produce a claim.
