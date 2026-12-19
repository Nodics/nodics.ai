# Shared map configuration

Location Map resolves each map usage in the trusted runtime tenant. An empty
repository returns an active, tokenless OSM HOT tile descriptor from framework
configuration. Core supplies reusable references. There is no provider Init pack.

Resolution applies these layers in order. Each later layer overrides earlier fields.

1. `locationMapConfiguration.defaultSelection` and the selected provider's `providerDefaults`.
2. `projectOverrides[usageCode]` and the tenant's saved SHARED configuration.
3. The selected Sample content pack's viewport for the application surface and usage.
4. `applicationOverrides[surfaceCode][usageCode]` and the tenant's saved application configuration.

Changing provider starts with that provider's style and clears the previous
provider's token. A selected Sample content pack can declare `locationMapViewports`
as a sealed `SOURCE_CONTRIBUTION` in its aggregate manifest. The JSON declares
the exact surface and usage, latitude, longitude and zoom. LocationMap overlays
only those three values. The configured provider, token, presentation and
fallback continue to follow the tenant's existing settings. Unselected packs
contribute nothing. Duplicate Sample entries for the same surface and usage
are refused. The reference source creates no persisted rows or permissions.
Axis saves a complete configuration
for the chosen scope. Omit surfaceCode or request SHARED for the project view.
Application rows use APP:AXIS or APP:CIRCA internally.
FALLBACK rows are alternatives. Ambiguous primary selections fail.

## Operator behavior

Use Axis **System Configuration → Map Configuration** to select the provider,
style, public token, viewport, controls, category labels/colors/matching terms,
and wheel mode, step, cooldown and animation. Saves use the existing secured
Location route with both configuration permissions below. The generated repository
owns atomic revision increments; clients send `expectedRevision` from the form.
The first save leaves the initial revision to Database. If a concurrent operator
creates the row first, the pending save must reload. Existing rows accept an
exactly matched update, including an unchanged selection. Before returning the
form, Location checks an uncached read against the submitted selection and the
acknowledged revision. Reload after an incomplete, conflicting or uncertain write.

Mapbox requires a valid public `pk.` token and active setup status. `sk.` tokens
are rejected. Provider selection alone does not activate incomplete setup. The
server computes `configured` and `fallbackAllowed`; clients must honor both.
Inactive/invalid/archived configuration cannot silently enable a fallback. An
allowed provider failure keeps the centre list usable and reports the fallback.

## Consumer contract

- Authenticated applications read `/location/maps/configurations/effective`.
- Anonymous applications read `/location/maps/configurations/public`; only
  allowlisted public usages and surfaces are exposed. Application surfaces also
  require an active Sample viewport for the exact usage and surface, or an
  explicit application configuration for that usage. A saved provider record
  alone confers no public scope. This endpoint cannot
  write and never returns internal metadata, token references or credentials.
  A usage with an explicit tenant and `publicApplicationSurfaceCodes` owns
  its application admissions. The usage must be active and these codes
  must belong to the usage's existing surfaces. An empty approval denies
  application access. An intentional deployment limit can further narrow
  the approval. Keep the existing legacy selection until owner adoption.
- Responses carry `contractVersion: 1`, stable `code`, `revision`,
  `refreshIntervalMs`, render descriptors, viewport, controls, `presentation`
  and `interaction`. Refresh visible views at the supplied interval and on focus.
- Use `MAPBOX_GL` or `XYZ_TILE` adapters for the supplied renderer descriptor.
  Do not embed alternate provider URLs or an independent configuration store.
- Presentation contains at most twelve unique categories. Labels are text,
  colors are six-digit hex values, matching terms are bounded text. Match
  non-default categories in order against type, capabilities and display name;
  use `defaultCategoryCode` otherwise. Never evaluate configuration as code.
- `MODIFIER` wheel mode uses Command on macOS and Control/Command elsewhere.
  The first valid wheel event starts zoom immediately; subsequent events obey
  the configured cooldown. `FREE` allows wheel zoom; `DISABLED` leaves wheel
  events untouched. Ordinary scrolling remains available in modifier mode.

Collection-centre records and visibility remain owned by their domain APIs;
map configuration never grants access to private collection or Location data.
Business coordinates remain named `latitude` and `longitude`; conversion to
provider arrays occurs only inside renderer adapters.

## Existing usage isolation pin

Location Map usage records imported before the public application policy use
runtime model placement alone. An explicit, signed nImport Sample can pin a
matching installed core usage to its authorized default tenant before its
separate public admission Sample. The Location owner requires the tenant's
registered master model and matching physical database, a unique original usage,
the exact core revision and checksum, and an existing record ID. It only fills
a missing isolation pin. The compare-and-set preserves active state, all usage
fields and the absence of an existing anonymous admission. The installer refuses
ambiguous or changed records and verifies the persisted pin from an uncached
read. An exact previously pinned row is retained on replay. Tenant placement
never selects a provider, approves a surface or grants business ownership.

## Customization and verification

A later module may override `locationMapConfiguration` defaults and public usage
allowlist through normal Nodics configuration layering. Prefer editing the
existing shared record through Axis for live operator changes. New applications
implement the versioned consumer contract; they do not seed per-application
primary rows. A new renderer is an allowlisted local adapter consuming a safe
provider descriptor, never executable backend content.

Run `node --test nodics.location/modules/locationMap/test/*.test.js` from the
framework root. Coverage includes coordinate ordering, provider fallback,
exact scope selection, shared public/authenticated reads, declarative customization,
stale edits, duplicate primaries and private usage denial. Browser acceptance
must change a label/color in Axis, observe another open application refresh,
restore the original values, and check filters, wheel behavior and mobile layout.

## Map reference initialization

Location Map owns the inert `locationFoundation` initialization template
under `data.dataReleases.initializationProfileDefaults`. It provides the
standard map-reference copy and selects its existing
`locationMap:core-map-reference` release. Deployments select the profile
explicitly and can override individual fields on the selected profile.

## Operation permissions

The active owner supplies an explicit Platform Init release `locationMap:permissionCatalogue`. Its Profile header uses ensureReferenceAll. This creates vocabulary only. An administrator must review each actual group or caller, retain denials and select the minimum operations in Profile. Reissue credentials through the normal signed path. Verify the changed role before activating routes for that deployment. Keep the original group revision and remove only explicitly adopted Map grants if reversing the change.

| Operation | Permission | Eligible caller |
| --- | --- | --- |
| Effective projection | location.map.effective.read | Employee or scoped service |
| Resolve coordinates | location.map.reverseGeocode | Employee or scoped service |
| Editable projection and Axis workspace | location.map.configuration.read | Employee |
| Save | location.map.configuration.update plus configuration read | Employee |
| Public surface review | location.map.surface.review | Human administrator on the operational receiver |

The existing signed token, group, tenant, receiver, exposure, revision and public usage checks still apply. Reviewers entering via the configuration workspace also need workspace read. Generic schema grants and ordinary place reads cannot stand in for these permissions. The retained Core capability supplies presentation only. The registration provider projects the current route permission without rewriting the reviewed record. Standalone public lookup still requires public admission.
