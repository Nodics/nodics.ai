# Loyalty Contracts

AI and developer changes must preserve these contracts:

- Loyalty owns reward wallet state and reward movement evidence.
- Wallet owner identity is `ownerType` plus `ownerCode`; tenant/schema context is supplied by auth/runtime layers.
- Ledger entries are append-only and idempotent by business operation.
- Commerce coupon/order/payment behavior is outside this module group.
- Business API exposure belongs in `loyaltyApi`. Loyalty schemas explicitly select
  `router.groups: { schemaOperations: true }` for governed schema utilities;
  broad query/by-ID CRUD groups are not approved. See nRouter's
  [selective schema routes](../../../nodics.foundation/modules/nRouter/README.md#selective-schema-routes).

Schema route opt-in is not mutation authority. Preserve `schemaGoverned`, secured
`schemaApi` exposure, read/write permissions, schema access policy and authenticated
tenant/record scope. Reward operations still require ledger-backed domain services.
Later layers can disable routes with `router.enabled: false` or keyed
`schemaOperations: false`; service generation and HTTP exposure are independent.
The owner schema boundary suite reuses nRouter's `test/helpers/schemaExposure.cjs`
for route projection. It runs without a customer checkout,
listeners, database or generated-service build. `test/loyaltyGeneratedRuntimeContract.test.js`
separately exercises effective model/schema materialization and generated get/save
services in a disposable independent deployment through nTooling's shared driver.
Customer composition tests retain actual runtime selection; static route tests
do not replace generated-service evidence.

Operation services must mutate balances only with corresponding ledger evidence. Capture, release, and reverse operations must use their own idempotency keys rather than reusing the original reservation key.

## Documentation Contract

Business, developer, operator, and customization documentation must be updated
when Loyalty behavior changes. Keep these lanes separate:

- Module `README.md` and `llm/` files explain source-adjacent contracts for
  developers and AI tools.
- Framework documentation under `nodics.docs/docs/pages/nodics.loyalty/`
  explains business value, ownership, customization, topology, and verification.
- Project documentation explains project-specific reward programs, earning
  rules, checkout presentation, and deployment choices.

Do not document coupon purchase as Loyalty functionality. Document it as a
Commerce payment-provider journey that uses Loyalty as the reward-balance
authority.


## Explicit release contribution composition

The Loyalty group selects Loyalty Program's eligibility administration
permission and Loyalty Core's Enterprise reference. Its Wallet selection
references the eight-section access-definition recipe in Wallet's
`data.dataReleases.contributionDefaults.loyaltyWallet.accessDefinitions`.
Group source selectors use `data.dataReleases.contributions` keyed by
`moduleName`.

nImport can discover the same Wallet recipe from an active Wallet peer when
the Operational Profile receiver has an owner-declared initialization profile
that includes access definitions. A receiver without that profile can
explicitly select the group. Include `nodics.loyalty` in its existing
`nodics.runtimeModuleRoots` and add this entry to
`nodics.runtimeConfigurationContributions`.

```json
{
  "moduleName": "nodics.loyalty",
  "namespace": "data"
}
```

Source visibility does not activate modules, install releases or grant permissions.
The selected immutable headers and existing nImport destination contract admit
only actual module/schema owners, or the explicitly configured owner installer.
Environment, tenant, lifecycle, publication, prerequisite and permission checks
remain authoritative. Wallet access definitions are `EXPLICIT` Init releases.
Discovering them does not add them to any startup profile. Later customer
layers may narrow or remove sources through the same collection operators.

The cross-group offline regression is
`nodics.commerce/test/frameworkReleaseContributionComposition.test.js`; it uses
real manifests/headers and isolated destination ports, including wrong-host,
Online denial, collection projection and no-autoimport checks.
