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

nImport derives this module's Init access selection from exact prerequisites of eligible access profiles.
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

Feedback separates public and signed access. The receiver starts closed when there is no approved selection or explicit deployment activation. A shared revocation or explicit denial always wins. Only verified Platform authority can expand shared access.

An Enterprise administrator with `engagement.feedback.act` can pause or resume their own participation within that limit. Reuse [the shared participation checks](../../../engagementCore/llm/contracts/README.md#enterprise-participation-in-reviews-and-feedback). Anonymous submissions retain their routed Enterprise even without a customer identifier. Classification corrections, insight sources and privacy recovery must remain within the original case scope. Individual requests retain their existing permissions, ownership and privacy checks.

## Complaint ownership

Assign the current signed human only. Enforce assigned ownership on start and resolution. Use the owner clock and expected revision.
