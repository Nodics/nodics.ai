# commsSchema contracts

## Communication receiver approvals

`commsSchemaRuntimeReceiverApproval` uses nAuth's private receiver adoption and
revocation service. Its two independent scopes are `intentSources` and
`verificationSources`. Each records the exact tenant and receiver and the
complete admitted list of module names. The original signed permissions and
module scope, private capture and stored-verification rollout still apply.
Missing decisions grant no source. Revocation, storage failure and scope drift
refuse the operation. Generic schema operations cannot read or change these
records. Check each receiver independently through the owner's existing
selection or exact adoption path. Configuration cannot add a sender.

## Source Eligibility

`commsIntent.requiresSourceEligibility` freezes whether a current domain-owner
check is mandatory. It is part of new checked intent identity; removing a runtime
owner mapping cannot downgrade a stored checked message. Existing intents without
the bit retain their unrelated behavior. Core owns the fixed metadata-only
dispatch check and uses the same intent/attempt records, never a second outbox.

## Private Telegram Update Receipt

`commsTelegramUpdate` owns native Telegram replay binding through generated
insert-only durable persistence. Keep its code and tenant/bot/update uniqueness,
dedicated service-only policy, private claim/payload hashes and disabled generic
routes/BackOffice/cache/events/search. It has no managed revision, mutable
delivery lifecycle, raw payload or identity fields. Read the
[inbound contract](../../../commsCore/llm/contracts/telegram-inbound-launch.md).
The schema-generation test executes actual MongoDB option generation and named
policy materialization without installing a database or qualifying delivery.

## Resource-backed message versions

`commsTemplate.sourceModules` is the explicit source allowlist for published
templates. Missing ownership never means any source. `commsTemplateVersion.resourceCode`
selects a module resource instead of inline subject/body; runtime validates the
exclusive representation and matching code, version, purpose and source before
creating an intent. Legacy text remains readable through the shared renderer.
Regenerate and install schemas before adopting core-v001/sample-v001 data releases.
No schema installation, import or queued-message rewrite is implicit in source changes.

Status: active Phase 1C. Communication schema contracts. Later-loaded projects may override implementation while retaining Communication ownership, security, audit, retry, and recovery invariants.

## Private managed verification challenge

The existing `commsVerificationChallenge` is also the persistence owner for
opt-in stored verification. Preserve disabled generic routes/BackOffice editing,
managed revision metadata, trusted binding/source, current code generation,
expiry/attempts and private proof/consumption fields. Do not introduce a second
Profile challenge schema or expose hashes through generated CRUD.

The generated concurrency owner initializes stored revision 1 from the explicit
zero creation token and increments subsequent revisions. Legacy records without
the bound-record metadata are not silently made usable. Generation and status
are authoritative; an older verifiedAt can remain history after replacement.
Invalidating proof uses a schema-valid empty string and epoch expiry rather than
null in non-nullable string/date fields. No plaintext secret/proof is stored.

Read the [verification contract](../../../commsVerification/llm/contracts/README.md)
and run its pure and persistence suites when these fields change. Schema source
must be regenerated and installed validation/route/concurrency checked in the
authorised runtime before enablement; source tests do not certify installed
schema privacy or replicated durability. No data reset/migration is implicit.


### Consumption-receipt verifier

`commsVerificationChallenge.consumedProofHash` holds a private hash of the consumed
proof solely for bounded, read-only receipt reconciliation. Keep generic routes,
BackOffice projection and event publication disabled for the challenge. Never expose
the raw proof, this verifier, or consumed operation hashes in an ordinary API result.
The field neither reactivates proof nor authorises repeated identity provisioning.
Qualify the existing schema installation/release path before runtime enablement.

## Template save estimates

Use the generated template and template version owners for opted-in code-keyed release counts.

## Inspect approved senders

The Communication workspace declares `subject: 'module'` because both
sender resolvers return module codes. Keep intent and verification grants
separate. Require verified Platform full access to inspect approved senders.
Keep delivery retry independent of sender trust. Only an authorized change operator
receives the eligible options or may preview and confirm a new selection.
Inspection grants no access to message content or verification challenges.
