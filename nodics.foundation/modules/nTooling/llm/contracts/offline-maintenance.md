# Offline maintenance

Use only for a separately authorized maintenance operation. Return to the
[project command](tooling-governance-contracts.md#installed-project-command) for ordinary work.

## Maintenance Outage Evidence

A physical disposable-deployment reset is distinct from nSystem's running
record-reset API. Read its [reset scope and residual-state contract](../../../nSystem/llm/contracts/local-reset.md#record-reset-is-not-a-deployment-reset)
before planning effects. Mongo-only deletion cannot prove fresh deployment state
when associated versioned auth state survives. This outage helper and
`project:post-reset-readiness` neither purge that state nor authorize a purge.
The existing maintenance command below composes explicit provider-owned
operations. Never add a parallel customer runner or automatically erase security
caches on start. Physical destruction remains a separately approved operator task.

### Exact Local Reset Maintenance Preflight

The configuration projection is asynchronous and already loads effective
maintenance services. Await it before inspecting Local admission or invoking an
owner, and do not reload its services. The maintenance context must retain its
registries through projection and inspection settlement, restoring them on both
success and rejection. Loader completion never grants destructive admission.

#### Optional Physical Search Scope

The same command accepts `--search-indexes=ExactPhysicalA,ExactPhysicalB` alongside
the complete database/auth selection. Omission preserves the original search
exclusion. Selection must exactly match authored enabled bindings across selected
runtimes, including schema search and later physical-name overrides. Require
lower-case environment-prefixed names, unambiguous logical/provider bindings,
default-tenant selection and process-local search caches. Registered-tenant search,
retirement, external search caches and dynamically persisted-only index selection
remain unqualified. Never expand a destructive scope by cluster prefix matches.
Dry-run reads configuration only and opens no search client.
Definitions merge using `typeName || fileKey`, matching runtime logical precedence;
an alias contribution must replace rather than retain an obsolete physical target.
Cache admission resolves each original physical name through the existing
`getSearchCacheChannel` mapping and validates the resulting channel and engine,
not merely the literal `search` channel.
The admitted backing engine uses `DefaultLocalCacheEngineService` and
`DefaultLocalCacheService`, with explicit non-distributed metadata; relabelling
an external adapter `local` grants no admission. Other cache adapters need
separate qualification rather than a renamed configuration entry.

nSearch resolves bindings through existing layered file/schema loaders without
initialization or persisted-index reads. Configured connection handlers expose
`openLocalResetMaintenance`; Elastic alone constructs its client, inspects exact
UUIDs and one-node topology, and performs bounded zero-retry exact-name deletion.
No tooling driver calls, wildcard deletion, retirement-policy reuse, API-key
change or cluster-setting mutation is admitted. Native host observation must
corroborate the provider-reported same-user Java PID on both loopback HTTP and
transport ports and exclude other connected clients, alongside Mongo/Redis and
the canonical runtime outage. This remains `continuousFence: false` under an
operator-controlled outage, not distributed isolation or a future-client lock.

Search inspections complete before any mutation. Each physical drop follows
database drops and precedes auth cleanup. Outage and source bindings are checked
before each effect; the held owner revalidates original cluster/node/PID/UUID.
Native acknowledgement plus exact typed absence is required. Originally absent
indexes count separately from deletions. Timeout, reappearance, changed UUID or
ambiguous absence is incomplete and never retried. Preserve attempted index,
confirmed earlier effects, failed stage and `restartAllowed: false`; close all
held targets even on failure. Stopped process-local caches and engine bookkeeping
are absent; persistent cache layouts require a qualified owner and are refused.

Final verification covers selected authored indexes only, databases/auth and
unchanged outage, not historical/unrelated/dynamic indexes, Media, application
readiness or business acceptance. Normal startup/reimport/publication remains a
separate operator-controlled recovery stage. An evaluator uses dry-run to inspect
names; an operator executes only with disposable-deployment and writer exclusion
approval. A partner customizes physical names in deployment `src/search/indexes.js`,
not framework source. Maintainers test success, absent originals, changed UUID,
provider drift, partial failure and cleanup. AI tools never turn refusal into an
override, raw provider call or automatic restart. Isolated tests are not live
qualification.

When registered codes are unknown, the same command supports the explicitly
read-only `--discover-registered-tenants` mode with only `--environment` and
`--project-code` identity selections. It verifies the selected deployment and
maintenance outage, then delegates a bounded code-only registry read to the
effective Mongo maintenance owner. It never creates credentials or initializes
schemas. Reset selections, execution flags and injected adapters are forbidden
in discovery mode. Its zero-effect receipt is not reset admission or proof that
orphan databases do not exist. Use discovered codes as explicit selections in a
subsequent ordinary dry-run; protected provenance, fresh pin validation and all
operational exclusion checks still apply before execution.

An optional `--registered-tenants=ExactTenantCode,...` extends this same owner,
not a separate cleanup facility. It reads exact active Tenant and Enterprise
provenance from the selected PLATFORM runtime's protected native Profile store.
It uses existing `Tenant.properties.database.tenantNamespaceBindings`; no database
name is reconstructed, and neither a prefix nor a CLI marker proves ownership.
Every retained deployment/server pin must match a fresh candidate from that
runtime's effective database owner, including every module/master/test destination,
base identity and provider-owned credential-free endpoint fingerprint. A configured
runtime without a retained scope contributes no registered destinations: partial
preparation never permits reconstruction of an unretained name. Every retained
scope and channel must be accounted for by a validated selected runtime before
selection admission. Missing or malformed retained provenance, foreign, extra,
changed or unsupported bindings refuse before effects.

#### Retiring a duplicate content binding

Only for an authorized offline reset, use read-only
`--discover-registered-tenant-targets=<exact-codes>` with
`--retire-stale-registered-bindings` to inspect the retained selection. Use the
same retirement option for the exact dry-run and execution. A source-only
content pack can cease to be a database member of its physical parent group.
When its old master differs from the current fallback, the loaded pack must
extend exactly that active group, with group inheritance still enabled and no
current database binding of its own. Its entire retained binding must equal
both the group's retained and fresh bindings in the same tenant and server.
Keep the child's identity and every original channel in the provider proof.
This permits no extra physical destination. Refuse missing membership evidence,
changed endpoints, different target names or an independent current binding.
Normal startup and tenant assignment remain unchanged.

Projection honors the explicit calling environment plus declared runtime launch
environment, with existing private credential bindings as defaults. It never
calls credential creation/repair and never infers onboarding selection from the
credential file. Re-run with the same explicit deployment selection that authored
the pins; a selection change is not permission to relocate or erase a tenant.
The tooling project selector and canonical runtime namespace project identity
are distinct contracts. The latter comes from the resolved nConfig runtime's
`NODICS.getEnvironmentName()`, never from a retained pin or guessed prefix. All
participants must agree on that canonical identity, selected environment and
server; both identities remain checked rather than silently substituting one.

The exact `--databases` list must include all configured default master databases
and all selected registered destinations, deduplicated only at identical physical
endpoints/configurations. Default shared test databases are not included merely
because a tenant has a derived test channel. Original prefix/name restrictions
remain unchanged without genuine private provider evidence. Derived exceptions
are frozen, invocation-bound, await-scoped and one-use; copied observations,
serialized proof, arbitrary extra targets and callbacks used after completion
do not admit destruction. Held clients still close after authority expires.

Protected snapshots remain private. Public dry-run evidence is still names/counts
only, with null provider counts and zero effects, not an installed reset receipt.
Fresh source/provenance equality and outage are rechecked before the first effect;
all targets remain held until verification and cleanup. The registry itself may
be one of the reset targets, so subsequent checks use that frozen private proof,
not a registry recreated after destruction. Independent exclusivity remains a
separate prerequisite: this extension does not qualify it or enable execution.

`project:local-reset-maintenance` is the canonical nTooling command entry for
this scope. It defaults to dry-run and
requires explicit `--environment=...`, `--project-code=...`,
`--databases=ExactDatabaseA,ExactDatabaseB` and `--auth-namespace=auth_ExactPrefix_`.
Unknown, repeated, missing and wildcard options refuse. The selected project is
the existing nConfig project code, not an arbitrary display name. `--home` selects
the checkout. The public CLI reserves `--project` as an alias for `--home`;
maintenance identity must therefore use `--project-code`. Direct service callers
retain the legacy `--project` spelling, but supplying both identity options refuses.
No URI,
password, token, approval callback or provider adapter may be supplied by CLI.

The entry reads every selected backend's real nConfig projection and uses
existing database/cache configuration consumers without initializing providers.
It requires LOCAL class, native loopback Mongo/Redis, a Redis auth channel
with fallback disabled and no Sentinel, one exact Redis endpoint/database/namespace,
and a complete exact database selection. Database names and the auth namespace
must carry the selected environment prefix; this is a conservative native naming
restriction, not proof of exclusivity. Other provider layouts remain unqualified.
The topology owner's port/process inspection must pass, even for dry-run.

Evidence contains only selected project/environment/database/namespace names,
counts and fixed dispositions. Dry-run provider counts are `null` because no
provider inspection occurred; zero effects are not claims of empty providers.
Errors never emit raw provider/configuration messages. Discovery failure leaves
no partial effects, and exported consumers restore configuration globals.

Requesting execution requires all three bare flags: `--execute --exclusive-deployment
--writers-excluded`. The last two are explicit operator attestations that exact
database/auth targets belong exclusively to this disposable deployment and that
all other clients, schedulers and writers are excluded until verification ends.
They are not independent proof. Dry-run evidence records `OPERATOR_ATTESTED`
and `independentExclusivityProof: false`. Execution requires the real
`verifyLocalWriterExclusion` owner, using a private source-resolved selection,
canonical topology outage inspection, fresh native Mongo hello, actual bounded
`lsof` inventory and same-user `ps` executable ownership. Every configured
provider must have a loopback listener owned by `mongod` or `redis-server`;
established connections require reciprocal observations belonging only to those
providers or this maintenance process. Missing visibility, other clients,
unreviewed socket states, wildcard listeners and changed owners refuse. Injected
execution adapters and caller-created selections cannot issue the private receipt.
The closed hello probe may leave a TCP TIME_WAIT socket: only this maintenance
process's loopback endpoint pair involving an admitted provider port is accepted.
Foreign/provider-owned TIME_WAIT, FIN_WAIT, CLOSE_WAIT and unknown states still
refuse; no sleep or retry masks observation failures. Native process inspection
uses macOS `ucomm`, not Redis's rewritten `comm` process title; UID, executable
name, listeners and connected-client checks remain mandatory.

The execution receipt's `independentExclusivityProof: true` means independently
observed host-level exclusion under the operator-controlled outage, not a lock:
`continuousFence: false` is explicit. A future arbitrary client cannot be fenced
by this observation. The operator must exclude new writers until completion;
ownership and outage are reinspected before each effect and final verification.
This bounded single-host capability is not distributed isolation or production
qualification. No CLI flag supplies the receipt. `--execute=false`, missing
attestations and unknown options refuse.

The admitted execution path loads
effective layered owner services through nConfig's existing
maintenance loader, without runtime hooks/listeners/import/index initialization.
Configured connection/cache handlers must expose `openLocalResetMaintenance`;
unsupported overrides refuse before effects. nDatabase owns physical drop and
bounded empty-collection verification; nCache owns bounded inventory and exact
reviewed-key deletion. nTooling imports no Mongo/Redis driver and executes no
raw drop/SCAN/DEL. Ordinary nSystem record reset remains unchanged.

The retained transaction design's operation order is complete scope validation/outage, opening held owner targets,
all collection/auth inventories, fresh configuration and outage revalidation,
each acknowledged Mongo drop plus empty readback, auth cleanup last, all final
empty readbacks/outage verification, and owned connection close. Outage is
rechecked before every mutation. No distributed transaction/lease is claimed.

The Mongo owner bounds each database inventory at 1,000 collections. Redis
inventory uses the effective `cache.default.engines.redis.authNamespaceCleanup`
settings from [redisCache](../../../nCache/redisCache/llm/contracts/local-reset-maintenance.md).
Its default inventory allows 50,000 unique keys. The provider bounds key
material, scan pages and command time independently. Each deletion accepts at
most 100 exact reviewed keys. Key drift or provider identity or configuration
drift refuses cleanup. Prefix deletion and global flush are forbidden.
Native standalone Mongo and loopback replica-set Mongo are admitted by the
provider's fresh hello checks. URI query intent is limited to one bounded
`replicaSet`; implicit replica-set discovery is accepted only with the same
validated member/primary identity. Operational host-exclusion proof is restricted
to one-member local sets. Remote members, sharding, Sentinel, proxy/ambiguous
endpoints and shared/system scopes remain unsupported.

Partial/uncertain failure emits successful-effect counts, attempted database and
failed stage where applicable; it never fabricates zero effects or emptiness.
Acknowledged partial Redis removals are preserved in counts. Missing or uncertain
acknowledgement is not completion. All owned closes are attempted; close failure
blocks completion too. `restartAllowed: false` accompanies failure. A partial
operation requires operator reconciliation and a new reviewed scope; no blind
retry, rollback, automatic restart or acceptance import is implemented.

For independently observed admitted execution, COMPLETED means only the selected
database/auth scope was emptied and verified,
not that shared search/Media are fresh, installed application qualification passed
or runtime restart is authorized. Source/isolated tests keep `qualified: false`.
The registered nTooling/Mongo/Redis contract fixtures use injected providers and
actual configuration consumers only; they do not reset or qualify a deployment.
The current nTooling fixture proves forged or injected execution refusal with
zero provider opens and exercises the bounded observation predicates. Seven
transaction regressions consume the exported post-admission orchestration helper
with in-memory held-owner callbacks. The helper issues no admission or private
proof; production constructs its callbacks from real owners after admission and
still rejects injected execution adapters. These tests establish ordering,
refusal, partial-effect accounting and cleanup, not installed exclusivity or
complete qualification evidence. Maintenance projection restores caller runtime
registries and environment on both success and failure so later strict deployment
comparisons cannot inherit a previously selected module graph. Run this isolated fixture
with `node --test nodics.foundation/modules/nTooling/test/projectLocalResetMaintenanceContract.test.mjs`
from the framework root to inspect current passed/skipped counts.

`defaultProjectTopologyService.mjs.verifyMaintenanceOutage(options)` verifies the
selected backend topology without sending signals, starting runtimes or opening
a database. It requires nonempty runtime selections with integer ports, probes
every selected port and reads `ps -axo pid=,command=`. Listening ports, recognized
Nodics/nodemon/topology start or `--server` processes, missing inventory and probe
or inventory errors reject. The current maintenance process is excluded from its
own process scan. Successful evidence contains `verifiedAt`, `runtimeCodes`,
`ports` and `processInventoryChecked`; it is a point-in-time observation only.

Operators must first stop owned processes through the existing topology lifecycle
and stop separately launched writers through their owners. No listener is not
proof of no writer: the process matcher cannot discover every custom script,
remote client, scheduler or database connection. Maintain explicit operational
exclusion and recheck before effects and final verification. Do not use a passing
helper result as a distributed lease, process-termination proof or restart grant.
Tests may inject `runtimes`, `probePort` and `readProcesses`; production callers
must retain the complete real topology and trustworthy inspection functions.

The database-owned command performs stopped-PID checks for recovery; the nImport
journal validates previous PID/hostname evidence and fences attempts. nTooling
does not duplicate those authorities. Follow the
[migration operator contract](../../../nDatabase/database/llm/contracts/installed-version-migration.md)
for source/index sequencing and recovery limited to RUNNING attempts.
`test/projectTopologyLifecycleContract.test.mjs` covers outage success, missing
topology, listening ports, active processes and unavailable inventory. It does
not prove an actual maintenance outage or authorize a migration.
