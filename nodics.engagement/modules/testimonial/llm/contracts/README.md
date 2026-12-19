# testimonial Contracts

## Email presentation

This module owns `src/templates/email/testimonial-consent-request`: a parameterized
HTML/text/subject resource, not delivery logic or configuration content. It requires
explicit trusted deployment selection through `communication.templateResources.selections`
or optional adoption of `commsCore:sample-templates` from its `data/sample-v001`.
This module's `init-v001` permission catalogue does not select templates, and file
discovery alone never enables sending. Later customer modules and runtime scopes may override individual
files using the [Communication resource contract](../../../../../nodics.communication/modules/commsCore/llm/contracts/template-resources.md).
Keep source ownership, required parameters and optional activation invariant.
Communication renders and transports; this domain retains business decisions.

## Testimonial capability contract

- Status: implemented. Module placement registers Testimonial. Engagement routes retain their own exposure and permission checks.
- Owns: testimonial sources, attributable consent, editorial versions, approval eligibility, withdrawal, and domain publication projections.
- Prohibits: generic publication runtime, WCMS placement, media binaries, review aggregates, contact handling, or communication delivery.
- Dependency boundary: engagementCore, nPublish through an adapter, WCMS placement references, Media codes, and engagementComms.
- Archived sources are read-only migration evidence and never current authority.
- Original source wording is immutable; every editorial change is a new version and public DTOs never expose source evidence or owner identifiers.
- Publication requires an approved version and active channel/region consent. The candidate owner’s consent evidence identifies the immutable editorial version by `evidence.versionCode` and `evidence.locale`. The consent revision has a separate lifecycle. Preparation, restoration, nPublish validation and public reads must agree with the approved wording and attribution. Unbound decisions remain available for review and withdrawal but cannot authorize delivery. Media references additionally require media rights.
- Consent withdrawal and emergency hide synchronously remove every active domain projection; recovery reconciles drift and expiry.
- nPublish owns generic publication state, WCMS owns placement, and Media owns binaries; this module stores references only.
- Later layers customize through governed configuration and loader-visible overrides without editing this framework package.
- Security, tenant isolation, audit, failure/recovery, and generated-artifact tests are mandatory when implementation begins.

## Private intake retries

A browser retry of an identical form for the routed Enterprise returns the original private candidate reference. The receiver binds its opaque key to tenant, resolved Enterprise and signed subject when present. It inserts through the existing unique candidate code and verifies the durable owner record before replying. Concurrent requests must converge. Changed input, ambiguous evidence and conflicting Enterprise claims must fail closed. Existing candidates retain their original identifiers. The receipt carries no publication grant.

## Receiver contribution defaults

testimonial owns the complete reusable section lists at `data.dataReleases.contributionDefaults.testimonial.accessDefinitions`.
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

The deployed Testimonial module and its registered Engagement routes establish
the available surfaces. Route exposure, recipient access, publication consent
and editorial approval retain their existing independent checks.

## Publication calendar and participant acknowledgements

The calendar displays a projection. Its candidateCode selects the exact
candidate for emergency hide and reconciliation across all placements. The
projection code, a submitted model and a contact address cannot select that
candidate. Preserve the routed tenant and original reviewer in the operation.
Check the tenant on the internal outcome before returning bounded counts.
Withdrawal uses the same signed customer owner as consent read. A login-only
match cannot withdraw. Keep the original withdrawal timestamp across retries.
A guest submission or Sample is never a publication decision.

## Signed quotation review

An authenticated customer submits plain text and any material relationship under one idempotency key. Use the signed principal, routed tenant and matching Enterprise. Never claim a guest submission by email, reference or login name. The employee queue exposes only scoped references and capture times. The selected original stays private.

Each short text edition occupies a unique slot for its candidate and sequence. The digest binds the original, owner, Enterprise, editor, version, exact wording, disclosure, public credit, locale, single channel, region, expiry and exclusion of media and likeness. Treat the digest as a comparison against stored evidence, never as authorization. Rewording, another locale or a different use requires another edition and decision. The participant reads the current edition and chooses GRANTED or DENIED. Insert the decision once and reuse its time on recovery. Withdrawal remains authoritative. A declined proposal cannot cancel a separate earlier grant.

Only a different authorized reviewer may approve and prepare the same preview. An interrupted acknowledgement reuses its slot. Neither confirmation nor review makes the quotation public. nPublish checks the Enterprise and fresh evidence, and the public reader rechecks consent and scope. Keep generic routing closed. Never expose the original through a public DTO.

The explicit Release 0 participantPermissions section supplies vocabulary to Platform through the existing access definitions contribution. Profile decides assignments. Keep the original permissionCatalogue pin intact. Run the moderation and withdrawal contract tests in this module.

## Quotation actor continuity

Recheck the participant or reviewer, tenant, Enterprise and exact candidate across candidate, edition and consent reads. Verify continuity before advancing a receipt or exposing a preview. A changed request after an insert leaves that evidence with the owner for the normal exact retry. Keep channel consent, independent approval, withdrawal and anonymous intake separate.
