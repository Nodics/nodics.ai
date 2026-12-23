# customerReview

Customer review, rating, moderation, response, and aggregate capability.

Use this README to understand what this module is for, which capability or composition boundary it owns, how it fits its parent hierarchy, and where developers or AI tools should continue reading.

Follow the repository and ancestor instructions, then read the [module instructions](AGENTS.md), [contracts](llm/contracts/README.md) and [examples](llm/examples/README.md). The Framework repository’s root instructions identify the governing nSetup contracts.

## Capability status

The review foundation, public shopper evidence, and governed acquisition programme are implemented. Public projections are immutable-version based, sanitized, disclosure-aware, and visible only while published. Rating aggregates are rebuilt from every published projection for the exact tenant, target, variant, site and locale. Text-only reviews remain visible and contribute no synthetic rating. A lookup with several matching aggregates needs more scope before it can return a result. Public review sorting and pagination operate on the complete filtered set. Solicitation is fulfillment/service-timed, opt-out and quiet-period aware, and prohibited from sentiment selection. Import and syndication are disabled by default and require origin, license, disclosure, target mapping, moderation, idempotency, and reconciliation evidence.

## Ownership

It owns customer reviews, rating dimensions, moderation evidence, business responses, abuse reports, authenticity evidence, migration evidence, helpfulness evidence, rating aggregates, and sanitized public projections.

It must not own generic contact, feedback, testimonial, workflow-runtime, media-binary, communication-delivery, or publication-engine behavior.

## Dependencies and extension

This capability depends on engagementCore and the provider-neutral engagementComms bridge; public APIs remain engagementApi-owned. Customer and project customization belongs in later-loaded modules and layered configuration; archived CRES or gNotify files are reference evidence only.

## Verification

Run the boundary and lifecycle contracts, regenerate the engagement-server schemas, and validate Engagement API, permission, Kickoff, Axis, ownership, documentation, and LLM contracts.

This capability declares an inert model-service inventory for [governed Local reset](../../../nodics.foundation/modules/nSystem/llm/contracts/local-reset.md).
A server must explicitly select it; contributions never enable reset or bypass tenant, environment, confirmation or required-service checks.

nImport derives this module's Init access selection from exact prerequisites of eligible access profiles.
Explicit receiver selections take precedence. Installation still checks the release, tenant, destination and actor.
[Receiver contribution defaults](llm/contracts/README.md#receiver-contribution-defaults).

See [Current edition moderation](llm/contracts/README.md#current-edition-moderation) for the owner checks on public content.

## Enterprise access

A signed administrator with `engagement.review.moderate` can pause or resume public and signed Reviews independently for their Enterprise. [Reviewed activation](llm/contracts/README.md#reviewed-activation) describes how the shared decision limits local access.
