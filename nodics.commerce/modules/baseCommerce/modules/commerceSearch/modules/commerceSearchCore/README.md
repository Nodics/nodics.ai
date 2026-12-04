# Commerce Search Core

Commerce Search Core provides the runtime schemas, services, publication API, and backoffice capability registration for commerce-specific search ranking rules.

Published rules retain independent start/end dates in their hash, immutable
approved snapshots, persisted projection and search mapping. Publication retries
reuse the same snapshot after index failures; APPROVED snapshot evidence alone
does not prove a successful index write or governed nPublish activation.

Ranking accepts the complete authorized, available, filter-matching Product
candidate set, orders it, and returns the same product objects. Product must
paginate afterward. Explicit customer sorts are preserved. Rule retrieval scans
bounded, deterministically ordered pages and filters applicability before
enforcing the applicable-rule limit. Incomplete/over-limit scans reject rather
than silently select an arbitrary prefix; Product retains its configured
ranking failure behavior.

Agreement-backed rules carry `benefitRef: {agreementCode, enterpriseCode,
benefitCode}` and no independent actions. `commercialAgreement` owns the
assignment, retained terms and benefit evidence. Publishing requires original
operator agreement-read authority in addition to Search publication permission.
At query time Search re-resolves the current agreed benefit, then intersects
selected/all-Enterprise coverage with canonical coupon issuer membership and
the supplied eligible products. A repeated rule for the same benefit applies
once. Ranking neither bills nor changes availability, coupon rights or Profile.

The required Promotion owner port is
`DefaultPromotionOperationService.couponIssuerMemberships(request, productCodes)`
returning exactly one `{productCode, issuerEnterpriseCode}` per requested coupon.
It must preserve original public/signed caller admission and return complete
canonical membership without private evidence. Missing canonical membership
fails closed; neither activated-policy nor mutable legacy reads substitute for it.
The Promotion port is implemented in source and delegates to its canonical
membership owner. Search does not infer ownership from cards or fabricate
service authority; deployed original-token admission still needs qualification.

`config/properties.js` supplies the technical ranking defaults.
`DefaultCommerceSearchPolicyService` validates the effective settings and the
governed rule. A merchandiser chooses the Store, targets, agreement, dates and
pin positions on that rule. Commerce orders eligible rules by priority. Both its
local ranking service and Discovery keep distinct, in-range pins at their
requested positions and preserve the order of the other scored products. Rule index caching is disabled so no
Search-owned TTL literal can prolong a changed commercial selection.
Omitted rule priority uses the validated `ranking.defaultRulePriority` baseline
(zero) in publication, ranking and benefit deduplication. Explicit zero remains
zero when that baseline is deliberately overridden. The retired compatibility
membership path and its unused `maximumCouponPolicies` property are removed.

Run `node --test nodics.commerce/modules/baseCommerce/modules/commerceSearch/modules/commerceSearchCore/test/*.test.js`
from the framework root. Tests use synthetic owners/persistence and prove local
behavior only. Product Catalogue Query now ranks its complete filtered eligible
set before slicing recommended/relevance pages. The older page-local discovery
branch is not that complete-set path. Indexed rule scans sort on the existing
sourceHash keyword through provider `options`; generated model scans sort by
code. `commerceSearchRuntimeComposition.test.js` composes the actual nSearch
service/processor and Elastic request with Product pagination and Agreement
resolution using isolated storage, candidate and membership/provider fixtures.
Deployment selection, public membership
admission, installed index/interceptor behavior, Axis controls and live acceptance
remain separately qualified integrations.

`acceptance:commerce-search-ranking --execute` reads an explicitly reviewed local
Product discovery fixture twice to prove stable default ranking and deduplication,
then optionally proves explicit-sort bypass. The command owns its 30-second
request timeout and 1,000-Product evidence limit. Programmatic callers may
override these through the command's `policy` option within its validated bounds.
The selected project fixture supplies the expected order and the command uses
the original access token. The runner never publishes rules.

The existing `commerce.search-guide` public guide is canonical CMS content under
`data/docs-v001/records/documentation`, declared by the `documentation` manifest
section with `sourceMode: cms-records`. Preserve its IDs, anchors and verified
detail; update dependent search text/checksums without regenerating other guides.

This capability declares an inert model-service inventory for [governed Local reset](../../../../../../../nodics.foundation/modules/nSystem/llm/contracts/local-reset.md).
A server must explicitly select it; contributions never enable reset or bypass tenant, environment, confirmation or required-service checks.

Commerce supplies the shared category `commerceManagement`.
Deployment overrides belong at the layer that needs different behavior.
Preserve nRouter enforcement and independent route authorization. See [exposure ownership](../../../../../../../nodics.foundation/modules/nRouter/llm/contracts/README.md#capability-owned-exposure-defaults).

This module owns its bounded receiver section defaults at `data.dataReleases.contributionDefaults.commerceSearchCore.accessDefinitions`.
nImport can discover this module’s access definitions when the receiver selects
an Init profile that includes access definitions from eligible peers. An explicit
receiver contribution takes precedence. Discovery leaves release installation,
EXPLICIT selection, tenant and destination checks with nImport. See
[receiver contribution defaults](llm/contracts/README.md#receiver-contribution-defaults).
