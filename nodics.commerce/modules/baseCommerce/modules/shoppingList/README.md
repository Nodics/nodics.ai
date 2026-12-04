# Shopping List

Shopping List owns customer-scoped wishlist, compare, and save-for-later intent
for Commerce storefront journeys. It stores only shopping intent and Product
references; it does not own Product facts, pricing, inventory, recommendations,
promotions, cart checkout, or account identity.

Wishlist, compare, and save-for-later APIs are secured customer APIs. Later
deployments may customize list limits or persistence through this module while
preserving customer ownership and Product authority.

## Extension principle

Extend `shoppingList` when the use case is "keep these products for a later
commerce journey." Examples include outfit ideas, gift ideas, replenishment
candidates, or saved cart items. Extend the `listType` enum in both the
`shoppingList` and `shoppingListEntry` schemas. The customer API discovers the
types shared by both effective schemas. Use `shoppingList.customerApi.supportedListTypes`
only when a deployment needs to narrow those choices. The existing
`/lists/:listType` routes retain customer and Store scope plus an owner-defined
item limit. Each addition claims a revision of the customer's Store list before
creating or reactivating the entry. A retry can complete an interrupted addition
from its original Product reference and entry revision. Concurrent requests for
the last available place cannot both add an entry.

Do not create another module for each saved-product journey unless the journey
has a different owner or lifecycle. Do not store Profile data, pricing snapshots,
inventory details, or cart/order state in Shopping List.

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

This capability declares an inert model-service inventory for [governed Local reset](../../../../../nodics.foundation/modules/nSystem/llm/contracts/local-reset.md).
A server must explicitly select it; contributions never enable reset or bypass tenant, environment, confirmation or required-service checks.

Commerce supplies the shared category `commerceCustomer`.
Deployment overrides belong at the layer that needs different behavior.
Preserve nRouter enforcement and independent route authorization. See [exposure ownership](../../../../../nodics.foundation/modules/nRouter/llm/contracts/README.md#capability-owned-exposure-defaults).

The shipping documentation section selects version `0.0.0` with the current Shopping List guide, search records and source references. Historical release bytes remain in the owner test fixtures. [Documentation manifest](data/manifest.json)

This module owns its bounded receiver section defaults at `data.dataReleases.contributionDefaults.shoppingList.accessDefinitions`.
nImport can discover this module’s access definitions when the receiver selects
an Init profile that includes access definitions from eligible peers. An explicit
receiver contribution takes precedence. Discovery leaves release installation,
EXPLICIT selection, tenant and destination checks with nImport. See
[receiver contribution defaults](llm/contracts/README.md#receiver-contribution-defaults).
