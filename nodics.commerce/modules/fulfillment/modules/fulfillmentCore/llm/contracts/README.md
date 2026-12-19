# Fulfillment Core contracts

Current source includes customer method policy, carrier conformance and the
[reviewed physical Order reversal bridge](physical-order-reversal.md).
Source tests, installed persistence qualification, native acceptance, actual
warehouse attestations and live-carrier qualification are separate evidence.

[Verified ITEM delivery](verified-item-delivery.md) defines the inert,
non-mutating evidence evaluator and the authenticated Shipment-owner allocation
receipt prerequisite. It is not a successful delivery implementation.

## Customer fulfillment methods

The storefront supplies the Store code to both public method reads. Checkout
uses its verified Cart and Order uses the original purchase Store. Fulfillment
resolves the merchant and currency against Store in the routed tenant. A scoped
record takes precedence over a historical tenant catalogue. Only confirmed
absence permits the prior fallback. A withdrawn record offers no methods.
Never use a failed read, conflicting merchant or changed currency as absence.

The explicit insert-only Sample follows the Store master. nImport carries
the original signed Enterprise for the exact selected source and receiver.
The owner derives placement, free standard shipping and selected return
definitions. Paid delivery is unavailable. An administrator can inspect,
replace or withdraw Store terms in Axis. Changes use the current revision
and a signed actor-bound preview. Prior delivery references remain frozen.
Authorization for shipment, inspection and payment remains independent.

## Receiver contribution defaults

fulfillmentCore owns the complete reusable section lists at `data.dataReleases.contributionDefaults.fulfillmentCore.accessDefinitions`.
Names are scoped by the existing source module identity and purpose; they are not
runtime-role or environment names. Keep the list bounded to the intentional
feature/definition set rather than deriving all installed manifest sections.
nImport can discover this module’s access definitions when the receiver selects
an Init profile that includes access definitions from eligible peers.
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

## Physical Checkout delivery selection

Checkout supplies the signed participant and the Cart fetched through its owner. Fulfillment
selects the offered method for that routed tenant, checks whether a delivery address is
required and inserts the original terms into its private database record. A pickup needs no
destination. The generated router, search, events, cache and BackOffice are disabled for
this record. Its model guard requires the exact in-process owner invocation for every read
or insert, and refuses edits and removals.

Only the chosen method code and an opaque delivery reference pass into the Order and
Consignment. Neither one contains address text. Original-key replay and recovery verify
the original tenant, merchant Enterprise, purchasing participant, Store, Cart, Order and
Checkout command. A later address-book edit or change to offered shipping methods
cannot change a completed purchase. A historical order without delivery evidence cannot
acquire a newly selected address on replay. Routes accepting purchase-time destination
details must use the existing pre-parser private-capture policy.

New physical purchases can select only an offered zero-fee shipping method in the original Cart currency. Paid shipping
requires an approved charge line and corresponding payment and refund handling. Keep
previously retained original terms readable when the current catalogue changes its fee.
