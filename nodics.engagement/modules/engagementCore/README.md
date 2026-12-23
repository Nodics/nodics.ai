# engagementCore

Shared customer engagement contracts and governance foundation.

Use this README to understand what this module is for, which capability or composition boundary it owns, how it fits its parent hierarchy, and where developers or AI tools should continue reading.

Follow the repository and ancestor instructions, then read the [module instructions](AGENTS.md), [contracts](llm/contracts/README.md) and [examples](llm/examples/README.md). The Framework repository’s root instructions identify the governing nSetup contracts.

## Capability status

This package implements provider-neutral intake, lifecycle, consent, triage, protection, audit-event descriptors, form definitions, and integration references. Its internal schemas are deliberately router-, cache-, event-, and search-disabled; exposure belongs to `engagementApi` and derived projections belong to their owning capabilities.

## Ownership

It owns shared intake envelopes, lifecycle vocabulary, consent, assignment, classification, audit evidence, protection, form-definition contracts, and integration references.

Batch, export, repair and privacy receipts use the operator’s authenticated tenant and schema groups. The receipt writer checks the tenant on the evidence and passes the original actor to the generated model service. Export rows stay in the authorized response and are excluded from the stored evidence. Retries look up the batch receipt under that same tenant and idempotency key.

It must not own review, feedback, testimonial, contact, provider-delivery, workflow-runtime, media-binary, or generic publication behavior.

## Intake and operator policy

Intake uses the registered Engagement channel vocabulary. An optional `validation.allowedChannels` selection overrides the default intake selection. Intake receives its repository and adapters from the calling capability. Protection always removes secret-like fields from evidence and can redact extra keys selected by the deployment.

Queue listing, previews and execution use the authenticated tenant and schema groups. The queue takes its page ceiling from the shared Engagement resilience policy. Setting `unifiedOperations.enabled` to false stops new queue operations. Batch previews read every selected queue code in the operator’s tenant, in bounded pages. Incomplete selections stop before any command is dispatched. Batch execution requires a reviewed preview, reason, signed operator identity and replay key. The owner checks the tenant on every returned queue row. Export count, masking and checksum use the same authorized queue read. Replay requires one matching tenant-and-key record or a confirmed empty owner read. Failed or ambiguous reads stop before dispatch. A fresh batch begins with its first selected command. Replaying a recorded batch returns its stored outcome; a caller-supplied cursor cannot authorize skipping work. Batch, export, repair and privacy evidence requires an acknowledged, identity-matching owner result. Operators inspect historical evidence through the owning records.

## Dependencies and extension

This capability depends on Nodics Foundation contracts; it integrates with Process, Profile, Publish, WCMS/Media, Search, Cache, and Cron only through their owned boundaries. Customer and project customization belongs in later-loaded modules and layered configuration; archived CRES or gNotify files are reference evidence only.

## Verification

Run the module boundary and behavior tests, generated-artifact checks, structure audit, LLM validation, and repository basic suite. Release qualification requires all applicable checks to pass.

This capability declares an inert model-service inventory for [governed Local reset](../../../nodics.foundation/modules/nSystem/llm/contracts/local-reset.md).
A server must explicitly select it; contributions never enable reset or bypass tenant, environment, confirmation or required-service checks.

nImport derives this owner's Profile access sections from the required functional-group activation packages and their verified same-owner prerequisites.
Explicit receiver selections and exclusions take precedence. Keep normal release admission, destination and operator checks. See
[receiver contribution defaults](llm/contracts/README.md#receiver-contribution-defaults).

## Audience access

[Enterprise participation](llm/contracts/README.md#enterprise-participation-in-reviews-and-feedback) lets a permitted administrator pause an audience for one Enterprise. Reviews and Feedback each own their business records. The shared receiver remains the upper limit.
