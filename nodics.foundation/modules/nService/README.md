# nService

Selected provisioning prepares a newly created tenant on its first admitted
secured request, using the existing inventory and startup resource owners.
See [tenant startup completion](llm/contracts/README.md#tenant-startup-completion)
for concurrency, refusal, customization and evidence boundaries.

For an employee checking their own Enterprise, pass the authenticated request
to the [placement provider](llm/contracts/README.md#runtime-enterprise-placement).
Profile verifies the employee’s current membership and tenant. An independent
service lookup still needs the authority of the calling service.

nService owns shared service-layer communication, tenant startup, runtime registration and authentication helpers. Domain services retain their business authority.

Use existing module transport and runtime lifecycle owners. Preserve tenant isolation, secret redaction and mandatory startup completion; unsafe writes require explicit idempotency before retry.

Provisioning, selected notifications and private owner reads use [verified HTTPS](llm/contracts/module-topology-and-transport-contract.md#verified-module-transport)
through the configured or registered endpoint of the selected runtime. For an internal GET that needs filters,
pass the receiver's fixed path in `apiName` and construct `params` as `URLSearchParams`
from the fields admitted by that owning operation. The transport verifies the endpoint,
certificate policy and redirect refusal before encoding the filters. Its diagnostics
retain the query-free path.

Capability-declared exact HTTP 400/404 domain refusals remain diagnostic failures
without penalizing transport availability; the default declaration map is empty.
See [the circuit policy contract](llm/contracts/README.md#capability-owned-domain-refusals).

Detailed material is preserved in the adjacent [implementation and operations guide](llm/contracts/service-runtime-guide.md). This README is the discovery index, not a replacement authority or evidence that runtime qualification passed.

Read [owner guidance](AGENTS.md) before changing behavior. Customize through the established later-loaded configuration, services, providers, schemas and runtime layers described in the guide; do not copy framework owners or bypass their invariants. Verification commands and their limits are retained in the guide. This documentation-only reorganization runs no behavioral tests or operations.

## When To Use This Module

See [When To Use This Module](llm/contracts/service-runtime-guide.md#when-to-use-this-module).

## Service Model

See [Service Model](llm/contracts/service-runtime-guide.md#service-model).

## Capability

See [Capability](llm/contracts/service-runtime-guide.md#capability).

## Runtime Flow

See [Runtime Flow](llm/contracts/service-runtime-guide.md#runtime-flow).

## Configuration And Security

Standard service connections are enrolled by Profile Init using active owner operations and receiver permissions. See [Configuration And Security](llm/contracts/service-runtime-guide.md#configuration-and-security).

## Override Path

See [Override Path](llm/contracts/service-runtime-guide.md#override-path).

## Extension Contract

See [Extension Contract](llm/contracts/service-runtime-guide.md#extension-contract).

## Tests

See [Tests](llm/contracts/service-runtime-guide.md#tests).

## What To Avoid

See [What To Avoid](llm/contracts/service-runtime-guide.md#what-to-avoid).

## Integration And Contract Boundaries

See [Integration And Contract Boundaries](llm/contracts/service-runtime-guide.md#integration-and-contract-boundaries).

## Observability, Performance, And Resilience

See [Observability, Performance, And Resilience](llm/contracts/service-runtime-guide.md#observability-performance-and-resilience).

## Common Mistakes

See [Common Mistakes](llm/contracts/service-runtime-guide.md#common-mistakes).

## Continue

See [Continue](llm/contracts/service-runtime-guide.md#continue).

## Tenant startup completion

See [Tenant startup completion](llm/contracts/service-runtime-guide.md#tenant-startup-completion).
Peer startup uses the
[Profile-owned provisioning switch](llm/contracts/README.md#tenant-startup-completion).

Registration admission shares installed-source discovery within one bounded
operation, including a complete batch and atomic retries. Subsequent operations
read fresh metadata; signed scope and ownership checks still apply per lease.


nService derives a participating module's authority context from its installed
owner family and the runtime publication. It uses a shared family only when
exactly one matches. Schema overrides and intentional deployment selections or
exclusions keep their precedence. Profile independently checks signed scope. See [context ownership](llm/contracts/README.md#selected-authority-context-defaults).

## Tenant cleanup completion

`DefaultTenantHandlerService.removeTenants` awaits the existing Cron, database,
model and search owners for every selected module and tenant before removing its
active marker or returning success. Empty input resolves without work. Owner
failures propagate and retain the marker for inspection; prior cleanup effects
are not transactional or rolled back. Business entry remains governed by fresh
Enterprise status and session checks. Later service overrides may add awaited
cleanup but must preserve completion and active-scope validation.
`test/tenantStartupCompletionContract.test.js` composes the actual database
registry validator and covers deferred, failed, empty and multi-tenant cleanup.

BackOffice registration uses the Framework five-second transport deadline, matching ordinary module communication and remaining below the thirty-second lease. Large validated runtime batches may take longer than two seconds. A stored lease is not a client acknowledgement: readiness still requires a fresh successful response, and expired operational state continues to deny protected work.

Activation data uses capability-owned logical receiver defaults and the existing
canonical nConfig assignments. Keep explicit deployment overrides, source-local
defaults and required/USER/ACTIVATION policy separate. Unresolved cross-owner
placement stays unresolved and cannot become a BackOffice-local import. See
[Optional release projection](llm/contracts/README.md#optional-release-projection)
and test/activationDataRouting.test.js.

Enterprise activation rechecks placement before registration. A generic
retirement notice cannot release tenant resources. See the
[notification contract](llm/contracts/README.md#enterprise-change-notifications).

## Signed registration observations

After registration succeeds, the agent checks local configuration without delaying lease renewal. The next signed System lease can carry the checked time and two revision digests. Recent authenticated HTTPS module calls contribute bounded receiver outcomes without extra requests.

## Temporary diagnostic scope

Check trusted routing aliases against the authenticated Enterprise and tenant before changing a logger. Preserve the existing permission, audit and expiry checks. A trusted route carrying a different Enterprise fails before a level change. Ignore identity values in the request body.

- [Independent diagnostics review](llm/contracts/service-runtime-guide.md#independent-diagnostics-review). Require separate signed humans for sensitive or custom levels beyond routine diagnostics.
