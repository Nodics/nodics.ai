# customerFeedback

Customer feedback, complaint, survey, resolution, and insight capability.

Use this README to understand what this module is for, which capability or composition boundary it owns, how it fits its parent hierarchy, and where developers or AI tools should continue reading.

Follow the repository and ancestor instructions, then read the [module instructions](AGENTS.md), [contracts](llm/contracts/README.md) and [examples](llm/examples/README.md). The Framework repository’s root instructions identify the governing nSetup contracts.

## Capability status

The feedback foundation is implemented with suggestions, complaints, experience feedback, survey responses, anonymous or identified intake, classification, assignment fields, optimistic lifecycle transitions, closed-loop follow-up, resolution versions, downstream owner handoffs, source-traceable insights with correction and deletion propagation, and transparent NPS, CSAT, CES, trend, and operational metric calculations.

## Ownership

It owns suggestions, complaints, experience feedback, survey responses, classification, follow-up, resolution, and derived insight records.

It must not own review ratings, testimonial editorial records, contact correspondence, universal forms-platform behavior, or communication delivery.

## Dependencies and extension

This capability depends on engagementCore and the provider-neutral engagementComms bridge; operational APIs remain engagementApi-owned. Customer and project customization belongs in later-loaded modules and layered configuration; archived CRES or gNotify files are reference evidence only.

## Verification

Verification covers metadata, folder ownership, deterministic index order,
documentation discovery, active behavior contracts, API security, lifecycle
transitions, insight correction/deletion propagation, and configuration
override boundaries.

This capability declares an inert model-service inventory for [governed Local reset](../../../nodics.foundation/modules/nSystem/llm/contracts/local-reset.md).
A server must explicitly select it; contributions never enable reset or bypass tenant, environment, confirmation or required-service checks.

nImport derives this module's Init access selection from exact prerequisites of eligible access profiles.
Explicit receiver selections take precedence. Installation still checks the release, tenant, destination and actor.
[Receiver contribution defaults](llm/contracts/README.md#receiver-contribution-defaults).

### Submission privacy and insights

Feedback records the effective retention policy at submission. Later selections
apply to new records; historical records may have no recorded policy code. An
anonymous submission retains no customer owner. Status changes compare the exact
prior item revision in storage under the caller's tenant. The advisory insight
operation requires all named source records and checks current source eligibility
again before returning a generated value. A later layer can deny fresh insight
generation through `customerFeedback.insight.enabled: false`. Deterministic and
manual work remain available without an AI adapter.

A purpose-bound source anonymization honors legal hold and retires the derived
insights that reference the source in the same tenant. The update must confirm every
matched insight was retired, including a confirmed count of zero on replay. Retrying completes an
interrupted retirement without advancing the already anonymized source again.
The record retains the source links, original decision evidence and deletion time.

- [Complaint ownership](llm/contracts/README.md#complaint-ownership). Assign the current signed human only.

## Enterprise access

A signed administrator with `engagement.feedback.act` can pause or resume public and signed Feedback independently for their Enterprise. [Reviewed activation](llm/contracts/README.md#reviewed-activation) describes how the shared decision limits local access.
