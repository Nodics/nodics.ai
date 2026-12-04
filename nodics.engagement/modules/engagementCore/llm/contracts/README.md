# engagementCore Contracts

## Core capability contract

- Status: implemented core contracts; public routes and domain behavior remain inactive.
- Owns: shared intake envelopes, lifecycle vocabulary, consent, assignment, audit, protection, form-definition contracts, and integration references.
- Prohibits: review, feedback, testimonial, contact, provider-delivery, workflow-runtime, media-binary, or generic publication behavior.
- Dependency boundary: Nodics Foundation contracts; it integrates with Process, Profile, Publish, WCMS/Media, Search, Cache, and Cron only through their owned boundaries.
- Archived sources are read-only migration evidence and never current authority.
- Later layers customize through governed configuration and loader-visible overrides without editing this framework package.
- Security, tenant isolation, audit, failure/recovery, and generated-artifact tests are mandatory when implementation begins.
- Every submission requires tenant, correlation, idempotency, type, and configured retention identity.
- Lifecycle mutation requires an allowed transition and expected revision. Consent retains purpose, policy version, evidence, and withdrawal state.
- Evidence is bounded and secret-like keys are redacted before persistence or emission.
- Process and publication adapters return references only; they do not duplicate workflow or nPublish lifecycle authority.
- Idempotency replay is accepted only when the stored request hash matches.

## Receiver contribution defaults

engagementCore owns the complete reusable section lists at `data.dataReleases.contributionDefaults.engagementCore.accessDefinitions`.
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
