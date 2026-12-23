# Store contracts

For selective delivery use the [nPublish Store rollout](../../../../../../../nodics.foundation/modules/nPublish/llm/contracts/publication-authority-contract.md#store-delivery-policy).
Store verifies current Enterprise membership. Discovery does not select a Store for delivery.

For placement administration, both routes require the [selection checks](../../../../../../../nodics.foundation/modules/nAuth/llm/contracts/README.md#selection-access-and-effects).
Resolve the current Store owner before disclosure and again before the write.
Require the signed Enterprise to own the Store unless the principal has
verified Platform access in the correct tenant. Check `commerce.store.read`
for the scoped lookup. Require verified Platform full access for
changes to caller access. Within that approval the owning administrator also
needs `commerce.salesChannel.manage` to pause or resume one Store activity.
Resolve Cart and Staged Product independently. Bind the choice to the caller,
Store and Enterprise. Recheck the Store revision, ownership and authorization.
A transfer invalidates the previous owner's control. Both choices must permit
the requested read, including when the service grant comes from a prior receipt.

## Deployment-bound Placement Reads

Store master releases are operational Store references, not Product
publication graph members. A Staged authoring runtime must not duplicate those
records or assume its local generated Store service owns them.

`POST /internal/stores/placement` is a fixed private Store operation, under the
prepared Store context/version. It accepts only `{contractVersion:1,storeCode}`
and returns `{contractVersion:1,tenant,store:{code,enterpriseCode,revision,active,status}}`.
It never returns the full Store, Profile record, authentication proof or private
fields, and never writes a Store or publishes a Product.

The original service principal needs its signed `store` module claim and exact
`commerce.store.read` permission. The operational Commerce receiver requires qualified private
capture, the enabled `storePlacementRead` exposure category and
a current Store placement decision.

The receiver must locally own Store according to `DefaultModuleService.isLocalModuleActive("store")`
and explicitly declare runtime publication `OPERATIONAL`. Display role code is not
authority. Store reference reads retain their separate module publication semantics;
STAGED and ONLINE runtimes do not acquire operational read authority.

A new receiver starts with no approved placements. Use the Store decision in
Axis or an existing exact owner record.

Each caller supplies exactly `tenant`, `principalEnterpriseCode`, `serviceId`,
`projectCode`, `environmentCode`, `serverCode`, `instanceCode`, `assignmentCode`
and `placements`. Every placement is an exact `{storeCode,enterpriseCode}` pair.
The signed runtime coordinates must identify exactly one caller and the selected
Store exactly one pair. Wildcards, duplicate matches, contradictory namespace
aliases and malformed bindings reject. Each array is bounded to 100 entries.
The enterprise association comes from this operator policy and the real Store,
never a caller-supplied enterprise or an inferred human membership.

In Axis Commerce settings, a signed administrator with the existing nAuth
operator permissions and `commerce.store.read` checks one active Store and
one activity. Store resolves the unique operational Cart or Staged Product
caller through deployment ownership and nAuth. Profile verifies placement.
The administrator confirms the current Enterprise with a reason and observed
revision. Store pins that owner under the exact native service subject and
Store code. A transfer invalidates the previous match. Changing a caller
or owner needs a new review. Recheck the owner record on both generated
reads. A withdrawal blocks even a prior grant. Private receiver approvals
retain exact historical bindings and revocations. Fresh access needs no Sample.
An explicit `store.placementRead.enabled: false` disables placement.
Enabling it cannot grant access or override a revocation. Service enablement
and route exposure remain independent.

The admitted owner creates canonical target-local persistence authority only for
two bounded generated reads of the selected tenant/code/ACTIVE Store. It does
not replace the original runtime claims or expose a reusable credential.
Store's existing provider protection checks the private request identity before
query/count work. Copies, changed selectors and retired contexts reject.
Generated schema access remains mandatory. Both results must be successful,
exactly one active revisioned Store, associated with the bound enterprise and
identical at readback. Canonical schema-owned string, code-only, long and short
reference forms are accepted; contradictory aliases reject. Authority and
configuration are checked again across awaits. Missing or changing evidence
fails closed without a local fallback, import, cache or repair.

This permission does not grant `system.schema.view`, `system.schema.manage`,
Store CRUD, publication or staff access. Administrators qualify the installed
identity, effective route and owner before enabling a binding. Business users
continue using their existing authoring/review task; placement evidence is not
publication approval. Partner overrides use the existing Store service and
configuration layers and must preserve these invariants. Maintainers and AI
tools must not resolve an unavailable read by copying the Online Store into a
Staged database or adding a broad schema role.

Run `node --test nodics.commerce/modules/baseCommerce/modules/store/test/storePlacementContract.test.js`.
The suite compiles the real generated service and runs the pipeline, schema
access, privacy and Mongo adapter with artificial cursor/count I/O. It covers
successful minimal projection, inert and malformed configuration, foreign
deployment/namespace, missing or ambiguous records, contradictory associations,
changed policy/caller/data, concurrent independent requests and retired/copy
refusal. This is source qualification, not native deployment acceptance.

The controller supports both direct Promise callers and the existing nRouter
callback protocol. The HTTP dispatcher does not await a controller's returned
Promise. Success and failure must each reach exactly one callback. The suite
therefore also invokes the actual `handleRequest` dispatcher, verifies private
responses are not cached, and covers asynchronous refusal and synchronous owner
exceptions. A direct Promise test alone is insufficient HTTP acceptance.

`DefaultStoreContextService.resolveMerchantStore` admits exactly one active,
tenant-consistent revisioned outlet with canonical Profile enterprise association.
For human merchant operations it uses `DefaultStoreMerchantReadService.read`;
service callers retain their existing generated Store access. Caller storeCode is
a selector, not evidence. Digital Core remains the authority for fresh signed
staff permission and Profile STORE scope; Promotion owns coupon eligibility.
This source contract remains unqualified pending joint installed-owner acceptance.

Version 2 of the same private placement operation returns the optional
Store-owned `marketplaceCatalogVersion` as `store.catalogVersion`.
A missing value returns null. An invalid value or a change during either
owner read fails closed. The caller, signed tenant, approved Store placement
and generated revision checks apply to both versions. Version 1 continues
to return the original Store placement fields. Edit the existing Store record
through its normal managed-revision operation to set a reviewed catalogue.

## Narrow Merchant Outlet Reads

`DefaultStoreMerchantReadService.list/read` invokes Digital Core's canonical
`staff` owner with the original bearer, identity and enterprise aliases. Neither
caller-provided scopes nor an operator role are substitutes. Workspace derives
at most 100 unique exact Store codes from direct Profile STORE ALLOW scopes,
applies capability/permission/tenant/enterprise qualifiers and DENY precedence,
and reads each selected Store independently. GLOBAL/TENANT/ENTERPRISE ALLOW alone
never enumerates Store records. Known matching denials prevent the query. Actual
Store enterprise association is checked against fresh Profile authority before
any result leaves the generated read owner; an unqualified enterprise reference
cannot reveal a foreign Store record. Scope revocation during the read refuses.

Only Store gains `commerceMerchantUserGroup:1` (read access). Sales Channel, Point
of Service, writes and the common `tenantOwned` policy are unchanged. Store's
`readProtection` selects this owner in the existing generated pre-cache/query/
count and result/export hooks. A narrow caller needs the exact short-lived
in-flight owner request, unchanged original authentication and equality selector.
Copies, arbitrary queries, generic exports, forged scopes and expired admissions
refuse. Generated schema access and later-layer narrowing still apply; no runtime
admin, operator, service identity or privileged schema-access bypass is created.

Generated result protection refreshes Profile and retains only code, tenant,
name, ACTIVE status, revision and canonical enterprise reference. Workspace
returns code/name/revision only. Raw location, currency and custom Store fields
are not part of the merchant projection. Ordinary effective admin/operator/
service read grants retain their original Store access without Digital admission.
Missing Digital/Store protection owners fail closed for narrow merchant callers.

Mongo invokes the protected result hook on its raw `query/options/count/result`
envelope before the generated get initializer adds `SUC_FIND_00000`. Only the
first projection on the exact live private read may omit `code`: the prepared
receiver and query/options object references must still be the original ones.
Any present code must equal `SUC_FIND_00000`; even an explicitly undefined
code is not omission. Failure flags, negative acknowledgements, malformed error
lists, mismatched count/rows and foreign or revoked scope still refuse. A later
projection cannot reuse the omission. The final `readSelected` response always
requires `SUC_FIND_00000` and the private projection checkpoint; callers and
arbitrary service overrides cannot obtain admission by returning a code-less
envelope, copying a request or supplying a flag. Do not rewrite generic identity
or weaken generated schema access to accommodate provider envelope timing.

The cross-owner call is a fixed operation boundary: Store reuses Digital Core's
existing merchant authority parser rather than copying Profile scope resolution
or maintaining a second permission registry. With Store scope explicitly
selected, qualification derives from the prepared Store model in the exact
tenant of the local Operational owner. The generated read must still complete
its private protection and projection. An explicit false continues to deny.
No new route, credential, role installation or schema migration is required.

Run `node --test nodics.commerce/modules/baseCommerce/modules/store/test/merchantReadAdmissionContract.test.js`
from the framework root. These fixtures exercise real named schema policies,
generated read access, option normalization and protected-read hooks plus real
Digital staff/scope parsing against a controlled Profile response. They are not
live Profile, database, private-capture or end-to-end qualification.

`test/merchantGeneratedPipelineContract.test.js` additionally compiles the
canonical generated Store service and executes the real pipeline engine,
initializer, Mongo adapter and Store protection hooks with controlled external
Profile and cursor/count fixtures. It checks both raw and final envelopes,
unchanged normalized search-option identity, private-field projection, absent
records, code/error/count failures, copied requests, substituted receivers,
fresh scope denial, expired admission and strict final acknowledgement. This
integration regression does not start servers, access a database or qualify a
deployment; native workspace acceptance remains separate.

Store master-data technical counters are framework-managed through the existing
effective `backoffice.concurrency` metadata. Never manually increment them or
author them in core records. Preserve scalar identity, original read tokens,
generated access policies, and provider atomic writes. Do not opt out in a
project merely to suppress genuine conflicts; replacing counter ownership
requires a reviewed, tested domain write contract for every caller.

Store owns selling-context schemas and services for stores, sales channels, and
points of service. Profile owns enterprise/address facts; Location owns physical
places. Preserve their reference metadata without copying their fields.

General `pointOfService.locationRef` is optional. An online service point is a
valid Commerce context without a physical place; required Commerce reference
data must import without activating Location. A physical-location operation must
require a valid authorized reference before executing. Optional storage is not
permission to invent a place or bypass an operation's prerequisites.

Later-loaded project schemas may make `locationRef.required` true when every
service point in that project is physical. Such a project must provide valid
references in its effective activation data and prove both rejection without a
reference and acceptance with one. Use existing schema/data layers, not a new
dependency configuration or direct database writes. Runtime restart refreshes
the generated collection validator without dropping records.

## Sales Channel administration and Checkout

The operational Store owns the existing Sales Channel records. Axis lists active
Stores in the signed tenant and Enterprise scope and the channels already recorded
for those Stores. Deployment metadata points to the installed application's
existing business code or exact setup profile. The implementing module declares
its supported channels and any ingress verification. A co-located application
and owner, or an explicit declared extension between active placements, supplies
eligible Axis choices. Metadata discovery does not create or activate channels.

Sales Channel record identity, business application, sales channel, and Store
serve different purposes. Preserve the row's original `code`. Store each new
association with the exact `applicationCode`, the semantic `channelCode`, and
the original Store. If a source reference is retained it records which application
and technical ingress supplied the choice. An existing unbound row remains
editable at its original revision. A scoped operator can adopt an unbound
record once through the same PATCH path using `expectedRevision`,
`applicationCode` and `channelCode` together. Store preserves the original
record ID, Store, type, status and default selection. It checks the deployed
candidate, existing channel type when present and the Store's other
associations. A managed or historical association cannot be reassigned.
Records with no verified application and channel keep those fields absent.

The Store owner exposes `GET /sales-channels` under `commerce.store.read`.
`POST /sales-channels` and `PATCH /sales-channels/:code` require
`commerce.salesChannel.manage`. Import `store:salesChannelManagementPermission`
through its existing explicit Init owner scope before assigning the permission.
Creation, enablement and disablement use the existing managed revision and
confirmed persisted readback. Channel Store, source and type remain stable.
Sales Channel disables the generated schema-operation routes. Generic schema
permissions do not confer Sales Channel authority. The generated model and
service remain available to the Store owner and qualified nImport releases.

Checkout receives a validated active channel from the same tenant and Store. A
server-verified source requires its exact active channel. Without a verified
source, a reviewed active web default or the unique eligible active web channel
is used only when there is at most one eligible managed application for the
Store. A shared Store with multiple eligible applications requires verified
application context. A disabled explicit default, conflicting records,
unavailable owner evidence or a missing verified association refuses. An
authoritative absence of an ordinary channel keeps historical compatibility
without assigning an application or semantic channel. Deployment coordinates,
browser origins and client-provided channel strings do not authorize sales.

## Explicit store reference resolution

`DefaultStoreContextService.resolveStoreCode(request, persistedStoreCode?)`
validates store identifiers used by Cart and Shopping List without a new layer.
It accepts a non-empty string from request context, payload or query; a supplied
persisted reference comes from an already-authorized record. All values must
agree. Missing, non-string, blank and surrounding-whitespace values fail with
Foundation validation code `ERR_SYS_00001` when Nodics errors are available.
There is no configuration fallback or customer identity in this resolver.

This operation only validates identifier shape and agreement. Existing `resolve`
validates supplied active tenant-scoped Store/Channel master records. Neither
operation grants permissions, invents records or fetches them with elevated
credentials. Later layers may tighten the effective exported methods; Cart and
Shopping List resolve this service through the normal service registry.

Test the Commerce foundation and Cart/Shopping List customer API contracts,
including missing context, mismatches, independent stores and persisted IDs.

Placement admission and missing or inconsistent Store evidence return the canonical authorization refusal (HTTP 403). Malformed exact selectors return canonical validation failure (HTTP 400). Provider transport failures retain their own failure; callers never see a success-shaped fallback or retry a denied read with broader authority.

## Receiver contribution defaults

store owns the complete reusable section lists at `data.dataReleases.contributionDefaults.store.accessDefinitions`.
Names are scoped by the existing source module identity and purpose; they are not
runtime-role or environment names. Keep the list bounded to the intentional
feature/definition set rather than deriving all installed manifest sections.
nImport can discover this module’s access definitions when the receiver selects
an Init profile that includes access definitions from eligible peers.
Peer discovery uses enabled placements in the same project and environment.
An explicit keyed receiver contribution takes precedence for its source. To omit a
derived recipe, replace its section list with an empty array on that receiver.
Keep release installation and operation authorization on their existing paths.
Invalid/missing source references and invalid selected sections fail through the
existing nConfig/nImport contracts. Source release definitions, EXPLICIT policy,
headers, checksums, prerequisites, destination/schema ownership, tenant and
permissions remain authoritative. Keep Sample and actual reference choices out
of these generic defaults. See [nImport's contract](../../../../../../../nodics.foundation/modules/nData/nImport/import/llm/contracts/import-release-contracts.md#receiver-contribution-defaults) for successful,
rejected, narrowing/removal and no-execution examples.

## Sales channel uniqueness

Store keeps one retained application/channel association per tenant and Store and one explicitly selected web default per tenant and Store. Revocation keeps the original ownership and Checkout denial. Missing association fields on historical rows permit separate unbound channels. An absent or false checkout default reserves no default. A signed operator may clear an old default before assigning a successor. The Store schema declares these independent constraints in nDatabase; the original code identity and per-record revision checks still apply. Reconcile all bound and default records before deployment. On duplicate history, retain it for owner review and withhold migration. Original Order attribution remains unchanged.
