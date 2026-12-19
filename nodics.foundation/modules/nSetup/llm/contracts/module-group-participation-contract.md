# Module Group Participation Contract

This contract defines the difference between a workspace, a runtime Nodics
module group, a structural Nodics module group, and a concrete runtime module.
The distinction is metadata-driven and applies equally to framework, product,
partner, and customer repositories.

## Workspace Boundary

A workspace is an arbitrary filesystem or IDE container chosen by a developer
or customer. A workspace name such as `nodics.ai`, `workspace`, or `customer`
has no Nodics meaning.

A workspace:

- is not a Nodics module or module group;
- is not required to be a Git repository or package;
- must not own runtime configuration, lifecycle hooks, module indexes, service
  overrides, or BackOffice registration;
- may contain any combination of independently cloned Nodics repositories and
  customer projects;
- may be renamed without changing application behavior.

Runtime code and published repository contracts must never depend on a
workspace directory name.

## Standard Module-Group Shape

Every Nodics module group uses the standard module-shaped boundary:

```text
group/
  package.json
  nodics.js
  README.md
  AGENTS.md
  config/
    properties.js
    prescripts.js
    postscripts.js
  children/
```

Using the same shape does not mean every group participates in runtime. Runtime
participation is declared explicitly in `package.json.nodics`.

## Runtime Module Groups

A runtime group contributes functional availability and may participate in
module activation, configuration layering, lifecycle execution, service merge
order, runtime reporting, and BackOffice registration.

```json
{
  "nodics": {
    "kind": "group",
    "runtimeModule": true,
    "loadableByNodicsModuleLoader": true
  }
}
```

Independently versioned product groups such as `nodics.foundation` and
`nodics.platform` are runtime groups. A runtime group's `extends` metadata
declares functional availability; numeric module indexes independently control
load and service-merge order.

Package declarations can use an unambiguous short name in `nodics.extends`,
`requiredModules` and server activation. The loader resolves selections from
registered metadata before expanding dependencies or planning peers. Prefer
the short name where it selects the intended package. When two packages share
a suffix, an exact registered name takes precedence and a qualified name selects
the other package. Within `nodics.extends`, `{ "functionalModule": "waste" }`
selects the group declaring that functional identity. The string `"waste"`
selects the package of that name. The loader checks the installed hierarchy
and rejects ambiguous owners, including in partner namespaces. Keep a package's
registered name, its physical directory and its authoring selector distinct.
See the [configuration inheritance contract](../../../nConfig/llm/contracts/configuration-inheritance-contract.md#authored-module-selectors).

## Structural Non-Runtime Module Groups

Use the [generation and audit matrix](../standards/nodics-structure-matrix.md#generation-checklist-matrix)
for package shape. The participation flags below govern loader behavior.

A structural group standardizes organization and tooling without becoming part
of the running application. Customer project `modules/` and `envs/` containers
are structural groups.

```json
{
  "nodics": {
    "kind": "group",
    "runtimeModule": false,
    "loadableByNodicsModuleLoader": false
  }
}
```

The module loader must traverse a structural group to discover eligible child
modules, but it must not register or activate the structural group itself.
Consequently, a structural group:

- must not appear in `activeModules.groups` or `activeModules.modules`;
- must not appear in effective runtime load order;
- must not contribute configuration, pre-scripts, post-scripts, services, or
  other runtime artifacts;
- must not become a parent dependency solely because it contains a child;
- must not be recorded as an active or available runtime module in BackOffice;
- may be inspected by non-runtime tooling for structure, ownership, generation,
  documentation, and governance.

Its child modules retain their own identities and metadata. Servers activate
the required child modules explicitly unless a separate, intentional runtime
group owns their functional activation.

## Customer Project Topology

```text
project/
  package.json                 # project/application module
  modules/                     # structural non-runtime group
    projectCore/               # runtime capability module
    projectApi/                # runtime capability module
    projectInt/                # runtime capability module
  envs/                        # structural non-runtime group
    local/                     # runtime environment module
      platformServer/          # runtime server module
```

The selected runtime hierarchy begins at the concrete environment module, not
at the structural `envs` container. Runtime load order may include the project,
concrete environment, server, and explicitly activated project modules. It must
not include the structural `modules` or `envs` groups.

## Optional Functional Groups

Apply the Optional Module Independence principle in `nodics-principles.md`.
Group containment must not introduce dependencies on unrelated optional groups.
The Accelerators umbrella extends Foundation only; concrete industry groups
retain their actual local composition dependencies. Indexed WCMS Experience
and Copilot Knowledge retain their explicitly selected Discovery implementation
dependencies; ordinary WCMS must not load Experience merely to satisfy them.

`nodics.functionalModule.protected` describes a mandatory functional root, not
whether its data is security-sensitive. Standard Process and Localization are
optional. Protected translation keys and approval requirements remain enforced
by their owning contracts. Existing registered/enabled state is preserved when
a package changes from protected to optional; operators explicitly deactivate it.

## Record And Documentation Ownership

Runtime participation and functional visibility do not make a composition-only
group the owner of its children's records. Keep business releases and optional
documentation packs with the implementing capability, including its import
headers, CMS metadata, routes and unique Media assets. A reading category may
reference the same canonical guide from several journeys without copying it.

`nodics.docs` is the explicit dedicated content-package exception: it owns shared
CMS discovery/scaffolding, genuinely shared assets and cross-module overviews,
with explicit composition of capability packs. This exception does not authorize
Foundation, Commerce or accelerator grouping roots to own imported data.
`nService` has its own actual service/pipeline implementation and may own guides
for that implementation despite also grouping children. `nSetup` remains
governance-only; references to its contracts do not require CMS data in this module.

Validate canonical owner references and preserve existing document IDs, routes,
anchors, Media identities and business payloads during a placement change.
Business discovery must never automatically select a documentation `CONTENT_PACK`.

## Validation Requirements

Changes to discovery, topology, generation, registration, or module metadata
must prove that:

1. runtime groups remain discoverable and activatable;
2. structural groups remain undiscoverable as runtime modules;
3. eligible children below structural groups remain discoverable;
4. structural configuration and lifecycle files are never loaded;
5. workspace names do not affect discovery or startup;
6. active-module and BackOffice catalogues exclude structural groups.

Do not introduce a second folder convention to express the same distinction.
Use the standard Nodics group shape and canonical runtime-participation metadata.
