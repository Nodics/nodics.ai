# locationCore

Secured creation/update use independent `location.location.create/update`
permissions, recognized by Profile's shared catalogue but not granted by default.
See the [route contract](llm/contracts/README.md#route-contract) and run
`node --test test/locationPermissionCatalog.test.js` when changing route grants.

`locationCore` owns reusable physical-place identity and the first runtime
behavior slice for Location.

It validates Location records, delegates persistence to generated
`DefaultLocationService`, and exposes secured internal APIs for create, update,
read, and search. It stores operational map placement as separate `latitude` and
`longitude` fields and references Profile address/contact records instead of
duplicating reusable address facts.

Follow the repository and ancestor instructions, then read the [module instructions](AGENTS.md), [contracts](llm/contracts/README.md) and [examples](llm/examples/README.md). The Framework repository’s root instructions identify the governing nSetup contracts.

This capability declares an inert model-service inventory for [governed Local reset](../../../nodics.foundation/modules/nSystem/llm/contracts/local-reset.md).
A server must explicitly select it; contributions never enable reset or bypass tenant, environment, confirmation or required-service checks.

Location supplies the shared category `locationInternal`.
Deployment overrides belong at the layer that needs different behavior.
Preserve nRouter enforcement and independent route authorization. See [exposure ownership](../../../nodics.foundation/modules/nRouter/llm/contracts/README.md#capability-owned-exposure-defaults).

nImport derives this module's Init access selection from exact prerequisites of eligible access profiles.
Explicit receiver selections take precedence. Installation still checks the release, tenant, destination and actor.
[Receiver contribution defaults](llm/contracts/README.md#receiver-contribution-defaults).
