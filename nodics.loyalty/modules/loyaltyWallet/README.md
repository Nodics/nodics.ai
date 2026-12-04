# Loyalty Wallet

[Durable reservation decisions](llm/contracts/reservation-decisions.md) retain
atomic Payment denials and fence original unknown keys without claiming that
historical balance effects are absent. Completed purchases cannot be cancelled.

The explicit Super Admin [test-wallet PUT](llm/contracts/enterprise-test-credit.md#separate-zero-balance-provisioning)
creates only a qualified zero-balance test wallet. Separate test credit supplies
funding; replay never resets balances or relabels ordinary wallets.

Explicit [Enterprise participant transaction access](llm/contracts/participant-transaction-access.md)
contributes parent-free owner roles without assigning users or qualifying finance.

The explicit `participantReadAccess` release defines `LOYALTY_WALLET_READER` with only
`loyalty.wallet.read` and no inherited groups. It installs definitions through
Profile; assignment requires a separately reviewed Enterprise-scoped operation.
It grants no mutation, provisioning, funding or reveal authority. See
[participant reader access](llm/contracts/participant-read-access.md).

`loyaltyWallet` defines reward wallet ownership and balance projections per program and reward type. Balance changes must be explained by ledger entries.

Authenticated participant transfers reuse the same accounting primitive as private
transfers. Profile resolves canonical customers and represented Enterprises;
Loyalty applies issuer eligibility, separate incoming/outgoing selections, shared
owner limits and confirmed fees. See [Participant Transfers](llm/contracts/participant-transfers.md).
Circa retains only actor/owner-scoped original transfer references across same-tab
reloads and queries the existing owner status route. Storage failure stops dispatch;
unknown results never authorize a fresh transfer. Completed owner evidence clears
the matching reference without blocking legitimate new transfers.
`acceptance:loyalty-participant-transfer` is the Loyalty-owned live command. It
requires explicit execution, one reviewed project JSON selection and existing
Customer and Enterprise sessions plus a separate existing authorized policy-reader
native Super Admin session (`NODICS_LOYALTY_ACCEPTANCE_POLICY_READ_TOKEN`). Policy
inspection explicitly selects the reviewed Enterprise/program/type, retaining
the administrator's original context and fresh Profile proof. No participant permission expansion is needed
or permitted for acceptance convenience. It verifies fees, limits, owner separation,
uncertain recovery and replay without provisioning identities, wallets, rewards,
policies or permissions.
Native Super Admin may separately read and update an explicit Enterprise's
governed transfer-policy selections through the existing policy APIs. Updates
require the exact current revision and fresh Profile proof; framework ceilings,
participant permissions and balances remain unchanged. See the administrative
shapes and recovery rules in [Participant Transfers](llm/contracts/participant-transfers.md).
Partner reward conversion offers an account only when its governed integration, verified link, eligible rewards and provider admit a new quote. An explicit deployment denial closes new quotes and first confirmation. [Partner conversion](llm/contracts/partner-reward-conversion.md)

The `mock` adapter inherits `enabled: null`. It admits the reviewed Local simulation on a sample wallet when the active integration carries the required test markers and simulated references. A deployment can override new-quote admission. Existing submitted conversions reconcile against their frozen terms. [Mock adapter and recovery](llm/contracts/partner-reward-conversion.md#permanent-simulated-adapter)

Wallet and nDatabase use the original request tenant for transaction qualification and commit limits. Ordinary reservations use that tenant’s expiry. Protected holds follow their owner outcome, and wallet evidence rechecks the original signed scope. [Transaction selection and recovery](llm/contracts/loyalty-transactions.md)
Its participant choice projection reads existing verified owner links and eligible
issuer rewards without opening a wallet or contacting a partner for credit. The
Circa consumer uses retained quotes and original-reference reconciliation; empty
provider selection remains unavailable. Canonical public documentation now uses
the consolidated Staged `docs-v001` source with latest content and stable identities.

Axis has source-wired participant wallet, Enterprise transfer-settings and Super
Admin test-credit views. Wallet registers exact `loyalty.participation` native
bindings; commands use existing `loyaltyApi` routes and the original token. The
optional `participationWorkspace` release supplies CMS copy using the existing
Axis Site/template. ACTIVE metadata means an implemented renderer, not installed
data, permission grants, transaction qualification or test-credit enablement.
See [Axis participation](llm/contracts/axis-participation.md).

Reviewed sample credits require current Wallet-owned approval for the exact
environment, tenant, Enterprise and immutable instruction. In the inherited
path, a reviewed approval release must explicitly target the nonproduction
deployment class. A deployment may deny use or narrow it to named environments
through the existing override. Human permission, sample ownership, the original
balance, atomic posting and once-only replay remain mandatory. See [Sample
Credit Admission](llm/contracts/sample-credit-admission.md).

The first operation service owns balance mutation for `earn`, `reserve`, `capture`, `release`, and `reverse`. It coordinates reservation, redemption, and ledger persistence through generated services without storing tenant or enterprise fields in Loyalty models.

Wallet projections return up to 100 recent ledger entries, ordered by posting time descending with the code as a stable tie-breaker. The generated database request uses `searchOptions` for its page size and ordering; owner and runtime tenant scopes remain authoritative. This bounded projection is not a complete history export.

Exact recovery evidence uses the private LoyaltyAPI wallet/ledger evidence
capabilities with explicit CUSTOMER or ENTERPRISE `ownerType`/`ownerCode`.
The original ledger selects the wallet, and both owner fields must match. No
wallet is opened, no reward is posted, and no bounded-history absence proves a
missing movement. Runtime grants and authenticated tenant remain unchanged.

The same private evidence owner exposes exact active Program/RewardType precision
and revisions via LoyaltyAPI `/reward-unit-evidence`. This wallet-independent read
uses canonical Loyalty Core validation and repeated bounded owner reads. It never
copies precision authority into a consumer's context record or opens a wallet.

Reservation and redemption evidence uses exact codes and verifies the persisted
lifecycle record through its canonical wallet owner. The API is read-only and
does not treat a ledger reference alone as independent lifecycle proof.

This capability contributes an inert model-service inventory for [governed Local reset](../../../nodics.foundation/modules/nSystem/llm/contracts/local-reset.md).
Deployment selection, environment and tenant checks, confirmation and required services remain mandatory.

The explicit [Enterprise participation role](llm/contracts/enterprise-participation-role.md)
retains internal own-settings and parent-free partner-conversion capability groups,
never customer ancestry, funding or provisioning.
Installing definitions preserves existing governance and assigns nobody.

This module owns its bounded receiver section defaults at `data.dataReleases.contributionDefaults.loyaltyWallet.accessDefinitions`.
nImport can discover this module’s access definitions when the receiver selects
an Init profile that includes access definitions from eligible peers. An explicit
receiver contribution takes precedence. Discovery leaves release installation,
EXPLICIT selection, tenant and destination checks with nImport. See
[receiver contribution defaults](llm/contracts/README.md#receiver-contribution-defaults).
