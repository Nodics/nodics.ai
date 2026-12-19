# Nexus Data

`nexus.web` is the reusable Nexus accelerator content pack that contributes the corporate
Nodics Nexus Site, content catalog, page composition, navigation, renderer
keys, and public media policy. Reusable schemas and runtime behavior remain
owned by Nodics Catalog, WCMS/CMS, Media, Localization, and Publishing.
The package declares source-only ownership so selected runtimes can discover
its data releases locally without creating a peer endpoint for the content pack.

The physical layout keeps release source separate from runtime destination:

- `data/sample-v001/content/headers/wcms` and
  `data/sample-v001/content/records/wcms` contain publishable CMS Site content
  imported only by `wcmsStagedServer` and promoted to Online only through
  `nPublish`;
- `data/sample-v001/content/headers/editorial` and
  `data/sample-v001/content/records/editorial` contain publishable Editorial
  authoring records for the Staged runtime;
- `data/sample-v001/content/headers/engagement` and
  `data/sample-v001/content/records/engagement` contain immutable-versioned
  Engagement data for the runtime that owns the selected schemas. In Native
  Local, `processServer` owns this import.
- `data/sample-v001/content/assets/nexus-cms-media` contains the release-owned
  physical media files referenced by Nexus media records;
- `test/expectedOnlineProjections` contains acceptance expectations and is
  never runtime-importable.

These are governed seed/import payloads for the reusable Nexus website
accelerator. They are not a static-site authoring model and are not the
standard way partners should maintain live content. See
`LIFECYCLE.md` for the executable classification matrix.

Application-specific documentation is module-owned CMS data, maintained directly
under this module's governed `data/` release and declared in an immutable,
destination-qualified manifest section. Images are release assets and Media
records referenced by `mediaCode`; no separate `docs/` authoring tree or prose
generator is required. Customer-wide setup and runtime guidance remains in the
customer repository's CMS data; executable renderer code remains in the
independent `nodics.nexus` frontend.

Verify the release contract with:

```bash
npm test
```

The isolated `test/nexusReleaseClassification.test.mjs` also guards immutable
manifest version, lifecycle and destination classification without a customer
checkout. Customer tests own the release pins selected for their deployment.

The manifest exposes six destination-qualified business releases.
The Media release retains 12 CMS component uses and eight Editorial covers.
The optional intake adds the other 72 CMS uses. All 92 reference actual
placements and start inactive. Historical placeholder owners and unused
Testimonial portrait bindings stay out of new imports. Existing Media
decisions and consent remain with their owners.

`nexusCorporateSite`, `nexusEditorialSource`, and
`nexusEngagementOperational` are independent of `nexusCorporateMediaReferences` and the optional `nexusEditorialImageSet` and `nexusMediaIntake` selections. It includes accelerator-owned reference CMS
contracts for Editorial listing/detail pages and all nine standard Nexus
Editorial renderer mappings. It excludes Online projection fixtures, Wiki
documentation, customer submissions, and commerce-demo data.

Partners and project teams should customize live application content through
Axis, Schema Workbench, Page Designer, and governed data import/export
operations. DevOps may use physical data packs for bootstrap, migration,
environment promotion, or controlled sample data only. Executable renderer code
never belongs in this data module.

### Product portfolio

The corporate CMS composes three levels: the homepage product section, `/products` comparison dashboard, and individual pages for Waste Management (showcased through Circa), and Agora Apparel. `/solutions` holds the Task Execution Engine and Data Engineering concepts separately.

`nexusProductPortfolioType` and `nexusProductStoryType` are rendered by `nodics.nexus`; product copy, routes, gallery references and adoption boundaries remain in the WCMS authoring records. The thirteen `nexusProduct-*.png` assets are signed-out captures of running local reference applications (desktop 1440×960, mobile 390×844), with sample content. They illustrate the available experience and do not establish production payment, carrier, transport or partner readiness.

The Solutions overview and `/solutions` detail page use `nexusSolutionsType`.
WCMS owns their copy, conceptual flow labels, use cases, proposed scope, outcomes,
and engagement stages. The Nexus frontend supplies the allowlisted visual
renderer. These entries describe directions for discovery and do not represent
qualified packaged applications or production deployments.


This module explicitly participates in Application Builder through
`nodics.applicationBuilder.dataPack: true` in its package metadata. The owning
customer project declares frontend, domain and preset choices. Preserve the
module's existing import-manifest and content ownership rules; Builder metadata
does not import, publish or validate this module's live data.

The unreleased v001 baseline consolidates corporate repairs and final copy into
the original records. Separate update/proof releases are not shipped. Editorial,
Engagement, Media and optional documentation retain their own lifecycle lanes.
Source consolidation does not rewrite installed receipts or authorize live replay.
Derived component-media records exclude retired source components; surviving
binding codes and exact source checksum validation remain stable.

Select **Nexus Editorial Source** in Axis for WCMS Staged. Editors can choose
**Nodics Architecture Notes** in the Series field. The News article about the
Nexus editorial release includes Arabic draft copy alongside its English source.
Review the Arabic text in Axis and mark it ready before requesting bilingual
publication. An import creates no reviewer decision or Online article.
A completed receipt for earlier source bytes still requires owner reconciliation.

Publishable sample releases declare `selectionPolicy: EXPLICIT`. Operators select and validate these releases through nImport or Axis before Staged preparation; they are never implicit startup or default selections. Publication approval remains separate.

The fresh, unreleased corporate baseline explicitly binds `nexusCorporateSite` to the `default` enterprise and its CMS authoring records to `nexusContentCatalog`. Pages, routes and navigation retain Site scope; reusable components, templates and media bindings retain Catalog scope. This source declaration does not adopt installed unowned content or grant access; Designer still requires Profile authorization and matching ownership.

The CMS Designer configuration exposes Heading and Body text for hero/content
sections and bounded editable Cards for card grids. Required base headings and
card details are checked by CMS before writes. English and Arabic variants follow
the component type localization schema; the UI does not invent translations.
Nexus rendering consumes the canonical `title`, retaining `heading` as the legacy
fallback. These presentation descriptors do not publish any source content.

Entered translations stay DRAFT until explicitly reviewed and marked READY.
Designer publication readiness reports unreviewed translations before creating a
publication request; the publication adapter independently requires READY versions.
Initial route version `0` remains part of the generated publication identity.

The unreleased Editorial source baseline imports article masters as DRAFT without workflow, approval or publication evidence. Ready sample localization copy does not approve an article. Operators validate and submit each draft through Editorial, review through Process, and inspect the actual nPublish request before claiming Online delivery. This source correction does not rewrite installed records or receipts.

Earlier corporate source release 0.0.4 added the normal Arabic `/` route with the same page/component identities and 34 reviewed English/Arabic component variants. CMS owns localized-property validation and Process approval remains required before Online delivery. The published header owns language choices; Arabic links name English-only detail and guide destinations. The source advance does not rewrite installed receipts or authorize automatic replay.

Release 0.0.5 preserved those business values and introduced the required
copyright header. The current CMS baseline reads the selected corporate Site
version from the module manifest. Operators validate that release through
nImport and review publication separately. The earlier 0.0.4 receipts retain
their original version and checksum.

Component type declarations are imported before variants using the canonical numbered type source. The immutable release manifest orders dependencies before localized records; a failed installation never changes Online content or its approval.

Home product links, contact anchors, ecosystem statements and form captions are published localized CMS properties. The frontend owns translated interface labels and preserves locale on Editorial detail links.

Designer defaults use the canonical localized `heading` property for content sections and card grids, and `title` for hero blocks. Keep these fields aligned with the content type schema and frontend renderer; customer overlays only supply intentional overrides.

Historical release 0.0.3 gave Editorial and Media independently checksummed Staged rows. Corporate Site edits take effect in those lanes when their owners review and release the corresponding localizations or component media bindings. Existing article, component and media identities retain their original values.

## Contact and testimonials

Import the Nexus Engagement Sample for the Contact form through the configured
Engagement receiver. A new site starts with an empty testimonial section.
A real participant and reviewer must supply the exact permission and approved
wording. No testimonial projection, portrait approval or fictional consent
is imported. See [release history](LIFECYCLE.md).

## Guest notes

The Contact form receives private notes. Publication requires separate [signed participant evidence](llm/contracts/README.md#guest-testimonial-notice). The Sample supplies no consent.
