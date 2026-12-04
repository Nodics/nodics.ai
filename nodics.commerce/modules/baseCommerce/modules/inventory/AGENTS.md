# Inventory Agent Contract

Online retained policy reads are not Staged capture. Preserve the separate
`activatedReadAuth` admission: signed human/customer scope must agree, and
only a human with `commerce.product.publish` plus the effective domain setup
permission may receive canonical authority for this owner's exact release,
pointer and receipt services. Ordinary consumers retain schema authorization;
services gain no new authority. Keep capture/retention writes Staged-qualified.
Preserve exact activated pointer/receipt/release proof and the shared
`nodics.commerce/test/helpers/policyActivatedReadAdmission.js` regressions.

Publication capture/retention may use canonical local persistence authority for
an authenticated Staged human with `publish.lifecycle.create`,
`commerce.product.publish` and the effective `publish.setup.permissions.inventory`, only after
signed tenant/enterprise aliases agree. Exact source reads and retained writes
remain scoped; foreign policy refuses before retention. Never grant generic
CRUD or replace the nPublish caller. Preserve the publisher admission regressions
in `test/inventoryPolicyProvider.test.js`.

For runtime publication, preserve deployment claims and use only explicitly
selected business scope plus exact stored source authorization. Never forward a
human enterprise header or caller token to the target. Follow
[cross-enterprise handoff](llm/contracts/inventory-lifecycle-and-publication.md#cross-enterprise-runtime-handoff)
and preserve the real-owner admission/transport regressions in the same suite.

Opening stock packs use `INVENTORY_OPENING_RECEIPTS` through nImport, never
generic balance imports. Read [opening receipts](llm/contracts/opening-receipts.md).
Keep first balance, movement and private receipt insert-only in one qualified
database transaction. Replay reads original evidence and never restores consumed
stock. Require the original human Inventory permission and activated Store policy.
Bounded human generated admission uses the named `openingReceiptHuman` schema
policy on balance, movement and private opening receipt only. Preserve its
read/write access point below remove, independent HTTP schema guards, existing
group maps and application-owned exact memberships. Do not apply it to broad
tenant/operational policies, reservations, warehouses or publication storage.

Resolve Store rollout from the approved nPublish `publicationDeliveryPolicy`
record for this owner. Keep the exact tenant, Store and root set. Revoked,
unavailable and changed approvals refuse delivery. A previously unselected
Store retains its ordinary workflow. Keep rollout flags and root lists out
of layered properties.

- Follow `../../../../../AGENTS.md` and `../../../../../nodics.foundation/modules/nSetup/llm/ai-enablement-index.md`.
- Follow ancestor contracts and read local guidance.

Preserve Commerce ownership, tenant security, exact evidence, idempotency, audit and generation discipline. Read the current active source and owning contracts before changes.

Checkout stock holds belong to `DefaultInventoryReservationOperationService`.
Atomically retain balance reserved/available deltas, the hold and movement through
qualified generated transactions and installed unique identities. Replays never
subtract twice. Release uses the same owner; failed or uncertain acquisition
requires explicit recovery, not a fabricated hold or successful compensation.
Legacy reservation-only rows without balance/movement proof are not stock authority.

Legacy `balanceAction RETURN` is fail-closed, before any stock read or write.
Expose `ERR_INVENTORY_RETURN_UNQUALIFIED` as a stable HTTP 409 domain refusal,
not an unexpected server error or a successful adjustment.
Caller-supplied RMA, receipt, inspection or disposition fields cannot authorize
restocking. `DefaultInventoryPhysicalReversalService` reloads the reviewed
Fulfillment/Order authority and original hold proof, then atomically commits
pre-dispatch RELEASE, owner-attested SHIP or fully received/inspected RETURN
movements and exact remaining quantities. Read the
[physical contract](../../../fulfillment/modules/fulfillmentCore/llm/contracts/physical-order-reversal.md).
RESTOCK restores onHand/available; SCRAP records disposal without saleable stock.
Do not relabel RETURN as RECEIVE/ADJUST or pass cross-database transaction contexts.
Generic RETURN remains refused; native persistence/warehouse/provider qualification
is separate from isolated source tests.

This capability declares an inert model-service inventory for [governed Local reset](../../../../../nodics.foundation/modules/nSystem/llm/contracts/local-reset.md).
A server must explicitly select it; contributions never enable reset or bypass tenant, environment, confirmation or required-service checks.

Commerce supplies the shared categories `commerceManagement`, `commercePublicationIngestion`.
This module also contributes category policy through its own `config/properties.js`.
Deployment overrides belong at the layer that needs different behavior.
Preserve nRouter enforcement and independent route authorization. See [exposure ownership](../../../../../nodics.foundation/modules/nRouter/llm/contracts/README.md#capability-owned-exposure-defaults).

See [publication qualification](llm/contracts/README.md#publication-qualification-boundary):
policy capture is a projection, not immutable storage proof. Mutable restoration
is disabled; provider registration and activation require owner migration,
retained target policy, durable receipts, pointer CAS and no-source-fallback reads.

Advanced `specialAccessGroups` and `specialAccessRoles` definitions are owner data.
Keep them separate from ordinary business access levels. Assignments and exact
approval/source/deployment pins stay with the consuming project; these roles
never waive owner admission or activate operations.

This capability owns its publication providers, standard transport and source
schema publication policy. ONLINE and OPERATIONAL select delivery observers;
STAGED selects approval/version wiring through nConfig publication-context bindings. Keep installed qualification,
connections, signed caller scopes and explicit deployment differences separate.
Use publicationConfigurationOwnership.test.js in the Commerce group for the
shared role-isolation matrix, alongside this owner's behavioral regressions.

Publication transport addresses the logical owner with an explicit publication
context: STAGED for source authorization, OPERATIONAL or ONLINE for delivery.
Physical server labels do not grant ownership. Require local module ownership and
explicit source context before dispatch; retain the runtime token, fixed API,
operation key, tenant binding and independent target authorization. Legacy
transport `runtimeRole` selectors reject rather than providing a fallback.

Inventory stock mutation requires positive DMS local inventory ownership, runtime
publication OPERATIONAL and the separate inventory.publication.runtimeRole ONLINE
serving policy. Missing context, source-only load, STAGED and runtime ONLINE do
not admit these mutations. Keep tenant and operational command checks unchanged.


Merchant-bound Customer stock reservation and release re-admit the original
participant through the existing Cart/Checkout facade and reread its retained
merchant binding. Preserve the signed Customer namespace, typed owner and actor;
never substitute merchant identity into the bearer. Changed owner, merchant,
headers or in-flight context refuse before stock access. Same-enterprise legacy
admission and atomic balance/hold/movement requirements remain unchanged.

This module owns its bounded receiver section defaults at `data.dataReleases.contributionDefaults.inventory.accessDefinitions` and `data.dataReleases.contributionDefaults.inventory.processDefinitions`.
nImport can discover this module’s access definitions when the receiver selects
an Init profile that includes access definitions from eligible peers. An operational
Workflow receiver can also discover Process definitions for admitted peer actions. An explicit
receiver contribution takes precedence. Discovery leaves release installation,
EXPLICIT selection, tenant and destination checks with nImport. See
[receiver contribution defaults](llm/contracts/README.md#receiver-contribution-defaults).
