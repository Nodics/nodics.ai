# Waste Impact

`wasteImpact` owns metric/profile/result contracts and configurable provider
execution. Its default mock calculates illustrative kgCO2e estimates from
weight and a configured factor. The calculator performs no persistence or reward posting; the assessment operations below own saved history and acceptance.

Select the provider and override factors, default weights, precision, timeout,
and failure behavior through `wasteImpact.calculation` in the existing Nodics
configuration hierarchy. No customer module is required. Providers resolve
through the existing `SERVICE` registry; later layers can override individual
methods or select another registered adapter.

Mock assessments remain `ESTIMATED` with provenance and
`publicClaimAllowed: false`. The default factor `1` is illustrative. Real
provider qualification and public claims require separate domain policy.

- [Canonical provider guide](data/docs-v001/records/documentation/wasteImpactDocumentationComponentData.js)
- [Provider contract](llm/contracts/README.md)
- [Examples](llm/examples/README.md)

Qualified carbon-evidence services may call
`DefaultWasteImpactAssessmentService.evidenceForCarbon` with a persisted
impact identity and `waste.impact.evidence.read` service permission. It returns
calculation provenance with issuance/public claims explicitly disallowed.
The separate `wasteCarbon` owner requires independently qualified issuance
and allocation evidence; accepting an impact assessment cannot create holdings.

## Impact error responses by receiver

The active module index determines which HTTP response accompanies an impact error. A receiver with Waste Core and Submission can reject an insufficient environmental assessment using the shared input error. Waste Impact contributes its provider-specific catalogue when the receiver selects that capability. Both compositions preserve the same error identifiers.

| Error identifier after `ERR_WASTE_IMPACT_` | Waste Core | With Waste Impact |
| --- | ---: | ---: |
| `CONFIGURATION_INVALID` | 400 | 422 |
| `INPUT_INVALID` | 400 | 422 |
| `PROVIDER_UNAVAILABLE` | 503 | 503 |
| `PROVIDER_TIMEOUT` | 400 | 504 |
| `PROVIDER_FAILED` | 400 | 502 |
| `PROVIDER_RESULT_INVALID` | 400 | 502 |

Callers can use the error identifier across compositions. Native Waste selects both modules and returns the Waste Impact mappings.

Run `npm --prefix nodics.waste test` from the framework root, including the
provider contract tests. These are local contract checks, not external-provider
or live-runtime qualification.

Optional environmental disclosure maps existing provider metrics into readable
indicators with explicit missing, illustrative and calculated states. It records
requirements, scope, input and factor provenance while keeping credit issuance
unassessed. Configure the mappings under
`wasteImpact.calculation.environmentalAssessment`; see the contract above.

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
