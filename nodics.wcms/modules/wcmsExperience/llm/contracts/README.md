# WCMS Experience Contracts

These contracts document the first stable payloads for WCMS Experience resolution.

## Resolver request

See `experience-resolve-request.json`.

Supply `site` and `pageType`. The public controller selects Online delivery and admits the eight illustrated journey fields. Use `targetType` and `targetCode` to request a particular placement. When omitted, the resolver uses its configured fallback target type and code. The owning resolver also supplies defaults for `locale`, `channel` and `device`.

## Resolver response

See `experience-resolve-response.json`.

The example shows the `result` of the successful public response. Its slots are grouped by name. Each slot contains storefront-safe component projections with logical renderer keys and contract versions.

## Index document

See `experience-index-document.json`.

The example is the physical record written by Online publication for the same site and placement as the request and response. Its code identifies a generation and a position. Its source hash covers the reviewed route pins and projected placements. The resolver reads the completed generation and returns component fields to the storefront. Generation and site-owner identifiers stay inside the index. The example uses a fixed generation identifier so the three files can be verified together.

## Developer implementation contract

See `developer-implementation-contract.md`.

This file provides the low-level implementation contract for ownership, module dependencies, lifecycle, resolver request and response shape, indexing, preview safety, performance limits, and extension rules.

## Governance contract

See `experience-governance-contract.md`.

This file freezes lifecycle, authority, security, performance, renderer compatibility, preview/Online split, idempotency, rollback, and documentation requirements before deeper implementation.

## Receiver contribution defaults

wcmsExperience owns the complete reusable section lists at `data.dataReleases.contributionDefaults.wcmsExperience.accessDefinitions`.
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
of these generic defaults. See [nImport's contract](../../../../../nodics.foundation/modules/nData/nImport/import/llm/contracts/import-release-contracts.md#receiver-contribution-defaults) for successful,
rejected, narrowing/removal and no-execution examples.
