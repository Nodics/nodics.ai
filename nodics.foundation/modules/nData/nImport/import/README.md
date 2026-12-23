# import

Import owns seed packs, media uploads, header validation, dispatch and execution history.
Functional modules own the data, schemas and business validation.

Ordinary history returns the routed tenant’s runs, newest persisted `created` first
with `code` as a tie-breaker. The API maps `limit` and `skip` to generated paging and
honors explicit owner sort and paging. The stored `importRun` model has no generic record routes. Strict maintenance journals use a separate
internal read and write path. [Installed migration journal](llm/contracts/installed-migration-journal.md)

For a new setup, follow [owner manifest selection](llm/contracts/import-release-contracts.md#from-an-owner-manifest-to-execution)
from direct import or Guided setup. For an interrupted operation, inspect its
existing receipt before continuing. [Retained source roots](llm/contracts/README.md#retained-source-roots)
are private historical evidence and stay outside ordinary release selection.

## Developer Notes

Media imports require one confirmed active definition matching the routed
tenant and code. Each run privately stores its source, generated header,
finalized output and archives. Unchanged retries preserve bytes. Changed
headers or sources require new runs. Unconfirmed header or data archives fail the run.

Read the exact Staged revision through the uncached generated service.
Check selector and tenant. Only confirmed absence permits the initial version.
Counter retries reuse the request’s original revision despite later edits.
Revocation and retirement retain independent write checks.
[Revision verification](test/contentPackVersionReconciliation.test.js)

- Governed BackOffice validation and installation use the typed nImport
  controller on the selected runtime. Co-located dispatch retains the signed
  human and route admission. Peer dispatch uses verified HTTPS. Raw model events
  cannot authorize writes. Select the owning receiver for the release. [Co-located dispatch contract](llm/contracts/import-release-contracts.md#governed-co-located-release-dispatch)

- Platform administrators can validate and install the tenant-local Sample Import
  Operator group through the secured Init sample-operator commands. Profile
  resolves the exact business enterprise and verifies the original administrator.
  nImport installs the existing group release. Assign the responsibility separately
  through Profile.

- `DATA_RELEASE` prerequisites pin an exact owner, section, version and checksum.
  Init alone runs at startup. The planner separates selected roots from prerequisites,
  checks the required partition and admits inactive contributors only when their data
  targets an active owner. A CURRENT receipt with source drift requires review.
  [Exact release prerequisites](llm/contracts/import-release-contracts.md#exact-release-prerequisites)
- For a successor migration, suppress `types.init.startupExecution`, keep Init
  enabled, migrate the authority default partition before dedicated tenants, and
  restore startup. [Existing installation maintenance](llm/contracts/import-release-contracts.md#existing-installation-maintenance-sequence)
- Startup derives access profiles from active owner manifests and the Operational
  Profile receiver. A nonempty `types.init.startupProfileSelections` supplies an
  explicit deployment override. Both paths preserve owner admission and receipts.
  [Governance defaults and selections](llm/contracts/inherited-governance.md)

- A selected import header contributes records using its declared prefix or its dataset name.
  Sections sharing a source folder can explicitly share a file. Each section excludes files
  claimed only by its siblings. At least one of its own declared files must still exist.
  Discovery reads asset descriptors only for Media datasets and follows the exact
  release-relative asset path. Private bootstrap fields are read during import execution.

- Custom owner installers read fixed JSON payloads through
  `DefaultDataReleaseService.readContributionPayload(contribution, installerCode, payloadName)`.
  It requalifies the exact current release and destination, rejects symlinks and
  ambiguous basenames, and checks all declared bytes before returning detached JSON.
  Layered limits default to 1 MiB per selected file and 8 MiB per contribution;
  unrelated source-root assets are excluded. See the
  [payload contract](llm/contracts/import-release-contracts.md#custom-contribution-payloads).

- Single-record `update` headers preserve the generated owner's `model` contract;
  ambiguous batches reject before mutation. See the
  [dispatch contract](llm/contracts/README.md#generated-update-dispatch).

- Terminal model authorization denials retain their original error beneath a fixed
  `ERR_IMP_MODEL_<STAGE>` diagnostic. Stages are recorded privately by the exact
  model pipeline request, consumed after dispatch and contain no record values.
  They identify a boundary without asserting a write outcome or permitting replay.

- Import phases retry only explicit owner-declared dependency/safe-transient
  failures with `NOT_APPLIED` write outcomes. Unknown outcomes, authorization,
  credential, validation and concurrency refusals are terminal. The outer loop
  honours file-header/config fail-fast policy and preserves successful-row
  processed keys. See [phased retry admission](llm/contracts/README.md#phased-retry-admission).

- Managed-counter `saveAll` data files omit technical revisions. The importer
  captures each record's original token through generated reads and generated
  CRUD initializes/increments it. Same-request retries retain that snapshot;
  concurrent edits fail for review. Business versions and release checksum
  rules remain unchanged. Other operations on managed schemas fail explicitly.

- Add import headers, processors, validators, and adapters in the owning module or project layer.
- Keep import runs idempotent and auditable.
- Do not send local filesystem paths from Axis; use governed upload/media references.
- Keep tenant precedence, publication state, checksum, and rollback evidence explicit.

Media imports and saved file templates honor the target schema’s read-only declaration.
The receiver checks the effective owner schema again when it processes a media run.
Use the owning business operation to change those records.

Require missing Media fields only without a nonempty schema default.
Save applies defaults and audit timestamps. Validation never evaluates providers
or changes source. Unknown fields and missing query identities fail.
Confirm persistence separately after a dry run.

## Release Readiness Contract

Conventional discovery ignores only undeclared folders containing no files after
safe containment and symlink inspection. Empty directory scaffolding left by a
source refactor is not a release. Explicit manifest sections, descriptor-only
folders, malformed manifests and unsafe or nonempty sources retain normal
validation and visible failure evidence. This discovery rule never changes an
installed receipt, imports records or permits zero-work installation. See the
[discovery contract](llm/contracts/import-release-contracts.md#empty-conventional-source-folders)
and `test/emptyConventionalReleaseDiscovery.test.js`.

Release planning and execution require capability-owner
[target admission](llm/contracts/README.md#release-target-admission-and-partial-recovery)
before installation claims or row dispatch. This never grants permissions,
replaces row validation or makes partial imports atomic.

The backend data-release catalogue owns readiness; Axis renders it without
inferring state from source folders or browser state. The
[module release contract](llm/contracts/import-release-contracts.md#module-release-manifests)
defines bounded blocker fields, shared severity vocabulary, capability grouping
and permitted repair operations.

Readiness is derived from the available release, installed receipt, active run
state, optional manifest capability metadata, and optional release descriptor
metadata. Common state mapping is:

| Release status | Business status | Typical next action |
| --- | --- | --- |
| `CURRENT` | `PREPARED_STAGED` | No import action required |
| `RUNNING` | `PREPARING` | Refresh readiness |
| `NOT_INSTALLED` | `NOT_PREPARED` | Prepare capability |
| `UPDATE_AVAILABLE` | `NEEDS_ATTENTION` | Update release |
| `FAILED` | `NEEDS_ATTENTION` | Retry failed import |
| `DOWNGRADE_AVAILABLE` | `NEEDS_ATTENTION` | Review installed version |
| `INVALID_RELEASE` | `NEEDS_ATTENTION` | Repair release manifest |

Repair metadata is guidance, not authority. nImport owns install/update/retry;
BackOffice owns orchestration, locks, receipts and audit. Invalid source releases
require owner repair, not automatic browser repair or a project-owned importer.

## Optional Release Descriptor

A release source root may include `release.descriptor.json` when the business
capability cannot be safely derived from the generated manifest. The descriptor
is not import payload and is excluded from release file expansion and checksum
calculation.

For aggregate manifests, declare section metadata under
`sections.<sectionCode>.capability`:

```json
{
  "sections": {
    "commerce": {
      "capability": {
        "code": "agora.apparel",
        "displayName": "Agora Apparel",
        "type": "ACCELERATOR",
        "group": "PROJECT_ACCELERATOR",
        "businessOutcome": "Prepare storefront commerce data."
      }
    }
  }
}
```

Allowed capability fields are `code`, `displayName`, `type`, `group`,
`extendsCapability`, and `businessOutcome`. Values must be bounded,
client-safe, and free of secrets or environment-specific runtime values. The
descriptor describes data intent only; framework logic, runtime configuration,
operator state, approval tasks, endpoints, and credentials belong to their
owning modules and configuration layers.

## Documentation

The [manifest](data/manifest.json) selects the current immutable documentation:

- [Import, export and migration guide](data/docs-v001/records/documentation/importDocumentationRelease004ComponentData.js)
- [Release contracts](llm/contracts/import-release-contracts.md) cover prerequisites,
  staging, media boundaries, layered composition, receipts and recovery.
  Cross-framework TEE/DEAP guidance is discovered through the `nodics.docs`
  catalogue, not a parallel Markdown authoring tree.

Guided setup uses the same [manifest and installation receipt checks](llm/contracts/import-release-contracts.md#guided-setup-receipts) as ordinary imports. The selected profile supplies the releases and prerequisites.

## Verification

See the [validation and operational safeguards](llm/contracts/README.md#validation-and-operational-safeguards) for exact admission, failure and recovery boundaries.

Run the affected owner tests, `npm --prefix nodics.docs test` and `npm run quality:docs`.

## Recorded release preparation

Operators can continue an exact Init, Core or Sample install one release at a time. After interruption, inspect the original plan and receipt before retrying. [Recorded release preparation](llm/contracts/release-execution-continuation.md)

Readiness repair uses the same checkpointed release execution. Its provider rechecks native import permission before preview, mutation and replay; only verified owner completion closes the BackOffice receipt. Reconciliation reads the original plan and installation evidence without dispatching another import.

Implementing modules own their receiver sections. Manifest-selected Init profiles can discover bounded peer recipes. Verified activation routes supply additional Profile access roots and optional Workflow packages without granting execution. Explicit receiver selections take precedence. [Receiver contribution defaults](llm/contracts/import-release-contracts.md#receiver-contribution-defaults)

## Record estimates during validation

An Init preview can include counts of records to create, update, keep or review. A release with no verified count remains release-only. See [owner preview rules](llm/contracts/import-release-contracts.md#reference-record-previews).

## Resume a recorded preparation

As the original operator, open Recorded preparations on the same receiver.
Refresh reads receipts. Confirm uncertain results separately. Continue advances
one pending release after verifying prior and current installations. Missing
receipts, changed sources or revoked permissions require owner review.
Elapsed time never authorizes retries.

See [release execution](llm/contracts/release-execution-continuation.md) for checkpoint and owner repair rules.

- [Keyed record preview](llm/contracts/README.md#keyed-record-preview). Count keyed saves only through the target schema preview declaration and authorized signed manifest selection.

## Import working files

[nImport workspaces](llm/contracts/import-release-contracts.md#import-working-files) default to `runtimeData/import/`.
Media owns retained files separately.
