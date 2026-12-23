# Pricing contracts

PriceRow create receipts use private `pricingCommandReceipt` storage and the
existing generated controller path under default-disabled `commandReceipts`
admission. Inspection requires current schema write/Staged authoring authority;
it never republishes, recalculates or creates a price. See
[original business results](../../data/docs-v001/records/documentation/pricingDocumentationComponentData.js).

## Delegation

The Pricing workspace and delegation route use `commerce.pricing.publish`.
Require verified Platform full access to change a service grant. The active
merchant administrator with the workspace right can pause or resume its own
approved evidence request or Store inspection. Resolve the active Store and
sole selected price book again at confirmation. Only an exact `inspect` grant
matches that proposal. Pricing keeps the signed caller and transaction checks.
Bind merchant evidence, Staged source, Online target and automatic listing
separately. Preserve caller, Enterprise, Store, price book and allowed phase
where these are part of the decision. Product publication rights grant no
Pricing delegation.

## Native Merchant Priced Evidence

Read [native merchant priced evidence v1](native-merchant-priced-evidence-v1.md)
for canonical membership, activated prices, native receipt integration and gates.

This is the concise contract index. The complete, unchanged owner guidance is in [pricing lifecycle and publication](pricing-lifecycle-and-publication.md). Existing heading anchors below remain compatible with previous links; the guide retains its original relative-link context.

## Source authoring APIs

Read the [complete contract section](pricing-lifecycle-and-publication.md#source-authoring-apis).

## Reviewed Pre-Fix CAS Recovery

Read the [complete contract section](pricing-lifecycle-and-publication.md#reviewed-pre-fix-cas-recovery).

## Isolated Delivery Qualification

Read the [complete contract section](pricing-lifecycle-and-publication.md#isolated-delivery-qualification).

## Publication Qualification Boundary

Read the [complete contract section](pricing-lifecycle-and-publication.md#publication-qualification-boundary).

### Local Governed API Qualification

Read the [complete contract section](pricing-lifecycle-and-publication.md#local-governed-api-qualification).

### Remaining Source Qualification

Read the [complete contract section](pricing-lifecycle-and-publication.md#remaining-source-qualification).

### Callable Provider And Target

Read the [complete contract section](pricing-lifecycle-and-publication.md#callable-provider-and-target).

### Deployment And Qualification

Read the [complete contract section](pricing-lifecycle-and-publication.md#deployment-and-qualification).

### Validation And Extension

Read the [complete contract section](pricing-lifecycle-and-publication.md#validation-and-extension).

## Configured Consumers And Process Callback

Read the [complete contract section](pricing-lifecycle-and-publication.md#configured-consumers-and-process-callback).

## Publication context defaults

Standard publication providers and schema policies live in ordinary module
properties. nConfig selects context-conditioned values from explicit STAGED,
ONLINE or OPERATIONAL metadata, never a host role name. Missing or unknown context
rejects configuration. Source/target credentials, connections, installed storage
qualification, grants and approvals remain independent. Runtime overrides contain
only intentional differences. The Commerce publication configuration test covers
these boundaries and later overrides without starting providers.

## Activation routing

administrativeAuthoringPermission and administrativePublicationPermission use the Profile receiver. The existing
backofficeFunctionalModuleActivationData contribution declares the logical receiver,
with no fixed runtime name and no change to release eligibility. Missing/ambiguous
placement remains unresolved; the consuming runtime may select an actual target
through its existing keyed package override. Owner registration supplies package
facts before a routing-only descriptor can participate. Original permissions,
tenant/destination checks, source checksums, lifecycle and receipt guards remain
independent. See nService's Optional release projection contract and its
activationDataRouting.test.js for default, override, replica and refusal coverage.

## Receiver contribution defaults

Workflow matches this owner's publication reviews to verified Init definitions by code, owner and callback.
Pricing routes its two optional administrative permission releases to Profile. nImport requires an independent access-profile pin and excludes merchant evidence.
Peer discovery uses enabled placements in the same project and environment.
An explicit keyed receiver contribution takes precedence for its source. To omit a
derived recipe, replace its section list with an empty array on that receiver.
Keep release installation and operation authorization on their existing paths.
Invalid/missing source references and invalid selected sections fail through the
existing nConfig/nImport contracts. Source release definitions, EXPLICIT policy,
headers, checksums, prerequisites, destination/schema ownership, tenant and
permissions remain authoritative. Keep Sample and actual reference choices out
of these generic defaults. See [nImport's contract](../../../../../../../nodics.foundation/modules/nData/nImport/import/llm/contracts/import-release-contracts.md#receiver-contribution-defaults) for successful,
rejected, narrowing/removal and no-execution examples.
