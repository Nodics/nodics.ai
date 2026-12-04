# localizationApi

Audience projection boundary for published runtime bundles and authorized contribution import/export. Public bundle projection exposes only configured public-safe values from an Online immutable release; management routes require employee access and explicit permissions.

Secured management APIs expose coverage, queue, side-by-side, analytics, draft, review, approval, suggestion, release build, publication, and rollback operations. Every route uses a specific `localization.*` permission and retains the trusted server tenant; the adapter selects business inputs without accepting browser-supplied authorization or tenant context. Public bundle APIs deliver bounded JSON through the shared router and support ETag revalidation.

Translation work-package exports use the locale in the route and may include drafts. An employee with `localization.registry.export` can select a translation scope when the request has none assigned. A server-assigned project or scope takes precedence. Without an explicit scope type, each key uses the tenant value, then the selected project value, then the standard value. Release builds apply that precedence to approved translations.

Public bundle reads resolve the selected site, channel and locale through their tenant’s Online pointer and verify the exact immutable release scope. A scoped server request takes precedence over public site and channel filters. Only PUBLIC messages can be returned, and a deployment may narrow the public exposure list. The public HTTP controller returns the bundle through nRouter. When nRouter compresses the JSON response, it supplies a validator for the compressed bytes. Requests that negotiate an encoding revalidate against the final HTTP representation. The bundle service also supports gzip for direct consumers. Its zero compression threshold permits gzip for every size. Invalid limits stop reads.

Use this README to understand what this module is for, which capability or composition boundary it owns, how it fits its parent hierarchy, and where developers or AI tools should continue reading.

Follow the repository and ancestor instructions, then read the [module instructions](AGENTS.md), [contracts](llm/contracts/README.md) and [examples](llm/examples/README.md). The Framework repository’s root instructions identify the governing nSetup contracts.

Route-category defaults belong to this capability; deployments supply only intentional overrides.
Preserve nRouter enforcement and independent route authorization. See [exposure ownership](../../../nodics.foundation/modules/nRouter/llm/contracts/README.md#capability-owned-exposure-defaults).
