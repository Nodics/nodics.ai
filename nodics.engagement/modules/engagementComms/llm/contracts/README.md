# engagementComms Contracts

## Communication bridge contract

- Status: active provider-neutral bridge.
- The caller supplies the tenant, scenario, variables, effective policy and Communication request port. The bridge maps the scenario to its contributing Engagement module, selected template, permitted purpose and stable idempotency key. Communication validates the command and handles delivery.
- Prohibits: templates, provider accounts, credentials, transport, retry/fallback, generic preferences, OTP mechanics, inbox persistence, or another domain's state.
- Dependency boundary: consumes validated `nodics.communication`; Communication never depends on Engagement, and outage must defer without domain data loss.
- Archived sources are read-only migration evidence and never current authority.
- Later layers customize through governed configuration and loader-visible overrides without editing this framework package.
- Run the bridge owner tests when changing scenario selection or handoff. Verify disabled selection, the accepted intent reference and deferred outcomes. A deferred handoff leaves the Engagement record intact.
