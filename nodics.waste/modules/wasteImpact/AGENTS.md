# wasteImpact Agents

Ordered fallback uses the existing dispatcher and trusted `fallbackProviderServices`.
Validate each candidate before accepting it, preserve attempt provenance and prohibit
mock fallback. See the provider contract; there is no second registry or persistence owner.
Reusable provider chains live in their owning module's `wasteImpact.providerProfiles`.
An authorized Item operation can resolve an existing owner chain from its active
same-tenant Impact profile. An explicit deployment selection remains an override.
The generic calculation facade has no access to stored-profile selection.

Follow the parent contract: `../../AGENTS.md`.

The service-only `evidenceForCarbon` handoff reads persisted assessments with
`waste.impact.evidence.read`; it must always return
`creditIssuanceAuthorized: false`, `issuedQuantity: null` and
`publicClaimAllowed: false`. Carbon lots/allocations belong to wasteCarbon.
Follow global guidance: `../../../nodics.foundation/modules/nSetup/llm/ai-enablement-index.md`.

`wasteImpact` owns reusable metric/profile/result contracts, provider dispatch,
and the illustrative mock algorithm. Later supported configuration layers own
selected provider settings and policy deltas. Domain formulas, real coefficients,
legal claims, and public messaging remain with their owning accelerator,
provider, or project policies; no specific customer module is mandatory.

Read [the provider contract](llm/contracts/README.md) and the
[canonical guide](data/docs-v001/records/documentation/wasteImpactDocumentationComponentData.js)
before modifying dispatch or calculations.

- Resolve selected adapters through `SERVICE`, and effective settings through
  `CONFIG.get('wasteImpact', trustedTenant)`. Never trust body fields for tenant,
  provider selection, file paths, credentials, or configuration overrides.
- Preserve asynchronous provider support in facade consumers and partial
  exported-method overrides through the normal loader.
- Keep mock results estimated, preserve immutable calculation provenance, and
  provider adapters never issue credits, post rewards, persist results, or authorize public claims. Assessment operations persist immutable results through generated owner services.
- Missing/failed providers must not silently fall back to mock. Bound execution,
  propagate the cancellation signal, and normalize errors without raw payloads.
- Keep scalar policies in configuration, protocol vocabulary in enums, and
  error codes in status definitions. Add focused default, customization,
  rejection, isolation, decimal-boundary, timeout, and compatibility evidence.

Environmental disclosure is additive result metadata over provider metric codes.
Keep missing values null, mock values illustrative, units exact, and signed values
limited to explicitly configured net indicators. Do not let display mappings
become another formula/metric authority or turn assessment into credit issuance.

Saved reassessments and explicit acceptance use `DefaultWasteImpactAssessmentService`; see the [provider and history contract](llm/contracts/README.md). Original approval evidence and reward settlements remain unchanged. Focused history tests cover replacement, stale/cross-scope commands, retry, concurrency and partial-persistence recovery.

This capability declares an inert model-service inventory for [governed Local reset](../../../nodics.foundation/modules/nSystem/llm/contracts/local-reset.md).
A server must explicitly select it; contributions never enable reset or bypass tenant, environment, confirmation or required-service checks.

Provider energy provenance is allowlisted alongside carbon provenance: energy
factor, source unit, baseline/treatment coefficients, conversion and result bounds.
The generic dispatcher preserves these scalars; domain providers own their formulas.

Unreleased documentation is consolidated in docs-v001 with latest content,
stable identities and current hashes. It remains STAGED; source checks do not publish it.

This module owns its bounded receiver section defaults at `data.dataReleases.contributionDefaults.wasteImpact.accessDefinitions`.
nImport can discover this module’s access definitions when the receiver selects
an Init profile that includes access definitions from eligible peers. An explicit
receiver contribution takes precedence. Discovery leaves release installation,
EXPLICIT selection, tenant and destination checks with nImport. See
[receiver contribution defaults](llm/contracts/README.md#receiver-contribution-defaults).
