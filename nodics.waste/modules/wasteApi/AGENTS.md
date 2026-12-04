# wasteApi Agents

Follow the parent contract: `../../AGENTS.md`.
Follow global guidance: `../../../nodics.foundation/modules/nSetup/llm/ai-enablement-index.md`.

`wasteApi` owns generic Waste API route declarations. Routes must stay
resource-oriented and secured; they must not use partner names or role words as
ownership.

Business Workbench routes follow the [Waste Core scope contract](../wasteCore/llm/contracts/business-workbench.md).
Keep discovery, descriptor module identity and search routes on `wasteApi`.
Require signed human access tokens and owner permission/scope admission; never
enable generic schema grants or expose raw provider queries as a fallback.

Installed evidence uses only the bounded, permissioned inspection operation.
Preserve [Waste Core's inspection contract](../wasteCore/llm/contracts/README.md#installed-evidence-inspection),
effective service resolution, authenticated tenant, and transaction redaction.
Do not enable broad schema routers or add a project-specific migration API.

Impact facade changes must preserve effective SERVICE resolution, asynchronous
provider results, and trusted controller tenant context. Do not use body fields
to select an impact provider or runtime configuration.

Waste supplies the shared category `wasteInternal`.
Deployment overrides belong at the layer that needs different behavior.
Preserve nRouter enforcement and independent route authorization. See [exposure ownership](../../../nodics.foundation/modules/nRouter/llm/contracts/README.md#capability-owned-exposure-defaults).

## Canonical Waste Acceptance

Waste API owns the protected `acceptance:waste-management` command and its
complete exported suite. nTooling selects the Waste receiver and resolves `wasteManagement.fixture`
from `test/fixtures/acceptance.json` and its optional environment overlay.
Declarative fixture properties contain `dataModule`, `ruleRecordsPath`,
`impactProfileRecordsPath` and `impactProfileCode`. The existing module registry
must identify exactly one owner. Paths are owner-relative JS/JSON data files;
absolute paths, traversal and realpath/symlink escapes fail closed. These files
are trusted module source, not an untrusted-code sandbox. Properties must not
load records with require or Object.values. The pure exported runner continues
to accept materialized `rules` and `impactProfile` for isolated tests.
Other required fields are `collectionPoint`, `facts`,
`expectedMetrics` (metricCode/string value pairs),
`requiresReceipt`, `submissionCode`, `resultCode`, and `runId`; `now` is optional.
Use a distinct runId for a new run and preserve it for a deliberate retry.

Default execution validates inputs and prints a plan. Only `--execute` calls
the secured API journey. PLATFORM and WASTE must already be running.
Employee credentials authorize collection/submission operations; the service-only
impact operation requires explicitly supplied `NODICS_WASTE_IMPACT_SERVICE_TOKEN`.
Missing permission or service authority is an error, never an invitation to
modify identity, issue credentials, call internal controllers, or build database
models manually. Help and module imports are inert.

The journey proves acceptance, receipt policy, SUBMITTED -> UNDER_REVIEW ->
APPROVED transitions, exact impact metric identities/values and ownership bounds.
It reports `SECURED_WASTE_API_CONTRACT`, not durable submission persistence.
The present generic facade returns contracts; it does not persist that journey.
Data installation and exact release CURRENT verification remain nImport-owned
gates. Accelerator manifest/header/record checks remain accelerator-owned tests;
customer overlay records and expected values remain customer-owned.

Isolated tests execute the real domain facade with injected transport, alternate
partner fixtures, denied authority, bad lifecycle and mismatched impact values.
They are not live router, import or database evidence. Former customer scripts'
manual bootstrap/generated-model/import paths are intentionally not relocated.
Operators must run separate authorized import/persistence acceptance before
claiming that evidence. No reset, force-current import, or Docker run is implied.

Keep acceptance scenarios and retained evidence in project testing inputs.
The existing projectRuntimeAcceptance API supplies them only when the owner
command is invoked and preserves explicit environment bindings. Reuse metadata
for deployment facts; generic defaults, assertions and independent execution,
approval, tenant and preflight gates remain here. See [input ownership](../../../nodics.foundation/modules/nTooling/llm/contracts/tooling-governance-contracts.md#acceptance-only-project-inputs).
