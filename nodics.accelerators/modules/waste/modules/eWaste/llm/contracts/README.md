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
