# contactSubmission Examples

## Supported customization direction

A project may add a contact reason and routing rule through layered configuration while the original submission and audit evidence remain Engagement-owned.

If no reason rule matches, intake uses the configured fallback queue/team and default SLA. With no adapter at dispatch, the accepted contact has a deferred `PENDING` handoff and zero attempts. If a supplied adapter fails, the handoff records one attempt, the error code and `RETRY_PENDING`. Recovery reads the due handoff in the same tenant.

## Rejected shortcut

Do not expose contact schema CRUD, store raw verification secrets, copy authentication headers, leak internal notes, hardcode project queues/providers, or fail accepted intake because an optional provider is unavailable.

## Scoped contact forms

A site-specific form stays unavailable when the caller supplies no site.

## Restricted form participation

A public version admits a guest. A restricted version requires the authenticated customer.
