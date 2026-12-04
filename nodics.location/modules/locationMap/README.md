# locationMap

Manages map providers, layers, styles, controls and coordinate translation.

Location Map owns provider-facing coordinate translation. Business records,
including Location, Store, POS, and Waste Collection Point references, use
named `latitude` and `longitude` fields. GeoJSON/Mapbox coordinate arrays are
created only by Location Map adapters at provider boundaries.

Use this README to understand what this module is for, which capability or composition boundary it owns, how it fits its parent hierarchy, and where developers or AI tools should continue reading.

Follow the repository and ancestor instructions, then read the [module instructions](AGENTS.md), [contracts](llm/contracts/README.md) and [examples](llm/examples/README.md). The Framework repository’s root instructions identify the governing nSetup contracts.

The built-in renderer metadata, standard controls and initial OSM and Mapbox styles come from the same Location Map Core records used on installation. Deployments can still override a provider style or the default selection. A tenant-owned provider marked inactive, deprecated or archived is excluded from both primary and fallback selection. Address lookup sends coordinates only to a configured primary provider or a permitted fallback. When neither is available, the lookup returns `UNAVAILABLE` and the caller can keep the entered coordinates.

Map configuration is shared across applications and administered through Axis.
Provider choice, viewport, controls, marker categories and wheel interaction come
from the Location-owned resolution of framework, project and application settings.
With no saved selection the framework serves OSM HOT without a token. See the [shared configuration contract](llm/contracts/shared-map-configuration.md)
for operator setup, public consumption, safe customization and validation.

This capability declares an inert model-service inventory for [governed Local reset](../../../nodics.foundation/modules/nSystem/llm/contracts/local-reset.md).
A server must explicitly select it; contributions never enable reset or bypass tenant, environment, confirmation or required-service checks.

Location supplies the shared category `locationInternal`.
This module also contributes category policy through its own `config/properties.js`.
Deployment overrides belong at the layer that needs different behavior.
Preserve nRouter enforcement and independent route authorization. See [exposure ownership](../../../nodics.foundation/modules/nRouter/llm/contracts/README.md#capability-owned-exposure-defaults).

The [documentation manifest](data/manifest.json) selects `documentation@0.0.0` for Staged review. Its operator guide covers first saves, concurrent edits, unchanged updates and the uncached confirmation of a saved selection. The [0.0.2 fixture](test/fixtures/locationMapDocumentationFrozen002/manifest.json) retains the exact provenance release. Installation, approval and publication use the existing owner workflows.

Location Map owns the inert `locationFoundation` map-reference template and its release selection. Deployments select the profile explicitly.
