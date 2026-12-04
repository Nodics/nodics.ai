# Commerce Search Core Agent Contract

- Follow `../../AGENTS.md`.
- Own commerce-specific search ranking and query rules only.
- Product remains the source of product/category/search projection data.
- `nSearch` remains the generic search provider abstraction.
- Axis-facing metadata must be provided by this module, not by group roots.
- Customer APIs must not expose rule internals, operator evidence, or unpublished rules.
- Retain rule timing and benefit identity through hash/snapshot/projection/index.
  Independent boost expiry must not alter coupon expiry or availability.
- Rank the complete eligible Product candidate set before caller pagination.
  Scan complete bounded rule pages, apply scope before the applicable-rule bound,
  and reject incomplete reads; never truncate to an arbitrary rule prefix.
  Indexed paging must send `options.sort` on the mapped sourceHash keyword;
  nSearch drops `searchOptions.sort`. Preserve the composed runtime regression
  through Product, the nSearch service/processor and actual Elastic parameters.
- `commercialAgreement` owns commercial assignments and benefit evidence.
  Re-resolve current coverage at ranking time and deduplicate its stable identity.
  Product/Promotion own coupon issuer membership; related Enterprises do not
  inherit coverage. Never accept client-provided issuer or paid flags.
- Use the original caller for owner membership reads. The public membership port
  must be qualified by Promotion/P10; the legacy capped mutable policy reader is
  not a complete source. Never manufacture an Enterprise/service principal.
- Batch membership reads using Promotion's effective
  `couponIssuerMembership.maximumProducts`; never define a Search copy/default.
  Validate exact complete membership per batch and combine only after every read
  succeeds. Preserve original caller authority and the >1000-candidate, overridden
  bound and later-batch rejection regressions in `test/commerceSearchBenefitContract.test.js`.
- Keep owner defaults in properties, normalize scores at the Discovery boundary,
  preserve explicit zero and explicit customer sorts, and retain private evidence.
- Resolve omitted priority only through validated `defaultRulePriority`; retain
  the resolved value in publication snapshots. Canonical Promotion membership
  is required, with no fallback to a different owner read or local policy copy.
- Require nSearch write acknowledgement and exact indexed readback before reporting
  publication success. Resolved per-document errors are failures, not success.
  Keep static registered publisher diagnostics and the real save/read processor
  regression; never expose provider errors or enable debug routes for confirmation.
- Preserve immutable publication snapshots and owner-only writer interceptors.
  Source snapshots are not proof of live indexing or governed activation.
- Snapshot replay and lost-insert acknowledgement validation dispatch through
  effective `assertSnapshotSource`, never a closed-over business helper. Preserve
  exact tenant/rule/hash binding and the private request-identity write guard;
  extension must not export or synthesize write authority. Keep the owner-local
  publication regression for both paths and stricter later-layer rejection.

This capability declares an inert model-service inventory for [governed Local reset](../../../../../../../nodics.foundation/modules/nSystem/llm/contracts/local-reset.md).
A server must explicitly select it; contributions never enable reset or bypass tenant, environment, confirmation or required-service checks.

Commerce supplies the shared category `commerceManagement`.
Deployment overrides belong at the layer that needs different behavior.
Preserve nRouter enforcement and independent route authorization. See [exposure ownership](../../../../../../../nodics.foundation/modules/nRouter/llm/contracts/README.md#capability-owned-exposure-defaults).

Search participation defaults belong to this module in `config/properties.js`.
Do not move them to a role-keyed nSearch catalogue when relocating the module.
Later deployment layers may override `search.commerceSearchCore.options.enabled`;
nSearch retains provider mechanics and effective readiness resolution.

This module owns its bounded receiver section defaults at `data.dataReleases.contributionDefaults.commerceSearchCore.accessDefinitions`.
nImport can discover this module’s access definitions when the receiver selects
an Init profile that includes access definitions from eligible peers. An explicit
receiver contribution takes precedence. Discovery leaves release installation,
EXPLICIT selection, tenant and destination checks with nImport. See
[receiver contribution defaults](llm/contracts/README.md#receiver-contribution-defaults).
