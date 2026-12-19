# eWaste contracts

The [e-waste domain contract](e-waste-domain.md) defines capability ownership,
customer journeys, channel account entry, catalogue/detail access, settlement,
and the optional WARM impact adapter. Follow the module `AGENTS.md` first.

The [common bundle Commerce contract](common-bundle-commerce.md) governs new
listing/gift/purchase callers, exact public projections and test migration.
The [one-asset contract](digital-ownership-sale.md) retains historical evidence
and recovery context only; it does not admit new legacy sales or completed returns.
# Collection centre arrival

Preview, evidence preparation and final confirmation use the same measured
distance and current Waste Collection record. The selected centre's recorded
`arrivalRadiusMetres` takes precedence over the eWaste journey default.
When a centre omits its radius, eWaste uses an explicit deployment override in
`eWaste.journey.arrivalRadiusOverrideMetres`, then the active application policy
in the current tenant, then the eWaste default. Invalid centre
policy refuses arrival, even when a caller supplies its own radius. Changes to
the current centre after preview are effective on the next confirmation.
Previously confirmed submissions retain their original receipt and facts.

## Draft retention and estimates

Report missing lifecycle periods and inconsistent pages through inspection. Match the active assessment, tenant, policy version and source before showing an estimate.

## Evidence review and reward estimates

Keep draft retention review read-only and report missing periods. Pin the saved assessment revision for advisory rewards.

## Detached photo review

Inspect only signed application submissions in the operator Enterprise using Waste Core reference checks. A missing replacement row makes coverage incomplete. Keep both submission and evidence holds protected. Never use an unknown reference or timestamp for removal.

Use detached=true on the existing operator retention preview to inspect photos with stored intake coordinates. The cursor is bound to this scan, the application, the signed operator and current collection point scope. Recheck the missing parent and unchanged evidence. A missing parent is a reconciliation finding and never an instruction to delete an asset. Legacy evidence without provenance is outside this scan.
