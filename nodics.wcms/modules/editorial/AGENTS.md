# Editorial Agent Contract

Editorial owns neutral process definition authoring through its destination-qualified
`editorialWorkflows` release. Use existing employee rights for review. Customer modules may override TASK assignments when their queues genuinely differ. Preserve old released payloads as provenance evidence. Follow `llm/contracts/README.md`
and Workflow's adoption contract before any installed ownership transition.

## Inheritance

- Follow the repository agent contract: `../../../AGENTS.md`.
- Follow the WCMS contract: `../../AGENTS.md`.
- Follow global AI/development guidance: `../../../nodics.foundation/modules/nSetup/llm/ai-enablement-index.md`.
- Read this module `README.md`, `llm/contracts`, `llm/examples`, and generated context before changing the capability.

This generated capability boundary must preserve Nodics structure, layering, configuration-first behavior, override/customization contracts, tests, documentation, and generated-artifact discipline.

Before implementing non-trivial behavior here, record the business outcome, owning layer, studied sources, current implementation, extension path, security/tenant/data/API/release impact, intended files, and validation route.

This capability declares an inert model-service inventory for [governed Local reset](../../../nodics.foundation/modules/nSystem/llm/contracts/local-reset.md).
A server must explicitly select it; contributions never enable reset or bypass tenant, environment, confirmation or required-service checks.

nRouter supplies the shared category `moduleInternal`.
This module also contributes category policy through its own `config/properties.js`.
Deployment overrides belong at the layer that needs different behavior.
Preserve nRouter enforcement and independent route authorization. See [exposure ownership](../../../nodics.foundation/modules/nRouter/llm/contracts/README.md#capability-owned-exposure-defaults).

Remote workflow callbacks accept only scoped Workflow runtime credentials and opaque execution handles. Claim the current action from Process before using its context; never accept caller-supplied decisions. Editorial enforces exact revision/instance correlation, optimistic decision mutation and publication through nPublish. Human authoring permissions stay on the existing authoring APIs. See `llm/contracts/README.md`.

After the Process claim succeeds and its source context is valid, the callback uses nAuth's existing internal system auth data for the bounded domain persistence request. Preserve the original principal metadata and keep this request local; never grant those groups to the incoming runtime token or acquire persistence authority before a successful claim. The existing schema policy, exact revision/instance checks and nPublish owner still apply.

The existing Online publication target likewise requires a scoped Editorial runtime principal and the Online role before using internal auth data for its target-local persistence. Incoming runtime claims remain unchanged.

Editorial owns neutral publication target module/transport defaults. Deployments
select the actual connection and provider explicitly. Shared defaults do not
activate publication or transfer workflow contribution provenance; installed
definitions require an owner-checked migration before relocation.

Publication defaults use nConfig's explicit publication-context binding in this
module's ordinary properties, not runtime role profiles. Keep Staged source and
Online target behavior isolated when changing runtime placement. Connections,
installed qualification and approvals remain independently required. Run
`nodics.wcms/test/wcmsPublicationConfiguration.test.js` from Framework root.

Featured-image qualification uses `DefaultEditorialFeaturedMediaService` for the saved reference and `DefaultMediaDependencyReadinessService` for retained bytes and publication identity. Preserve original request authority, exact reference correlation and fresh pre-publication checks. No automatic dependency approval or additional two-person rule. Presentation defaults live in `editorial.authoring.featuredMedia`.

Activation routing is owned here: editorialWorkflows uses the Workflow receiver.
Declare only the logical targetModule in the existing module-owned activation-data
configuration. nService derives its unique importable server from nConfig's
canonical deployment ownership. Keep manifest-required/USER/ACTIVATION policy,
permissions and installed provenance unchanged; routing does not select an
EXPLICIT release or grant access. Projects override only genuine deployment
differences. See [activation routing](llm/contracts/README.md#activation-routing).

This module owns its bounded receiver section defaults at `data.dataReleases.contributionDefaults.editorial.accessDefinitions` and `data.dataReleases.contributionDefaults.editorial.processDefinitions`.
nImport can discover this module’s access definitions when the receiver selects
an Init profile that includes access definitions from eligible peers. An operational
Workflow receiver can also discover Process definitions for admitted peer actions. An explicit
receiver contribution takes precedence. Discovery leaves release installation,
EXPLICIT selection, tenant and destination checks with nImport. See
[receiver contribution defaults](llm/contracts/README.md#receiver-contribution-defaults).

Keep acceptance scenarios and retained evidence in project testing inputs.
The existing projectRuntimeAcceptance API supplies them only when the owner
command is invoked and preserves explicit environment bindings. Reuse metadata
for deployment facts; generic defaults, assertions and independent execution,
approval, tenant and preflight gates remain here. See [input ownership](../../../nodics.foundation/modules/nTooling/llm/contracts/tooling-governance-contracts.md#acceptance-only-project-inputs).

The public article byline belongs to the reviewed Editorial revision. Resolve the ordered active author records under the original request, retain only their codes and display names in the existing source decision and Process context, and verify those values before approval and first publication. Preserve the exact target bytes and receipts on retry, rollback and withdrawal. Historical projections without an approved byline remain author-code only.

Follow [online series selection](llm/contracts/README.md#online-series-selection). Use the original tenant, site, locale, channel and validated filters throughout the bounded Online read.

- [Public collections](llm/contracts/README.md#public-collections). Intersect supported selectors on the published site and locale.

- [Ordered visible collections](llm/contracts/README.md#ordered-visible-collections). Apply current Online scope, visibility and article filters to every selected slug.
