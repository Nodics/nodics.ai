# nAuth

nAuth owns bounded authentication and authorization contracts for people, services and API-key principals; Profile remains the identity and session-context owner.

Profile consumes each refresh proof once before issuing its replacement. The
refresh-token policy sets the lifetime and distributed-cache requirement.

Keep credential types distinct, preserve strict distributed security state and never use local fallback to bypass revocation or missing authority.

Profile uses exact persisted deployment approvals for the data-backed dedicated
tenant provisioning path. Profile defaults
`profile.tenantProvisioning.runtimeDeploymentBootstrapEnabled` to true for
automatic Enterprise-code projection after an approved bind. An explicit false
override withholds the projection. Approvals apply at either value. Module-owned
Init definitions use insert-only admission; installed credentials, group removals,
lockouts and narrowed grants survive replay and restart in every environment.
Changes require separate governed commands; see Profile's tenant provisioning contract.

Recognized permission names are not default grants. Location create/update are
independently assignable through Profile; native route policy remains unchanged.
Waste's `waste.asset.listing.intent.read` is likewise recognition-only and cannot
admit listing completion, publication, approval or asset mutations.
The existing Promotion permission `commerce.coupon.seller.manage` is likewise
recognized without granting seller-consent administration to default roles.
See [catalogue versus grants](llm/contracts/README.md#permission-catalogue-versus-grants).

`publish.setup.observe` is also recognition-only. The observer requires the original signed Native service identity, an admitted receiver and its reviewed plan. An explicit false disables observation. [Exact-plan observer](../nPublish/llm/contracts/setup-observation.md)

Detailed material is preserved in the adjacent [implementation and operations guide](llm/contracts/authentication-security-guide.md). This README is the discovery index, not a replacement authority or evidence that runtime qualification passed.

Read [owner guidance](AGENTS.md) before changing behavior. Customize through the established later-loaded configuration, services, providers, schemas and runtime layers described in the guide; do not copy framework owners or bypass their invariants. Verification commands and their limits are retained in the guide. This documentation-only reorganization runs no behavioral tests or operations.

## Credential Boundaries

See [Credential Boundaries](llm/contracts/authentication-security-guide.md#credential-boundaries).

## When To Use This Module

See [When To Use This Module](llm/contracts/authentication-security-guide.md#when-to-use-this-module).

## Configuration

See [Configuration](llm/contracts/authentication-security-guide.md#configuration).

## Identity governance

See [Identity governance](llm/contracts/authentication-security-guide.md#identity-governance).

## Distributed authentication threat and acceptance contract

See [Distributed authentication threat and acceptance contract](llm/contracts/authentication-security-guide.md#distributed-authentication-threat-and-acceptance-contract).

## Deployment and migration order

See [Deployment and migration order](llm/contracts/authentication-security-guide.md#deployment-and-migration-order).

## Failure, Observability, And Performance

See [Failure, Observability, And Performance](llm/contracts/authentication-security-guide.md#failure-observability-and-performance).

## Verification

See [Verification](llm/contracts/authentication-security-guide.md#verification).

## Common Mistakes

See [Common Mistakes](llm/contracts/authentication-security-guide.md#common-mistakes).

## Continue

See [Continue](llm/contracts/authentication-security-guide.md#continue).
