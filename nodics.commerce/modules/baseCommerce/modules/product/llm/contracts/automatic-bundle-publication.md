# Automatic Bundle Publication

| Reader state | Current behavior |
| --- | --- |
| Product returns a scoped decision | Require exactly one signed caller, placement, Enterprise, Store, catalogue and phase match. Inspect cannot grant publish. |
| Confirmed empty list | Only legacy `enabled: true` can proceed. Even inspection then requires `commerce.product.publish`. The default `null` confers nothing. |
| Explicit false, unavailable, ambiguous, changed or revoked | Refuse. Recheck current authority and the active Store before the effect. |

See [receiver decision paths](../../../../../../../nodics.foundation/modules/nAuth/llm/contracts/README.md#private-receiver-approval-sources).
Keep the direct listing catalogue choice separate from automatic publication. Selecting a catalogue cannot authorize a Digital caller or advance a phase.

Product owns immutable graph authoring, dates, category projections and exact
Staged-to-Online publication. Digital owns retained manifest, listing operation,
quantity-one binding, holds and release fences. Pricing owns prices. This placement
preserves the existing human workflow and avoids putting a publisher identity in
a customer's claims. It implements P04/P06 without using Product to write money
or Digital to fabricate approval/activation receipts.

`product.marketplaceAuthoring.bundlePublication` owns the fixed Digital source
transport and the inert default. For new setup use an adopted Product
receiver approval in the current Staged tenant and deployment, scoped to
`automaticBundlePublication`. Each entry identifies the caller's signed project,
environment, server, instance, assignment, service and principal Enterprise, the
exact business Enterprise, Store and catalogue, and one of prepare, publish,
inspect or withdraw. Before first adoption, Product checks the Staged receiver, tenant, exact caller
and catalogue fields and supported phase on every tuple. nAuth rejects duplicate
tuples including those with different field order. Existing records retain
their original identity and revocation path. For first use, Product access in
Axis resolves the active Digital caller and the Staged Store’s Enterprise and
catalogue. It admits only inspection. A service decision is bound to the
original receipt, if present. Revoked originals cannot be reopened here. A legacy `enabled: true` value
applies only on acknowledged absence. An explicit `false` still refuses use.
Once adopted, a mismatched, changed or revoked decision refuses use regardless
of compatibility settings. Listing selections live in the Digital operation.
Source schemas must already be qualified CURRENT versioned storage.

Service-only, private, no-store POST routes:

- `/internal/products/bundle-listings/prepare`
- `/internal/products/bundle-listings/publish`
- `/internal/products/bundle-listings/inspect`
- `/internal/products/bundle-listings/withdraw`

Each accepts exactly `{operationCode,storeCode}`. Original signed runtime
authority for inspection requires Product read and an exact inspection
decision. Without an adopted scope, legacy compatibility also requires publish.
Prepare, publish and withdrawal still require Product publish. Its deployment Enterprise remains
unchanged. A different Store business Enterprise requires the current
`DefaultPublicationApprovalWorkflowService.openRuntimeEnterprise` proof from
the receiving publisher. Retain its recheck across asynchronous reads and writes.
Registration, Store
placement and a Digital proof do not themselves grant that scope.
Product independently reads Digital's `/internal/bundle-listings/proof` with its
own runtime credential and uses the existing Store-placement handoff. No caller
Product model, approval flags, changed namespace or mutable latest-source lookup
is admitted. A private request-local capability permits only the exact original
root and its verified dependency closure; copied/serialized flags cannot mint it.

The owner pins the original `runtimeScope`, signed aliases, request state and
runtime Enterprise selection policy across awaits. Only after same-tenant active
Store proof and agreement with Digital's retained business Enterprise does it
mint the private business scope `{tenant,enterpriseCode:store.enterpriseCode}`.
The request and `authData` retain the signed deployment Enterprise throughout
authoring and nPublish. No alias rewriting or broader `runtimeScope` admission is
permitted. Missing/disabled/unselected cross-Enterprise policy, foreign Store
evidence, alias drift and selection-policy drift refuse before publication effects.
Fresh Digital evidence is rechecked before automatic approval and after authoring.

Focused tests exercise both same-Enterprise and selected cross-Enterprise
preparation through the actual immutable version-zero writer, and publication
through real nPublish transitions with isolated persistence/transport. Denial and
drift cases assert no publication creation. These tests do not execute or repair
any held live operation or qualify installed deployment scope.

Prepare uses the existing insert-only/version-zero listing writer and actual
version readback. The original binding includes manifest revision/digest,
saleMode, publicationCode and explicit `{startsAt,endsAt}`. UTC dates must name
real dates. Blank end becomes null and remains indefinite. Discovery exposes
`startDate`/`endDate` only when the published window exists; missing evidence is
never synthesized as indefinite. AUCTION projections carry
`commerceBidding:{enabled:true,mode:"AUCTION",publicationCode,sellerRef}`.
Pricing's live published amount remains Bidding's floor, not a second Product price.

Publish requires the retained independent Pricing receipt and a fresh held-bundle
proof. It seals through `DefaultProductGovernedPublicationService`, validates via
the actual nPublish domain adapter and records an APPROVED transition whose audit
explicitly identifies automatic policy `HELD_BUNDLE_LISTING`, operation, terms,
manifest and price receipt. It creates no human task, workflow decision or employee
grant. Ordinary governed publication still requests human approval unchanged.
Only exact committed Online pointer/receipt readback returns success. Retry of
FAILED activation revalidates the same immutable graph and preserves the original
activation operation key. In-flight validation resumes instead of making a new root.

Withdrawal requires Digital's persisted release fence. It uses normal nPublish
transitions and Product's target provider; an uncertain outcome remains WITHDRAWING
and retries the original withdrawal key. A confirmed WITHDRAWN journal plus exact
committed target receipt and null active version are required before returning
release evidence. Dates alone never withdraw an auction during grace.

Tests combine real versioned Product authoring, actual nPublish transitions and
isolated storage/transport. They do not qualify installed authentication, graph
indexes, source/target transport, Pricing deployment, provider concurrency or E2E.

The direct CMS guide is the consolidated Staged `data/docs-v001` pack.
It documents automatic audit, dates, floor/projection ownership,
future-start original-unit holds and uncertainty recovery. Manifest hashes cover
normalized final bytes; source metadata and search derive from the canonical
blocks. This source change does not install or publish documentation.
