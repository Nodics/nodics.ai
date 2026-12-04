# loyaltyReservation Contracts

Reservations hold reward amounts for downstream operations without owning Commerce checkout or coupon purchase flows.

## Owner-Protected Holds

`holdPolicy: EXTERNAL_OUTCOME` retains the conversion owner's private admission
and absent expiry semantics unchanged. `holdPolicy: AUCTION_ROUND` belongs to
`DefaultLoyaltyAuctionFundsService`, uses `expiresAt: null` and cannot expire by
the ordinary reservation TTL. Generic reserve/capture/release/reverse and a
forged plain-object token cannot mutate an auction hold.

Auction adjustments retain the original reservation code and change only the
balance delta, with one append-only ledger entry for nonzero changes. Balance,
ledger, reservation and `metadata.auction.commands` receipts commit together
through canonical transaction composition. The same key with changed terms
fails; uncertain writes never become successful acknowledgements.

The metadata retains canonical `ownerRef`, `publicationCode` and exact command
fingerprints/results. It is not customer-controlled lifecycle state. Generic
schema operational access remains governed; public participants use the owner
API, never generated reservation CRUD. Winner disposition also needs Checkout's
terminal fence. See
[auction funds](../../../loyaltyWallet/llm/contracts/auction-funds.md).

## Receiver contribution defaults

loyaltyReservation owns the complete reusable section lists at `data.dataReleases.contributionDefaults.loyaltyReservation.accessDefinitions`.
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
of these generic defaults. See [nImport's contract](../../../../../nodics.foundation/modules/nData/nImport/import/llm/contracts/import-release-contracts.md#receiver-contribution-defaults) for successful,
rejected, narrowing/removal and no-execution examples.
