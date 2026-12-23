# nodics.wcms Contracts

This folder contains WCMS-specific AI/developer contracts.

Use root `AGENTS.md`, `nodics.wcms/AGENTS.md`, and
`nodics.foundation/modules/nSetup/llm/contracts` as the primary authority. Add a
local contract only when WCMS introduces durable rules for CMS records,
websites, pages, components, renderer mappings, publication, media, delivery,
or content lifecycle behavior.


## Explicit release contribution composition

Workflow discovers the CMS approval release from its first-use identity,
the deployed Staged decision bridge and the verified CMS Init manifest.
Media publication reviews use the deployed Media binding and verified Init
definitions. WCMS needs no group entry for either selection. Online admission
still requires actual destination ownership and the correct publication context.

Use keyed `data.dataReleases.contributions` only for a distinct selection.
Replace an owner's sections as a unit. A receiver can suppress a derived
Process recipe with an empty `processDefinitions` override.

Source visibility does not activate modules, install releases or grant permissions.
The selected immutable headers and existing nImport destination contract admit
only actual module/schema owners, or the explicitly configured owner installer.
Environment, tenant, lifecycle, publication, prerequisite and permission checks
remain authoritative. Existing manifest selection policies and checksums are
unchanged; this migration does not add startup profile selections or imports.
Later customer layers may narrow/remove sources through the same collection
operators, without copying framework defaults or enabling business capabilities.

The cross-group offline regression is
`nodics.commerce/test/frameworkReleaseContributionComposition.test.js`; it uses
real manifests/headers and isolated destination ports, including wrong-host,
Online denial, collection projection and no-autoimport checks.

## Foundation profile template

WCMS owns `data.dataReleases.initializationProfileDefaults.wcmsFoundation`.
It provides the content-authoring title, description and completion message,
and reuses nImport's existing foundation steps. A Staged deployment selects the
profile explicitly. Later runtime properties can override intended text or
release scope under the selected profile. Template availability grants no import
or publication authority.

## Receiver contribution default reuse

Use eligible access prerequisites and verified Workflow definitions first.
Reference an owner default through nConfig only when a separate selection is
necessary. Keep a narrower group composition explicit.
Preserve atomic replacement and all selected-owner/section and EXPLICIT gates;
available source defaults do not enroll or activate any receiver. See nImport’s
receiver contribution default contract.

## Registry authority contexts

The WCMS package owns the `wcms` authority context family for `STAGED` and
`ONLINE`. CMS, Media, Editorial and WCMS Experience declare direct participation.
The family also selects the shared Publish module and the active direct required
members of Discovery. A shared module participates only when the active owner
family is unique for the runtime's publication context. Registry labels keep
their existing `wcms.staged` and `wcms.online` values.

The other capabilities keep their ordinary authority contexts. Projects may
override an intentional exception through the existing nService configuration.
These labels do not grant route access, approve publication, or change signed
Profile grants.

## Online route admission

Active WCMS composition uses the resolved `ONLINE` publication context to
close `schemaApi`, `schemaMaintenance`, `dataImport`, and `mediaManagement`
at nRouter. This covers all routes carrying those categories, including generic
schema operations for co-located modules. Ordinary nRouter, nImport, and Media
category defaults apply in STAGED and OPERATIONAL WCMS publication contexts.
Other API categories retain their existing admission and permissions. A later
deployment layer may explicitly customize any category for a co-located capability.

Keep the Online data-import category closed during delivery-policy cutovers.
CMS immutable delivery and retained Media may read exact receiver-owned adoption
records. The existing nImport catalogue can qualify an EXPLICIT Online owner's
reference Sample by destination, version and checksum. Sample HTTP commands and
co-located controller dispatch both enforce the Online category denial.

An Online maintenance adoption requires the current signed human in the precise
tenant, the existing nAuth installer checks, and nImport's planned execution
and durable receipt on the Online receiver. Retain existing deployment
selections until each intended tenant has that evidence. The offline database
schema migration command has a separate purpose and supplies no Sample
adoption authority. Keep approval records and receipts under their existing
owners.

Governed file export remains a private receiver choice. Select the nExport-owned
exact category in a deployment that needs it. Category selection preserves
`export.run` and Media's separate download authorization.
