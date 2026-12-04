# nLocalization examples

When the Localization authority is active, call `DefaultLocalizationClientService.resolveContext({ tenant, site, requestedLocale, source })`. The Framework selects `DefaultLocalizationAuthorityProviderService` by default. Override `localization.client.providerService` only when the deployment uses a different authority implementation.

When the provider is unavailable and `allowLocalContextFallback` is enabled, a trusted internal caller can supply its scoped `policy` to the same method. A provider error propagates to the caller.

Use `DefaultLocalizationScopeService.bundleKey(...)` only to derive a complete partition identity. The caller or authority owns the cache and published bundle.
