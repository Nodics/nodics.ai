# Nodics Commerce contracts

Status: Commerce Phases 0-10 implemented. The root remains source-free: child
modules own business behavior while this group owns composition, functional
identity, shared presentation metadata, compatibility policy, and stable
cross-capability operating defaults. Preserve the approved Commerce blueprint,
Phase 0 ownership decisions, exact-money rules, provider maturity labels,
tenant isolation, idempotency, migration evidence, and deployment gates.

Additional contracts:

- `digital-commerce-and-coupon-marketplace-contract.md`: planned backend
  contract for digital products, coupon-code marketplace journeys,
  enterprise-owned business data, tenant-derived runtime context, mandatory cart
  validation/calculation, just-in-time checkout reservation, digital
  entitlements, coupon-code sale/claim/redemption lifecycles, extension points,
  examples, and implementation acceptance checks.

## Fulfillment commercial policy

Fulfillment reads shipping and return terms from the routed tenant’s governed `customerMethods` record. Partners adopt their methods, amounts, currencies, delivery promises and address requirements through an explicit nImport release. Inactive or empty records offer no methods. Only confirmed absence permits reading an existing partner’s `customerShipping` policy during migration. Carrier qualification and authorization to dispatch remain separate. See the [Fulfillment method contract](../../modules/fulfillment/modules/fulfillmentCore/llm/contracts/README.md#customer-fulfillment-methods).

The active `agoraCatalog` module contributes Agora Apparel colour and size facet mappings through Product configuration. Product remains the canonical product and search authority. Store labels, sale collections, application catalogues and publication choices remain customer-owned.


## Explicit release contribution composition

Commerce selects bounded Profile access sections. Process discovers the deployed publication reviews through the owner action bindings and verified Init manifests. A Platform access selection does not select Process reviews.
The group owns ordinary `data.dataReleases.contributions` source selectors,
expressed with `$config: "keyed"`, `key: "moduleName"`, and explicit replacement
of each owner's `sections`. Duplicate source entries from retired role buckets
are combined once. No `runtimeRoleProfiles` fold or role-to-destination map remains.

Source visibility does not activate modules, install releases or grant permissions.
The selected immutable headers and existing nImport destination contract admit
only actual module/schema owners, or the explicitly configured owner installer.
Environment, tenant, lifecycle, publication, prerequisite and permission checks
remain authoritative. Existing manifest selection policies and checksums are
unchanged; this migration does not add startup profile selections or imports.
Later customer layers may narrow/remove sources through the same collection
operators, without copying framework defaults or enabling business capabilities.

The cross-group offline regression is
`nodics.commerce/test/frameworkReleaseContributionComposition.test.js`; it uses
real manifests/headers and isolated destination ports, including wrong-host,
Online denial, collection projection and no-autoimport checks.

## Receiver contribution default reuse

Use eligible access prerequisites and verified Workflow definitions first.
Reference an owner default through nConfig only when a separate selection is
necessary. Cart and Bidding use their own access arrays through module references.
Keep a narrower group composition explicit. Group activation packages supply
the required Product and Promotion roots for Platform independently of those
narrower contributions.
Preserve atomic replacement and all selected-owner/section and EXPLICIT gates;
available source defaults do not enroll or activate any receiver. See nImport’s
receiver contribution default contract.

## Commerce registration authority

The installed Commerce group owns the `commerce` authority context family for
`STAGED` and `OPERATIONAL`. The Base Commerce and Checkout groups select
it for their active direct required members. `agoraCatalog`, Commerce Search Core, Digital Core, Fulfillment Core and Payment Core
select it in their own package metadata. nService derives the claim label from
the active family and publication. This keeps the same `commerce.staged` and
`commerce.operational` claim keys across accelerator selections and preserves
the existing Profile grants. Keep customer runtime context values only for
deliberate overrides.
