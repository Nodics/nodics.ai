# Store Agent Contract

Store placement reads require local Store ownership through DefaultModuleService
and explicit OPERATIONAL runtime publication. Display role code grants no authority.
Preserve private capture qualification and require an adopted receiver approval for
the exact caller and Store/Enterprise pair on the default path. Honor explicit denials.

Fixed HTTP controllers must support nRouter's callback dispatch as well as direct
Promise callers. A returned Promise alone does not complete the HTTP pipeline.
Exercise the actual `handleRequest` boundary for both success and owner failure;
direct service/controller tests cannot prove HTTP completion.

Store owns Online operational master records. Staged consumers must use the
fixed deployment-bound placement read, not duplicate Store releases or assume
local records. Preserve exact caller coordinates, Store/enterprise pairs,
private-capture checks and transient generated-read admission. No generic schema
permission or changed runtime identity follows from `commerce.store.read`.
See `llm/contracts/README.md#deployment-bound-placement-reads`; run its real
generated-pipeline tests before adopting any later-layer configuration.

- Merchant protected reads project Mongo's raw envelope before generated get adds
  its success code. Code omission is allowed only on the first exact private
  admission, prepared receiver and original query/options references. Preserve
  failed-code/error refusal, exact count/rows, fresh Profile scope and projection
  WeakMap evidence; the final generated response still requires a string `SUC_`
  code. Exercise the actual generated pipeline and adapter, not only coded hook
  fixtures. See `llm/contracts/README.md#narrow-merchant-outlet-reads`.

- Store, Sales Channel and Point of Service use generated managed concurrency.
  Do not calculate their next `revision` in domain services or data files. Keep
  the original read token on updates and use the persisted response afterwards.

- Follow `../../../../../AGENTS.md` and `../../../../../nodics.foundation/modules/nSetup/llm/ai-enablement-index.md`.
- Follow ancestor contracts and read local guidance.

Preserve Commerce ownership, tenant security, exact evidence, idempotency, audit,
and generation discipline. Store owns the implemented store, sales-channel, and
point-of-service schemas and services.

Keep general Point of Service location association optional: online service
points must work without Location. Enforce genuine physical-location requirements
in the owning operation or later-loaded project schema. Retain reference metadata;
never fabricate a location or weaken tenant/security validation to import data.

Sales Channels remain Store-owned operational data. Discovery reads declared
application sources from the selected deployment graph. A declaration is an
eligible candidate; only an active exact Store record selects a channel.
Checkout may use a server-verified ingress source or the Store's reviewed web
default. Keep management on the owner API, protect revisioned enablement,
and preserve retained Order attribution on edits and replays.

Store owns explicit store-reference validation through its existing context
service. Keep identity and operation context consistent; no policy-selected
fallback, fabricated record, second resolver authority or privileged read bypass.
Identifier validation and master Store/Channel validation have distinct contracts.

This capability declares an inert model-service inventory for [governed Local reset](../../../../../nodics.foundation/modules/nSystem/llm/contracts/local-reset.md).
A server must explicitly select it; contributions never enable reset or bypass tenant, environment, confirmation or required-service checks.

This module owns its bounded receiver section defaults at `data.dataReleases.contributionDefaults.store.accessDefinitions`.
nImport can discover this module’s access definitions when the receiver selects
an Init profile that includes access definitions from eligible peers. An explicit
receiver contribution takes precedence. Discovery leaves release installation,
EXPLICIT selection, tenant and destination checks with nImport. See
[receiver contribution defaults](llm/contracts/README.md#receiver-contribution-defaults).
