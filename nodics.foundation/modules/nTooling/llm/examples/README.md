# nTooling AI Examples

A maintainer-reviewed optional reference pack declares `nodics.referenceDemo: true`
in its existing package metadata and `selectionPolicy: EXPLICIT` in sample release
sections. `project:validate` rejects a new `src/service` implementation or permission
header there. Put reusable behavior/access in its existing owner; keep fictional
records and explicit setup selection in the reference. Ordinary partner modules
remain customizable without this reference-only marker. The independent fixtures
in `test/referenceDemoOwnership.test.js` demonstrate accepted and rejected shapes.

## Adding a retailer check

For a retailer extending Agora, reuse existing commands first. A project-only
acceptance journey such as `scripts/acceptance/defaultProjectRetailErpAcceptanceService.mjs`
maps to `acceptance:retail-erp` through `project:run`. Give it a distinct alias.
For a new reusable command within the retailer's own module, use the existing
`tooling.commands` contribution in that module's `config/properties.js` and
a module-relative handler. Keep the retail ERP logic there. The supplied Agora
journey must work without the retailer's check. A command discovered from an
installed package still has to verify runtime selection and actor access before
performing work.

## Optional Native Local Search Reset

For a disposable `acmeLocal` deployment whose complete authored search scope is
`acmelocal_products`, add `--search-indexes=acmelocal_products` to the existing
`project:local-reset-maintenance` dry-run alongside exact project, database and
auth selections. It opens no search connection and reports zero effects, not
provider emptiness. Use execution flags only after operator approval and the real
owner's host/outage checks. An alias, shared name, changed UUID, external search
cache or connected client refuses. Never substitute raw Elasticsearch calls.
After a partial deletion, preserve the receipt and reconcile the attempted index
before a new reviewed plan; do not retry, restart writers or rewrite import
history automatically. Normal startup and governed publication follow separately.

This folder contains examples that help AI agents and developers work correctly inside the `nodics.foundation/modules/nTooling` module boundary.

Prefer small examples that show proper layered customization, configuration overrides, service extension, schema/router changes, tests, and documentation updates without modifying unrelated Nodics code.

An application data module maintains CMS page/component records directly under
`data/docs-v001/records/documentation`, declares them in `data/manifest.json`,
validates them through the shared application-documentation contract, and exposes optional
installation only through Axis. Import targets Staged; nPublish controls Online
visibility. A repeated immutable release produces the same checksum, while a
changed payload under the same version is rejected.

Use [application-builder.md](application-builder.md) for read-only discovery,
solution validation, and approval-required planning command examples.

The focused `test/designPrincipleAiGovernanceContract.test.js` reads canonical
guidance and simulates removed partner clauses through the audit's overridable
read method. It proves missing write-boundary, ownership, contribution and
navigation clauses fail without editing source files or starting a runtime.

For a reference domain whose price book uses AED, configure its publication
store and import that Store's AED default through the governed Staged release.
The publication command loads current manifest-listed records, publishes Product
projections for that store, restores operational records through their owners,
and verifies discovery/PDP delivery. A checksum mismatch rejects the handoff;
it must be repaired in a new source release, never bypassed or restored manually.

Project command defaults contain reusable operations only. Application server
aliases are discovered from environment server package metadata, and named
project-only journeys are discovered from conventional
`scripts/acceptance/*Service.mjs` files. For Media preparation use the Media
owner's `acceptance:media-seed` command with project inputs. Do not create a root
`nodics.project.json` or move these aliases into layered properties just to repeat
the project structure. The existing executor supplies project and framework
roots. Do not copy topology, release or configuration resolvers into the project.
Project documentation checks read stable publication identifiers, routes,
labels and channels directly from canonical CMS records. The compatibility
`docs:generate` command validates records without rewriting prose.
The generic data-manifest command refreshes only explicitly
declared development-baseline checksums; changed immutable releases fail before
any manifest write. Environment composition selects an explicit code or the sole
declared composition and reads only its declared environment variable.

The existing design-principle governance test also removes final-review
headings/discovery anchors in memory. Missing guidance fails the audit without
editing source. A separate real review must inspect the changed-file inventory,
configuration consumers and authority boundaries and record its decision.

Qualification contract runners report `environment: null` and
`executionScope: ISOLATED_CONTRACT_TESTS`; they must not claim a named deployment
was executed. The focused evidence-scope regression preserves success/failure
while preventing a fabricated environment label. Deployment evidence requires
an actual selected deployment and separately observed results.

Keep `nodics.owns` aligned with authored source responsibilities. The existing
structure audit reports missing source ownership; generated server artifacts do
not transfer framework ownership to the customer. Resolve these findings during
the mandatory final review rather than treating a root test as their acceptance.

## Additional capability selections

A generated server with selected environment `preview` and server `worker`
sets its package’s `nodics.activeModules` to `{ groups: [], modules: ['applicationCore'] }` when the
operator selects that application module. It does not repeat `preview` or
`worker`. With no optional modules/providers, `modules` remains empty. nConfig
keeps the selected topology active; unrelated capabilities remain unselected.
See `test/topologyPlanWorkflow.test.js` for generated output and multi-environment
empty-selection coverage.


Backend startup, readiness and API acceptance must work without any frontend
repository or running frontend server. Do not declare frontend launch commands,
paths, lifecycle or UI tests in backend properties or backend acceptance runners.
Frontend applications own their servers, outage/retry presentation, and frontend
tests. Backend CORS and browser-session contracts are tested through APIs using
explicit security policy; they do not confer frontend lifecycle ownership.

Acceptance consumers read the selected environment through nTooling, then use
`projectRuntime(profile, { role: "WCMS_STAGED" })` (or the capability's own role).
Override an ambiguous role with an explicit server selection; reuse its port and
launch descriptor rather than repeating either in environment acceptance metadata.

Profile owns the `bootstrapIdentity` bindings for its initial identity data. nAuth owns the runtime API-key binding and validates the effective bootstrap credentials. Customer projects may supply
administrator bootstrap values through governed project/environment/server/node
configuration or future runtime credential authority, but authored source must
not carry live literal credentials. The value must meet nAuth strength policy.
Service credentials, signing/digest material and binding fallbacks retain
deployment-input requirements. No credential values belong in examples,
diagnostics or published documentation. Configuration changes apply to future
initialization; existing accounts require Profile password operations.

Acceptance input example: a partner may place the existing named profile
`{"commercePublication":{"catalogs":{"$config":"replace","value":[]}}}` in
`test/fixtures/acceptance.json` only when intentionally selecting an empty
scenario. A real catalogue supplies independent productCodes and complete approved
publication tuples; an empty array supplies no qualification. Environment-specific
receipts belong in `test/fixtures/acceptance/<environment>.json`. Use existing
`$config: "composition"` with `field: "projectPacks"` for selected pack facts,
and existing `$config: "replace"` for an intentional complete replacement.
Run the unchanged owner command with its existing named profile; missing receipt
coverage must fail. See the [contract](../contracts/tooling-governance-contracts.md#acceptance-only-project-inputs).

A reference module may select an already reviewed plan with
`publish.setup.observation.plans.reviewed = { moduleName: "partner.reference",
path: "test/evidence/setup-observation/reviewed.json", checksum: "<exact-sha256>",
revision: 1 }`. Keep the actual envelope outside config, retain the exact hash
and let nPublish read only that selected file. This is an illustrative pin, not
approved evidence or permission to enable receivers. Reject a plan envelope under
config even when its JSON shape is valid; reject extra permission/default fields
on the scalar reference. Later deployment selections still use existing layers.

## Unambiguous plan inputs

If a project pack repeats a Framework pack code, resolve the conflict in the source catalogue and plan again. A dry run grants no write.

## Builder review boundaries

An approval at the expiry instant is invalid. A caller cannot append a node to an approved graph.
