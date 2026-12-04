# Shopping List Contracts

Shopping List owns authenticated, tenant-scoped wishlist, compare, and
save-for-later intent. It stores Product references only and delegates current
Product facts to the Product and Discovery authorities. Customer APIs must
enforce ownership, configured list bounds, and idempotent entry mutation without
exposing generic schema CRUD.

## Extension contract

Use this module for any authenticated shopper journey whose purpose is keeping
product references for later. New examples can include outfit ideas, gift ideas,
replenishment candidates, and saved cart candidates. Add them as explicit
`listType` values with configured item limits and tests; keep the same owner,
tenant, idempotency, and Product-reference contract.

Do not add generic segmentation, loyalty, customer grouping, Profile
preferences, raw pricing, inventory, cart, or order ownership here. If the
journey is no longer "shopper keeps products," create or use the correct
Commerce capability instead.

## Explicit store context

Every `/lists/:listType` operation must receive `storeCode` through payload,
query or existing request context. All supplied values must agree. The existing
Store context service validates the identifier; no policy fallback selects a
store. Store must be active in a runtime that executes these operations.

The tenant/owner/list-type/store ID format is unchanged for explicit requests.
Existing lists are reused only when their persisted store agrees; missing or
contradictory stored context requires governed repair. Records and entries are
not automatically renamed or reassigned. Identifier validation does not query
Store master data, elevate credentials, or replace ownership/security checks.

Clients formerly relying on `shoppingList.customerApi.defaultStoreCode` must
supply context before upgrading; that setting is no longer consumed. Read/remove
requests normally carry `?storeCode=<application-store>`, and add-entry requests
include `storeCode` alongside the Product reference. Different stores use the
same route family. Never use a new wrapper layer or store-specific API.

## Receiver contribution defaults

shoppingList owns the complete reusable section lists at `data.dataReleases.contributionDefaults.shoppingList.accessDefinitions`.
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
