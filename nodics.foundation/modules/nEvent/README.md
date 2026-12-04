# nEvent

`nEvent` runs in-platform event listeners. It lets one capability announce that
something happened without hardcoding every interested module into the
publisher. The `nEms` family owns broker transport. With remote event
publication enabled, `DefaultEventService.prepareURL` selects the receiver
through `nemsModuleName` and sends an authenticated HTTPS `PUT /event`.
The selected deployment must supply that endpoint. Its implementation
determines whether it retains events or supports replay.

## Ownership

`nEvent` is responsible for:

- event publish APIs used by framework and capability modules;
- listener registration and lookup;
- event context propagation;
- extension points for later modules to add or override listeners;
- integration with distributor modules where configured.

## Extension Contract

Modules should register listeners through source definitions and services. Do
not hardcode target module behavior in framework event code. Event payloads
must preserve tenant/request context, traceability, and sanitized diagnostics.

When changing event behavior, test default listener execution and later-module
listener overrides.

## Capability

`nEvent` provides:

- event controller and facade boundaries;
- `DefaultEventService` for listener loading, registration, update, removal, publish, and handle behavior;
- module-local event listener definitions through `src/event/listeners.js`;
- optional persisted listener merge when generated listener model support is available;
- common listener registration across active modules;
- module-specific listener registration;
- `EventService` and `EventError` library primitives;
- event listener change handling.

Event listeners are source-owned contracts. Later modules can add, disable, or override listeners through active module hierarchy and persisted runtime governance where available.

## Runtime Flow

1. Startup loads listener definitions from active modules.
2. Persisted listener definitions are merged when listener model support is available.
3. Common listeners are registered against active modules.
4. Module-specific listeners are registered against their owning module.
5. `publish` or `handleEvent` receives an event with tenant and context.
6. Registered listeners execute through module event services. A tenant event uses its request tenant for synchronous processing and missing-listener policy. A conflicting tenant is refused before dispatch. Process-wide node events use deployment policy. Remote transport and broker startup require their own deployment admission.
7. System listener save, update and removal notifications trigger a paged reread of governed records in the configured default tenant. The receiver retains source listeners, restores them when a persisted override is removed and applies changes for its own node. The notification supplies no handler or removal authority.

Events triggered by EMS messages must preserve tenant context, source, target, node id, header, event type, and sanitized diagnostics.

## Listener Guidance

A listener definition should document:

- event name;
- owning module;
- handler service and method;
- active flag;
- node restriction when applicable;
- tenant expectation;
- source/target expectation;
- retry or failure behavior;
- side effects and tests.

Do not put broker-specific messaging behavior here. EMS modules own broker integration; `nEvent` owns in-platform event listener execution.

## Tests

Run:

```bash
node --test nodics.foundation/modules/nEvent/test/eventListenerLifecycle.test.js
npm run quality:docs
nodics docs:coverage --scope=source --limit=20
```

When changing event behavior, add focused tests for listener registration, listener override, tenant/context propagation, local handling, remote publishing, and failure diagnostics.

## What To Avoid

Avoid:

- hardcoding target module behavior in event service code;
- dropping tenant or trace context from event payloads;
- mixing broker client logic into event listeners;
- registering listeners outside `src/event/listeners.js` or governed persisted listener models;
- returning raw internal errors in event diagnostics.

## Delivery, Failure, And Performance

Document whether an event is local, remotely distributed, persisted, replayable,
or best effort. A local listener call is not durable messaging. Listener side
effects must define idempotency and failure handling when an upstream broker or
persisted distributor can redeliver.

Keep listener execution bounded and observable by event, source, target,
module, tenant, correlation, node, duration, and safe outcome. Do not use full
payloads or sensitive fields as telemetry labels. Long-running or durable work
belongs in messaging, jobs, or workflows rather than blocking a local event
chain.

## Continue

- Broker messaging: [nEms](../nEms/README.md)
- Public platform guide: [How Platform Capabilities Work](https://github.com/Nodics/nodics.docs)
- Framework map: [nodics.foundation](../README.md)

Remote publishing defaults to false. A distributed deployment enables it explicitly.
A remote receiver may confirm, partially process or skip a publication. The publisher
preserves those results and rejects missing or failed acknowledgements. Acceptance
records the handoff. The receiver owns subsequent business execution.
