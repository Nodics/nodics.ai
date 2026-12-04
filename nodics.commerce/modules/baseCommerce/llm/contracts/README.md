# Base Commerce contracts

The Base Commerce group loads `store`, `product`, `pricing`, `tax`, `promotion`, `inventory`, `shoppingList`. Each child owns its business services. The group also selects the five Staged publication categories described below. [Group composition](../../package.json)

## Staged publication receivers

The loaded Base Commerce composition selects exactly five owner-declared
nRouter categories for the semantic `STAGED` publication context. Use the
existing nConfig publication binding and nRouter receiver selection. Product
owns `productPublicationSource`. Pricing, Tax, Inventory, and Promotion each
own their policy authoring category. The categories require exact admission
and stay closed when unselected. Product source callbacks and reads retain
their existing signed caller checks. Other publication contexts inherit no
selection for these five categories.

Explicit deployment and node denials win over the standard selection.
nPublish uses the same nRouter admission for local Staged source readiness
alongside its installed versioning checks. Route selection leaves token types,
permissions, tenant and Enterprise scope, and publication approvals with their
existing owners.
