# Fulfillment Core contracts

Current source includes customer method policy, carrier conformance and the
[reviewed physical Order reversal bridge](physical-order-reversal.md).
Source tests, installed persistence qualification, native acceptance, actual
warehouse attestations and live-carrier qualification are separate evidence.

[Verified ITEM delivery](verified-item-delivery.md) defines the inert,
non-mutating evidence evaluator and the authenticated Shipment-owner allocation
receipt prerequisite. It is not a successful delivery implementation.

## Customer fulfillment methods

The public Fulfillment method endpoints resolve one `customerMethods` record
through the generated Fulfillment owner in the authenticated or routed tenant.
The record preserves shipping and return order, amounts, currency, promises,
and address requirements. The service exposes only the existing customer
fields. An inactive record or explicit empty lists offer no methods. Duplicate,
malformed or foreign records and persistence failures refuse the request.

Partners adopt their own terms through an explicit governed nImport release.
Kickoff's reference method release is separate from Circa setup. Existing
explicit `customerShipping` policies are read only when the tenant has no
adopted record. Compare the exact response against the installed record before
removing a deployment's legacy arrays. Shipment, Order and return-command
authorization remain independent of this public catalogue.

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
