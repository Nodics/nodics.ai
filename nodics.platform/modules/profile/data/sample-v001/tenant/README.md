# Profile tenant file import Sample

Profile supplies CSV and XLSX examples for an operator-selected tenant import. The release targets the default tenant on Platform. The release catalogue uses the enabled XLSX header. The CSV header remains available for an explicit local-file demonstration. Each header selects its own records by filename prefix.

The source folder is `nodics.platform/modules/profile/data/sample-v001/tenant`. Its `headers/` and `records/` directories contain the declarations and sample inputs. For a local-file import, copy the chosen header and matching records to a disposable input folder with that layout. The local importer can move processed files. Use a disposable database when exercising the sample tenant records.

Axis file import uses the selected Enterprise to resolve the tenant. Its Workbench lists available schemas, and nImport prepares a run-local header for the chosen module and schema. Enterprise provisioning and assignment continue through Profile's governed operations.

The nImport parser contract checks CSV and XLSX decoding and the models passed to the schema pipeline. The archived Sample under `nodics.platform/modules/profile/test/fixtures/unreleasedPredecessor/tenantSample001/data` preserves the two malformed CSV rows and a text file with an `.xls` suffix for regression checks. The Excel adapter supports XLSX and XLSM workbooks.
