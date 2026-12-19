# wasteReward Agent Contract

Follow `../../AGENTS.md`, repository guidance and global nSetup contracts.

Stable material release/evidence states and governed policy vocabulary belong
in `src/utils/enums.js`, consumed through effective `ENUMS` with unchanged wire
strings. Shared record/receipt states remain in wasteCore. New enum members do
not enable transitions or financial release. Exported methods document inputs,
results, effects/failures and override obligations; tests load real owner enums.
Category attribution weight digit bounds belong to
`wasteMaterialValue.validation.categoryWeightDigits`, not a service regex limit.
Keep positive-integer grammar and the inherited 30-digit ceiling unchanged.

- Own reusable Waste reward-assessment persistence and read models.
- Do not move eWaste-specific property semantics here.
- Do not duplicate `nodics.rulesEngine` evaluation.
- Do not duplicate Loyalty wallet/ledger operations.
- Reuse nCommon `exactAmount` through the material owner's mergeable `amount()` accessor; do not import Loyalty runtime arithmetic or implement a second decimal engine. Preserve input precision guards and fixed-scale wire values.
- Material settlement uses canonical internal-token transport with `requireInternalAuth:true`. Do not derive an outgoing Enterprise header from tenant, beneficiary or incoming signed aliases; preserve the original request and scopes unchanged.
- Preserve ESTIMATED and CONFIRMED/RECALCULATED assessments independently.
- Reward assessment records are append-only business evidence; do not overwrite historical calculations.
- Material-value assessment and release are explicitly owned here: read llm/contracts/material-value.md. Release is a payment-evidence-gated handoff to existing Loyalty earning, never a wallet mutation, payment execution or second ledger.
- Keep rates, shares, programs, beneficiary and payer/payee evidence in governed records. No program/rate defaults; config/properties.js alone defines reusable defaults. Missing qualified valuation/payment adapters must fail closed. No physical receipt or caller paid flag proves recycler payment.
- Participant allocation reads consume current Profile identity/scopes using the original bearer via DefaultWasteMaterialValueReadAccessService. Body ownerRef is only an exact assertion, never authority. Preserve explicit denies, represented-Enterprise isolation, private/no-store routes and service-or-native-Platform-Admin full evidence/mutations.
- Cross-module tests must exercise the actual Loyalty controller/facade/wallet/earning handoff, not only ledger builders. Require matching source, target, reason and Material value provenance before completion. A posted reward with incomplete response evidence remains pending reconciliation; never change its source key or issue a replacement credit. Qualified atomic Loyalty transaction execution remains a deployment acceptance requirement.
- Native persistence acceptance must remain owner-local, opt-in and isolated to a random database on an explicitly supplied credential-free loopback replica set. Synthetic valuation/payment/Loyalty ports may test frozen intent and recovery only; they never qualify recycler payment or live settlement. Permission import tests use the actual release files and Foundation admitted dispatch without creating Profile assignments.

Permanent mock adapters must use the existing provider selectors and generated
owner-local mock evidence repositories. Require the current independent
mockEvidenceProvider and syntheticEvidence receiver approvals for the exact
runtime, tenant, provider pair and qualification. The disabled legacy settings
are compatibility fallbacks only for acknowledged absence. Preserve synthetic
provenance, qualification and tenant isolation, original beneficiaries and
canonical atomic settlement. Select exactly one active tenant-local mock
valuation with its own qualification reference when deriving the provider.
Payments must retain that exact valuation and the original batch. Read the
permanent mock section in llm/contracts/material-value.md before extending adapters.

Installed HTTP acceptance must remain owner-local, explicit, bounded and native
Local-only. Consume reviewed selections and operator-supplied native Platform Admin or authorized service bearers;
never mint credentials, seed fixtures, fund wallets, alter grants or retry an
uncertain mutation automatically. Preserve exact synthetic receipt and replay
assertions. Tests inject HTTP/storage; executing an installed suite is a separate
authorized action with real simulation-state effects.

Capability transport selects logical module plus explicit OPERATIONAL publication,
with optional exact server/environment pins. Reject physical-role selectors.
Preserve original bearer for participant reads and internal authentication for
settlement/evidence. See the relocatable transport contract; do not infer grants
from cohosting or rewrite persisted transaction evidence.

This module owns its bounded receiver section defaults at `data.dataReleases.contributionDefaults.wasteReward.accessDefinitions`.
nImport can discover this module’s access definitions when the receiver selects
an Init profile that includes access definitions from eligible peers. An explicit
receiver contribution takes precedence. Discovery leaves release installation,
EXPLICIT selection, tenant and destination checks with nImport. See
[receiver contribution defaults](llm/contracts/README.md#receiver-contribution-defaults).

### Local access in Axis

Use **Material value simulation** for first use and withdrawal on the operational receiver.
Keep signed administrator checks, exact tenant and receiver binding, the two
independent decisions and revision readback. Preserve historical revocations
and exact replay. Never restore a Kickoff approval Sample or use the presence
of imported business data as authorization.
