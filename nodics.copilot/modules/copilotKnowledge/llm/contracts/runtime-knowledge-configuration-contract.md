# Runtime Knowledge Configuration

Copilot is a framework capability, not an application or accelerator feature.
This contract governs **selection of knowledge**, not ownership of its content.
It supplements the source registry and secure ingestion contracts; none of their
classification, identity, publication or authorization requirements are relaxed.

## Owners

| Responsibility | Existing owner |
| --- | --- |
| Active module graph and effective properties | nConfig |
| Knowledge Base definition, selected source models and fields, approval and build | Copilot Knowledge |
| Source access, eligible fields and business data | Copilot Policy and the active domain owners |
| Guarded publication of derived Knowledge evidence | Knowledge publication through Discovery |
| Existing scheduled and recorded source refresh | Process and Cron |
| Legacy source property history during adoption | nDynamo and nSystem |
| Business content, schemas, customer facts and operations | Their domain owners |
| Settings and inventory presentation | Axis consuming permission-filtered owner APIs |

An approved Knowledge Base selects models and fields from active schema
descriptors. The domain retains access checks. Search independently owns
index definitions, queries and rollback. Building or restoring one cannot
select or replace the other. A chat provider choice grants no retrieval
permission. See [retrieval restrictions](secure-ingestion-and-retrieval-contract.md#configured-group-selection).

## Database-owned Knowledge Bases

- A fresh installation has zero bases. Axis uses secured Copilot Knowledge Base
  commands to save a draft and explicitly approve an exact persisted revision.
  An optional seed may supply a draft through the existing Core data lifecycle.
  A draft or deploy never starts a Knowledge build.
- The private generated record is scoped to project, environment, current
  Enterprise and its Profile-owned tenant. It contains the exact model and field
  selections, originating publication, approving actor, reviewed revision and
  the build outcome. An Enterprise can have multiple independent bases. Each
  base can select multiple models and the exact fields for each. Select all
  eligible fields saves the currently eligible names. Additional fields need
  a new reviewed selection. Sharing a default tenant does not widen Enterprise
  access.
- Use nConfig's projected runtime identity for project and environment, with
  the existing selected deployment getters when the projection is unavailable.
  Both paths preserve the existing stored partition and adoption receipt.
- Owner eligibility is an explicit field allowlist in that model's existing
  BackOffice schema metadata. This admits scalar fields whose rows can be reused
  by the same Enterprise and schema readers. Fields must still be visible to the
  original employee. Row-protected collections keep their live read contract.
  Foundation resolves the schema-driven field choices and Copilot asks the
  locally hosted service or a registered HTTPS owner. No project catalog
  enumerates models or hosts.
- A topology placement is a discovery hint. Offer a business area for selection
  only after its live owner has returned fields for this employee and exact
  publication. Keep source checks bounded and separate from listing definitions.
  Incomplete or failed checks remain distinguishable from a successful empty
  result. Do not share checked results across authenticated workspaces.
- Read a confirmed generated page and verify the inserted base in its exact
  partition. A match without a confirmed change cannot start a build or mark
  it complete, even when an attempted write is visible on readback. Compare
  the exact reviewed fields again before dispatch and guarded publication.
  A concurrent serving toggle may advance the base without changing approval.
- Approval claims one revision before building through the existing Knowledge
  ingestion and guarded publication services. The approved model and field
  changes become effective before retrieval. A replacement generation uses
  stable source identity and a new digest. A removed source publishes an empty
  generation. A retired base is excluded from retrieval. Unconfirmed builds
  remain visible and require inspection before any further write.
- After first approval, Axis can activate or deactivate each base through the
  secured owner command. Store the serving decision, administrator and
  timestamp on that base. Deactivation removes its evidence from retrieval.
  An in-progress approved build can finish while deactivated. Reactivation
  reuses the current approved generation after its ordinary owner and access
  checks. A newly approved definition preserves a prior deactivation.
- Model sources use the approved database record for build and retrieval.
  Infrastructure settings remain with their Framework owners. Existing property
  launch settings apply only to legacy source policy during adoption.

## Axis business journey

Axis presents Knowledge bases in the authenticated AI & Copilot sidebar group.
The administrator names the base, selects business information and reviews the
exact selection before approving. The owner supplies model and field labels.
Setup, draft recovery, preparation outcome and pause or restore stay in that
workspace. An available base can offer Try asking Copilot when the current
employee has an authorised conversation entry. The separate Knowledge sources
view under the same group contains earlier source adoption and maintenance
using their existing permissions.

Business area selection follows the current owner topology. A co-hosted schema
can use its service. A remote schema needs an already callable owner and its
registered HTTPS API. Collection Point Type admits three reusable reference
fields through the Waste Collection owner. Data selection and approval remain
with the Knowledge Base record.

## Configuration Boundary

Framework defaults have an empty source registry. Framework and project root
coordinates use nConfig's trusted path bindings. Coordinates only identify where
eligible content can be resolved; they never authorize ingestion or retrieval.
External transport coordinates remain deployment-owned.

Authored module, accelerator, project and environment properties must not contain
source selections in `sourceRegistry.definitions`, group definitions/assignments,
or external-log source selections. Empty framework defaults and generic source
templates are allowed. Legacy records use the existing effective paths through
nDynamo until adopted. The persisted Knowledge owner record then supplies that
scope to existing consumers.
Tests may declare isolated fixtures, but fixtures are not deployment configuration.

Deployment owns capability composition, trusted transport, provider credentials,
limits and durable-store qualification. Existing legacy installations retain
their ingestion and startup choices during the transition. For that source path
the Knowledge owner derives retrieval from current effective
`copilot.knowledge.ingestion.enabled` when `copilot.knowledge.retrieval.enabled`
is omitted. An explicit `false` supports indexing-only deployments. An explicit
`true` supports retrieval of an existing qualified index while ingestion is off.
Startup still requires both ingestion and the separate `ingestOnStart` opt-in.
The same retrieval decision applies to invocation, readiness and access
diagnostics. All source and caller authorization still applies.
Domain applications may select an AI usage profile and contribute content or
permissioned operations. They must not replace the framework knowledge registry
or implement knowledge lifecycle logic. Shared Copilot guidance must not contain
one accelerator's field names, lifecycle stages or customer instructions.

## Legacy repository source registration

The existing runtime registration form applies before reviewed adoption of that
runtime's legacy source records.

1. Resolve the authenticated employee and current tenant, enterprise, environment
   and project. Check configuration management, elevated administration and source
   permissions before returning registration controls.
2. Read `NODICS.getIndexedModules()` from the **current running backend**. Installed
   packages, repository directories and dependency declarations are not activation.
   Module-relative roots must remain inside trusted repository coordinates after
   real-path resolution. Do not return absolute filesystem paths to Axis.
3. Present eligible partitions. Discovery must neither register a source nor read
   its files, grant access, ingest content, or invoke an LLM.
4. The administrator selects partitions, content type, reviewed revision, included
   paths and excluded paths. The existing Axis form supports source code and
   internal documentation. New sources are restricted, employee-scoped, explicitly
   permissioned, secret-scanned and **disabled**. A proposal supports at most 100
   partitions; the registry supports at most 1000 sources.
5. Preview and submit through Copilot administration. nDynamo owns approval,
   activation and persistence; a submitted or approved request is not activation.
   Recheck module availability, policy, preview digest and property revision.
6. Enable selected sources through a separate reviewed change, then assign group
   ceilings and active groups. Preview ingestion before explicitly refreshing it.
   Runtime startup ingestion, when opted in, reads the same governed registry.

The current form discovers the current backend only. Do not claim remote-runtime
or frontend module discovery from that list. Remote source access must use its
existing registered owner/transport and explicit governance, never a second scan
of arbitrary checkouts. Customer/public/database/log registrations retain their
existing source/provider contracts; the restricted repository form must not be
used to downgrade code into customer-visible guidance.

## Isolation And Recovery

- Selecting a parent partition does not select child `modules`, `envs` or `nodes`.
  Select eligible children individually. Disabled or unloaded children are not
  made readable by a wildcard on their parent.
- Permission, channel, tenant, enterprise, project, group and collection/field
  restrictions are intersections. Module activation and customer authentication
  are not grants. DATABASE sources continue through live owner reads under the
  caller's authority; external logs remain bounded owner queries.
- Missing/unloaded module bindings fail closed. A load-order change invalidates
  the policy fingerprint and requires a fresh ingestion review. Do not silently
  revert to a repository-wide source or reuse stale chunks.
- Approval, durable activation, propagation, index publication and customer
  usability are separate evidence states. A lost response requires inspection of
  the original request before another write.
- nDynamo must be present on every Knowledge runtime. Durable persistence remains
  a deployment opt-in; unavailable persistence blocks administration rather than
  silently falling back to source configuration or volatile storage.

## Existing Installation Migration

On each owning runtime and tenant, open Knowledge Studio and review existing
sources with both configuration administration and Knowledge source-management
permissions. Review takes a fresh governed property snapshot and returns only
its exact count and digest. Confirm the current digest. The Knowledge owner
inserts an exact-once scope record and re-reads its acknowledged contents.
Existing IDs, versions, classifications, group restrictions, permissions and
scopes stay in that record. The legacy property editor refuses source selection
changes after adoption. A fresh empty scope creates no migration record.
Exact migration and revision reads use the generated bounded first-page
durable read with only page number and size. List and evidence inventory
use separate uncached pages sorted by code. An unconfirmed exact read
continues to fail closed during startup and runtime migration.

For a runtime that hosts Knowledge without the Copilot API, send GET and POST
to the Knowledge owner's `/knowledge/bases/migration` route. Send the current
digest as `{ confirmed: true, digest }` on POST. Both commands require a
privately admitted request, an employee access token for the current tenant,
Knowledge read and source-management grants, configuration administration,
and enabled durable property persistence. The route reuses the same review
and adoption service and returns only the migration state, source count and
digest. Adoption preserves the original source policy. Process refresh
requires its own current source admission and exact callback assignment.

Verify persisted source-policy parity, visibility and restart on every selected
deployment before removing its legacy properties or launch inputs. Preserve
legacy technical limits, original authorizations and the independent index
retirement contract. Review pending property approvals before live adoption.

## Required Verification

Prove empty installation defaults, discovery without side effects, selection
after module activation without code changes, disabled/inactive rejection, child
partition isolation, allowed/denied registration, stale review rejection,
permission/group/tenant/channel isolation, explicit refresh and durable restart.
nTooling statically rejects authored source selections, including role profiles
and replacement/environment bindings, without executing customer properties.
Source/unit evidence must not be reported as browser or live migration acceptance.

## Review the previous selection

On a changed approval the private base retains one previous ready definition with its approval revision and a digest covering the deployment, enterprise, base code, revision and selection. Identical rebuilds preserve that predecessor. Existing records without a predecessor acquire one only on a later changed approval. No content, credentials, index snapshots or prior permissions are copied.

The existing draft command accepts the current code and revision with `restoreApprovedRevision` instead of a draft. Only a manager with current model access may restore, and only on a ready base with no pending changes. A paused base remains paused. Check the saved draft before approving it. Approval revalidates fields and builds a fresh generation from current owner records. An inconclusive build follows existing recovery rules. Restoration cannot revive retired content or switch a Search index.

## Source refresh authority

Request Workflow start only for an active API with enabled refresh, selected
assignments and a reachable manual or event trigger. The independent owner
callback requires a fresh assignment, a single-use claim and current source
visibility. Pass the digest-bound decision privately to ingestion, rechecking
the source, Enterprise, assignment and version before writing. A copied input
or a general service identity cannot acquire source management rights.
