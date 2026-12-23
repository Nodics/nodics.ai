# nService AI Examples

This folder contains examples that help AI agents and developers work correctly inside the `nodics.foundation/modules/nService` module boundary.

Prefer small examples that show proper layered customization, configuration overrides, service extension, schema/router changes, tests, and documentation updates without modifying unrelated Nodics code.

For topology customization, override the smallest member of
`DefaultModulesConfigurationService` in a later module. For example, override
`normalizeModuleConfiguration` to enrich provider-derived node metadata while
retaining atomic preparation, then prove the effective override with a focused
project test. Do not create another topology container or mutate `CONFIG`.

For an Inventory caller, set its instance identity and activate Inventory.
The graph resolves the remote Profile receiver. First-use Profile Init grants
startup access with the internal token permission and `profile.enterprise.search`.
Review additional access in Axis. Never paste the discovered list into a package.
Set the shared authentication namespace
on both runtimes to the active `auth` module and enable its distributed auth
channel with fallback disabled. Retain separate per-instance proof. Runtime
bootstrap reads the existing `/enterprise/get` capability; it cannot enumerate
another enterprise or bypass schema access using an empty group list.

A registry lease endpoint already names its canonical module API path and is preserved, including a prefix different from the logical module name. An origin-only endpoint uses the existing discovered package prefix or module name. Credentials, logical ownership and target-authority filtering remain unchanged.

Inherit authentication policy and bind deployment credentials through the existing
nAuth/nService contract. Keep provisioning proof separate from retained runtime
proof; preserve strict shared auth state and Profile grants. See the local contract.


Authority-context customization inherits empty `modules`/`schemas` maps and a null
common default. Selecting a module with `true` requires an explicit nonempty
common context; otherwise it is refused. Exact schema declarations remain higher
priority, and this metadata never replaces Profile permissions or runtime grants.

For an installed Location group, select its active direct members with
`modules: { 'nodics.location': { includeMembers: true } }` and the runtime's
explicit common context. A direct `locationSearch: false` retains ordinary
schema labels for that member. Local activation and permission checks keep their
existing owners.

For a delayed Enterprise event, compare the authenticated assignment on both
sides of preparation. Keep a newer mapping intact. If a removal notice reaches
a still-active tenant, inspect the Profile lifecycle result. Never call tenant
cleanup from the notice or retry it with a fabricated identity.

## Signed registration observations

If an owner is disabled, wait for the normal authorization and registration path to recover. After the next successful check and lease renewal, inspect the receiver again. An unobserved target has no recent attributable call. Do not send a business request solely as a health probe.

## Diagnostic Enterprise evidence

Follow an operator change through request, application and restoration. All three journal entries identify the same signed Enterprise and deployment. A different routed Enterprise stops the request before a journal write.

## Temporary diagnostic scope

A trusted route carrying a different Enterprise fails before a level change. Ignore identity values in the request body.

## Independent diagnostics review

A different ticket, node, level, Enterprise or principal alias cannot authorize trace. Restart requires a new proposal.

## Employee placement

A Product administrator edits the catalogue for their current Enterprise.
After checking the business permission and target, the owner calls
`await SERVICE.DefaultEnterpriseProviderService.resolveEnterpriseTenant(actor.entCode, request)`
and requires equality with the original signed tenant. Repeat inside the
revision check. If Profile refuses, end the command. The independent listing
writer still uses the service lookup. See [placement](../contracts/README.md#runtime-enterprise-placement).
