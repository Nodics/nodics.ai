# Tax

An approved nPublish Store rollout record selects the exact retained policy
roots for delivery. Authoring, activation receipts and customer-route
acceptance have independent checks.
[Store-scoped delivery](llm/contracts/tax-lifecycle-and-publication.md#isolated-delivery-qualification)

Tax is its named Commerce capability boundary. Reusable contracts and behavior belong to this named capability boundary. Archived gComm is reference-only.

This capability declares an inert model-service inventory for [governed Local reset](../../../../../nodics.foundation/modules/nSystem/llm/contracts/local-reset.md).
A server must explicitly select it; contributions never enable reset or bypass tenant, environment, confirmation or required-service checks.

Commerce supplies the shared category `commercePublicationIngestion`.
This module also contributes category policy through its own `config/properties.js`.
Deployment overrides belong at the layer that needs different behavior.
Preserve nRouter enforcement and independent route authorization. See [exposure ownership](../../../../../nodics.foundation/modules/nRouter/llm/contracts/README.md#capability-owned-exposure-defaults).

Publication reads dependency limits, source qualification and the peer connection from the routed tenant. The receiving deployment fixes the publication role.

See [publication qualification](llm/contracts/README.md#publication-qualification-boundary):
policy capture is a projection, not immutable storage proof. Mutable restoration
is disabled; provider registration and activation require owner migration,
retained target policy, durable receipts, pointer CAS and no-source-fallback reads.

This module owns its bounded receiver section defaults at `data.dataReleases.contributionDefaults.tax.accessDefinitions` and `data.dataReleases.contributionDefaults.tax.processDefinitions`.
nImport can discover this module’s access definitions when the receiver selects
an Init profile that includes access definitions from eligible peers. An operational
Workflow receiver can also discover Process definitions for admitted peer actions. An explicit
receiver contribution takes precedence. Discovery leaves release installation,
EXPLICIT selection, tenant and destination checks with nImport. See
[receiver contribution defaults](llm/contracts/README.md#receiver-contribution-defaults).
