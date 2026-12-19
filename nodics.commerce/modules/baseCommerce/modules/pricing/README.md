# Pricing

Native Platform administrators may create one same-tenant enterprise price row
through the [bounded native authoring contract](llm/contracts/pricing-lifecycle-and-publication.md#native-administrator-price-row-authoring).
Fresh Profile evidence precedes managed Staged versioned persistence; exact-code
read reconciles uncertain outcomes. This does not grant generic CRUD, book writes,
Product authority, approval or publication. Defaults belong to Pricing and Profile
retains its independently governed permission evidence allowlist.

Native administrators may separately continue same-tenant Pricing publications
through `POST /publication/policy/administrative`, with fresh
`commerce.pricing.publish` proof for every command. Process still owns decisions;
the original actor and signed enterprise never become the business target.
See [native publication](llm/contracts/pricing-lifecycle-and-publication.md#native-administrator-publication).

Digital bundle listings use the persisted
[`DefaultPricingBundleListingService` port](llm/contracts/bundle-listing-prices.md).
With Framework defaults, an adopted Pricing decision must admit the exact tenant,
Enterprise, Store, price book and operation phase. Pricing appends the source-proven
row to the complete activated book using its existing retention, managed CAS and
receipts. An explicit disablement closes the operation. It preserves ordinary Staged authoring and individual-row publication.
Registration and unit proof do not activate or qualify an installed deployment.

Individual price rows can be captured with their exact existing book version and
approved Product reference through the existing publication API and Process
approval. They use separate row pointers and never replace the book snapshot.
An approved Store rollout may include exact row releases. A whole-book-only
override excludes them. Row delivery requires the actual consumed Product pins.
See [individual row releases](llm/contracts/pricing-lifecycle-and-publication.md#individual-row-releases)
and the fixed [exact row evidence](llm/contracts/pricing-lifecycle-and-publication.md#exact-row-evidence)
for the employee API, consumer handoff and namespace/qualification boundaries.

Internal publication mutations additionally require exact Profile-signed caller
deployments on the existing source/target transport bindings. A read-only runtime
module claim and shared internal permission never supply writer authority. Before
deploying this guard, map the existing qualified publisher and authorization callback;
missing bindings fail closed. See [writer admission](llm/contracts/pricing-lifecycle-and-publication.md#publication-writer-admission).

Exact decimal arithmetic comes from the pure nCommon `exactAmount` utility.
Pricing retains its mergeable `DefaultExactAmountService` interface and owns
currency, rounding and pricing policy; the shared utility grants no financial
or runtime authority.

Native merchant evidence supports exact receipt-bound vendor coupons while
retaining issuer-owned Cart/Store/activated Pricing authority. It uses the existing
private fixed route and Promotion receipt owners, not a general cross-enterprise
lookup. See [membership and refusal](llm/contracts/native-merchant-priced-evidence-v1.md).
A delegated issuer requires an exact receiver approval for the tenant, Enterprise,
signed service and deployment. Pricing rechecks this decision while reading
evidence. The Framework defaults admit no delegated issuer until an owner adopts
the decision. The original signed identity remains the caller.

An approved nPublish rollout selects the exact retained Pricing roots for
each Store. Pricing verifies publication and receipt evidence separately.
See [Store-scoped delivery](llm/contracts/pricing-lifecycle-and-publication.md#isolated-delivery-qualification).

PriceRow native create receipts are default-disabled and preserve Pricing's
existing authoring checks. See [original results and continuation](data/docs-v001/records/documentation/pricingDocumentationComponentData.js).

Pricing owns exact, tenant-scoped price books, quantity tiers, validity windows, unique highest-tier selection, refusal with all conflicting row codes on a tie, and immutable price-decision evidence. Customer-group and channel specificity may be added by later-loaded modules without changing the stable selection and evidence boundary. Archived gComm is reference-only.

Private checkout quotes follow [the negotiated price contract](llm/contracts/negotiated-price-contract.md).

## Selective source authoring APIs

`GET /pricerow/capabilities`, `POST /pricerow/safe-search`, `PUT /pricerow` and
`PATCH /pricerow` reuse the generated schema controllers. Broad generated CRUD,
delete and bulk routes remain disabled. Source create/update requires Staged;
Online publication/ingestion continues through the owning domain operation.
The module prefix and API version come from the selected runtime.
See [the authoring contract](llm/contracts/README.md#source-authoring-apis) and
[customization example](llm/examples/README.md#source-authoring-customization).

This capability declares an inert model-service inventory for [governed Local reset](../../../../../nodics.foundation/modules/nSystem/llm/contracts/local-reset.md).
A server must explicitly select it; contributions never enable reset or bypass tenant, environment, confirmation or required-service checks.

Commerce supplies the shared category `commercePublicationIngestion`.
This module also contributes category policy through its own `config/properties.js`.
Deployment overrides belong at the layer that needs different behavior.
Preserve nRouter enforcement and independent route authorization. See [exposure ownership](../../../../../nodics.foundation/modules/nRouter/llm/contracts/README.md#capability-owned-exposure-defaults).

See [publication qualification](llm/contracts/README.md#publication-qualification-boundary):
policy capture is a projection, not immutable storage proof. Mutable restoration
is disabled; provider registration and activation require owner migration,
retained target policy, durable receipts, pointer CAS and no-source-fallback reads.

Activation routing is owned here: administrativeAuthoringPermission and administrativePublicationPermission use the Profile receiver.
Declare only the logical targetModule in the existing module-owned activation-data
configuration. nService derives its unique importable server from nConfig's
canonical deployment ownership. Keep manifest-required/USER/ACTIVATION policy,
permissions and installed provenance unchanged; routing does not select an
EXPLICIT release or grant access. Projects override only genuine deployment
differences. See [activation routing](llm/contracts/README.md#activation-routing).

This module owns its bounded receiver section defaults at `data.dataReleases.contributionDefaults.pricing.accessDefinitions` and `data.dataReleases.contributionDefaults.pricing.processDefinitions`.
nImport can discover this module’s access definitions when the receiver selects
an Init profile that includes access definitions from eligible peers. An operational
Workflow receiver can also discover Process definitions for admitted peer actions. An explicit
receiver contribution takes precedence. Discovery leaves release installation,
EXPLICIT selection, tenant and destination checks with nImport. See
[receiver contribution defaults](llm/contracts/README.md#receiver-contribution-defaults).

## Importing price rows

A published catalogue Sample can author each price row with its `priceBookCode`, product and price. Include its Price Book in the same release. nImport verifies the manifest and the child’s book reference, then Pricing reads the current book through its generated service in the import tenant. The persisted row inherits the book’s Enterprise and tenant before property admission and write selection. Pricing publication continues to use those persisted fields.

A release that adds rows to a previously imported book can use the signed employee’s Enterprise or an explicitly admitted Enterprise. A different Enterprise requires the matching reviewed source or header scope. Earlier releases can retain explicit row ownership. Supplied values must agree with the evidence. A confirmed missing book uses the existing dependency retry. Ambiguous books, foreign tenants, unverified scopes and inconsistent generated reads fail. PriceRow `saveAll` accepts the compact source shape. Other generated import mutations require one explicit scoped record.

### Customer price visibility

A bounded direct read requests one extra candidate to detect overflow. A partial
book or price row page, conflicting totals or duplicate identities suppress the
summary. Check the applicable books, rows and quantity tiers before retrying.
The activated Store path continues to require its existing publication receipts.
Cart remains responsible for a fresh price decision before checkout.
