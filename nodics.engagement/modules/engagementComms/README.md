# engagementComms

Customer engagement communication intent and outcome bridge capability.

Use this README to understand what this module is for, which capability or composition boundary it owns, how it fits its parent hierarchy, and where developers or AI tools should continue reading.

Follow the repository and ancestor instructions, then read the [module instructions](AGENTS.md), [contracts](llm/contracts/README.md) and [examples](llm/examples/README.md). The Framework repository’s root instructions identify the governing nSetup contracts.

## Capability status

This package is the active one-way adapter from Engagement intents to the separately owned `nodics.communication` contract. It builds declared, bounded context and returns content-free delivery correlation. The deployment graph selects the receiver. The communication request port owns delivery there, and an unavailable port yields a deferred outcome.

## Ownership

It owns Engagement communication scenarios, declared variables, safe context builders, provider-neutral intent translation, idempotency mapping, and content-free outcome correlation.

It must not own templates, provider accounts, credentials, transport, retry/fallback, generic preferences, OTP mechanics, inbox persistence, or another domain's state.

## Dependencies and extension

This capability consumes the validated `nodics.communication` contract. If Communication is unavailable, the business record remains accepted and delivery is deferred or failed with correlation evidence. Customer and project customization belongs in later-loaded modules and layered configuration; archived CRES or gNotify files are reference evidence only.

The bridge takes its policy explicitly in `DefaultEngagementCommunicationService.request(context, port, policy)`. A caller that selects the module defaults passes its effective `engagementComms` policy for the current tenant. That policy maps the scenario to a template code and restricts accepted purposes. The Communication owner still controls dispatch. Omitting the policy or passing a disabled policy returns `DEFERRED` with reason `BRIDGE_DISABLED`.

## Verification

Verification covers one-way dependency, declared context, stable idempotency, content-free outcomes, provider failure isolation, Communication-before-Engagement runtime order, and no domain-state mutation.
