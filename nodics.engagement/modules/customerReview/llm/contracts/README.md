# customerReview Contracts

## Email presentation

This module owns `src/templates/email/review-acknowledgement`: a parameterized
HTML/text/subject resource, not delivery logic or configuration content. It requires
explicit trusted deployment selection through `communication.templateResources.selections`
or optional adoption of `commsCore:sample-templates` from its `data/sample-v001`.
This module's `init-v001` permission catalogue does not select templates, and file
discovery alone never enables sending. Later customer modules and runtime scopes may override individual
files using the [Communication resource contract](../../../../../nodics.communication/modules/commsCore/llm/contracts/template-resources.md).
Keep source ownership, required parameters and optional activation invariant.
Communication renders and transports; this domain retains business decisions.

## Review capability contract

- Status: implemented; the review foundation and governed CRES cutover boundary are active only when explicitly enabled.
- Owns: customer reviews, rating dimensions, moderation evidence, business responses, helpfulness, abuse reports, authenticity evidence, and rating aggregates.
- Prohibits: generic contact, feedback, testimonial, workflow-runtime, media-binary, communication-delivery, or publication-engine behavior.
- Dependency boundary: engagementCore and the provider-neutral engagementComms bridge; public APIs remain engagementApi-owned.
- Generated schema routers remain disabled; customer and operator use cases are exposed only through `engagementApi`.
- Restrictive moderation requires a policy reason and negative sentiment alone is prohibited as a rejection, hiding, or quarantine reason.
- Incentive, sampling, insider/material relationship, guest, purchase, imported, and AI-assistance evidence remains explicit and versioned.
- Archived CRES sources are read-only migration evidence. Mapping is dry-run/cutover, idempotent, hash-checked, reconcilable, and rollback-evidenced; dual-write defaults off.
- Signed submissions respect the owner’s allowed target types, rating bounds and independent rating-only/text-only selections. An existing CRES record keeps its historical content format during mapping and replay.
- Moderation records hold their actual reasons. The restrictive-action reason requirement, sentiment protection, and duplicate-open abuse report check always apply. Authenticity evidence supplies its own provenance and policy version. CRES migration derives its mode from the approved execution path and preserves the source identity.
- Published projections and helpfulness use the existing approved receiver scope. An explicit public-experience denial is honored. Page sizes, supported sorting and gallery limits belong to the review projection owner. A disabled public read does not suppress withdrawal or recovery. Solicitation and syndication retain independent admission. Each new syndicated import requires the license and disclosure fields defined by the owner schema before quarantine. The Google reference descriptor reads the effective owner settings and never enables import by itself.
- Signed-in customer routes accept submissions and withdrawals. Guest verification, order-level uniqueness, a review editing window, response notification delivery and a projection cache do not have dedicated enablement settings in this module.
- Later layers customize through governed configuration and loader-visible overrides without editing this framework package.
- Security, tenant isolation, audit, failure/recovery, and generated-artifact tests are mandatory when implementation begins.

## Receiver contribution defaults

customerReview owns the complete reusable section lists at `data.dataReleases.contributionDefaults.customerReview.accessDefinitions`.
Names are scoped by the existing source module identity and purpose; they are not
runtime-role or environment names. Keep the list bounded to the intentional
feature/definition set rather than deriving all installed manifest sections.
nImport can discover this module’s access definitions when the receiver selects
an Init profile that includes access definitions from eligible peers.
Peer discovery uses enabled placements in the same project and environment.
An explicit keyed receiver contribution takes precedence for its source. To omit a
derived recipe, replace its section list with an empty array on that receiver.
Keep release installation and operation authorization on their existing paths.
Invalid/missing source references and invalid selected sections fail through the
existing nConfig/nImport contracts. Source release definitions, EXPLICIT policy,
headers, checksums, prerequisites, destination/schema ownership, tenant and
permissions remain authoritative. Keep Sample and actual reference choices out
of these generic defaults. See [nImport's contract](../../../../../nodics.foundation/modules/nData/nImport/import/llm/contracts/import-release-contracts.md#receiver-contribution-defaults) for successful,
rejected, narrowing/removal and no-execution examples.

## Reviewed activation

The CustomerReview owner separates public and signed operation activation in
private receiver records. The public reader reuses the current nRouter
Enterprise and its exact tenant. It never creates an authenticated principal.
Signed paths retain the original token, tenant, permission and business checks.
Only an exact `ENABLED` entry in the selected approved scope activates the
capability. Revoked or invalid records refuse. The neutral Framework default
leaves first use disabled until a reviewed adoption. Explicit false still
denies. An explicitly enabled existing deployment can proceed only after
acknowledged absence until it adopts its exact decisions. Retained records
and purpose-bound privacy operations preserve their existing ownership.

## Shopper feedback

The signed customer supplies the review content, target, site, locale and channel. Customer identity comes from Engagement's verified principal. Reject supplied owner, moderation, authenticity, state, identity and revision fields at first submission. The withdrawal command uses the original review code and expected revision. Submission, moderation and the public projection remain separate decisions.

## Current edition moderation

For an approval or restoration, read a single current edition with a content hash before saving moderation. Reject a conflicting requested edition. Record the owner version on the moderation and verify version and hash again at projection. Use counted, uncached reads for the unique projection, current edition, authenticity evidence and published response. Ambiguous evidence cannot choose a public quote. Hiding or withdrawal does not depend on renewed approval or a readable current edition.

## Review reminders

Enforce the owner eligibility window, state, reminder count and next due time. Respect suppression and withdrawal.
