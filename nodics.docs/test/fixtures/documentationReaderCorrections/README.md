# Documentation reader correction candidate

The seven capability owners retain their source members and exact draft manifests under their own `test/fixtures/documentationReaderCorrections` directories. The aggregate review selects those seven successors and the other 55 original owners. Eight article changes repair six broken internal link occurrences and two conflicting heading IDs. Every other article body retains its original checksum.

From the `nodics.ai` checkout, supply an existing empty directory outside the repository to the materializer.

```sh
node nodics.docs/test/fixtures/documentationReaderCorrections/materialize.mjs /path/to/empty/review/nodics.ai
node --test nodics.docs/test/documentationReaderCorrections.test.mjs
```

The resulting source checkout exposes `nodics.docs/data/manifest.json#documentationReaderCorrections` and seven owner selections of the same name. The content-pack version is `0.0.12`. Normal source resolution also retains `documentation@0.0.0` at its original recursive checksum. The materializer validates the exact bytes, all standalone content packs, and both complete library selections. It uses the existing content-pack implementation and only writes to the empty review directory.

A reviewer can inspect the candidate in this checkout before promoting its selected manifests under the release owner’s procedures. The shipping selector remains at Release 0. Existing installations need the normal Staged import, independent Process review, approval, Online publication and Nexus readback. The test records source preparation only. A release ID or an unchanged route does not establish any of those operations.
