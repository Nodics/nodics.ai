# wasteSubmission Contracts

Waste Submission owns submitted facts, evidence links, advisory metadata
suggestions, and submission lifecycle state.

## Advisory photo recognition

Changing the employee assistant or Impact provider leaves this image selection unchanged.
See [provider bindings by operation](../../../../../nodics.foundation/modules/nSetup/llm/contracts/customer-config-classification-contract.md#provider-bindings-by-operation).

`DefaultWasteMetadataAnalysisService.inspect` analyzes transient photo content
without persistence; `suggest` retains the existing persisted-draft workflow by
calling that same analyzer and persisting its result. `createPrepared` accepts
only a trusted orchestration result and Media-owned descriptor, validates facts,
and creates a submission with evidence and analysis already present. Replays are
bound to owner, command key and photo checksum. Replacement is revisioned and
preserves prior manual-review holds and the original submission origin.

The Waste Submission photo provider requires its own explicit application consent
or an intentional `metadataSuggestion.enabled` setting on a generic deployment,
plus its separately selected adapter and profile. The application owner passes
its consent reader through the existing service invocation. Only acknowledged
absence permits compatibility with a legacy enablement value. An explicit
deployment or persisted denial still prevents image egress. The provider
rechecks the exact decision before invocation and before returning evidence.
The selected adapter must
be enabled and support image input and strict response schemas. The selected
profile enables structured output and leaves web search off. The photo service
reuses standard provider validation, credentials and transport for just that
adapter and profile. It admits this customer image operation independently of
the employee Copilot API, general provider execution setting and employee
budgets. It keeps original suggestion provider and model provenance.

`metadataSuggestion.maximumRequestBytes` sets the default 8,000,000-byte
serialized photo request envelope, including base64, prompt and schema. The
journey's raw upload limit and original Media storage remain independently
owned. Photo and environmental assessment profiles qualify independently.
Unavailable photo configuration or a disabled selected adapter can use the
domain's existing manual review path, which requires a configured active
fallback item. No other adapter runs automatically. Invalid evidence,
inconclusive recognition and unsupported items retain their separate outcomes.

`discardEmptyDraft` removes only an empty owner-authorized DRAFT at the expected
revision, after checking both reference fields and owning evidence/suggestion
records. Generated removal rechecks state, owner, revision and emptiness. Saved
photos, analysis, customer item text and confirmed submissions are retained.

`DefaultWasteMetadataAnalysisService` keeps visual identification separate from
catalogue coverage. Its overridable `buildPrompt` uses
`wasteSubmission.metadataSuggestion.subjectLabel` for the domain and
`fallbackItemTypeCode` for an explicitly configured generic type. The framework
default supplies no fallback; the eWaste accelerator contributes its existing
`UNKNOWN_ELECTRONIC_ITEM` preset. A fallback must exist in the active taxonomy.

A supported, recognizable item with an unmapped provider subtype can retain its
observed name and description under that generic type. The provider cannot create
a new item type or category. `recognition.taxonomyMatch` records `EXACT` or
`GENERIC_FALLBACK` and the authoritative item/category codes. Prompt version
`WASTE_PHOTO_V5` clarifies foreground-item selection, unknown labels, material
provenance and quality-flag semantics.

Unsupported or visually uncertain evidence, refusals, malformed responses and
blocking scene flags still fail before suggestion persistence. Hands and
incidental background objects are not submitted items. Exact brand/model text
must remain unknown when unreadable. Measures, operability, rewards and carbon
are never inferred as verified facts from a photograph. Metadata remains advisory
and requires customer review and explicit final confirmation.

## Customer identity edits and rich recognition

Customer draft creation and correction accept only name and description plus
revision/idempotency transport fields. Classification, quantity, brand/model,
materials, measurements and environmental properties are business-review fields.
Trusted analysis is applied from the saved suggestion at the exact revision;
caller-supplied copies of AI facts cannot be applied. Arrival remains a separately
validated Location-backed command.

Rich recognition records bounded approximate weight/dimension ranges, canonical
materials/components and advisory recyclability, contamination, hazards and
material-recovery observations. An estimate is not a measurement. Recognition
cannot establish safety, valuable material quantities or impact values. The
accelerator may restrict `allowedFamilyCodes`; both recognition and submission
validation enforce that domain boundary.

When `manualReviewFallback` is explicitly enabled with an active
`fallbackItemTypeCode`, saving a name for an evidence-backed unclassified draft
uses that server-owned type and marks `manualReviewRequired`. The customer sees
that classification awaits the collection team. Generic framework defaults do
not enable fallback. Normal collection acceptance, confirmation, review scope,
revision checks and separate approval still apply. Reuse/repair lifecycle and
material decomposition are outside this contract.

The recognition service pages through the complete active shared catalogue with
Waste Material's configured bounds, then applies allowed-family policy. Its
`buildResponseSchema` supplies a provider-neutral `{name, schema}` contract:
all fields and nested dimension axes are required, unknowns are nullable, and
codes/enums derive from active taxonomy and shared descriptor vocabulary.
OpenAI enforces this schema through strict Structured Outputs. Server-side
normalization remains authoritative for catalogue/category relationships,
allowed grades, valid ranges, material references and advisory provenance.

The prompt assesses each property independently. A readable item with an
unreadable brand may still yield visible materials and defensible broad typical
physical ranges; lack of a defensible form factor/scale retains unknown ranges.
These ranges never populate measured weight or environmental impact amounts.
Unknown-field reporting is derived from normalized effective facts, including
review corrections, instead of trusting contradictory provider labels. Focused
alignment tests exercise a 501-item catalogue, nested ranges, environmental
observations, malformed estimates and persistence/application/projection.

Replacing evidence clears previous recognition references and AI-derived
properties while preserving customer text, collection choice and later-layer
fields. Applying a new proposal replaces those derived properties, so an
unknown new brand/model or measurement cannot inherit an older observation.
Old suggestion records remain separate audit records.

## Image-source evidence and manual approval

`WASTE_PHOTO_V5` requests `imageEvidence` separately from depicted-item
classification. A recognizable item in a promotional graphic, illustration,
painting, screenshot/rephotograph or suspected synthetic image may remain
SUPPORTED; its source assessment mandates manual approval. The service never
claims that a photograph-looking image proves physical possession or authenticity.

Waste Material normalizes source types, confidence, bounded explanation and the
photo reference into `metadata.evidenceReview`. Unknown/low-confidence source
assessment also creates a manual hold. Once flagged, a submission keeps its hold
and first flagged evidence across retries, fresh analysis and photo replacement.
Customer edits cannot write or clear it. Non-photographic depictions retain
advisory identity/classification but do not establish physical ranges or observed
contamination; material/hazard possibilities remain INFERRED. Existing scene
quality and unsupported-item validation remains in force.

The hold is checked by Waste Verification and copied to approved assets.
Recognition itself does not approve or reject an asset, grant permission, or
activate an automation.

## Complete property disposition

Use the [shared metadata coverage map](../../../wasteMaterial/llm/contracts/README.md#metadata-coverage-and-lifecycle)
for every image-schema property. The alignment regression enumerates the schema
keys and checks persistence/application/projection, including nested estimates
and environmental observations. Unsupported/uncertain input is a rejected
analysis attempt, not a persisted supported suggestion. Do not record arbitrary
provider fields or image instructions to achieve apparent completeness.

Persist size provenance in the trusted analysis snapshot and copy it when applying
saved analysis or creating a prepared submission. Customer payloads still cannot
write provenance. Source confidence is not per-property confidence. A property
that cannot be defensibly extracted remains unknown; do not fill it with a guess.

Photo prompt V6 requests per-item inferred mass ranges independently of brand/model identification. UNKNOWN is retained when no defensible form factor is available; non-photo restrictions remain. Quantity is applied once downstream. This is not measured weight or a request for environmental coefficients.

Unsupported-domain photos return ERR_WASTE_ITEM_UNSUPPORTED with a bounded advisory item name/description before the configured domain acceptance explanation. They never write accepted suggestions or create impact/rewards. Uncertain recognition and provider failures remain separate. Clients render descriptive text as plain text, with replacement controls rather than a misleading clearer-photo instruction.

Photo prompt V7 supports opt-in `allowBundles` (enabled by eWaste): MULTIPLE_ITEMS is advisory for a recognized group; non-domain objects are excluded. A bundle uses the configured generic taxonomy, submittedFacts.submissionUnit=BUNDLE and quantity=1 submission unit; inferred mass covers all eligible contents once. The customer sees one bundle, not a claimed physical item count. WARM input-only bundle assessments omit item-count and unsupported climate metrics. Blur/mismatch and out-of-domain rejection remain enforced. Original photo and review lifecycle remain authoritative.


Required environmental assessment is an opt-in domain policy under
`wasteSubmission.requireEnvironmentalAssessment` (generic default false; eWaste true).
Estimate persistence and confirmation reject absent, failed, mock or empty assessments.
Draft edits/photo replacement invalidate the saved estimate; confirmation replay
remains idempotent. A valid partial assessment may retain supported input metrics
and explicit reasons for unavailable outcomes; this policy does not manufacture
carbon factors or certify credits. Provider failures cannot be treated as success.

## Receiver contribution defaults

wasteSubmission owns the complete reusable section lists at `data.dataReleases.contributionDefaults.wasteSubmission.accessDefinitions`.
Names are scoped by the existing source module identity and purpose; they are not
runtime-role or environment names. Keep the list bounded to the intentional
feature/definition set rather than deriving all installed manifest sections.
nImport can discover this module’s access definitions when the receiver selects
an Init profile that includes access definitions from eligible peers.
Peer discovery uses enabled placements in the same project and environment.
An explicit keyed receiver contribution takes precedence for its source. To omit a
derived recipe, replace its section list with an empty array on that receiver.
Keep release installation and operation authorization on their existing paths.
Invalid/missing source references and invalid selected sections fail through the
existing nConfig/nImport contracts. Source release definitions, EXPLICIT policy,
headers, checksums, prerequisites, destination/schema ownership, tenant and
permissions remain authoritative. Keep Sample and actual reference choices out
of these generic defaults. See [nImport's contract](../../../../../nodics.foundation/modules/nData/nImport/import/llm/contracts/import-release-contracts.md#receiver-contribution-defaults) for successful,
rejected, narrowing/removal and no-execution examples.

## Intake and dependent draft estimates

Validate the current active taxonomy and public operating point again at
confirmation. A directory list can narrow an ordinary review request. It cannot
admit a specialist-only item, replace the Waste Collection decision or establish
a receipt. Keep malformed lists and hazard flags out of ordinary intake.

Use invalidateDraftEstimate when a photo, analysis, customer fact or centre
changes and before storing a fresh impact result. Clear the prior reward
projection and reference in the same draft update. Preserve review holds and
the owner's immutable assessment. An unchanged question leaves the draft alone.
Use wasteRequiredImpact and the accelerator preparation tests for regression.

## Draft source and replacement history

Capture the signed customer Enterprise at first save. Never use payload, reviewer or a later session to assign an Enterprise to a historical draft. Enforce the saved context before replay. Both prepared and attached photos record a supersession in `metadata.replacedDraftPhotos` in the revision-checked submission update. Keep the last replacement instant and revision per displaced linked photo evidence code. A repeated photo, an upload or an unlinked reference supplies no new timestamp. A timestamp alone confers no right to delete.

## Photo intake evidence

Where the authenticated customer and preparation context agree, record the original application, Enterprise and selected collection point on photo evidence. This lets the owner recognize an interrupted parent write. Never derive a missing intake from the current auditor or copy a tenant claim onto the evidence. Missing provenance conveys no cleanup authority.

A photo command reuses its own checksum and collection point. A replacement needs a new command and the current editable draft revision. For a partial save, compare the existing evidence and suggestion with the customer, submission, photo and proposal before attaching them. Leave conflicting children unchanged.
