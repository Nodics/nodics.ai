# Order contracts

Order owns immutable order truth, append-only history, customer/operator
lifecycle intent, maker-checker policy, and cross-domain orchestration.
Product and Catalog never own cancellation, return, or refund actions.

Reverse-lifecycle orchestration is idempotent and checkpointed in owner order:
Fulfillment intent, Inventory disposition, then Payment intent. A failure after
any owner step must call the configured compensation recorder with only the
completed owner steps and their content-safe results. Order records the
recovery requirement; it must not directly mutate Fulfillment, Inventory, or
Payment persistence.

Every orchestration port must exist before the first owner effect. Policy decisions
require explicit Boolean eligibility and approval selection. Only confirmed
approval/rejection/pending outcomes may be returned. Each owner phase must return
an explicit recognized success; Payment also retains its transaction reference.
Pending, missing or errored responses stop later owners. Compensation evidence
retains confirmed prior steps plus the unconfirmed phase, including a lost
acknowledgment. A recorder failure never replaces the original owner failure.
Completed replay evidence must bind the exact tenant, order and idempotency key;
partial or mismatched evidence requires reconciliation, not replay success.

Lifecycle action persistence uses the observed tenant, request code and revision.
Require one acknowledged modified record, then confirm its identity, next revision
and intended fields through a cache-bypassing generated-owner read. Return that
persisted request to the caller. An acknowledgment alone is not a lifecycle state;
failed, unmatched, ambiguous or divergent evidence requires reread/reconciliation.
Transport retries of the same blocked action by the same operator retain the
original action correlation and revision; a new HTTP correlation is not a new
business action. Changed operators or actions remain separate recorded attempts.

The processor's synthetic ports are not proof of a connected physical reversal.
Generic reverse operator actions currently fail closed; guarded original-capture
refunds have separate policy, Profile and financial gates. See the
[purchase review and reverse safety contract](manual-purchase-review-contract.md).

Later customer modules may replace individual owner ports or compensation
handling, but they must preserve tenant context, idempotency, maker-checker
separation, correlation evidence, and the domain ownership sequence.

The independent `test/orderReverseLifecycleDepthContract.test.js` covers
CANCELLATION, RETURN and REFUND through Fulfillment, Inventory and Payment in
that order. Its provider-failure probe preserves the original error and the
completed FULFILLMENT/INVENTORY compensation checkpoints. Customer fixture
qualification must not duplicate these synthetic owner-port scenarios or claim
that copying content objects proves publication execution.

## Receiver contribution defaults

order owns the complete reusable section lists at `data.dataReleases.contributionDefaults.order.accessDefinitions`.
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

## Physical Order delivery evidence

A newly placed physical Order stores the Fulfillment-approved `shippingMethod` and the opaque `deliveryReference` beside its existing Cart, owner and merchant evidence. Fulfillment holds the private destination under the original shopper, Store, Order and Checkout command. The pair is optional for historical and digital-only Orders. Replay verifies the same original purchase and consignment. A half-populated or conflicting pair cannot be accepted as the original Order.

## Original zero-value checkout cancellation

Order verifies the authenticated customer, retained Store, application and channel, original checkout key, all four zero totals, and empty reservation, entry, consignment and lifecycle records. After Payment verifies the matching terminal void, Order moves the original record from PLACED revision zero to CANCELLED revision one with an evidence-preimage comparison. Recovery reads the original Order even when the shopper’s current Cart changes. An existing cancellation must carry the same retained void.

## Purchase evidence

Restricted physical shoppers retain only their own Order list and read operations. For a restricted session, verify the customer reference, participant Enterprise, merchant and signed Store on retained physical Orders before showing history, reading lines or computing review eligibility. Orders without a retained delivery choice are outside this purpose. Preserve the reviewed promotion allocation with the Order and matching entries. Check original amounts, line identity and total before full reversal. Never allocate a historical refund using current promotion rules.

## Employee scope during an Order operation

Resolve active employee membership through nRouter. Check the exact action
and snapshot the same grants once. Re-evaluate at each authority checkpoint
after owner reads. A changed grant, actor, tenant or Enterprise stops the
operation before any new effect. A Platform permission alone cannot replace
the employee requirement.
