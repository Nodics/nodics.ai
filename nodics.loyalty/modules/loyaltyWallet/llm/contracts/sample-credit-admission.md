# Reviewed Sample Credits

`DefaultLoyaltySampleCreditContributionService` is the Loyalty owner adapter for
the existing nImport custom-installer mechanism, not a second importer. Its fixed
installer is `LOYALTY_SAMPLE_CREDITS`; its fixed JSON basename is
`loyaltyCredits.json`. The module group remains composition-only.

## Admission

The signed tenant may narrow the deployment’s environment list or instruction limit. Wallet checks both selections before posting. A trusted empty generated read proves absence. A denied, incomplete or foreign read stops preparation. Every new ledger receipt has to identify the original inserted movement.

| Boundary | Required evidence |
| --- | --- |
| Source | Checksummed nImport-qualified `sample`, `EXPLICIT`, `OPERATIONAL_VERSIONED`, destination `LOYALTY` |
| Deployment | Local Operational Wallet owner and an approval manifest explicitly scoped to the actual nonproduction deployment class. A portable credit manifest still needs an approval for the exact environment code. An existing environment allowlist may narrow that scope. An explicit false denies use. |
| Approval | One current Wallet-owned persisted approval for the exact environment, tenant, signed Enterprise, installer, release/version/checksum, instruction and approval reference |
| Operator | Original human access token, verified tenant and enterprise, independent `loyalty.sampleCredit.apply` permission, not general reward earnings |
| Wallet | One existing OPEN sample CUSTOMER wallet with exact source owner/code |
| Program | Existing active earning program and active POINT reward precision |
| Balance | One existing sample balance matching the original six counters and revision |
| Persistence | Real transaction provider, opaque context propagation, identical installed database wrapper for all participating schemas, unique code indexes and revision checks on balance and approval |

Import permission, source JSON, deployment flags and successful preflight do not
independently grant earning authority. Without an exact approval, posting is
unavailable. Do not use this adapter for real production funding or carbon funding. Partner modules can
narrow validation through loader composition without replacing the importer.

Each environment needs its own approved scope and each tenant remains isolated.
Production use, real funds, new wallets and ordinary reward earning remain
outside this installer. Legacy allowlists remain readable during migration.

## Governed approval and revocation

The existing nImport Sample validate/install operation selects the independent
Wallet approval installer `LOYALTY_SAMPLE_CREDIT_APPROVALS`, with the fixed
`sampleCreditApprovals.json` payload. The selected release must be explicit and
target Loyalty. Authorization requires the original native Platform full-access
human, exact authenticated tenant and `import.sample.run`. Applying a credit
still requires `loyalty.sampleCredit.apply` under the signed business Enterprise.

The version-one payload holds the `approvals` array. Each entry specifies
`environmentCode`, `tenantCode`, `enterpriseCode`, `releaseCode`, `installer`
(`LOYALTY_SAMPLE_CREDITS`), `instructionCode`, `version`, `checksum`,
`approvalReference` and `status` (`APPROVED` or `REVOKED`). The owner verifies a
new decision against the exact immutable qualified release and instruction.
The deterministic record identity binds scope and instruction independently of
version and checksum, so a changed proof cannot replace an existing decision.
Adoption inserts missing approvals. An explicit revocation retains a durable
decision including after adoption replay. Generic generated reads, saves,
updates and removal are fenced by the owner. Status changes use compare-and-set
and durable readback.

Build the Wallet schema and installer before adopting any legacy approval that
will still be required. Install the new reviewed approval section separately
under its authorized tenant. Verify the original credit sections through their
current nImport preflight before resuming credit use. Preserve released credit
payloads, checksums, the sealed application plan and all installation receipts.
Missing, unavailable, ambiguous, mismatched and revoked records reject credit
use. The former `approvedSources` property confers no authority after cutover.

The historical `localDemoOnly: true` receipt/ledger metadata is retained as a
sample-only compatibility marker, not a deployment-class check. Changing it would
conflict with persisted original replay evidence; non-Local demo credits preserve
the same once-only ledger and balance transaction contract.

Preflight refusals may include a fixed owner gate label for operator diagnosis.
The label never contains provider exception text, wallet data or credentials, and
does not change any admission condition. Unknown exceptions retain the normal
private error path.

Schema participation refusals may additionally identify one of the three fixed
accounting module/schema names (wallet, reward balance or ledger entry). No provider fields,
record identities, configuration, client handles or exception text are returned.
A database mismatch remains a refusal: canonical nDatabase registration must
provide the same actual wrapper/client, not a Loyalty-side URI comparison or
cross-client transaction exemption. Qualification occurs before any approval,
wallet, balance or ledger reads.

## Posting And Recovery

Use a complete approval lookup and verify the generated insert or single revision change before reading back the decision. Refused, partial or uncertain evidence cannot fund a wallet.

1. Preflight every instruction before any write.
2. Begin the Loyalty transaction through nDatabase.
3. Recheck current operator, wallet, source approval and expected balance. Fence
   first credit against revocation by comparing and advancing the approval
   revision through the same qualified transaction.
4. Apply the exact available/earned delta through the existing Loyalty balance
   operation and insert its EARN ledger entry with source/intent metadata.
5. Read both records through generated services inside that transaction. A
   missing posting, failed acknowledgement or contradictory balance aborts it.
6. Return only instruction and ledger identities, not private record bodies.

Each instruction is atomic, not an entire multi-instruction contribution. After
an uncertain response, refresh the original source/installation evidence. While
approval remains current, an original replay returns `CURRENT` even after later
spending and preserves the counters. A later revocation blocks execution and
leaves previously committed receipts and balances intact. A changed amount,
approval or source checksum cannot replace retained original intent.

The caller's signed identity remains unchanged. Generated storage uses Loyalty's
established private storage actor; it is not a new service token or permission
assignment. The opaque transaction token is forwarded without cloning or
serializing it. No tenant or enterprise fields are added to ordinary wallet or
balance models.

`test/loyaltySampleCreditContribution.test.js` proves isolated contribution and
posting behavior, including rollback, source/authority refusal and replay. It
does not prove installed transaction support, HTTP acceptance or real funding.
