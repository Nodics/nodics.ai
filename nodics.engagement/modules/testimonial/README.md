# testimonial

Consent-governed customer testimonial curation and publication capability.

Use this README to understand what this module is for, which capability or composition boundary it owns, how it fits its parent hierarchy, and where developers or AI tools should continue reading.

Follow the repository and ancestor instructions, then read the [module instructions](AGENTS.md), [contracts](llm/contracts/README.md) and [examples](llm/examples/README.md). The Framework repository’s root instructions identify the governing nSetup contracts.

## Capability status

The testimonial vertical is implemented with provenance-safe candidates, immutable editorial versions, scoped consent and rights, customer confirmation, approval eligibility, sanitized projections, nPublish handoff, emergency hide, withdrawal, expiry, and reconciliation. Generated schema routers remain disabled; dedicated public, customer, and operator operations are owned by `engagementApi`.

For a public submission with an idempotency key, repeat the original form with the same key after a lost response. The first accepted candidate keeps its reference and original testimony. A changed form under the same key is refused. A submission acknowledgment confirms private intake. Publication requires independently verified consent and approval.

## Ownership

It owns testimonial sources, attributable consent, editorial versions, approval eligibility, withdrawal, and domain publication projections.

It must not own generic publication runtime, WCMS placement, media binaries, review aggregates, contact handling, or communication delivery.

## Dependencies and extension

This capability depends on engagementCore, nPublish through an adapter, WCMS placement references, Media codes, and engagementComms. Customer and project customization belongs in later-loaded modules and layered configuration; archived CRES or gNotify files are reference evidence only.

The runtime reads the routed tenant’s intake text limit, publication locale and recovery page size from the owning Testimonial module. The schema defines editorial variants. Each consent record carries its own policy version and target scope. Withdrawal and emergency hide traverse all projections for the candidate. Public delivery checks current consent even after an interrupted cleanup, and retry keeps the original withdrawal time. A withdrawal or hide returns success only after the saved visibility change is read back from the same tenant.

Activation records the approved projection revision and the original operation key in nPublish’s transition journal. Run the protected publication reconciliation for that publication after it reaches ONLINE. Testimonial checks the journal, current version, consent and schedule before marking that exact projection PUBLISHED. A hide, withdrawal or edit advances its revision and prevents the earlier activation from making it visible again. Old publication entries that only recorded a version keep their history. A fresh approval is needed to publish a placement without matching activation evidence.

## Verification

Run `node test/testimonialBoundaryContract.test.js` and `node test/testimonialLifecycleContract.test.js`; the target build also generates four schema contracts. Release qualification additionally covers Engagement API, permission, Axis metadata, Kickoff runtime, LLM, and live acceptance checks.

This capability declares an inert model-service inventory for [governed Local reset](../../../nodics.foundation/modules/nSystem/llm/contracts/local-reset.md).
A server must explicitly select it; contributions never enable reset or bypass tenant, environment, confirmation or required-service checks.

This module owns its bounded receiver section defaults at `data.dataReleases.contributionDefaults.testimonial.accessDefinitions`.
nImport can discover this module’s access definitions when the receiver selects
an Init profile that includes access definitions from eligible peers. An explicit
receiver contribution takes precedence. Discovery leaves release installation,
EXPLICIT selection, tenant and destination checks with nImport. See
[receiver contribution defaults](llm/contracts/README.md#receiver-contribution-defaults).

## Testimonial actions

The calendar targets the candidate behind a displayed publication. Emergency
hide and reconciliation keep the original reviewer and return a summary.
A participant may withdraw only their own consent. A successful action never
creates approval. See the [owner contract](llm/contracts/README.md).

## Private text review

Use [signed quotation review](llm/contracts/README.md#signed-quotation-review) for a new participant submission. Testimonial Candidates, Editorial Versions, Consent & Rights and Review confirmed quotes use Engagement commands in Axis. Guest submissions remain private. A confirmed quotation still needs independent employee approval and publication through nPublish.

See [Quotation actor continuity](llm/contracts/README.md#quotation-actor-continuity) for the owner checks on public content.
