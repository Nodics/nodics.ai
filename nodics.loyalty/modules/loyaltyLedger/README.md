# Loyalty Ledger

`loyaltyLedger` records every reward movement affecting available or reserved balances: earn, reserve, capture, release, expire, adjust, and reverse.

Generated ledger saves use atomic creation. Corrections append a reversal linked to the original movement. Generated updates and ordinary removal refuse. The existing privately authorized nSystem reset retains its separately admitted maintenance path.

During a lifecycle Sample install, nImport validates the source and the tenant’s real schema permissions. The owner reuses an exact stored movement and atomically inserts a missing one. An altered row, ambiguous lookup or missing unique code index stops the import for reconciliation. A later retry compares the original records again.

This capability contributes an inert model-service inventory for [governed Local reset](../../../nodics.foundation/modules/nSystem/llm/contracts/local-reset.md).
Deployment selection, environment and tenant checks, confirmation and required services remain mandatory.

This module owns its bounded receiver section defaults at `data.dataReleases.contributionDefaults.loyaltyLedger.accessDefinitions`.
nImport can discover this module’s access definitions when the receiver selects
an Init profile that includes access definitions from eligible peers. An explicit
receiver contribution takes precedence. Discovery leaves release installation,
EXPLICIT selection, tenant and destination checks with nImport. See
[receiver contribution defaults](llm/contracts/README.md#receiver-contribution-defaults).
