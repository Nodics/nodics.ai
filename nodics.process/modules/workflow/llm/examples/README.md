# workflow AI Examples

## Missing CMS Approval Definition

On fresh startup, the existing CMS approval owner selects
`cms:cmsPublicationApproval` from nImport's init catalogue and executes with that
observed version. An already installed definition is unchanged. A release change
between selection and execution fails closed; inspect current publication and
release evidence before explicitly retrying the same owner approval request.
Never substitute a fixed historical pin or copy CMS workflow data into Process.

This folder is reserved for workflow capability examples.

Examples should show how schemas, lifecycle services, APIs, and Axis projections cooperate while keeping the backend as the process authority.

## Permission-Based Approval Example

An employee submits a Media publication, then opens Axis > My Tasks & Approvals.
If that employee has the task claim/completion permissions and the pinned
`publish.lifecycle.approve` permission in the same tenant and enterprise, the
employee may claim and approve the request. The name `admin` is not itself a
grant. An ordinary authorized employee follows exactly the same path.

Refresh task evidence after upgrading an existing pending task. Inspect its
Media identity and retained version, claim it, enter a reason and select Approve.
Confirm the task completes and Media becomes Online before checking image delivery.
Missing permissions or mismatched scope must reject; do not change the stored
requester or use a service token to work around those failures. Rejection requires
a nonblank reason. If the callback fails after the decision is saved, inspect the
Process incident and retry the original action, not the approval decision.

Later modules can select the required review permission and enterprise/requester
context fields through the existing published actorPolicy contract. They must
retain authenticated scope and provenance. No same-user prohibition is inferred
from requester metadata, and no project-specific exception is needed.

## Remote Decision Transport

Select a registered protocol name in the existing action allowlist and configure
its domain connection under `process.remoteActions.targets`. A published ACTION
node references the capability and operation; it cannot supply a URL or service.
After the preceding task passes its approval policy, Process stores the action
and sends an opaque handle. The receiving capability authenticates the Workflow
runtime and claims that handle using its own runtime credential.

Reject a human access token, an unknown or stale handle, an action without its
required completed task, or a claimant from another tenant/environment. If the
domain commits and the response is lost, use the governed incident retry: it
receives a fresh handle and the domain reuses its existing committed receipt.
Do not copy the transport into a customer module or create another token issuer.

Inspect `/triggers?limit=25&definitionCode=reviewProcess` using an ordinary authorized
request. Operations sends `{definitionCode: "reviewProcess"}` as the record query
and `{pageNumber: 1, pageSize: 25, sort: {code: 1}}` as generated read options.
An existing relationship therefore remains visible after creation. Do not resend
creation because a list failed or assume this metadata activates a Cron timer.

A completed CMS review task with an unfinished callback reports DECISION_CALLBACK_PENDING. Inspect the original failed action and use its existing retry command after the CMS owner recovers; do not submit the reviewer decision again. A completed rejection remains REJECTED even though the workflow instance is COMPLETED.

## Pending CMS callback

Read the same waiting instance after its reviewer has completed the task. Return that task, report the pending callback and leave the review closed. Simulate an incomplete owner page and confirm diagnosis and start both refuse. With confirmed absence, restore just the waiting node under the pinned version. See [the fixed approval test](../../test/processPublicationApprovalService.test.js).

## Scheduled firing identity

When a publication trigger is edited while Cron confirms the firing, stop. A later tick for the unchanged one-time schedule still uses its original occurrence.

## Action attempt identity

A stale attempt for a different action cannot claim the matching code.

## UTC wait calendar

A zero delay on Friday with only Monday allowed waits until Monday at the same UTC time. A closed Monday advances another week.

## Waiting step inspection

Use the existing instance detail then retry with the exact waitCode and a fresh idempotency key. Inspect the original receipt after a lost response. Never resubmit on refresh. Verify processRuntimeLifecycleService.

## Eligible reviews and recovery

Inspect `{"scope":"ownedStarts","candidates":[{"code":"review","version":1}]}` on the existing signed delegation inspection route. A published manual task alone yields `{"starts":[]}`. Only exact eligible pairs appear in a confirmed response. Inspect a returned pair individually before a change.
