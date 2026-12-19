# customerFeedback Contracts

## Email presentation

This module owns `src/templates/email/feedback-acknowledgement`: a parameterized
HTML/text/subject resource, not delivery logic or configuration content. It requires
explicit trusted deployment selection through `communication.templateResources.selections`
or optional adoption of `commsCore:sample-templates` from its `data/sample-v001`.
This module's `init-v001` permission catalogue does not select templates, and file
discovery alone never enables sending. Later customer modules and runtime scopes may override individual
files using the [Communication resource contract](../../../../../nodics.communication/modules/commsCore/llm/contracts/template-resources.md).
Keep source ownership, required parameters and optional activation invariant.
Communication renders and transports; this domain retains business decisions.

## Feedback capability contract

- Status: implemented with feedback, classification, follow-up, resolution,
  handoff, insight, secured API, operational evidence, and generated schema
  contracts.
- Owns: suggestions, complaints, experience feedback, survey responses, classification, follow-up, resolution, derived insight records, and deterministic NPS, CSAT, CES, trend, and lifecycle metrics.
- Prohibits: review ratings, testimonial editorial records, contact correspondence, universal forms-platform behavior, or communication delivery.
- Dependency boundary: engagementCore and the provider-neutral engagementComms bridge; operational APIs remain engagementApi-owned.
- Archived sources are read-only migration evidence and never current authority.
- Later layers customize through governed configuration and loader-visible overrides without editing this framework package.
- Security, tenant isolation, audit, failure/recovery, and generated-artifact
  tests remain mandatory for every change.

## Receiver contribution defaults

customerFeedback owns the complete reusable section lists at `data.dataReleases.contributionDefaults.customerFeedback.accessDefinitions`.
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

Feedback operations check the existing `engagement.capabilities.customerFeedback`
selection. The Feedback owner supplies intake, lifecycle, follow-up and
retention defaults under `customerFeedback`.

## Reviewed activation

The CustomerFeedback owner separates public and signed operation activation in
private receiver records. The public reader reuses the current nRouter
Enterprise and its exact tenant. It never creates an authenticated principal.
Signed paths retain the original token, tenant, permission and business checks.
Only an exact `ENABLED` entry in the selected approved scope activates the
capability. Revoked or invalid records refuse. The neutral Framework default
leaves first use disabled until a reviewed adoption. Explicit false still
denies. An explicitly enabled existing deployment can proceed only after
acknowledged absence until it adopts its exact decisions. Retained records
and purpose-bound privacy operations preserve their existing ownership.

## Complaint ownership

Assign the current signed human only. Enforce assigned ownership on start and resolution. Use the owner clock and expected revision.
