# Nexus Data Lifecycle

The server names describe the Native Local deployment. nImport checks the selected schema owners and publication context when it admits a release.

| Release | Physical source | Lifecycle | Import runtime | Online visibility |
| --- | --- | --- | --- | --- |
| `nexusCorporateSite` | `data/sample-v001/content/{headers,records}/wcms` | `PUBLISHABLE` | `wcmsStagedServer` | Atomic CMS Site publication through `nPublish` |
| `nexusEditorialSource` | `data/sample-v001/content/{headers,records}/editorial` | `PUBLISHABLE` | `wcmsStagedServer` | Editorial publication through `nPublish` |
| `nexusEngagementOperational` | `data/sample-v001/content/{headers,records}/engagement` | `OPERATIONAL_VERSIONED` | `processServer` | Engagement-owned public APIs expose eligible projections; no WCMS copy |
| `nexusCorporateMediaReferences` | `data/sample-v001/content/{headers,records}/media` plus `data/sample-v001/content/assets/nexus-cms-media` | `PUBLISHABLE` | `wcmsStagedServer` | Media references publish through `nPublish`; physical media is transferred by nMedia policy |
| Expected Online projections | `test/expectedOnlineProjections` | `TEST_ONLY` | Never imported | Acceptance comparison only |

Rules:

1. `wcmsOnlineServer` never imports a Nexus source release.
2. Nexus and other public applications discover only Online CMS endpoints.
3. Axis authors against Staged and initiates governed publication; it does not
   select arbitrary releases, runtime targets, or approval outcomes.
4. Operational customer records such as submissions, consent, and orders must
   never enter a publishable release.
5. Removing a file from a later release does not delete records. Publishable
   removal uses unpublish/retire; operational data follows its owning service's
   retention contract.
6. Repository tooling and AI agents use Nodics APIs or services for all data
   operations and never perform direct database CRUD or database inspection.

The `nexusCorporateMediaReferences` Sample 0.0.4 locates a Media asset by code inside the import's selected tenant. The MediaReference dataset retains its authored code and tenant selector. The same 37 assets and their bytes are included. An existing 0.0.3 receipt remains historical evidence, and an administrator can review the successor through the existing Staged release process.

Editorial Sample 0.0.4 and Media Sample 0.0.5 add source documentation to the localized articles and component media bindings respectively. Their business records and destinations are identical to the preceding releases. The classification test reconstructs each predecessor using its original source and checksums.

The Corporate Site Sample 0.0.6 declares the `shell` slot used by the corporate header and footer. Its main section group admits the Solutions component. Page Designer validates the 31 shipped page compositions against these owner records. A new page can use the main slot on its own. The 0.0.5 checksums and changed sources remain in the owner replay fixture.

Editorial Sample 0.0.5 keeps the eight articles in their authored record order. The expected Online projection uses that order directly. The 0.0.4 fixture retains the former sequence field and source checksums for historical replay.

Engagement Sample 0.0.2 retains the four published testimonial projections and their original attribution. The public Engagement API delivers attribution covered by current consent. Nexus reads any portrait from that attribution. The public CMS component provides a localized section heading and empty state. Published attribution and portrait references come from the current consent-bearing Engagement response. The 0.0.1 fixture preserves the original import source and checksums.

Media Sample 0.0.6 corrects 16 usage references using the existing featured-article and CMS component relations. That release retained three illustrative portraits on the CMS testimonial component. All 37 reference codes retain their identity and start inactive, pending rights review. Components that share an image retain their individual CMS media bindings. Choosing a single approval target for a shared image requires the asset owner’s decision. Storage ownership and rights approval are separate from these usage references.

Corporate Site and Media Sample 0.0.8 remove illustrative names, quotations and three portrait bindings from the authored corporate component and both localizations. The historical Media records and references remain inactive. Versions 0.0.6 and 0.0.7 can replay their exact sources. An existing Online publication retains its immutable bytes until the site owner reviews and publishes a corrected composition.
