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
- Publication requires an approved version and active channel/region consent. Media references additionally require media rights.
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
