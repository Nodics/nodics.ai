# Nodics documentation content

This configuration-and-content group owns the shared documentation scaffold,
cross-framework guides and explicit library composition. Projects may select
the group to expose optional documentation profiles. It adds no runtime APIs,
business services or frontend application, and selection never imports data.

Every document identifies its functional visibility boundary, such as
`nodics.foundation`, and its canonical implementing module, such as `database`.
The implementing module owns the records and unique assets. Functional grouping
governs Axis visibility and reading hierarchy, not physical record ownership.
Composition-only groups contain no importable data. `nodics.docs` is the explicit
shared-content exception; `nService` also retains guides for its own implementation.

`data/manifest.json` is the versioned release manifest. nImport imports the
content package into WCMS Staged through the governed content-pack process,
validating the contract version, content hashes, functional owners and document
IDs. Review and publication use the existing CMS, Process and Media owners.
Axis reads the access-filtered CMS projection, never repository files.

Before the first production release, the full library and each independently
selected dataset ship their latest reviewed records as `0.0.0`. The library
selects the same 62 capability owners. The optional Foundation reader selects
the same shared records that those 62 packs include. Separate Circa
documentation retains its own Site and source selection.

The current [Agora catalog owner](../nodics.accelerators/modules/agora/modules/agoraCatalog)
is `agoraCatalog`; the immutable documentary pack identifier is
`apparelProduct`. The Local quick-start belongs to nTooling and covers seven
Native backend receivers, separate Axis startup and trusted Profile sign-in.
The Engagement bridge hands intents to Communication, which owns rendering and
delivery.

The retained owner manifests and displaced source files live with each
module's test fixtures. The full-library review reconstructs previous graphs
and verifies the current baseline with the same nImport and source readers.
Existing installations require a normal Staged review and approved publication.
The [reader correction review](test/fixtures/documentationReaderCorrections/README.md)
assembles the proposed content-pack selection from seven owners and verifies
eight corrected article links and headings alongside the original Release 0.

Removing source routes does not withdraw earlier Online publications. Inspect
the previously delivered Electronics and Telco routes before any withdrawal.

Documentation is CMS data, maintained directly alongside the implemented
functionality in `data/docs-v001/records/documentation`. Pages, components,
navigation, access policies and publication metadata have one source of truth.
There is no separate Markdown authoring tree. `docs:generate` remains a
compatibility alias for read-only record validation; it does not regenerate prose.

Images live in `data/docs-v001/assets/documentation` with declared checksums and
Media records. Article image blocks use stable `mediaCode` references. Media owns
storage, access and delivery; CMS publication transfers referenced Media through
the existing Staged-to-Online process. Validation reports belong under
`test/reports`, not a second documentation source folder.

Canonical capability detail belongs with its backend module, and accelerator
guides belong with the respective accelerator. This package owns central
discovery and 29 cross-framework guides. The full-library manifest explicitly
composes module-owned packs; it does not retain copies of their article records.
Axis product documentation belongs to `nodics.platform/modules/axis`; real
customer/deployment differences belong to their customer backend owner.

Documentation is an optional `CONTENT_PACK` under `docs-v001`, not another
Init/Core/Sample import type. nImport stages only its declared files and assets.
The data import guide includes placement decisions, ownership and media flows,
cross-module references and a troubleshooting matrix. Reference validation checks
globally unique IDs/routes and owner-qualified anchors without installing packs.

Framework product guides include the [Circa/eWaste product journey](../nodics.accelerators/modules/waste/modules/eWaste/data/manifest.json),
with separate data/network, submission, staff/rewards, coupon commerce,
customization and deployment topics, plus exact collection, enterprise/staff,
source release, catalogue and configuration references. Five editable architecture
diagrams illustrate owner boundaries, journeys, record relationships and layers.
Product presentation does not transfer
runtime/data ownership out of the underlying framework and customer modules.
Source capability, staged qualification and published/live acceptance remain
explicitly distinct. Agora product guides follow the same depth/audience pattern.

The Agora catalog module owns the [Apparel product guide](../nodics.accelerators/modules/agora/modules/agoraCatalog/data/manifest.json).
Its existing `apparelProduct` content-pack identity, document route and publication
baseline continue to identify the same sealed release after the source move.

The `foundation` manifest section contains the shared CMS Site, templates,
navigation and cross-framework guidance. Each capability pack explicitly includes
that section and owns its articles, page links, search/publication metadata and
module-specific assets. Shared Media assets have one owner and stable references.
The `documentation` section composes the complete library. Axis exposes the full
library, foundation and module selections through ordinary initialization profiles;
each selection has its own import receipt and publication baseline.

Online navigation is filtered against the immutable published route list.
Missing optional references never install another pack implicitly. Owner-qualified
references and anchors are checked against the complete selected release graph.
The 14 newly added accelerator and capability guides have source-backed editorial
reviews in `test/evidence/draft-editorial-review-{a,b}-2026-10-07.json` and are now
Staged with active authoring routes. Review evidence is not a Process approval or
an Online receipt. Normal CMS and Media approvals still govern public delivery.

Source coverage defaults to metadata-declared module roots within this framework
checkout. It never auto-selects sibling customer/frontend repositories. To audit
another owner, pass explicit `--source-root`, `--catalogue` and `--output-dir`;
its report belongs to that owner and cannot overwrite Framework artifacts.
See the source-backed documentation coverage guide for invocation and boundaries.
`test/sourceCoverageScope.test.mjs` proves sibling independence and output isolation.

The framework library composes module-owned guides and independent optional
selections. Coverage closure uses canonical `sourceCoverage` declarations for the
17 previously open boundaries, including composition-only families and five
schema-defined Location capabilities. Such coverage documents source behavior;
it does not assert implemented orchestration, Online publication or live acceptance.
Each declaration binds at least three distinct section anchors, 800 words of
section content, a diagram, a table and two real non-data source files inside the
selected module. Other matches remain explicitly labeled mention-based triage.
`test/sourceCoverageClaims.test.mjs` rejects shallow content, missing anchors,
unknown states, missing/undeclared files and source-boundary escapes.

Shared provider and schema explanations may declare `sourceOwnership` with the
selected module, implementation maturity, canonical section anchor, two distinct
declared non-data source files, and an explicit ownership rationale. These appear
as `shared-guide-mapped` / `owner-reviewed-reference`, not validated depth. This
keeps cross-module explanations in one canonical guide without disguising
mention-only coverage. A completed writing batch does not close the semantic
review backlog or certify provider behavior, publication, or live acceptance.
Manual source-editorial reviews are aggregated in
`test/evidence/semantic-documentation-closure.json`. Closure is bound to the exact
backlog action, canonical article blocks/anchors and inspected source hashes;
changed inputs reopen the item. The report exposes semantic open/closed counts
separately from coverage triage. `test/semanticReviewContract.test.mjs` covers
stale content/source, scope drift, foreign owners, missing anchors and fabricated
status strings. This check validates evidence, not prose or deployment.

The 9 October 2026 frozen source and Axis setup reviews record two historical
files stored in Git. To reproduce those checks, read each file at commit
`3f5ab7b57dbae30e804f991aaac37a664bd5f404` from the Framework repository
and compare its SHA-256 with the original review. Current tests and data
imports do not require either file in the working tree.

```sh
git show 3f5ab7b57dbae30e804f991aaac37a664bd5f404:nodics.docs/test/evidence/cms-data-migration-preservation.json | shasum -a 256
git show 3f5ab7b57dbae30e804f991aaac37a664bd5f404:nodics.docs/test/evidence/documentation-publication-receipts-2026-10-07.json | shasum -a 256
```

Framework documentation Release 0 selects the latest eWaste guides and source citations.
The CMS import header selects a record family by schema and file prefix. Page
records bind the component slots and template. Route records bind a Site path,
channel, locale and access mode to the page. These roles also apply to older
sealed files that carry a generic component description.
Shared Foundation 0.0.3 retains its payload bytes. Historical release
tests use frozen, hash-qualified snapshots. Current editorial evidence records
the original action, current article sections and inspected source bytes; stale
evidence reopens the review. Import/export policy, Media cleanup and Cron routing
guidance now reflect their enforcing owners, and Installer metadata matches its
article. Source qualification and Online publication remain separate evidence.

The full Framework release gate runs this package's complete test command. Local
Framework citations use current files and anchors. Reference-only citations into
other repositories use article-bound, hash-qualified Git snapshots so a clean
Framework checkout is sufficient; they do not certify current customer behavior.
See `test/fixtures/externalSourceEvidence/manifest.json` for commits and scope.
