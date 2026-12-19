# import AI Examples

This folder contains examples that help AI agents and developers work correctly inside the `nodics.foundation/modules/nData/nImport/import` module boundary.

Prefer small examples that show proper layered customization, configuration overrides, service extension, schema/router changes, tests, and documentation updates without modifying unrelated Nodics code.

## Release descriptor metadata

Use [release descriptor examples](release-descriptor.md) when a release needs
business capability metadata for Axis readiness grouping. Descriptors remain
source-side metadata and must not become imported payload, runtime
configuration, or a custom-project replacement for framework projection rules.

## Governed setup on the owning runtime

For a co-located Sample validation, BackOffice passes the original secured
request, its Authorization header, and the selected release codes and versions
to the nImport adapter. nImport revalidates the human before calling the typed
controller. The [owner test](../../test/dataReleaseControllerRouteTypeContract.test.js)
shows successful validation and rejection when permission or scope changes.

## Axis file import example

The Back Office file import journey is a composition of two backend
capabilities.

First, upload through media:

```text
POST /nodics/media/v0/storage/upload
Content-Type: multipart/form-data

file=<supplier-products.xlsx>
folderCode=importSources
formatCode=importFile
name=Supplier products July upload
```

Then start import with a media reference:

```json
{
  "mediaCode": "supplier-products-july",
  "definitionCode": "supplierProductImport",
  "options": {
    "validateOnly": true
  },
  "importFinalizeData": true
}
```

Install or update uses the same route without validation-only mode:

```text
POST /nodics/import/v0/media
Authorization: Bearer <employee-token>
Content-Type: application/json

{
  "mediaCode": "supplier-products-july",
  "definitionCode": "supplierProductImport",
  "importFinalizeData": true
}
```

Do not design the route like this for a browser-facing workflow:

```json
{
  "inputPath": {
    "rootPath": "/tmp/browser-uploaded-file"
  }
}
```

`inputPath.rootPath` remains a backend-local/trusted operational contract.
Axis should never become the authority for that path.

Profile contributes the `platformFoundation` initialization profile, its
operator text and a reference to nImport's shared foundation steps. A deployment
inherits these values. Override only a different selection, operator text or
step list at the consuming layer. An explicit `enabled: false` excludes a
profile. Missing templates, unavailable owners and inadmissible destinations
fail validation.

## Minimal project content pack

A project declares `data.contentPacks.packs.projectGuide = { source: { manifestSection: 'guide' } }`. Its existing `package.json` supplies identity, `data/manifest.json` identifies the selected section, and that section's `contentPath` points to the release folder. The runtime separately enables content-pack imports.

To change wording, add only `presentation: { title: 'Partner guide' }`; the remaining messages/actions inherit. To change all selected packs, override `data.contentPacks.defaults.presentation.retryAction` in a later layer. An individual pack may override that field again. A nonstandard layout can explicitly set `source.manifestPath` and `source.contentPath`. Such overrides remain subject to containment and manifest validation.

Sample releases are available to authorized manual operators by default, with optional deployment restriction. Only Init can auto-run at startup. Environment scope reads the effective `environment.class` projected by nConfig from the selected environment module metadata; never author it in environment properties or derive it from the selected environment name or another capability policy. Permissions, roles, tenant isolation, release checksums and durable receipts remain mandatory.

Qualify readiness repair through BackOffice with an exact release target, native import authority and stable idempotency key. After acknowledgement loss, repeat that original intent to inspect nImport evidence; do not create another key to bypass the durable target fence. See `test/dataReleaseReadinessRepairService.test.js`.

## Receiver-owned admission, source-owned defaults

A source declares data.dataReleases.contributionDefaults.feature.accessDefinitions
as { $config: "replace", value: ["permissionCatalogue"] } in its existing owning
module properties. Selected access profiles discover eligible peer recipes at
startup. When a receiver needs a different explicit selection, it can bind the
existing owner list:

```js
{ moduleName: "feature", sections: {
  $config: "ref", module: "feature",
  path: "data.dataReleases.contributionDefaults.feature.accessDefinitions"
} }
```

That entry belongs in the existing keyed contributions list. To narrow a selected
source in a later layer, use sections: { $config: "replace", value: ["selectedSection"] }.
To disable admission, remove its moduleName through the keyed remove list.
Wrap a reference in { $config: "replace", value: reference } when the receiver
must replace an earlier section list completely. Missing sources/defaults or an
empty selected section array fail; no adjacent section, source activation,
automatic EXPLICIT/Sample import or receipt rewrite is a fallback.

## Estimate paired reference data

Validate a selected group and role release. If the group exists and the role is missing, expect one preserved record and one creation. If either read is unconfirmed, show release impact only. See [preview tests](../../test/dataReleaseRecordPreview.test.js).

## Interrupted middle release

Prepare three ordered releases. Keep the first installation and interrupt the second after the intent is saved. Recreate the service with the same store. Observe the original receipt without dispatch, then check it explicitly. A missing or foreign result leaves the third release untouched. When the owner confirms the exact second installation, reconcile only that result. A later Continue may run the third once. See [the focused owner tests](../../test/dataReleaseExecution.test.js).

## Read-only record estimates

If an owner disappears during a second section, omit its earlier counts too. A section with no declared preview shows only its release information.

## Record preview integrity

If a preview changes a model, withhold its counts. No module-name allowlist is needed.

## Keyed record preview

Preview one existing code and one missing code. A repeated key makes the estimate unavailable.
