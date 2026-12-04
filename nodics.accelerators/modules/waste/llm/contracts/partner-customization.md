# Partner Customization Contract

Partner projects customize Waste by contributing later-loaded data into
`nodics.waste` schemas. They must not edit `nodics.waste`, the Waste accelerator
umbrella, or scenario accelerators such as `eWaste`.

Allowed project contributions:

- Add new family, category, item type, material type, condition, and evidence
  policy records.
- Add or override collection point type, collection preset, receipt policy,
  verification policy, and acceptance rule records.
- Add impact metric and impact profile records for project-specific estimates
  or externally validated calculations.
- Add project-owned integrations, map providers, reward policies, vendor
  adapters, and operational journeys in the project layer, referenced through
  Waste source refs or project metadata where needed.
- Activate, extend, or override reusable asset-transfer, marketplace-eligibility,
  reward/carbon settlement, and coupon-redemption settlement policy records when
  a partner project needs different business behavior.

Contribution rules:

- Use data manifests with `kind: "DATA_RELEASE"` and `destinationRole: "WASTE"`.
- Use import headers that target `nodics.waste` schema names and `saveAll`
  operations keyed by `code`.
- Use a new code to extend accelerator presets; reuse a code only when the
  project intentionally owns a later-loaded override.
- Do not scope Waste data rows by `tenant`, `tenantCode`, or `enterpriseCode`;
  runtime tenant and schema selection belongs to the authenticated context.
- Do not place reward formulas, coupon behavior, map-provider secrets, vendor
  integrations, recycler adapters, or logistics adapters inside accelerator
  reference data.
- Do not make transfer behavior code-driven. Sale, gift, donation, redemption,
  coupon purchase, reward consumption, and carbon-credit transfer behavior must
  resolve from schema-backed policy records that Axis BackOffice can manage.

Project overlay example:

- `partnerWasteCategoryData` can add `SMART_HOME_DEVICE` or intentionally
  override `MOBILE_DEVICE` by reusing the same `code`.
- `partnerWasteCollectionPresetData` can add `PARTNER_MALL_DROP_OFF` or
  intentionally override `EWASTE_DROP_OFF_STANDARD` by reusing the same `code`.
- Reward, map, vendor, recycler, and logistics behavior must remain in
  project-owned modules or integrations and reference Waste records only by
  source reference or code.
- For Circa storefront purchases, use the [common Cart and Checkout
  flow](../../modules/eWaste/llm/contracts/common-bundle-commerce.md).
  Promotion owns the coupon unit and Digital owns the buyer's entitlement.
  Loyalty settles the reward portion when required by the original offer.
- The generic Waste asset redemption service has a separate settlement contract.
  It emits a Promotion entitlement request and records the original owner
  reference on completion. It does not issue the coupon or maintain the wallet.

Layer order:

1. `nodics.waste` defines reusable schemas, lifecycles, services, APIs, and
   data-contribution policy.
2. `nodics.accelerators/modules/waste` groups scenario accelerators.
3. Scenario accelerators such as `eWaste` provide initial reference and preset
   data.
4. Partner projects contribute later-loaded project data and integrations.

Reference implementation

- The eWaste manifest declares the scenario presets in `eWaste:core-reference`.
- Kickoff’s `circa.ewaste` manifest declares its Waste Sample sections, including
  `waste` and `waste-policy`. The reviewed setup selects the required sections.
  nImport validates the source manifest, destination and prerequisites before adoption.
- The isolated `partnerWasteOverlay:project-reference` fixture in
  `test/wasteProjectOverlayContract.test.js` verifies that a later partner
  contribution can add a code or explicitly override an earlier preset.
