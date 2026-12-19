# commsCore examples

Use bounded tenant-scoped inputs, correlation and idempotency references, safe outcomes, explicit failures, and deterministic recovery. Never include secrets or complete message content in events or logs.

## Notification examples

Use the [worked authoring guide](../../data/docs-v001/records/documentation/commsCoreDocumentationRelease007ComponentData.js)
for full examples. The smallest branding override is just
`<customer-module>/src/templates/email/employee-email-verification/en/subject.txt`:

```text
Your Example Company verification code
```

Do not copy the manifest or renderer for a subject-only change. The concrete
customer module must participate in the existing discovery/load hierarchy.
An environment/server/node override uses the same relative resource path under
that selected runtime module. Optional owners must be explicitly made available.
Copy a complete compatible manifest only when changing a presentation default or
locale/version; never redefine the source, purpose or parameter contract for branding.

For a new notification, author a new domain-owned manifest and all channel files,
select it through trusted configuration or governed adoption, and call the existing
Communication owner with a stable domain-derived idempotency key. Do not call SMTP
or SMS ports directly from domain/UI code. Examples are inert until deliberately
composed and enabled in an authorized runtime.

## Suppression at delivery

A recipient opts out while the provider is being resolved. Record suppression before invoking transport. If a send was attempted and its reply is missing, never infer that another send is safe.

## Suppression evidence

A full page with no trustworthy total leaves recipient eligibility unconfirmed.

## Owner replay for inbox delivery

A revoked recipient suppresses a pending attempt. External uncertainty stays with operator recovery.
