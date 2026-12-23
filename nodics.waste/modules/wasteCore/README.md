# Waste Core

Asset and ownership-event owner fields retain typed Profile customer/Enterprise
descriptors without nested Profile writes. Identity admission remains with the
owning command; nonrecursive reads/saves are not a substitute for this schema boundary.

Digital bundle certificates use the [certificate holdings owner](llm/contracts/README.md#certificate-bundle-holdings)
for canonical asset locks and beneficial-owner changes. Component transfer retains
its lock until Digital finalizes the whole bundle; physical custody and original
contributor benefits do not move with the certificate.

[Scoped business Workbench](llm/contracts/business-workbench.md) provides read-only
descriptors and safe search for collection-linked records through `wasteApi`.
View/Edit/Full control never imply generic schema writes. Existing owner commands
retain their permission and lifecycle gates. Policy/reference pages without a
qualified ownership link remain outside this business read projection.

[Historical digital-sale refund locks and events](llm/contracts/README.md#original-digital-sale-refund)
remain evidence only. The obsolete reversal mutation service has been removed;
completed-sale finality is not weakened and no installed receipt or lock is rewritten.

For maintainers qualifying a reference-only upgrade, use the
[installed evidence inspection contract](llm/contracts/README.md#installed-evidence-inspection)
and its [read-only request examples](llm/examples/README.md). Inspection preserves
customer policy and transaction privacy; nImport retains release/install authority.

`wasteCore` defines shared Waste contracts used by all Waste child modules:
source reference shape, common lifecycle vocabulary, safe defaults, and utility
helpers. The source-reference service requires the module, schema and code. Each
command owner enforces its own replay identity. The inspection service resolves
its resource allowlist and page limit under the authenticated tenant.

`DefaultWasteCertificateHoldingsService` supplies bounded owner-scoped certificate
selection through the qualified Digital component bridge. It joins canonical asset
and verification evidence, preserving the contributor and physical custody while
reporting current digital availability. `waste.certificateHoldings.maximumPageSize`
is defined here; no browser or eWaste copy supplies its default. Rejected authority,
contradictory owner rows and malformed pagination fail closed. The coupon component
uses the same canonical asset/event authority for inspect, reserve, consume and
failed-acquisition release; a completed coupon consumption cannot be refunded by
the generic component. See the certificate-coupon contract in `llm/contracts`.

The [retained listing completion](llm/contracts/README.md#retained-listing-completion)
extension permits pending intent only with domain-owned fresh proof revalidation
before every write. Existing LISTED onboarding, owner/custody isolation and exact
generated CAS recovery remain unchanged; no grants or owner publications are created.

Circa Sample supplies the demonstration operator and asset owner through
Profile. Waste records identify their operating enterprise by reference.

The Waste Management business anchor opens the consolidated dashboard and exposes All submissions and Review queue. Its navigation contribution is module-owned data. Separate configuration workbenches remain available. Accelerators attach their own subtrees through the existing cross-module parent contract.

This capability declares an inert model-service inventory for [governed Local reset](../../../nodics.foundation/modules/nSystem/llm/contracts/local-reset.md).
A server must explicitly select it; contributions never enable reset or bypass tenant, environment, confirmation or required-service checks.

Waste Core owns inert Waste acceptance defaults under `tooling.acceptance`.
Resolve the WASTE and PLATFORM roles from the selected topology; do not copy
customer environment names, server names, ports or initialization profile codes.
Waste Core owns the complete protected `acceptance:waste-backoffice` suite.
It checks existing authorized registration and navigation without identity
migration, runtime grant expansion, automatic activation or runtime startup.
Customers supply topology and employee credentials, not replacement assertions.

nImport derives this owner's Profile access sections from the required functional-group activation packages and their verified same-owner prerequisites.
Explicit receiver selections and exclusions take precedence. Keep normal release admission, destination and operator checks. See
[receiver contribution defaults](llm/contracts/README.md#receiver-contribution-defaults).

- [Point reference ownership](llm/contracts/README.md#point-reference-ownership). Reject contradictory module and schema aliases before applying operational point access.

- [Collection point owner aliases](llm/contracts/README.md#collection-point-owner-aliases). Resolve the operator from the existing Profile Enterprise reference under either complete naming convention.

## Simulation access

Viewers see the current qualification and status for each simulation decision. See [simulation access](llm/contracts/README.md#simulation-access).
