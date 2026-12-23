# media Examples

## Explicit Approval Definition

Read the Process init catalogue and select only `media:mediaPublicationWorkflow`.
If it is CURRENT, inspect the published definition rather than reinstalling it.
Otherwise validate and install its observed version with `expectedReleases`, then
verify `mediaPublicationApproval` and its native reviewer/decision policy.
Verify the checksum in the [manifest](../../data/manifest.json). Graph version 1
is independent of the data release.
Drift, denied reads and uncertain installations require inspection, not a forced
replay or automatic installation from Media publication.

## Safe caller request

```json
{
  "folderCode": "importSources",
  "schemaName": "tenant",
  "enterpriseCode": "default",
  "fileName": "tenant-upload.xlsx",
  "mimeType": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "sizeBytes": 20480
}
```

The caller does not provide a filesystem path. `media` chooses the provider,
resolves the provider root, and uses the configured key strategy to generate a
provider-relative key such as
`import/default/default/tenant/2026/07/tenant-upload-july.xlsx`.

The upload response returns the governed media item. Downstream callers should
store or pass `media.code`, not the path:

```json
{
  "code": "tenant-upload-july",
  "providerCode": "local",
  "folderCode": "importSources",
  "formatCode": "importFile",
  "originalFileName": "tenant-upload.xlsx",
  "storedFileName": "tenant-upload-july.xlsx",
  "storageKey": "import/default/default/tenant/2026/07/tenant-upload-july.xlsx",
  "relativePath": "import/default/default/tenant/2026/07/tenant-upload-july.xlsx",
  "fullPath": "/active/server/path/runtimeData/media/import/default/default/tenant/2026/07/tenant-upload-july.xlsx",
  "accessUrl": "/nodics/media/v0/content/tenant-upload-july",
  "checksum": "sha256-value",
  "status": "READY"
}
```

## Local development storage

```js
media: {
    storage: {
        defaultProvider: 'local',
        providers: {
            local: {
                enabled: true,
                service: 'DefaultLocalMediaStorageProviderService',
                basePath: 'media',
                baseUrl: '/nodics/media/v0/content'
            }
        }
    }
}
```

The local provider resolves `media` under `servers.default.storage.root`. The default layout is

```text
NODICS.getServerPath()/runtimeData/media/{purpose}/{tenant}/{enterprise}/{schema}/{yyyy}/{mm}/{mediaCode}.{extension}
```

For local mono-server development, that becomes:

```text
customer.project/envs/local/mediaServer/runtimeData/media/import/default/default/tenant/2026/07/tenant-upload-july.xlsx
```

Do not use a Nodics repository-root `runtime/` directory for uploaded files.

## Purpose-based media paths

The first storage-key segment is controlled by folder policy:

```text
importSources -> import
exportFiles -> export
cmsAssets -> media/content
productAssets -> media/product
default -> media/utility
```

Examples:

```text
import/default/default/tenant/2026/07/defaultTenantCsvData.csv
export/default/default/tenant/2026/07/tenantExportCsvData.csv
media/content/default/default/cmsComponent/2026/07/home-banner.png
media/product/default/electronics/product/2026/07/iphone-gallery.webp
media/utility/default/default/document/2026/07/kyc-proof.pdf
```

Partners can change purpose names through `media.folders.<folderCode>.storagePrefix`
or replace the key strategy when a deployment needs a different path shape.

## Absolute local or NAS-style storage

Use this only when operations owns the path, permissions, backups, and cleanup:

```js
media: {
    storage: {
        defaultProvider: 'local',
        providers: {
            local: {
                basePath: '/var/lib/nodics/media',
                baseUrl: 'https://media.company.example'
            }
        }
    }
}
```

For a future NAS provider, keep the same caller contract and change only the
provider configuration and provider implementation:

```js
media: {
    storage: {
        defaultProvider: 'nas',
        providers: {
            nas: {
                enabled: true,
                service: 'DefaultNasMediaStorageProviderService',
                basePath: '/mnt/nodics-media',
                baseUrl: 'https://media.company.example'
            }
        }
    }
}
```

## Cloud object storage configuration shape

The cloud providers are placeholders until their provider services are
implemented. Their configuration shape documents the intended extension point;
it is not a license to put cloud logic into Axis, CMS, Product, or nImport.

```js
media: {
    storage: {
        defaultProvider: 's3',
        providers: {
            s3: {
                enabled: true,
                service: 'DefaultS3MediaStorageProviderService',
                bucket: 'company-nodics-media',
                region: 'ap-south-1',
                baseUrl: 'https://cdn.company.example'
            },
            azureBlob: {
                enabled: false,
                service: 'DefaultAzureBlobMediaStorageProviderService',
                container: 'nodics-media',
                baseUrl: 'https://cdn.company.example'
            },
            gcpStorage: {
                enabled: false,
                service: 'DefaultGcpMediaStorageProviderService',
                bucket: 'company-nodics-media',
                baseUrl: 'https://cdn.company.example'
            }
        }
    }
}
```

Credentials must come from secure runtime configuration, IAM, managed identity,
workload identity, or another provider-owned secret lookup. Never put provider
secrets in frontend `.env`, source-controlled sample files, package metadata,
or generated documentation.

## Custom key strategy mapping

If a partner wants product media under a different path shape, add a strategy
service and map only the relevant folder:

```js
media: {
    storage: {
        keyStrategies: {
            productAssets: 'productCatalogMedia'
        },
        keyStrategyServices: {
            productCatalogMedia: 'CustomProductCatalogMediaKeyStrategyService'
        }
    }
}
```

The custom service must still return a provider-relative key and must reject
traversal, absolute paths, URL-like keys, and unsafe extension behavior.

## Upload request

```text
POST /nodics/media/v0/storage/upload
Content-Type: multipart/form-data

file=<tenant-upload.xlsx>
folderCode=importSources
formatCode=importFile
schemaName=tenant
enterpriseCode=default
name=Tenant import source
```

`nRouter` invokes the media route-declared parser. `media` parses and
validates the multipart request, stores the file through the configured
provider, creates a checksum, and persists the media record.

## Import-file upload followed by import execution

```text
POST /nodics/media/v0/storage/upload
Content-Type: multipart/form-data

file=<tenant-upload.xlsx>
folderCode=importSources
formatCode=importFile
schemaName=tenant
enterpriseCode=default
name=Tenant import source for July catalog refresh
```

The response gives Axis a media identity such as:

```json
{
  "code": "tenant-upload-july",
  "folderCode": "importSources",
  "formatCode": "importFile",
  "status": "READY",
  "checksum": "..."
}
```

Axis may display that result and ask the employee to continue. The next request
must go to the import authority with the media identity, not with a storage
path:

```json
{
  "source": {
    "type": "MEDIA",
    "mediaCode": "tenant-upload-july"
  },
  "definition": "tenantProfileImport",
  "importFinalizeData": true
}
```

`nImport` resolves the trusted media descriptor through `media`, copies or
streams the file into an import-run-owned staging directory, and then executes
the existing file import pipeline. Axis never sees provider paths.

## Authenticated media delivery

CMS, Product, Axis, or BackOffice media previews should be displayed through the
secured media delivery URL:

```text
GET /nodics/media/v0/content/{mediaCode}
Authorization: Bearer <employee-token>
```

The route reloads the media model, checks delivery policy, resolves the
provider-owned file on the backend, and streams bytes only when allowed. The
browser receives content, not the provider root or storage key.

`PUBLIC` media is a visibility value, not anonymous internet access. Public
website/CDN delivery requires a separate explicit public or signed route.
`PRIVATE` operational media, such as generated export files, may also be
downloaded through the secured attachment route when the UI needs attachment
semantics:

```text
GET /nodics/media/v0/download/{mediaCode}
Authorization: Bearer <employee-token>
```

BackOffice clients should fetch this route as a blob and save the response with
the returned `Content-Disposition` filename. They must not open private media
URLs in a new public tab. `SIGNED` media is deliberately not implemented as
flag-only behavior; add a real signed-token policy before enabling it.

## Unsafe request

```json
{
  "folderCode": "importSources",
  "storageKey": "../../server.js"
}
```

This must be rejected. Caller-provided storage keys are not authoritative unless an internal trusted service explicitly opts into a governed override.


## Inspect the exact asset in a publication review

A Process task supplies its declared Media publication/root/source identity. Read
`GET /library/publications/<publicationCode>/review?localeCode=en`, require exact
identity equality, and display the captured asset name/version/type/size. Only an
explicit preview action requests the secured `/review/image` endpoint. Check its
MIME, byte count and SHA-256 against the captured DTO before rendering as an image.
If the working asset changes, this review must retain the original captured copy.
Denial or failure offers read-only refresh/owner inspection, never current/public
bytes, another publication or automatic approval. Process alone rechecks decisions.

## Ownership across referenced Media transfer

A Product picture and a second Product can reference identical bytes. Replaying the first transfer must match its exact owner. A second owner cannot inherit rights via the checksum. A missing reuse flag remains false. No disabled provider is contacted during a summary read.

## Rights, transfers and cleanup

Removing a banner from a Staged page leaves its image in storage. If Online
or a rollback version uses it, preserve that use. After the last use ends, an
authorized employee can retire an eligible image. Confirm ordinary delivery stops
while the file remains. Only the [separate cleanup worker](../contracts/media-lifecycle-contracts.md#object-retirement-and-storage-cleanup)
can remove an eligible, exclusively owned file after the required checks.

Changing the destination implementation during the source read stops the copy. An unavailable preview blocks cleanup even when its candidate count appears to be zero.

## Asset intake and repair review

Inspect an intended use on Staged. Treat missing rights as a review request. Never retry an uncertain physical removal from the readiness hint.

## Staged image inspection and repair

Inspect the original use with use=intake. Request formatCode=thumbnail on the draft image route. For a cleanup review submit the exact candidate code as sourceCode. Reuse the dry-run reviewDigest in context. Query the same claim after an uncertain reply. Check mediaReadinessRepair and mediaUploadContract.
