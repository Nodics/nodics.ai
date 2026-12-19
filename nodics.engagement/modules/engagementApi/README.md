# engagementApi

Secured public, customer, operator, projection, and integration API capability.

Use this README to understand what this module is for, which capability or composition boundary it owns, how it fits its parent hierarchy, and where developers or AI tools should continue reading.

Follow the repository and ancestor instructions, then read the [module instructions](AGENTS.md), [contracts](llm/contracts/README.md) and [examples](llm/examples/README.md). The Framework repository’s root instructions identify the governing nSetup contracts.

## Capability status

The public routes cover contact forms and submissions, published testimonials and reviews, testimonial candidates, review aggregates and feedback intake. Each anonymous operation needs both its public router declaration and its entry in the effective Engagement API allowlist. The receiver’s exposure policy and the domain’s own eligibility checks still apply. Customer, operator and integration routes require their respective credentials.

## Ownership

It owns secured public, authenticated-customer, operator, projection, and integration API boundaries plus DTO, policy, error, gateway-port, and facade mapping contracts.

It must not own domain persistence, lifecycle authority, provider delivery, Axis browser state, or generic schema CRUD exposure.

## Dependencies and extension

This capability depends on domain facades/services and engagementCore security contracts; it never reaches domain persistence directly. Customer and project customization belongs in later-loaded modules and layered configuration; archived CRES or gNotify files are reference evidence only.

Integration callbacks require a service token carrying the service group selected by nAuth in the effective `identityGovernance.principalPolicy.serviceGroup` policy. The receiver also enforces its own route group, permission and exposure rules. When a deployment uses another service group, its ingress rule and the verified principal must both admit that group.

## Verification

Verification covers route authentication metadata, tenant and customer ownership checks, service-token boundaries, payload/query limits, strict DTO allow-lists, safe errors, fail-closed missing domain adapters, and later-layer anonymous-policy override behavior.

Route-category defaults belong to this capability; deployments supply only intentional overrides.
Preserve nRouter enforcement and independent route authorization. See [exposure ownership](../../../nodics.foundation/modules/nRouter/llm/contracts/README.md#capability-owned-exposure-defaults).

## Testimonial actions

The calendar targets the candidate behind a displayed publication. Emergency
hide and reconciliation keep the original reviewer and return a summary.
A participant may withdraw only their own consent. A successful action never
creates approval. See the [owner contract](llm/contracts/README.md).

## Private testimonial commands

[Signed moderation](llm/contracts/README.md#signed-moderation) provides scoped employee and participant operations. Keep public intake separate and leave ownership, rights and review decisions to Testimonial.
