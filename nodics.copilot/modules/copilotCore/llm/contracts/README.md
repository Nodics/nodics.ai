# copilotCore contracts

## Runtime Context Defaults

The active Core module derives `core.environment` through nConfig's trusted
`environmentCode` context binding. Customer project identity remains an explicit
customer choice; no reference application or environment name belongs here.
This metadata does not enable API/provider access or supply actor authority.
Missing context stays missing, runtime role names do not select defaults, and later customer
overrides use normal layering. See `test/copilotEnvironmentConfigurationOwnership.test.js`.

## Axis presentation ownership

Core's `data/backoffice/copilotPresentation.json` supplies the workspace and conversation-context
captions through the two existing effective property paths. A later layer may override one nested
label or explicitly replace an object. Missing optional live-read labels remain absent. An access
diagnostic still requires a valid employee, enterprise and independent permissions. Captions
never select an application, source, command, grant or tool. The system prompt, message bound and
workspace history bound stay with Core's runtime configuration.

## Conversational provider resolution

`DefaultCopilotOrchestrationService.providerConfiguration` binds the effective
provider configuration for conversation, intent planning, Workspace, probes,
and recurring-budget management. The active Copilot API can inherit provider
activation when the shared provider value is null or absent. Explicit disablement
and an inactive API keep conversational inference unavailable. The shared
provider still validates the selected adapter, credentials, limits and budget.

Implicit selection stays local when external transports are also enabled. An
explicitly selected external conversational adapter uses the existing provider
qualification checks. Conversation profiles exclude image detail and web search.
Other provider consumers keep their own policies and selection. Core does not
alter the shared adapter or profile configuration.

Deterministic module inventory routes apply to counts, lists and exports.
Explanations of module ownership/responsibility stay on governed knowledge
retrieval, even when the question contains "which" or "what". This routing
decision does not grant source access or let the model choose a live API.

Natural-language preparation is an opt-in interpreter, not a tool registry or
executor. Filter the catalogue before provider invocation, account through the
existing usage owner, validate returned literals against the human input and
the known preparer, and recheck permissions after inference. Unsupported or
invented material values require clarification. Every mutation still requires
complete review, confirmation and owner API authorization.
Resolve the output ceiling through the existing Provider configuration owner;
intent planning may narrow it to 2,048 tokens but must never exceed it.

Live-read conversation commands delegate to Knowledge's existing database and
incident services with the original employee and selected groups. They never
invoke a model or business mutation. Both messages in the exchange are excluded
from provider history; only explicitly eligible messages enter historical model
context. Legacy unmarked records fail closed. Recording/transcript access remains
independently governed. See Knowledge's live-evidence-conversation guide.

Product/PriceRow owner writes explicitly use `maxAttempts: 1`; transport retry
defaults must not replay an ambiguously acknowledged business mutation.

Generated documentation entry for copilotCore.

## Confirmed source record execution

Opt-in Product language extraction and typed `commerce.product.create` commands
reuse Request's `productCommandInput` and the existing Product/PriceRow plan.
They require explicit integer count, exact decimal string, required identifiers,
and boolean active choice. Omitted lifecycle is clarification, not activation.
The provider only proposes known inputs; it chooses no transport or permissions.
Before each native row, recheck current API admission, confirmation policy and
unchanged configured target. A completed draft write is not reference resolution
or publication. See [the product journey](../examples/natural-language-preparation.md#products-and-their-prices).

`DefaultCopilotOrchestrationService.createOwnedSchemaRecord` invokes the configured
owning module remotely with PUT on the lowercased schema resource (`/product`,
`/pricerow`) and the raw model body. It preserves connection name, tenant,
`targetAuthority` and the Idempotency-Key header. There is no Workbench mutation
fallback. Backend selective schema routes must exist first; rejection propagates
without an alternate write. The existing approved plan, fresh policy check,
confirmation, tenant binding and action audit remain unchanged.

The former `createOwnedWorkbenchRecord` extension point is replaced by
`createOwnedSchemaRecord`. Move overrides to that existing orchestration helper;
custom route paths can be handled there while retaining canonical API semantics.
Do not introduce a new frontend/backend operation registry. Existing target-module
and connection configuration remains the deployment boundary. Standard
Product and PriceRow authoring uses the Staged publication. When both the
authority and connection are omitted, Core asks nConfig for the common Staged
receiver and snapshots its connection alias and publication. Missing or split
Staged ownership leaves execution unavailable. Preserve explicit routing and
bind the exact resolved target in the approved plan. Publication remains a
separate domain operation. Idempotency forwarding is not durable replay
protection and ordered plan writes are not a transaction.
## Employee Project Scope

Core uses authenticated project scope when supplied. An existing explicit
deployment scope alias takes precedence over the default derived from nConfig's
`runtimeIdentity.projectCode`. Early or detached runtimes use the existing
project metadata getter. Customer source records can bind the canonical project
code through their existing ownership and access policy.

## Non-Authoritative Access Explanations

Core may compose bounded initial-prerequisite diagnostics from existing grants
and policy-filtered source metadata. It must not expose hidden sources, query
records, register tools, infer domain permission from Copilot permission, or
convert a diagnostic to an executable action. Missing grants precede configuration
or source detail. A satisfied initial check means `OWNER_CHECK_REQUIRED`, never
ready/authorized. Unimplemented adapters must be distinct from missing access.
