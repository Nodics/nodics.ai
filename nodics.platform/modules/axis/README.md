# axis

The unreleased `axis:axisBaseline@0.0.0` contains the current dashboard and
Assistant composition under `data/init-v001`. Keep the Assistant component,
its type schema and its renderer mapping in sync when those records change.
WCMS Staged installs the explicitly selected Init source. An administrator
reviews and publishes the baseline to Online through the normal CMS workflow.

The optional Axis documentation pack ships at 0.0.0. Its Schema Workbench guide directs coupon acquisition reporting to the Commerce operational receiver. The 0.0.3 documentation manifest and superseded record bytes are retained in `test/fixtures/preproductionDocumentationReview`; existing installations use the usual Staged import and publication approval.

The previous Init 0.0.3 and Assistant Core 0.0.1 manifests and replaced payloads
are retained in [historical evidence](test/evidence/axis-assistant-pre-release-zero/data).
Shared members use the original manifest hashes. For documentation-only
changes, [test evidence](test/evidence/axis-assistant-pre-release-zero/source-replay.json)
pins both hashes and the exact changed range. Reconstruction runs only in the
historical fixture. For a Staged receiver with an installed 0.0.3 receipt, nImport reports
`DOWNGRADE_AVAILABLE` and its default policy refuses the lower version. A
receiver with no receipt can install the selected 0.0.0 source through the
authorized Init path. An existing 0.0.0 receipt is `CURRENT` when its checksum
matches. Changed bytes at that same version give `INVALID_RELEASE`. Inspect the
original receipt and use owner recovery before attempting another import.
Online delivery requires separate publication.

`axis` is the backend-owned data/support module for the Nodics Axis product.

It keeps Axis-specific CMS composition, documentation content, importable
records, and BackOffice capability metadata out of the frontend repository while
preserving a clean split from BackOffice API authority.

## Owns

- Axis documentation CMS content pack.
- Axis documentation Site/catalog/page/component/route records.
- The immutable `axis:axisBaseline` release containing the CMS-driven login,
  recovery, shell, and administration composition. It is discoverable only as
  an explicitly selected contribution on WCMS Staged, is never imported
  directly into WCMS Online, and requires an administrator-initiated normal
  publication workflow for its first Online baseline.
- Axis-specific BackOffice documentation/navigation metadata.
- Future Axis product seed, init, sample, and presentation metadata that must be
  imported into backend persistence.

## Does not own

- React source or executable browser renderers.
- Axis frontend build/deployment.
- BackOffice registry/bootstrap/discovery APIs.
- Framework documentation unrelated to Axis.
- Customer/project documentation content.

## Data lifecycle

The Axis guide’s product policy and 18 source routes declare `PUBLIC` access.
Their CMS delivery state is `DRAFT` until publication. The protected employee
guide reader separately validates its caller and requires the published pointer
and matching immutable manifest. A source route alone cannot make a guide visible.
`STAGED` identifies publication placement and documentation lifecycle, but is not
a valid CMS route delivery state. Keep route target seals and the documentation
manifest hashes aligned; `test/documentationForwardPackaging.test.js` checks the
actual CMS route enum so source packaging cannot hide a runtime schema rejection.

`axisBaseline` installs the current dashboard experience into WCMS Staged:
Framework Overview, Applications, and Technical tabs are delivered by one closed
CMS component graph rooted at `axisFrameworkDashboardWorkspaceComponent`.
Documentation stays a separate section, outside application metrics.

Install the baseline into WCMS Staged and use the normal administrator-reviewed
publication workflow for Online. Deploy the matching Axis renderer before
publication; import alone does not update Online. Later production releases can
customize composition through governed CMS records, not custom services or
frontend accelerator lists. Run `node --test test/axisDashboardComposition.test.js`
from this module for the composition, schema, and checksum regression checks.

`data/manifest.json` is the routing authority. The `axisBaseline` section is
Platform-owned `PUBLISHABLE` data with destination `WCMS_STAGED`; its physical
`data/init` location does not grant another runtime permission to install it.
WCMS continues to own the target schemas, governed import execution, version
resolution, publication manifests, and Online delivery. The frontend never
loads these source files or writes either persistence boundary.

The Axis baseline manifest also owns its client-safe publication review:
included entity counts, Staged-to-Online scope, expected impact, recovery
guidance, and the capabilities available after publication. nImport validates
that immutable metadata and WCMS binds it to the qualified release checksum,
publication identity, and Process workflow reference. Axis must refuse approval
when that exact review projection is absent or mismatched.

## Verify

```bash
npm test
```


## Explicit release source selection

Axis declares the consolidated `axis:axisBaseline` Init release through ordinary
`data.dataReleases.contributions` using the existing keyed collection operator.
The Release 0 payload includes the current Assistant workspace and targets CMS
and Catalog models in WCMS Staged. Installation and administrator approval use
the existing publication workflow.

When Axis configuration is not already inherited, a selected server may use the
existing package selector `{ "moduleName": "axis", "namespace": "data" }` in
`nodics.runtimeConfigurationContributions`, with `nodics.platform` included in its
existing discovery roots. Keep Axis inactive on the CMS runtime. Preserve the
server's other metadata. nConfig permits one selected owner per namespace; do not
add multiple `data` namespace selectors to aggregate unrelated groups.

Alternatively, customer-owned properties may explicitly select only the required
source sections through the existing list, without loading other Axis namespaces:

```js
data: {
  dataReleases: {
    contributions: {
      $config: 'keyed',
      key: 'moduleName',
      entries: [{
        moduleName: 'axis',
        sections: { $config: 'replace', value: ['axisBaseline'] }
      }],
      remove: []
    }
  }
}
```

This is a deployment source selection, not a new framework property definition.
The source must be discoverable in the selected roots. If the owner contribution
is already inherited, supply only intentional narrowing/removal, not a duplicate.
Validation and installation require an authorized nImport request, for example
`{ dataType: 'init', releaseCodes: ['axis:axisBaseline'] }`.
The existing `axisDocumentationFoundation` template stays inert until explicitly
selected. Runtime-local receipts and history remain on the selected runtime.

Offline evidence: `test/axisReleaseContributionContract.test.js` and the cross-group
`nodics.commerce/test/frameworkReleaseContributionComposition.test.js`.

The Framework baseline explicitly shares the published static `/dashboard`,
`/lock-screen` and `/schema-workbench` composition with authorized employees in
their own enterprises. CMS privately reads only the project pointer and pinned
manifest. Schema discovery and business-record APIs preserve the original signed
realm, permissions and owner guards. Extend exact paths through the baseline
property; do not copy pages, change grants or introduce a default-tenant record
fallback. See CMS `test/cmsEmployeeCompositionDelivery.test.js`.

Axis declares `axisIdentityDefinitions` and `contentAccessDefinitions` in its
data manifest. nImport derives their availability on the declared Operational
Profile receiver and requires the full deployed prerequisite graph before
selecting the Init roots. The Axis and CMS manifests retain their own release
definitions. Profile governs group persistence and employee assignments.
Scope documentation receivers to their exact Axis documentation sources.
The Local fresh-bootstrap and guided-initialization tests cover the effective
plans.

Standard workflow copy belongs to this module in `src/service/localization/workflowMessages.json`. Its contribution exposes stable public-safe UI labels only, never records, permissions or internal errors. English definitions and Arabic reference values use the Localization contribution, draft, review, approval and release APIs; loading the module does not approve or publish translations. Later project layers may supply intentional scoped translations through the same owner workflow. Preserve exact message parameters, authorization and uncertainty guidance.

Axis owns the inert `axisDocumentationFoundation` copy and its approved prerequisites. Deployments select the profile explicitly.
