# nodics.docs Examples

This folder contains examples for framework documentation content ownership,
content-pack selection, release validation, and CMS import projection.

The implementing backend module owns each capability guide. `nodics.docs`
owns the shared catalogue and cross-framework guides.

For a framework product guide, follow `data/docs-v001/records/documentation/nodicsDocumentationComponentData.js`
and its six linked topics: explain users/outcomes, owner records and configuration,
screen/API flow, rejected/boundary/recovery behavior, worked custom project files,
preserved invariants and separate acceptance gates. Add stable catalogue metadata,
source evidence and public navigation. Edit the owning CMS component records,
update their search and publication projections, and validate the selected manifest
with `npm run docs:check`. For an immutable release, retain the predecessor and
prepare a forward release for the usual review and publication.
