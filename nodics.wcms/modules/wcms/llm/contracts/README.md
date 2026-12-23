# wcms AI Contracts

This folder contains module-specific AI/developer contracts for `nodics.wcms/modules/wcms`.

Use these files for rules that are more specific than root `AGENTS.md` and the module `AGENTS.md`, especially extension boundaries, override expectations, testing rules, security constraints, and generated-artifact responsibilities.

## Canonical Startup Installation

Required Init installation belongs exclusively to the framework's awaited
`DefaultDataReleaseService.installStartupReleases` call in `initFramework`, before
mandatory bootstrap, credentials, listeners and READY. WCMS `postInit` must not
register another import in the tolerant runtime-lifecycle `ready` phase. Failed
mandatory installation propagates through existing startup cleanup; do not change
generic lifecycle tolerance or introduce a second required phase/registry.

The exported `wcms.importStartupData` compatibility helper delegates only to the
selected canonical release owner. It must not invoke `importInitData` directly,
force CURRENT replays, override destination selection or swallow installer errors.
The existing `wcmsStartupImport` helper reads `enabled`,
`importInitDataOnReady` and `source`. It awaits the canonical release owner.
The framework's mandatory path uses nImport's startup policy directly.
A missing canonical owner rejects. Projects customize immutable releases and
the existing nImport policy.

`test/axisContentCatalogDataContract.test.js` composes actual framework startup,
WCMS finalization and canonical discovery/installation of the actual Axis Init
sources with offline receipt/import/auth/listener ports. It proves first install,
repeat no-op with unchanged receipts, Online destination rejection, checksum drift,
RUNNING rejection and mandatory failure blocking listeners/READY. It performs no
runtime imports or database writes and is not live acceptance evidence.

## Signed Online maintenance for delivery policies

The local maintenance command accepts an exact release code, version, checksum, receiver and Enterprise. WCMS qualifies exactly one EXPLICIT reference Sample carrying the CMS immutable delivery and Media retained publication decisions. Profile resolves the authenticated Enterprise’s current tenant. nAuth checks the signed human, permissions, decision digests and revocation. nImport preflights and executes the selected release through its existing installer and records its normal receiver-local receipt. Execution and repeat use require fresh signed authority and exact durable results. The Online import category remains closed throughout.

A fresh receiver needs no Kickoff delivery Sample. CMS and Media enforce immutable delivery and retained versions in every partition. Only the exact tenant's history is read. Absence never enables mutable delivery, cleanup or customer uploads. Keep maintenance available for independently supplied releases under the same signed checks. Do not import test evidence.

Use the existing nImport source projection to eliminate missing, incompatible or changed selections before checking the maintenance window. Only public coordinates enter that projection. A single release is checked before private input. Group input is parsed privately to derive its coordinates. Discovery grants no authority. Recheck the original Enterprise, receiver, exact two decisions, revocations and receipt through the signed owner path.
