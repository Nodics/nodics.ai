# jsonImport Module

**Maturity: Production-ready format capability** when used through the shared
governed import lifecycle. External source/transport maturity is evaluated
separately.

`jsonImport` provides JSON-specific import support for the `nData/nImport` capability. It registers `.json` files with the shared import engine, streams JSON arrays into model chunks, and sends those chunks into the import data handler selected by the import header.

Use this module for JSON parsing and chunking behavior. Shared import orchestration, tenant dispatch, diagnostics, run history, access policy, validation-only execution, rollback hooks, and remote-source governance belong to `nData/nImport/import`.

## Capability

The module contributes:

- `data.fileTypeProcess.json = 'jsonFileDataInitializerPipeline'`;
- `jsonFileDataInitializerPipeline`;
- `DefaultJsonFileDataProcessService`.

JSON input is expected to be an array stream compatible with `stream-json/streamers/stream-array.js`. Each array value becomes a model record. Invalid JSON and an object at the root return an invalid-request error. For a JSON export envelope, use its records array. Filesystem and owner-handler failures retain their original errors.

## Runtime Flow

1. The shared import module resolves a `.json` file to `jsonFileDataInitializerPipeline`.
2. `validateRequest` confirms `request.files` is an array and `request.outputPath` is present.
3. `processDataChunk` delegates to `handleFiles`.
4. Each JSON file is read as a stream.
5. `streamArray.withParserAsStream()` emits one array element at a time.
6. Before the next record would exceed `data.readBufferSize`, the processor submits the current chunk and waits for acknowledgement. A single oversized record proceeds alone.
7. Each chunk is assigned to `request.models`.
8. Import diagnostics increment `recordsRead` when diagnostics are active.
9. `request.outputPath.version` is set from file index and chunk version.
10. The import header's `options.dataHandler` pipeline processes the chunk.

## Configuration

Default configuration:

```js
module.exports = {
  data: {
    fileTypeProcess: {
      json: "jsonFileDataInitializerPipeline",
    },
  },
};
```

Chunk size is controlled by the shared `data.readBufferSize` property owned by the import lifecycle configuration.

The JSON reader streams array elements in source order. The routed tenant’s positive byte limit bounds ordinary chunks. A single oversized record is handled on its own. Each chunk is acknowledged before the next, and a parser or handler failure closes the stream and stops the remaining files.

## Extension Path

Projects may customize JSON import by:

- contributing import headers and data handlers for JSON payloads;
- overriding `DefaultJsonFileDataProcessService` in a later active module;
- adding schema validation, validators, interceptors, or transformation processors;
- adding project-specific tests for JSON payload shape and tenant behavior.

Keep cross-format import rules in the shared import module. JSON-specific behavior should stay in this module or in a later project override.

## Tests

The shared import suite runs the real parser against temporary files. Changes to parsing or chunking should add focused tests for:

- missing files and missing output path;
- non-array request file input;
- JSON array streaming;
- chunking by `data.readBufferSize`;
- diagnostics `recordsRead` increments;
- `request.outputPath.version` behavior;
- malformed JSON failure behavior;
- project override behavior.

Run:

```bash
npm run test:import
npm run test:basic
npm run quality:docs
```

## What To Avoid

Avoid:

- assuming JSON payloads are trusted because they are structured;
- bypassing schema and access-policy validation;
- loading very large JSON files fully into memory when streaming is required;
- changing chunk behavior without tests;
- putting project-specific transformation in the framework parser;
- editing generated import artifacts manually.

## Operations And Boundaries

Define encoding, size, record-count, malformed-input, batching, and partial-failure behavior for production workloads.

## Continue

- Import family: [nImport](../README.md)
- Shared engine: [import](../import/README.md)
- Data processing: [dataCore](../../dataCore/README.md)
- Public data guide: [How To Work With Data](https://github.com/Nodics/nodics.docs)

The service loads the ESM streaming parser dynamically while preserving its
CommonJS service export and Promise-based import contract on Node 22 and 24.
The parser stream receives file bytes directly; chunk dispatch still pauses
record consumption until the configured handler completes.
