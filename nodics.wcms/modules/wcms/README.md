# wcms Module

`wcms` owns workflow-enabled CMS behavior. It depends on `cms` and adds the module space for content workflows, workflow-aware schemas, services, pipelines, interceptors, and tests.

Use this module when content behavior needs workflow governance. Plain content structures and CMS lifecycle behavior belong in `nodics.wcms/modules/cms`.

Workflow content changes must preserve source definitions, validation, auditability, tenant isolation, and rollback expectations.

Required Init releases are installed by the framework before listeners and READY,
never by a second WCMS ready-phase import. The compatibility startup helper uses
the canonical release installer, retaining destination, immutable-version and
already-CURRENT guards. See [the startup contract](llm/contracts/README.md#canonical-startup-installation).

## Publication review

CMS contributes the `cmsPublicationApproval` Process definition through its
[Init manifest](../cms/data/manifest.json). Its review task requires
`cms.publication.approve`. Process sends the decision for the original
publication, definition, version and instance to CMS Staged. A draft save alone
does not request review or publish a route.

The [CMS decision handler](../cms/src/service/publication/defaultCmsPublicationWorkflowCallbackService.js)
checks the signed Workflow caller, tenant, exact publication revision and
recorded Process binding. Rejection records the decision. Approval uses the
nPublish lifecycle to deploy the reviewed immutable manifest to its selected
Online receiver and records the target version. An identical replay must
match the original journal. Operators can extend the Process definition
through its existing release lifecycle and keep the final decision with CMS.

## Startup import

Framework startup waits for nImport to install each selected mandatory Init release before opening listeners. Projects select releases through the existing nImport policy and the owning data manifest.

An extension that calls `wcms.importStartupData()` directly uses the settings in this module’s `config/properties.js`. Setting either `wcmsStartupImport.enabled` or `wcmsStartupImport.importInitDataOnReady` to `false` skips that explicit call. With both enabled, the helper passes the active modules, configured default tenant and `wcmsStartupImport.source` to nImport. The source identifies the caller. The installer still enforces the release destination, receipt and replay checks.

## Delivery on a fresh receiver

CMS serves immutable content and Media retains published versions automatically on participating receivers. Skip maintenance during normal setup. No delivery Sample, extra permission or outage is required. An existing denial still stops delivery.

## Optional maintenance for an independently supplied release

Only use the signed command for an independently supplied, explicitly selected release. The loader checks the exact release and pins before checking stopped ports or launching the worker. Leave Profile running. After changing Framework or project source, build the selected receiver with its normal project build command and current release sources before starting maintenance. The normal startup manifest validator also runs in the maintenance process. The command starts the receiver through its normal Framework launcher, verifies each reviewed release through its owners, reports its durable receipt, and shuts down the maintenance worker. Restore the ordinary receiver launcher afterward. All normal startup checks and the Online `dataImport` denial apply.

From the customer project root, invoke the installed Framework's `nodics.wcms/modules/wcms/src/service/maintenance/defaultWcmsDeliveryMaintenanceCommand.mjs` with `--environment`, `--server` and `--mode=preflight` or `--mode=execute`. For one instruction, pass `--enterprise`, `--release`, `--version` and `--checksum` using the `--name=value` form. Supply the signed human access token on private standard input. For a group, omit the four single-release options and pipe a private JSON array of objects with `enterpriseCode`, `releaseCode`, `version`, `checksum` and `token`. Each instruction uses its own current human and Profile resolves the Enterprise placement.

An execute pass preflights every selected release at its point of use. Each printed `WCMS_RECEIVER_APPROVAL` row describes one verified result. On interruption, review the emitted receipts and restart with the original exact releases. A revoked or changed decision holds the operation. Keep tokens in a protected pipe and retain only the bounded outcomes in the operations ledger.
