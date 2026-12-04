# copilotKnowledge contracts

[Runtime knowledge configuration](runtime-knowledge-configuration-contract.md)
defines the permanent source-selection boundary, runtime discovery, durable
administration and migration requirements. No per-accelerator source catalogs.

[Recorded manual refresh](../examples/recorded-manual-refresh.md) preserves
employee review, stable Process identity, default-disabled admission and exact
read-only original-attempt inspection. No parallel jobs or synchronous fallback.

Reviewed cleanup is source orchestration over Discovery, not another index owner.
Require independent cleanup/management grants, fresh scope/routing, revision-bound
review, exact authorization/completion receipts and published-origin eligibility.
Private receipt CRUD stays disabled. Read [reviewed cleanup](../examples/reviewed-cleanup.md).

Legacy retirement and permanent erasure are separate commands. Erasure requires
its own default-disabled admission and grant, acknowledged original retirement,
fresh source/replacement authority and nSearch-qualified historical writer
decommissioning. Discovery owns the one-shot claim on the original private
receipt; uncertain outcomes remain inspection-only. Never infer completed erasure
from absence alone or send physical index/key identities to Axis. See the
[operator guide](../../data/docs-v001/records/documentation/copilotKnowledgeDocumentationRelease004ComponentData.js#permanently-remove-a-retired-index).

Migration permission definitions live in Knowledge's identity data pack; Profile
owns their persisted catalogue and asynchronously validates fresh active records.
Definitions do not assign groups or enable either command. Disposable acceptance
assignments use Profile's generated owners and create-or-preserve operations,
never configuration permission lists or startup regrant of retained authority.

- `secure-source-registry-contract.md` defines mandatory registration,
  classification, scope, immutability, and pre-retrieval behavior.
- `secure-ingestion-and-retrieval-contract.md` defines source-provider,
  containment, secret inspection, chunk projection, pre-query filtering,
  post-query reauthorization, evidence, and runtime activation rules.

Generated context is descriptive only and must not weaken these contracts.

Scheduled source refresh follows [Process-backed refresh](../examples/process-backed-refresh.md).
Only a verified Workflow runtime can claim the exact opaque action. Service source
permissions, explicit SYSTEM admission, enterprise group ceilings, configured
definition version and source fingerprint remain independent gates. Process owns
durable instance/action history; process-local Studio status is not that history.

## Runtime Readiness

Copilot Knowledge owns assistant knowledge readiness for source registration,
ingestion/indexing state, retrieval enablement, and model-provider configuration
visibility. BackOffice may aggregate this readiness and Axis may render it, but
neither should infer whether Assistant can answer from UI state or documentation
publication state alone.

Readiness payloads must remain operator-safe:

- source counts, indexed/not-indexed/failed counts, and last refresh time;
- enabled retrieval/ingestion/source-registry flags;
- configured provider count, selected provider code, model configured flag, and
  model name when safe;
- bounded blocker metadata with governed repair operation/action descriptors.

Provider secrets, API keys, private prompts, raw evidence documents, and
unauthorized source paths must never be returned in readiness.


## Workflow transport ownership

Workflow calls use `DefaultModuleService`, logical module `workflow` and explicit
`targetAuthority.publication: OPERATIONAL`; a physical Process role label is not
a routing or authorization requirement. Preserve selected connections, original
caller/tenant/Enterprise binding, scoped runtime authentication, exact published
definition/version, instance and execution handles, one-use claims and receipt
validation. This change enables no workflow, grants no permissions and permits
no retry of uncertain starts, claims or retirement commands.

Copilot owns `copilot.knowledge.workflowRefresh.actionAuthority.publication` with
an `OPERATIONAL` default. For the governed Knowledge action, a unique Process
peer supplies the connection and exact destination; an intentional connection
override remains supported. The legacy Copilot API action keeps its explicit
connection and historical receipt identity. Workflow and manual refresh stay
disabled until explicitly qualified. The Knowledge action requires the exact
governed Workflow record and published Process release before execution.


Internal routes use the shared `moduleInternal` category. nRouter supplies
its `inheritUnknown: true` default. Registration preserves nRouter's existing unknown
category denial or common default; it never enables a service, grants permissions
or qualifies a provider. Later explicit category overrides remain supported.
See nRouter's capability-owned exposure contract and
`apiExposureOwnershipContract.test.js` for default, denied and override evidence.
