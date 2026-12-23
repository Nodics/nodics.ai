# cms Module

Page Designer and slot validation select the current record for each logical code
through [the CMS utility registry](src/utils/utils.js). Read the
[history selection rules](llm/contracts/README.md#current-records) before extending it.

The Page Designer reads supported media types from the registered CMS component media schema. A deployment can narrow the options with `cms.mediaReference.mediaTypes`. An empty selection removes every option. CMS applies the same policy when validating the reference. The restriction target selector likewise uses the registered CMS restriction schema. Media validation calls its owner locally when available and otherwise uses its authenticated remote service.

Generic authoring follows effective schema publication metadata and the existing
runtime role: publishable sources are Staged-only; publication projections and
receipts are read-only to Workbench/generated HTTP CRUD. Owning publication and
approved import services retain their governed paths. Project customization and
failure cases are documented in
`nodics.foundation/modules/nDatabase/database/llm/contracts/schema-authoring-authority.md`
and the canonical Foundation schema-data-modeling guide.

CMS owns content sites, catalogs, routes, pages, templates, slots, components, renderer metadata, localized content, and resolved delivery behavior.

Restricted CMS reviewers can inspect frozen publication evidence from their
Process task. CMS validates the exact task and pending revision before returning
the target, prerequisites, and a bounded comparison with retained Online content.
For site baselines without an explicit catalogue, CMS resolves the catalogue from
the exact frozen Site dependency. Missing or conflicting proof refuses review;
the approval context and lifecycle record stay unchanged.
Conflicting Process callback evidence is reported as HTTP 409 with guidance to
inspect the current publication and task; it cannot replay activation.
See [the publication manifest contract](llm/contracts/publication-manifest-contract.md#restricted-task-review).

Designer preserves existing derived identifiers and gives overlong generated
identifiers stable, bounded values. User-supplied identifiers still follow the
CMS code format and length limit.

Website reference selectors use the Site's `backoffice.displayProperties` to show
its existing business name before its stable code. Later schema layers can change
this presentation; selection values, ownership, read-only generic access and
publication authority remain unchanged.

Documentation **Install staged** uses the configured CMS baseline's service-only
content-pack preparation command. The existing baseline controller verifies the
BackOffice runtime before applying CMS-local authority; the baseline pins the pack
and release and requires the delegated human actor. nImport remains the executor.
Installation does not create a publication, request approval or activate Online.
The baseline controller and content-pack service tests cover that boundary.

Before handing a documentation pack to nPublish, CMS matches every product,
navigation entry, node, page, dashboard, access policy and search record to one
publication state. Duplicate targets, blank target codes and states for records
outside the pack block submission. Correct the submitted pack and rerun
readiness. The existing Staged review and Online publication still apply.

## Business Authoring

See the [business authoring](llm/contracts/README.md#business-authoring) for exact admission, failure and recovery boundaries.

## Responsibility

This module provides the WCMS content model used by Axis authoring, staged publication, Online delivery, Nexus rendering, and documentation-as-content use cases.

## Developer Notes

Customer documentation discovery uses canonical CMS product records, existing
secured schema reads and the already configured initialization profiles.
[Discovery and customization](llm/contracts/README.md#documentation-product-discovery)
explain Site/profile binding, permission/publication gates and focused tests.
No additional identity map, copied capability service or import path is required.

- Model content through CMS records and content packs.
- Keep page designer metadata backend-owned and renderable by Axis.
- Use media references instead of embedding physical storage paths.

Documentation pack import includes its declared records and assets in the same
owner import operation. Publication remains governed separately: one explicit
Axis action can complete the existing CMS approval, inspect exact manifest-pinned
Media dependencies, initiate missing assets through native employee-authorized
Media APIs, and complete their existing Process approvals. CMS readiness stays
pending until every exact asset is Online. A denial stops coordination; completed
owner effects remain audited and an explicit resume skips qualified assets. This
is not a shared approval grant or a cross-runtime atomic transaction.
Retained readiness uses bounded Media pointer batches around exact metadata and
byte verification, using one read-only exact integrity batch on the default
Media owner. It rereads every active pointer and fails closed on drift;
there is no server-side READY cache or relaxed rate-limit policy.

Documentation navigation search is projected from reachable canonical articles
in the same frozen publication scope, not historical shared navigation text.
Updating this projection requires normal CMS revalidation and Process approval;
it never rewrites an existing manifest or reimports records or assets. See the
[navigation projection contract](llm/contracts/publication-manifest-contract.md#documentation-navigation-projection).
- Preserve publication, localization, route resolution, and renderer mapping contracts.

Static employee UI composition may opt into project-shared Online delivery using
exact paths on an existing publication baseline Site descriptor. Employee
authentication and permissions remain unchanged; business data and ordinary CMS
reads stay tenant-local. See [shared employee composition](llm/contracts/content-delivery-contract.md#shared-employee-composition).

The optional audience-bound storefront delivery route requires an installed
Storefront context service in the receiver or a trusted HTTPS introspection
endpoint. The authority must verify the handle and return the CMS audience,
tenant, Enterprise, storefront, Site, locale and channel. A handle without an
access mode selects public delivery. The standard Native deployment supplies the CMS
consumer. Qualify the authority before enabling this integration. Ordinary CMS
delivery continues to use its public or authenticated routes.

## Documentation

Deep documentation lives in:

- `nodics.wcms/modules/cms/data/docs-v001/records/documentation/cmsDocumentationRelease006ComponentData.js`

## Verification

See the [validation and operational safeguards](llm/contracts/README.md#validation-and-operational-safeguards) for exact admission, failure and recovery boundaries.

Run the affected owner tests, `npm --prefix nodics.docs test` and `npm run quality:docs`.

CMS keeps the Profile access list at `data.dataReleases.contributionDefaults.cms.accessDefinitions`.
An eligible Profile Init selection can discover those access definitions.
For a separate Process receiver, Workflow matches its fixed first-use identity
and the deployed Staged CMS decision callback to one verified CMS Init release.
Leave the CMS list for Process and the WCMS group reference out of defaults.
Explicit receiver selections and empty overrides still take precedence.
nImport retains installation, selection, tenant and destination checks. See
[receiver contribution defaults](llm/contracts/README.md#receiver-contribution-defaults).

Keep acceptance scenarios and retained evidence in project testing inputs.
The existing projectRuntimeAcceptance API supplies them only when the owner
command is invoked and preserves explicit environment bindings. Reuse metadata
for deployment facts; generic defaults, assertions and independent execution,
approval, tenant and preflight gates remain here. See [input ownership](../../../nodics.foundation/modules/nTooling/llm/contracts/tooling-governance-contracts.md#acceptance-only-project-inputs).

## Review a held publication

A pending review reopens the original Workflow task. If the decision was recorded but its callback is outstanding, inspect that decision with Process. Starting setup again cannot create a replacement review.

A site becomes ready only when the exact approved content, active routes and deployment records agree and Media qualifies. When content is unavailable, recover the original immutable source with its owner. When another publication is active, preserve it and escalate to the site owner. Only the existing authorized reconciliation can restore missing evidence for content that is already active. See [the recovery contract](llm/contracts/publication-manifest-contract.md#retained-delivery-evidence).

- [Shared edits and portable routes](llm/contracts/README.md#shared-edits-and-portable-routes). Require explicit COPY or ALL for shared content.
