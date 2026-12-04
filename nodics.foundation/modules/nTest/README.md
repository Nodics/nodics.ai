# nTest

`nTest` owns Nodics test discovery, declarative UTest/NTest execution, generated
schema/API coverage, guarded live tests, topology-aware reporting, and dedicated
test-tenant safety.

## Layered declarative tests

When `test.enabled` is true, every active module contributes JavaScript test
definitions from `test/common`. Active modules are processed in module-index
order, so later project, environment, server, and optional node modules may
extend or replace earlier suites without changing Nodics source. Module names
and folder-name suffixes do not control behavior.

Test execution and the corresponding test database require Boolean enablement. Discovery accepts subdirectories of the indexed module. Linked directories must resolve inside that module, and overlapping or cyclic links are visited once.

Additional module-relative discovery locations may be configured through:

```js
test: {
    layeredDiscovery: {
        enabled: true,
        paths: ['test/project-scenarios']
    }
}
```

Each suite declares `options.type` as `utest` or `ntest`. The effective pools
remain available as `TEST.uTestPool` and `TEST.nTestPool`. Discovery sources,
module kinds, suite names, pool selection, and overrides are observable through
`TEST.discovery`.

Environment/server/node-specific tests should normally be owned by those active
modules under their own `test/common` directory. This keeps selection metadata
driven and avoids hardcoded names such as `local` or `production`.

## Other test surfaces

- `npm run test:basic` runs deterministic framework and module contracts.
- `npm run test:full` adds consolidated and modular topology checks.
- `npm run test:suite -- --suite=generated` validates generated schema and API contracts.
- Guarded live CRUD/access-policy tests require an explicit dedicated test
  tenant and destructive-test opt-in variables.
- Test reports are generated under the selected server module, normally under
  `generated/test-reports`. Repository root `temp` and `tmp` folders must not
  own generated reports or runtime output. From the Framework checkout,
  `npm run test:full:report` runs the suite once and writes its result beneath
  the server materialized by the repository build. From a customer project,
  select its environment and server when invoking the reporter. For example,
  `nodics test:report --environment=qa --server=orders --suite=orders -- npm test`
  runs the command following the separator. A failed or interrupted child
  produces a failed report and a nonzero exit status. When the child emits a complete
  Node TAP or spec summary, the report counts its passed, failed, cancelled, skipped
  and pending tests. The tests list also retains recognised Nodics file and suite output.

## Test Model

With test discovery enabled, startup registers suites from active modules. An
active nTest module contributes `POST /test/runUTest` and `POST /test/runNTest`
beneath the system API base. The receiver must enable the `testExecution`
exposure category and the caller must hold `system.test.unit.run` or
`system.test.nodics.run` respectively. U-Test temporarily
selects the test channel. N-Test runs on the current channel with the integration
flag set. The owner serializes these operations and restores the previous state
after each run. Disabled or empty pools and failed assertions return an error.
The same runtime can serve a later authorized request after a failed test.

Every feature that adds or changes an extension point should include a test
showing that a later-loaded module can override or customize the behavior
without editing out-of-the-box Nodics code.

## Common And Environment-Specific Tests

Nodics separates common tests from environment-specific tests through module ownership and layered discovery.

Use common tests when the behavior should pass in every valid runtime:

- schema contracts;
- generated CRUD/API contracts;
- service behavior;
- route permission contracts;
- utility behavior;
- default and override behavior.

Use environment, server, or node tests when the behavior depends on topology:

- selected `activeModules`;
- server ports and remote coordinates;
- node ownership;
- startup data;
- provider selection;
- modular process communication;
- live infrastructure guarded by explicit opt-in.

Do not hardcode environment names into generic tests. Put topology-specific
tests under the environment/server/node module that owns that topology.

## Generated Tests

Generated tests are derived from source definitions. They can cover schema
contracts, CRUD scenarios, API contracts, and API scenarios.

Generated tests are layer-aware. The generator must create fixtures and
assertions from the effective active contract for the module being validated:
the merged schema, active router definitions, route security, access policies,
and runtime/test configuration visible through the selected module hierarchy.

For example, if the default framework cart schema has `x`, `y`, and `z`, but a
project removes `z` through a later-layer schema override, the project should
reuse Nodics generated-test logic and regenerate project-owned tests from the
effective cart schema containing `x` and `y`. The framework default cart tests
remain valid for the default framework contract, while the project generated
tests validate the customized contract.

If a generated test is wrong, fix the schema, route, generator, or test source
definition. Do not hand-edit generated tests as the long-term source of truth.

Generated tests should make framework behavior visible for both humans and AI
tools: what schema exists, which APIs are exposed, which routes are secured,
and which scenarios are expected to work.

When a generated test fails, first identify which contract failed:

- platform invariant;
- default framework module contract;
- effective project/customer contract;
- optional compatibility contract.

Do not copy an entire framework test into a project just to remove one field.
Override or regenerate the contract-specific fixture/assertion source in the
project layer so the common Nodics test engine remains reusable.

Schema contract tests compare the selected receiver’s generated service, facade and controller files against the effective model and service settings. Each generated file must identify the matching schema, owner and artifact type. Models with generation disabled must have no owned output. A closed HTTP router may still have an internal controller. Route admission is covered separately.

Generated tests use the selected server `test/gen/<type>/<module>` directory.
Select a server or explicit root when running them; missing output fails. See
[generated-test ownership](llm/contracts/README.md).
