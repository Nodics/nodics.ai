# Coordinated Publication Setup

Start with the [owner recipe](../../../nData/nImport/import/llm/contracts/import-release-contracts.md#from-an-owner-manifest-to-execution).
Use the signed setup operations below when publication is requested.
Only a claim about an exact reviewed composition needs the separate
[reviewed plan](setup-observation.md#reviewed-plan).

Secured human/access-token `POST /publications/setup/status` and `/submit`
operate on Staged only. Input is `{contractVersion:1,items}`; each item declares
`code`, `domain`, `rootType`, `rootCode`, `sourceVersion` and domain-owned `input`
whose `publicationCode` matches `code`. Layered limits bound count and bytes.
Tenant, enterprise and original actor remain authenticated, not body-selected.

The human setup status/submit and lifecycle create/get/validate/requestApproval
routes admit `commerceSetupPublisherUserGroup` alongside the existing runtime
administrator group. Each retains its original granular lifecycle permission,
access-token requirement, Staged admission and domain/enterprise checks. Profile
owns installation, assignment and the `COMMERCE_SETUP_PUBLISHER` role; route
metadata neither creates that role nor grants its permissions. The coupon issuer
group alone does not admit publication routes. Only the verified Process callback can carry the claimed approval or rejection
into the local lifecycle and initiate activation. These steps have no direct HTTP
command. Operator retry, rollback and withdrawal retain their existing boundaries.
Product retry validation reads the immutable source under the issuer recorded in
the failed journal when the caller has the existing runtime administrator
recovery permission. The scope applies only to that validation. The administrator
remains the audit actor, and a fresh Process approval is required for activation.

Lifecycle inspection and rollback resolve their existing operator groups from
Framework-owned `publish.lifecycle.operatorAccessGroups.get` and `.rollback`.
Each selection must be a nonempty array of nonblank group codes; missing or
malformed policy rejects before authorization. Other route-admitted callers must
pass the source domain's fresh `authorizeScopedOperator` check. Project overrides
may replace values without bypassing route permissions, token types or lifecycle
and domain prerequisites. Owner regression coverage includes inherited defaults,
overrides, removed-group scope checks and invalid-policy denial.

The configured version provider implements `prepareSetup(request,item)` through
existing capture and `validateSetup(publication,request,item)` against exact
retained sources. Product verifies sealed root, source revision and Store;
financial owners verify retained policy and the exact schema/code/revision set.
`isSetupReceiptCommitted(publication,request,receipt)` retains each owner's real
commit semantics: Product checks committed target evidence; financial policy
owners check applied receipts, exact scope, fingerprint and predecessor. Neither
flag can substitute for the other domain's contract. The generic coordinator also
checks operation, publication, source and target identities against current target.
Providers remain replaceable through the normal module hierarchy. Existing domain
publication and lifecycle view/create/validate/requestApproval grants apply.

Inherited source qualification on a local Staged owner uses nRouter's exact
authoring category admission. An explicitly enabled category or an exact receiver
selection can admit that source. Explicit category denial takes precedence over
receiver selection. Fresh captures and authoring still verify installed
versioned storage for the signed tenant. Retained replay uses the original
immutable source and target receipts. Publication approval remains independent.

Status is read-only. Exact prior Online requests can satisfy an intent even when
their original publication code differs. Ambiguous roots, failed reads and foreign
scope refuse. CURRENT requires the exact approved Online request, owner-qualified
source, current target version and committed activation receipt bound to the
retained operation. One successful root never qualifies the whole catalogue.

Submit captures missing roots, resumes original STAGED/VALIDATED requests and
requests ordinary Process approvals. It never approves, activates, retries FAILED
requests, restores targets or persists another bundle lifecycle. Pending requests
return workflow references. Operator approval and normal callbacks remain required
before operational setup. Partial submission remains visible per root.

Check each distinct required permission once per decision. When an owner
selects a stricter setup permission, require it alongside the lifecycle rights.
Check the current actor again at each new effect, including source persistence.
Keep the commerce publication right on bounded policy capture and restoration.

## Read Authority Boundary

Read-only does not mean cross-enterprise authorized. Both current setup routes
accept only access tokens. `DefaultPublicationSetupService.context` independently
requires a human principal, signed tenant/enterprise consistency and Staged role.
`provider` requires lifecycle view and the existing domain publication grant even
for status. A signed runtime service token cannot satisfy this contract by adding
permissions, supplying a foreign enterprise or reusing another operator's result.
Generic publication read permission does not replace domain source qualification.

`candidates` performs a fresh generated-owner read with `skipItemCache: true` and
checks returned tenant, enterprise and exact root/source identity. Each status
invocation then calls the domain's retained-source validator, current Online target
read and committed-receipt predicate. A changed source revision, superseded target
or activation operation cannot be qualified from a prior CURRENT response.
These owner reads do not establish a shared transactional snapshot across domains.

The separate [exact-plan observation contract](setup-observation.md) implements
service-only `/publications/setup/observe`. With the Framework’s null default, observation requires an adopted owner recipe; an explicit false disables observation. It also requires a
recognized explicit permission, exact signed deployment allowlist and confined
checksummed current profile/source plan. It does not widen these human routes,
rewrite a human/system identity or grant financial actions. Final publication
revision/operation pins are optional; fresh canonical source and target receipt
reads derive and cross-check current identities. Native adoption remains explicit.

BackOffice's [aggregate read authority boundary](../../../../../nodics.platform/modules/backoffice/llm/contracts/governed-application-setup.md#aggregate-read-authority-boundary)
retains execution isolation. Local tests are `test/publicationSetup.test.js`,
`test/publicationSetupOwners.test.js` and `test/publicationSetupObservation.test.js`.

## Owner-resolved Sample selections

An owner can recognize an import-relative `sample.<digest>` through `isSetupSelection`. Look up only the named publication on its scoped root. Ask the owner to qualify the retained capture through `validateSetup`. A selector is never a journal version. Submission, human review, receipts and target checks use the concrete captured version. Other requests retain exact source-version lookup.

Observation carries the selector separately as `selectionVersion` on the source. The target owner independently verifies the retained membership. BackOffice compares both concrete versions, operation and predecessor, then rechecks the source. Ambiguity or drift blocks readiness.
