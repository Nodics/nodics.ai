# cms Agent Contract

The module owns explicit ordinary business access definitions in
`data/manifest.json` sections `businessAccessGroups` and `businessAccessRoles`.
Keep mappings on persisted Profile roles and user groups; never infer grants from
verbs or add approval, financial, simulation, or platform bypass authority.
Source packs alone never change an employee's assignments. Existing employee
level changes and scoped No access use Profile's reviewed business-access command,
preserving other areas, advanced responsibilities, scope and registration proof.

Documentation discovery reads canonical CMS product records through existing
authorized APIs. See [the discovery contract](llm/contracts/README.md#documentation-product-discovery).
Never duplicate product identities in properties or read tenant content during
synchronous capability registration. Existing initialization profiles supply
publication bindings; CMS records and delivery retain content/access authority.

CMS owns its Process action declaration and Staged receiver defaults in its
configuration. Process discovers that declaration through deployment ownership
and supplies the fixed completed-task transport.

The CMS publication decision callback accepts only the fixed Process workflow
runtime principal and its deterministic publication/revision identity. Apply
target-local system authority only after those checks; never broaden schema
groups, trust a submitted decision without Process evidence, or place this
elevation in a customer/runtime property file.

CMS Online publication target routes likewise require the calling `cms` runtime
principal before constructing a target-local system request. The elevation is
limited to the existing target operation and must never be accepted from a
submitted payload or moved into deployment configuration.

CMS Staged application-baseline routes require the calling `backoffice` runtime
principal before constructing a CMS-local system request. Keep delegated human
approval evidence in the baseline service; neither the transport identity nor a
submitted payload may provide CMS schema authority.

This file gives AI coding agents mandatory guidance for this Nodics module or package boundary.

## Inheritance

- Follow the repository AGENTS contract: `../../../AGENTS.md`. The nodics.wcms guidance is in `../../AGENTS.md`.
- Follow the parent WCMS contract and the `nodics.foundation` runtime contracts.
- If a deeper child module has its own `AGENTS.md`, follow that file for changes inside the child module.

## Module Work Rules

- Treat this directory as a layered Nodics module boundary when it contains `package.json`.
- Keep capabilities stable and make implementations replaceable through the module hierarchy.
- Do not hardcode project, environment, server, node, tenant, or customer behavior into reusable framework code.
- Put configurable behavior in layered configuration, schemas, routers, services, pipelines, data, and runtime governance.
- Update the concise `README.md`, canonical documentation content, `llm/contracts`, `llm/examples`, generated context, and tests whenever behavior or extension contracts change.
- Use `llm/contracts` for exact module-local AI/developer rules, `llm/examples` for approved patterns, and `llm/generated` for source-derived facts. Do not add a module-local llm README file; this `AGENTS.md` is the AI navigation and behavior entrypoint for the module.
- Generated files must be recreated from source definitions; do not hand-maintain generated artifacts as source of truth.
- Storefront-bound public delivery accepts only the page path and an opaque
  Storefront handle. Validate the handle through service-authenticated
  Storefront introspection for the `cms` audience; never trust caller Site,
  tenant, enterprise, locale, or channel overrides and never copy Storefront
  context authority into CMS.
- Shared employee UI composition is opt-in on the existing publication baseline
  Site descriptor, with bounded exact paths. Authorize the original employee,
  using canonical nAuth human/access claims after normal context validation,
  never the issuance-only `type` field,
  then privately read only the project-authority Online pointer and pinned
  manifest. Never retarget generic delivery reads, employee context, business
  data, Media or writes. Follow [the delivery contract](llm/contracts/content-delivery-contract.md#shared-employee-composition).

This capability declares an inert model-service inventory for [governed Local reset](../../../nodics.foundation/modules/nSystem/llm/contracts/local-reset.md).
A server must explicitly select it; contributions never enable reset or bypass tenant, environment, confirmation or required-service checks.

nRouter supplies the shared category `moduleInternal`.
This module also contributes category policy through its own `config/properties.js`.
Deployment overrides belong at the layer that needs different behavior.
Preserve nRouter enforcement and independent route authorization. See [exposure ownership](../../../nodics.foundation/modules/nRouter/llm/contracts/README.md#capability-owned-exposure-defaults).

CMS owns generic guided-publication acceptance defaults. The CMS manifest
provides the `wcmsFoundation` template on the Staged CMS receiver, using the
nImport foundation steps. Application publication selections, Site identities and delivery probes
belong to the accelerator/customer testing scope, not runtime properties. Resolve
selected composition through existing bindings. Defaults never install or publish data.

CMS owns neutral publication target and Process transport mechanics in its
properties. Connection names, enablement, provider selection and application
release policy remain explicit deployment/customer choices. A null connection
must not be replaced with an inferred runtime or implicit approval. Keep these
defaults out of cmsStaged and server overlays when unchanged.

CMS owns the complete canonical `acceptance:guided-initialization` suite.
Its reusable ordinary-request and long-initialization timeout defaults remain
separate in CMS tooling configuration. Customer projects supply only intentional
deployment overrides; do not patch the runner or duplicate those defaults.
When the operator explicitly supplies both execution and publication-approval
intent, the suite first invokes BackOffice capability preparation, then submits
the CMS publication and completes each reported exact Media dependency through the
existing Media request and Process approval APIs before asserting READY. This is
acceptance-only orchestration; runtime status reads and application publication
must never activate Media implicitly.
Capability preparation may change Profile authority records. Reauthenticate the
same human afterward and continue only with the newly stamped token; never replay
a denied command or weaken stale-token rejection.
Documentation navigation derives current reader metadata only from reachable,
active canonical articles in the exact frozen Site/locale/channel/access scope.
Never read latest content, mutate shared release scaffolding, or reuse stale
search text when an article is absent or ambiguous. See [the manifest contract](llm/contracts/publication-manifest-contract.md#documentation-navigation-projection).
Publication dependency collection must not truncate stable identities behind
retained version history. Keep bounded descending-version reads, exclude already
resolved codes, preserve the source query and original authority, and reject
non-advancing evidence or too many distinct dependencies.
Retained Media readiness uses bounded owner pointer batches around exact
metadata and physical-byte checks. Reject incomplete batches and changed
pointers; never cache READY on the server or relax target authorization to
reduce request volume. Legacy provider overlays retain exact single-asset reads.
Projects supply initialization/publication profiles and delivery fixtures, not
assertions. Imports are inert; execution requires `--execute --approve-publications`.
Verify idempotency, Online import denial, workflow lineage and delivery through
owner APIs. Never promote emergency approval into acceptance defaults or retry a
denied decision with broader authority. A missing/denied normal approval is a
failed acceptance result. `test/guidedInitializationAcceptance.test.mjs` covers
independent customer inputs and rejection boundaries.

Publication defaults use nConfig's explicit publication-context binding in this
module's ordinary properties, not runtime role profiles. Keep Staged source and
Online target behavior isolated when changing runtime placement. Connections,
installed qualification and approvals remain independently required. Run
`nodics.wcms/test/wcmsPublicationConfiguration.test.js` from Framework root.

Retained image qualification is implemented by Media’s `DefaultMediaDependencyReadinessService`; CMS owns exact sealed-bundle asset selection and delegates the shared read-only checks. Do not introduce a CMS copy of Media publication authority.

The knowledge proof endpoint must retain uncached, stable public Online reads,
exact pointer/snapshot scope and bounded output. Never accept an authenticated
access override or return private manifest identities.

Frozen documentation approval reviews include bounded plain-text article blocks and before/after content from the immutable snapshots. Unknown blocks and truncation are explicit; arbitrary source fields and provider URLs are excluded. Existing current-task, tenant, enterprise, reviewer and publication revision checks remain mandatory. The source correction is documented in CMS documentation release 0.0.3; installation and Online approval remain separate.

For a pending site baseline without an explicit catalog, resolve the review catalog
only from its single exact frozen Site dependency. Verify code and version; reject
missing, ambiguous or conflicting evidence. Never update the immutable approval
context or read latest authoring content to fill this projection.


A selected page can restore its exact predecessor even when that predecessor was published as part of a larger Site release. The Online owner verifies the current pointer and its previous-manifest lineage inside the transaction, restores only the selected delivery scope and preserves sibling routes. It rejects a stale pointer, missing route, different Site or unrelated predecessor. Review of older Site releases without a catalog field uses the exact frozen Site dependency to prove catalog ownership; a latest authoring read cannot supply that proof.

This module owns its bounded receiver section defaults at `data.dataReleases.contributionDefaults.cms.accessDefinitions` and `data.dataReleases.contributionDefaults.cms.processDefinitions`.
nImport can discover this module’s access definitions when the receiver selects
an Init profile that includes access definitions from eligible peers. An operational
Workflow receiver can also discover Process definitions for admitted peer actions. An explicit
receiver contribution takes precedence. Discovery leaves release installation,
EXPLICIT selection, tenant and destination checks with nImport. See
[receiver contribution defaults](llm/contracts/README.md#receiver-contribution-defaults).

## Page edits and published Media

Use the [CMS publication contract](llm/contracts/publication-manifest-contract.md) for Designer route references and Online retention. Preserve the saved route identity and audience through submission. Never silently drop menu restrictions or overwrite a component used outside a page edit. Treat incomplete current or predecessor reads as unavailable protection evidence.

- [Shared content in Designer](llm/contracts/README.md#shared-content-in-designer). Resolve nested component placements from scoped current heads when opening, validating and saving a draft.

- [Shared edits and portable routes](llm/contracts/README.md#shared-edits-and-portable-routes). Require explicit COPY or ALL for shared content.
