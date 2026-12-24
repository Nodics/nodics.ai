# Application Builder Examples

The beginner path should feel like this:

```text
What are you building?            Apparel commerce storefront
Project name?                     acme-clothing
Market, locale, currency?         AE, en-AE, AED
Frontends?                        Selected storefront + administration
Sample data?                      Yes, local demo catalogue
Output folder?                    /workspace/generated/acme-clothing

Builder explains:
- Backend: Apparel with Commerce and Foundation dependencies.
- Storefront: Customer-declared Apparel composition.
- Customer data: clothingData.
- Qualification: generated skeleton first, reference runtime evidence optional.
- Next command: create and review the plan.
```

For command-line automation, save those answers as JSON and run:

```bash
node nodics.foundation/modules/nTooling/bin/nodics-tool.js builder:questionnaire \
  --frontend=/workspace/customer-frontend \
  --customer=/workspace/customer-backend \
  --output=/workspace/answers/acme-clothing.json \
  --dry-run=true
```

`builder:questionnaire` asks each question one at a time. It writes prompts to
stderr and JSON to stdout, so a terminal user sees the questions while scripts
can still parse the structured result.

```bash
node nodics.foundation/modules/nTooling/bin/nodics-tool.js builder:answers-template \
  --frontend=/workspace/customer-frontend \
  --customer=/workspace/customer-backend \
  --project-code=acmeClothing \
  --customer-code=acme \
  --display-name="Acme Clothing" \
  --preset=apparel \
  --country=AE \
  --locale=en-AE \
  --currency=AED \
  --frontends=STOREFRONT,ADMIN \
  --sample-data=true \
  --output=/workspace/answers/acme-clothing.json \
  --dry-run=true
```

The command above creates a valid guided answers document and, when
`--dry-run=true` is supplied, immediately returns the read-only dry-run
projection. It still does not generate an application.

After the answers are saved, create a review pack:

```bash
node nodics.foundation/modules/nTooling/bin/nodics-tool.js builder:guide \
  --frontend=/workspace/customer-frontend \
  --customer=/workspace/customer-backend \
  --answers=/workspace/answers/acme-clothing.json \
  --workspace=/workspace/reviews/acme-clothing
```

`builder:guide` returns the full solution, the approval-required plan, and
beginner next steps. With `--workspace`, it also writes a review-only folder
containing:

- `guided-answers.json`
- `solution.json`
- `generation-plan.json`
- `beginner-summary.md`
- `builder-guide-report.json`

These are review artifacts, not generated application projects. The plan is
still `PENDING` and must be approved before `builder:generate`.

Before approval or generation, a new user can ask for a no-write dry run:

```bash
node nodics.foundation/modules/nTooling/bin/nodics-tool.js builder:dry-run \
  --frontend=/workspace/customer-frontend \
  --customer=/workspace/customer-backend \
  --answers=/workspace/answers/acme-clothing.json
```

An Apparel preview lists the enabled storefront, its required backend modules and the selected customer data pack.

The low-level command path still exists for auditability. From the `nodics.ai`
repository root, provide explicit source roots:

```bash
node nodics.foundation/modules/nTooling/bin/nodics-tool.js builder:discover \
  --frontend=/workspace/customer-frontend \
  --customer=/workspace/customer-backend
```

Validate a solution without changing any repository:

```bash
node nodics.foundation/modules/nTooling/bin/nodics-tool.js builder:validate \
  --frontend=/workspace/customer-frontend \
  --customer=/workspace/customer-backend \
  --solution=/workspace/solutions/acme-apparel.json
```

Create an approval-required plan:

```bash
node nodics.foundation/modules/nTooling/bin/nodics-tool.js builder:plan \
  --frontend=/workspace/customer-frontend \
  --customer=/workspace/customer-backend \
  --solution=/workspace/solutions/acme-apparel.json
```

The `apparel` template selects the registered `agora` backend.
Discovery follows its Commerce and Foundation dependencies. The composition
and any explicitly selected data packs must exist. The plan lists proposed relative
operations and writes nothing. Save that JSON, then bind an external approval
reference:

```bash
node nodics.foundation/modules/nTooling/bin/nodics-tool.js builder:approve \
  --frontend=/workspace/customer-frontend \
  --customer=/workspace/customer-backend \
  --plan=/workspace/plans/commerce-plan.json \
  --approval-reference=CHANGE-1234
```

After saving the approved JSON, WP-B4 can generate Commerce-only or Apparel into
an absent absolute test root:

```bash
node nodics.foundation/modules/nTooling/bin/nodics-tool.js builder:generate \
  --frontend=/workspace/customer-frontend \
  --customer=/workspace/customer-backend \
  --solution=/workspace/solutions/commerce.json \
  --plan=/workspace/plans/commerce-approved.json \
  --output=/workspace/generated/reference-commerce
```

After generation, start with the generated handoff:

```bash
cd /workspace/generated/reference-commerce
cat README.md
cat builder-handoff.json
npm test
npm run verify:runtime
```

`README.md` is for the beginner. `builder-handoff.json` is the
machine-readable summary for future Builder, AI, or CI workflows.

Each additional frontend uses the data packs declared by its source owner.

Generated output is self-contained enough to boot its generated backend and
starter storefront probes:

```bash
cd /workspace/generated/reference-commerce
npm test
npm run verify:runtime
```

Qualify a generated output after generation:

```bash
node nodics.foundation/modules/nTooling/bin/nodics-tool.js builder:qualify \
  --frontend=/workspace/customer-frontend \
  --customer=/workspace/customer-backend \
  --solution=/workspace/solutions/commerce.json \
  --plan=/workspace/plans/commerce-approved.json \
  --output=/workspace/generated/reference-commerce
```

Without `--reference-evidence`, the lock is qualified only as
`FULL_GENERATED_APPLICATION` when generated self-tests and runtime probes pass.
With reference evidence, the report also links the prior fresh-database
nine-runtime qualification. Reference evidence complements generated runtime
proof; it does not replace the generated backend/storefront probes.
Qualification writes `qualification/builder-qualification-report.json` for
machine evidence and `qualification/builder-qualification-summary.md` for the
beginner-readable state, scope, passed gates, failed diagnostics, handoff
artifacts, and next commands.

Create a local digest-bound release manifest from an approved target plan:

```bash
node nodics.foundation/modules/nTooling/bin/nodics-tool.js builder:release-manifest \
  --frontend=/workspace/customer-frontend \
  --customer=/workspace/customer-backend \
  --solution=/workspace/solutions/apparel.json \
  --plan=/workspace/plans/apparel-approved.json \
  --release-channel=LOCAL_BUILDER
```

Plan an upgrade from an existing generated lock to that target release:

```bash
node nodics.foundation/modules/nTooling/bin/nodics-tool.js builder:upgrade-plan \
  --frontend=/workspace/customer-frontend \
  --customer=/workspace/customer-backend \
  --current-lock=/workspace/generated/reference-commerce/solution-lock.json \
  --release=/workspace/releases/apparel-release.json \
  --solution=/workspace/solutions/apparel.json \
  --plan=/workspace/plans/apparel-approved.json
```

Upgrade planning is non-mutating. It compares locks, packages, data packs, and
release digests, then emits the safe operations that a later approved upgrade
executor would perform.

## Customer declarations

An existing project without a Builder declaration can use the standard
Commerce preset or explicitly select Apparel. Both require real source roots.

```bash
node nodics.foundation/modules/nTooling/bin/nodics-tool.js builder:answers-template \
  --frontend=/workspace/customer-frontend --customer=/workspace/customer-backend \
  --preset=apparel --dry-run=true
```

Expect a pending Apparel plan with an empty pack list. Omitting `--preset`
selects Commerce. To supply different choices, declare the following under
the customer `package.json` `nodics` property. This example selects its own
frontend, renderer and pack while inheriting the capabilities and domains.

```json
{
  "applicationBuilder": {
    "frontends": [{"code":"STOREFRONT","role":"Retail"},{"code":"ADMIN","role":"Operations"}],
    "compositions": [{"code":"clothing","frontend":"STOREFRONT","rendererKeys":["retail.clothing.card"],"dataPacks":["clothingData"]}],
    "presets": {
      "apparel": {
        "label":"Clothing retail", "explanation":"A customer-selected clothing retail starter.",
        "frontends":["STOREFRONT","ADMIN"], "composition":"clothing",
        "routes":["/","/clothing"], "renderers":["retail.clothing.card"],
        "rendererByDomain":{"apparel":"retail.clothing.card"},
        "stores":["clothingStore"], "catalogs":["clothingCatalog"],
        "packDomains":{"clothingData":"apparel"}, "journeys":["clothing.discovery"],
        "backendRuntimes":["PLATFORM","COMMERCE"],
        "market":{"country":"AE","locale":"en-AE","currency":"AED"}
      }
    }
  }
}
```

The unique clothing composition supplies the storefront and selected pack.
The customer data module `modules/clothingData/package.json` declares its own name
`clothingData` and `nodics.applicationBuilder.dataPack: true`. Missing that module
or selecting an undeclared renderer fails planning. Changing the module name
requires changing the explicit declaration and solution; no suffix convention
can substitute for that ownership mapping. Markets and stores in this example
are customer choices and are not framework defaults.

Run `applicationBuilderProjectIndependenceContract.test.js` for a complete second
customer with unrelated names, a different market and actual disposable starter
HTTP probes. The test does not contact deployed customer services.
