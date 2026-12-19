# contactSubmission

Customer contact and enquiry intake, routing, SLA, and resolution capability.

Use this README to understand what this module is for, which capability or composition boundary it owns, how it fits its parent hierarchy, and where developers or AI tools should continue reading.

Follow the repository and ancestor instructions, then read the [module instructions](AGENTS.md), [contracts](llm/contracts/README.md) and [examples](llm/examples/README.md). The Framework repository’s root instructions identify the governing nSetup contracts.

## Capability status

The backend vertical slice is implemented: contact intake, guest identity/verification state, routing fallback, SLA, correspondence visibility, attempts, resolution, operator transitions, and content-free external handoffs. Engagement API owns HTTP exposure and Engagement Core owns shared intake governance.

## Ownership

It owns contact forms, enquiries, callbacks, routing, assignment, SLA references, correspondence records, external handoff references, and resolution semantics.

It must not own generic workflow runtime, CRM case authority by default, provider delivery, review ratings, feedback insights, or testimonial publication.

The public form reader uses the current version of the request tenant’s Contact definition. The definition must target `contactSubmission` with submission type `CONTACT`. Both records must have `active: true` and lifecycle status `ACTIVE`. It returns that exact active version only while the definition still selects it. Missing, ambiguous, superseded or retired forms yield the existing empty public projection.

## Dependencies and extension

This capability depends on engagementCore and engagementComms; Process orchestrates tasks and engagementApi exposes approved routes. Customer and project customization belongs in later-loaded modules and layered configuration; archived CRES or gNotify files are reference evidence only.

## Verification

Verification covers accepted and rejected intake, malicious extra-field removal, idempotent replay/conflict, tenant ownership through Engagement API, routing fallback, SLA, Process outage/retry, internal-note filtering, lifecycle concurrency, and later-layer routing policy.

This capability declares an inert model-service inventory for [governed Local reset](../../../nodics.foundation/modules/nSystem/llm/contracts/local-reset.md).
A server must explicitly select it; contributions never enable reset or bypass tenant, environment, confirmation or required-service checks.

### Process handoff and recovery

For local and HTTPS operations, check the Process reply before accepting the instance. A reconciliation must match the retained reference and include a status. Missing, contradictory or refused evidence cannot complete the handoff.

Contact uses the original operator's signed tenant and Enterprise when starting or reading a Workflow instance. A co-resident operational Workflow enforces its existing route exposure and permission before its normal facade executes. A remote Workflow receives the same credential over verified HTTPS with redirects disabled. The optional Contact `handoffRecovery.requestTimeoutMs` override applies to each remote attempt and defaults to 10000 milliseconds. The worker reads a bounded batch of due handoffs from the selected tenant. Signed operators select their Enterprise before pagination. Older handoffs without an Enterprise are admitted only when their Contact and Core receipts prove the original Enterprise. Historical candidates are read in bounded pages. A future retry or unexpired lease cannot hide an eligible contact behind the first database page.

### Intake and operator transitions

Contact verification records the required state for guest submissions. Authenticated
intake opens directly. The owner does not issue a verification challenge. The
operator's accepted transition must still match the same tenant, item, status and
revision when the item is updated. Each reason can override its queue, team,
priority and SLA; zero minutes makes the deadline immediate. Core process handoff
recovery uses its registered Process adapter or the supplied recovery adapter.
Sandbox helpdesk send and lookup resolve Contact policy for the handoff tenant before reading credentials. If the original request carries a tenant, it must match the handoff. A disabled tenant cannot create or reconcile a ticket.

Contact retries resolve the original Core receipt and its linked Contact record in the same tenant. A verified replay returns the original reference and current verification status. A submission interrupted after Core acceptance can resume only when the original receipt time, owner, payload and recorded decision digest still prove the same routing and verification decision. Historical receipts without this proof require their original linked Contact. Recovery creates a single pending handoff before contacting Workflow. Historical handoffs can recover a missing definition only from their original linked Core receipt. Recovery retains the original definition and Enterprise when present and uses the handoff code as the Workflow instance code. The current status and revision determine whether the lease is active. Completed transitions retain prior attempt evidence. A worker that loses its lease cannot complete another worker’s claim. An unconfirmed send through an adapter without Workflow’s keyed replay guarantee requires owner reconciliation before another delivery.

- [Restricted form participation](llm/contracts/README.md#restricted-form-participation). Apply authenticatedOnly on the selected form version before first use.
