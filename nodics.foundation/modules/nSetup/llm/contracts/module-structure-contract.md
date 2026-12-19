# Module Structure Contract

Every Nodics module and submodule should be easy for humans and AI agents to
discover, understand, customize, and validate.

Standard structure:

```text
module/
  AGENTS.md
  README.md
  package.json
  config/
  data/       # optional for concrete modules that own init/core/sample import data
  llm/
    contracts/
    examples/
    generated/
  src/
  test/
```

`README.md` is the single module-level human entrypoint. `AGENTS.md` is the
AI/developer behavior contract. Detailed permanent human documentation belongs
to the canonical documentation content pack; `llm/` contains nearby
AI-specific guidance, examples, contracts, and generated context.

Module packages, including documentation owners, must not create a parallel
`docs/` directory. Documentation is CMS data under the owning module's `data/`
release, not a separate Markdown authoring workflow. The root `docs/`
workspace remains temporary, untracked, non-runtime planning and archive space.
Raw module discovery must continue to skip folders named `docs` so copied
historical material can never become a runtime module source.

`data/` is optional and must be owned by the concrete module whose records are
being imported. Supported module-owned release directories are `data/init-vNNN`
for startup/bootstrap data, `data/core-vNNN` for core/reference imports, and
`data/sample-vNNN` for demo/sample imports. Do not create empty `data/` folders
on project roots or pure group modules.

Follow the [pre-release authoring guideline](../../../../../.github/CONTRIBUTING.md#authoring-data-before-the-first-production-release)
for current source layout and version selection. A later release follows the
forward-release contract once installations depend on immutable bytes.

Existing local installations can retain receipts for the pre-consolidation
bytes. Inspect installed history before adopting this rebased baseline and use
an explicitly approved, governed fresh initialization or reset where required.
Do not rewrite import receipts, bypass checksum drift protection, or replay Init
against an established deployment to force the new baseline into place.

Every non-empty published system-data root must contain exactly one aggregate
`data/manifest.json` following `data-manifest-contract.md`. Init, core, sample,
content-pack, and governed source contributions are separate versioned sections
inside that file. Do not create a root `manifest/` directory or per-type
`data/<type>/manifest.json` files.

Other canonical source files used to generate importable data must stay inside the
same data ownership tree, for example `data/core-v001/source/...`, while
importable records remain under the matching `data/core-v001/records/...` and
`data/core-v001/headers/...` paths. Do not add module-root source folders such as
`content/` for import-pack authoring unless a documented loader/generator
contract explicitly introduces that folder as a new standard.

CMS documentation pages, components, navigation and metadata are maintained
directly under `data/docs-v001/records/documentation`. Documentation images belong
under the same release's `assets/documentation` tree, are declared as Media
records, and are referenced by `mediaCode`. Developer contracts and API guidance
remain in `llm/contracts`; validation evidence remains under `test/`.

`llm/contracts/` and `llm/examples/` are maintained source folders, not
generated output. AI tools and developers must update them when functionality
changes the module contract or recommended customization pattern.

Aggregator modules and their child modules follow the same convention. For
example, `nCache`, `nCache/cache`, `nCache/redisCache`, `nCache/nodeCache`, and
`nCache/hazelcastCache` are independent module boundaries and must link their
guidance through the hierarchy.

Customer/project modules follow the same shape. Customer customization must be
implemented in project modules and layered overrides, not by editing Nodics
framework modules.

Module shape and runtime participation are separate decisions. Runtime product
groups and structural customer `modules/` or `envs/` groups use the same
standard files but different runtime metadata. Follow
`module-group-participation-contract.md`; never infer runtime participation
from a directory name or from the presence of `package.json` and `nodics.js`.

## Loader-Radar Contract

Runtime artifacts must live where the Nodics loader can discover and merge them:

- services: `src/service/**/*Service.js`
- communication presentation resources: `src/templates/<channel>/<name>/` through
  Communication's exported template service and existing discovered/indexed paths;
  inert HTML/text resources are not executable service-loader inputs. EMAIL uses
  `email/<name>/template.json` and locale `subject.txt`, `email.html`, `email.txt`;
  SMS uses `sms/<name>/template.json` and locale `message.txt`. OTP is a purpose,
  not a channel folder. Follow the
  [module-owned presentation principle](nodics-principles.md#module-owned-email-and-sms-presentation).
- controllers: `src/controller/**/*Controller.js`
- facades: `src/facade/**/*Facade.js`
- route registries: `src/router/routers.js`
- pipeline definitions: `src/pipelines/pipelines.js`
- utility registries: `src/utils/utils.js`, `src/utils/enums.js`, and
  `src/utils/statusDefinitions.js`

New scaffolds use an owner-qualified lifecycle placeholder such as defaultAcmeCoreSampleService.js. Existing modules may retain `src/service/defaultSampleService.js` as an empty
starter placeholder containing only lifecycle hooks. It is not a required
runtime service and structure validation must not require it after concrete
services are introduced. Do not add business behavior to the sample placeholder.

Every generated module that has `src/utils/` must include `utils.js`,
`enums.js`, and `statusDefinitions.js`. These files are required even when they
start empty, because they tell developers and AI tools where general helpers,
enum definitions, and status/error contracts belong.

These files must export mergeable objects, normally
`module.exports = { methodName: function (...) {} }`, so later-loaded modules can
override one method without copying the full framework implementation. A file
that does not match the loader path and suffix is not a runtime extension point.
Move helper code to a non-loader directory, rename runtime artifacts to match
the loader, or document generator templates with `@layer template` and
`@sourceTemplate`.

Tooling adapters, context generators, debug launchers, and quality checks live
under `src/service` as well, using explicit subfolders such as
`src/service/command`, `src/service/context`, `src/service/debug`, and
`src/service/quality`. They must use `*Service.js` filenames and
`module.exports = { methodName: function (...) {} }` style exports so developers
and AI tools do not invent parallel source structures.

## Configuration Ownership Contract

Classify the input using the [configuration decision order](customer-config-classification-contract.md#startup-necessity-and-operational-ownership).
Every module uses `config/properties.js` as the standard home for technical defaults
such as `tooling.commands`, `tooling.discovery` and `tooling.documentationGovernance`.

Do not add sibling config files like `config/tooling.js` or
`config/documentation-governance.json` merely to avoid touching
`properties.js`. A new config artifact is valid only when it has a distinct
loader/generator contract that cannot be expressed as properties, and that
exception must be documented in the owning module README and tests.

Project, environment, server and node `config/properties.js` files are declarative
contributions too. Declare intentional choices and deployment differences there;
resolve environment values, secret references and executable composition through
the existing nConfig environment/runtime loader or parameterized nTooling command.
Do not hide copied defaults or application policy inside an imported helper.
Capability defaults stay with their owning module; project business definitions
stay with active project modules. See
[customer configuration classification](customer-config-classification-contract.md).

New project, environment, server, and node modules must follow
`nodics.foundation/modules/nSetup/llm/standards/module-generation-guide.md`. Generation must be driven by module
metadata, active-module registration, layered configuration, source
definitions, tests, documentation, and regenerated artifacts. Do not copy
`nCommon/templates`; active scaffolding comes from maintained module-generation
contracts.

Final placement claims require the
[mandatory ownership, placement and scope review](ai-coding-and-customization-contract.md#mandatory-ownership-placement-and-scope-review).
Classify every path in the claimed scope and inspect each changed artifact's
actual role. Separate generated runtime directories from authored source before
interpreting structure warnings; unresolved authored gaps keep the gate open.
