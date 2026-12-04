/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module backoffice/test/backofficeApiContract
 * @description Validates registration schemas, route OpenAPI contracts, module-owned catalogue metadata, and
 *   compatibility boundaries.
 * @layer test
 * @owner backoffice
 * @override Extend the backoffice test fixtures and expectations when this owner contract changes.
 */
const assert = require("assert");
const path = require("path");
const contracts = require("../src/schemas/apiContracts");
const service = require("../src/service/contract/defaultBackofficeContractService");
const routers = require("../src/router/routers").backoffice;
const statusDefinitions = require("../src/utils/statusDefinitions");
const repositoryRoot = path.resolve(__dirname, "../../../..");
const previousConfig = global.CONFIG;
const previousService = global.SERVICE;
global.SERVICE = {
  ...previousService,
  DefaultEnterpriseManagementService: require(
    "../../profile/src/service/enterprise/defaultEnterpriseManagementService",
  ),
  DefaultEnterpriseSetupContinuationService: require(
    "../../profile/src/service/enterprise/defaultEnterpriseSetupContinuationService",
  ),
};
const profileProperties = require(
  path.join(
    repositoryRoot,
    "nodics.platform/modules/profile/config/properties",
  ),
);
const mediaProperties = require(
  path.join(repositoryRoot, "nodics.wcms/modules/media/config/properties"),
);
global.CONFIG = {
  get: (name) =>
    name === "media" ? mediaProperties.media : profileProperties[name],
};
require("node:test").after(() => {
  if (previousConfig === undefined) delete global.CONFIG;
  else global.CONFIG = previousConfig;
  if (previousService === undefined) delete global.SERVICE;
  else global.SERVICE = previousService;
});

const prefilledField = {
  name: "enterpriseCode",
  label: "Enterprise",
  type: "TEXT",
  defaultFromParameter: "enterpriseCode",
};
assert(service.validateBackendWorkspaceField(prefilledField));
assert(
  !service.validateBackendWorkspaceField({
    ...prefilledField,
    type: "PASSWORD",
  }),
);
assert(
  !service.validateBackendWorkspaceField({
    ...prefilledField,
    defaultFromParameter: "../enterprise",
  }),
);

const capabilities = [
  require(
    path.join(
      repositoryRoot,
      "nodics.platform/modules/profile/src/service/defaultProfileBackofficeCapabilityService",
    ),
  ).getCapability(),
  require(
    path.join(
      repositoryRoot,
      "nodics.wcms/modules/cms/src/service/defaultCmsBackofficeCapabilityService",
    ),
  ).getCapability(),
  require(
    path.join(
      repositoryRoot,
      "nodics.process/modules/cronjob/src/service/defaultCronjobBackofficeCapabilityService",
    ),
  ).getCapability(),
  require(
    path.join(
      repositoryRoot,
      "nodics.process/modules/workflow/src/service/defaultWorkflowBackofficeCapabilityService",
    ),
  ).getCapability(),
  require(
    path.join(
      repositoryRoot,
      "nodics.wcms/modules/media/src/service/defaultMediaBackofficeCapabilityService",
    ),
  ).getCapability(),
  require("../src/service/defaultBackofficeBackofficeCapabilityService").getCapability(),
].map((metadata) => JSON.parse(JSON.stringify(metadata)));

const nativeWorkspace = {
  contractVersion: 1,
  renderer: "axis.workspace.native",
  workspaceCode: "media.library",
  viewCode: "library",
  title: "Media Library",
};
for (const ownerSelector of [
  { runtimeRoleCode: "WCMS_STAGED" },
  { publicationRole: "STAGED" },
  { runtimeRoleCode: "WCMS_STAGED", publicationRole: "STAGED" },
  { runtimeRoleCode: "WCMS_ONLINE", publicationRole: "ONLINE" },
  { runtimeRoleCode: "COMMERCE", publicationRole: "OPERATIONAL" },
])
  assert(
    service.validateBackendWorkspace({ ...nativeWorkspace, ownerSelector }),
  );
for (const ownerSelector of [
  {},
  null,
  [],
  "WCMS_STAGED",
  { server: "staged" },
  { environment: "local" },
  { instanceId: "instance" },
  { endpoint: "https://target.test" },
  { tenant: "other" },
  { runtimeRoleCode: "wcms_staged" },
  { runtimeRoleCode: "../WCMS_STAGED" },
  { runtimeRoleCode: "A".repeat(65) },
  { runtimeRoleCode: undefined },
  { publicationRole: "UNKNOWN" },
  { publicationRole: false },
  { runtimeRoleCode: "WCMS_STAGED", authorization: "Bearer token" },
])
  assert(
    !service.validateBackendWorkspace({ ...nativeWorkspace, ownerSelector }),
  );
assert(
  service.validateBackendWorkspace(nativeWorkspace),
  "selector remains optional for existing native descriptors",
);
const selectorSchema =
  contracts.backendWorkspace.oneOf[1].properties.ownerSelector;
assert.equal(selectorSchema.additionalProperties, false);
assert.equal(selectorSchema.minProperties, 1);
assert.deepEqual(Object.keys(selectorSchema.properties).sort(), [
  "publicationRole",
  "runtimeRoleCode",
]);
assert.deepEqual(selectorSchema.properties.publicationRole.enum, [
  "STAGED",
  "ONLINE",
  "OPERATIONAL",
]);
assert.equal(selectorSchema.properties.runtimeRoleCode.maxLength, 64);
assert.strictEqual(
  contracts.backendWorkspace.oneOf[0].properties.ownerSelector,
  selectorSchema,
);
const mediaCapability = capabilities.find(
  (item) => item.moduleName === "media" || item.capabilityId === "media",
);
const realMediaWorkspaces = (
  mediaCapability ? mediaCapability.navigation : capabilities[4].navigation
).filter(
  (item) =>
    item.id === "media-library" || item.id === "media-publication-requests",
);
assert.equal(realMediaWorkspaces.length, 2);
for (const item of realMediaWorkspaces) {
  assert.deepEqual(item.backendWorkspace.ownerSelector, {
    runtimeRoleCode: "WCMS_STAGED",
    publicationRole: "STAGED",
  });
  assert(
    service.validateBackendWorkspace(item.backendWorkspace),
    "real Media workspace metadata must pass the shared strict contract",
  );
  assert(
    !service.validateBackendWorkspace({
      ...item.backendWorkspace,
      ownerSelector: {},
    }),
  );
  assert(
    !service.validateBackendWorkspace({
      ...item.backendWorkspace,
      ownerSelector: { runtimeRoleCode: "WCMS_STAGED", server: "other" },
    }),
  );
  const { ownerSelector, ...legacyWorkspace } = item.backendWorkspace;
  assert(
    service.validateBackendWorkspace(legacyWorkspace),
    "selector remains optional for existing declarative descriptors",
  );
  assert(
    !service.validateBackendWorkspaceEndpoint({
      ...item.backendWorkspace.tabs[0].sections[0].endpoint,
      ownerSelector,
    }),
    "selector is workspace-level only, not endpoint authority",
  );
}

assert(contracts.registrationBatch.required.includes("registrations"));
assert(contracts.registration.properties.moduleIndex);
assert(contracts.registration.properties.authorityClaims);
assert(contracts.registrationBatch.properties.project);
assert(contracts.capabilitySnapshot.required.includes("hash"));
assert(
  contracts.capabilitySnapshot.properties.changeClassification.enum.includes(
    "BREAKING",
  ),
);
assert(
  contracts.bootstrapData.properties.uiComposition.required.includes(
    "fallbackMode",
  ),
);
assert(contracts.bootstrapData.required.includes("axisPolicy"));
assert(contracts.bootstrapData.required.includes("tenantCode"));
assert(contracts.bootstrapData.required.includes("documentationSources"));
assert(contracts.bootstrapData.required.includes("startupValidation"));
assert.deepStrictEqual(contracts.bootstrapData.oneOf, [
  { required: ["operationalReadiness"] }, { required: ["operationalReadinessObservation"] },
]);
assert.strictEqual(contracts.bootstrapData.properties.operationalReadinessObservation.additionalProperties, false);
assert.strictEqual(routers.registryDiscovery.bootstrap.help.parameters.find(parameter => parameter.name === "includeOperationalReadiness").schema.default, true);
assert.deepStrictEqual(
  contracts.operationalReadinessReport.properties.state.enum,
  ["READY", "NEEDS_ATTENTION", "NOT_READY"],
);
assert(
  contracts.operationalReadinessSection.required.includes("blockers") &&
    contracts.operationalReadinessBlocker.required.includes("suggestedAction"),
  "operational readiness sections must expose guided blockers for Axis and tooling",
);
assert.strictEqual(
  contracts.functionalModuleRegistration.properties.runtimeObservations.items
    .properties.reasonCode.type,
  "string",
  "runtime observations must expose stable reason codes for Axis and support diagnostics",
);
assert.strictEqual(
  contracts.functionalModuleRegistration.properties.runtimeObservations.items
    .properties.recoveryAction.type,
  "string",
  "runtime observations must expose recovery guidance without frontend inference",
);
assert.deepStrictEqual(
  contracts.startupValidationReport.properties.state.enum,
  ["READY", "NEEDS_ATTENTION", "NOT_READY"],
);
assert.deepStrictEqual(
  contracts.startupValidationFinding.properties.severity.enum,
  ["ERROR", "WARNING", "INFO"],
);
assert(
  contracts.startupValidationFinding.required.includes("auditRequired"),
  "startup validation warnings must declare whether dismissal/acknowledgement is auditable",
);
assert(
  contracts.startupValidationFinding.required.includes("repair"),
  "startup validation findings must declare backend-owned repair metadata",
);
assert.deepStrictEqual(
  contracts.startupRepairMetadata.properties.eligibility.enum,
  ["AUTOMATIC", "MANUAL", "NOT_AVAILABLE"],
);
assert(
  contracts.startupRepairMetadata.required.includes("available") &&
    contracts.startupRepairMetadata.required.includes("operation") &&
    contracts.startupRepairMetadata.required.includes("unavailableReason") ===
      false,
  "repair metadata must include stable operation fields while leaving unavailableReason conditional",
);
assert(
  contracts.startupFindingAcknowledgement.required.includes("acknowledgedAt") &&
    contracts.startupFindingAcknowledgementRequest.required.includes("reason"),
  "startup finding acknowledgement must expose bounded evidence and require an operator reason",
);
assert(
  contracts.startupValidationReport.properties.summary.required.includes(
    "acknowledged",
  ),
  "startup validation summary must count backend-owned acknowledgements",
);
assert(
  contracts.startupValidationReport.required.includes("bootstrapChecks"),
  "startup validation must include bootstrap self-healing checks",
);
assert.deepStrictEqual(contracts.startupBootstrapCheck.properties.state.enum, [
  "READY",
  "MISSING",
  "NEEDS_ATTENTION",
]);
assert.deepStrictEqual(contracts.documentationSource.properties.type.enum, [
  "CMS",
  "OPENAPI",
]);
assert.strictEqual(
  contracts.documentationSource.properties.dashboard.additionalProperties,
  false,
);
assert.strictEqual(
  contracts.documentationSource.properties.dashboard.properties.coverage
    .properties.score.maximum,
  100,
);
assert.deepStrictEqual(contracts.axisPolicyUpdate.required, [
  "screenLockEnabled",
  "idleTimeoutSeconds",
  "expectedRevision",
]);
assert(contracts.axisPolicy.required.includes("recentNavigationLimit"));
assert.strictEqual(
  contracts.axisPolicy.properties.recentNavigationLimit.maximum,
  24,
);
assert.strictEqual(
  contracts.axisPolicyUpdate.properties.recentNavigationLimit.minimum,
  1,
);
assert.deepStrictEqual(contracts.publicBootstrapData.required, [
  "contractVersion",
  "clientContractVersion",
  "endpoints",
  "endpointRoles",
  "uiComposition",
]);
assert.strictEqual(
  routers.operationalReadiness.acknowledgeStartupFinding.controller,
  "DefaultBackofficeOperationalReadinessController",
);
assert.strictEqual(
  routers.operationalReadiness.acknowledgeStartupFinding.permission,
  "backoffice.startupValidation.acknowledge",
);
assert.deepStrictEqual(
  contracts.publicBootstrapData.properties.endpointRoles.properties.cms.enum,
  ["ONLINE"],
);
assert(
  contracts.publicBootstrapData.properties.endpoints.properties.engagement,
);
assert(contracts.publicBootstrapData.properties.endpoints.properties.editorial);
assert.deepStrictEqual(contracts.moduleAvailability.properties.state.enum, [
  "UP",
  "DEGRADED",
  "UNAVAILABLE",
  "UNKNOWN",
]);
assert.deepStrictEqual(
  contracts.backofficeMetadata.properties.navigation.items.properties
    .featureState.enum,
  ["ACTIVE", "PREVIEW", "DISABLED", "HIDDEN"],
);
assert(
  contracts.backofficeMetadata.properties.navigation.items.properties.group,
  "navigation must expose the governed business-group contract",
);
assert(
  contracts.backofficeMetadata.properties.navigation.items.properties
    .parentModuleName,
  "navigation must expose bounded cross-module parent references for group-owned navigation",
);
assert(
  contracts.backofficeMetadata.properties.navigation.items.properties
    .badgeProvider,
  "navigation badges must remain non-executable provider references",
);
assert(
  contracts.backofficeMetadata.properties.navigation.items.properties
    .workbenchTarget,
  "navigation must expose bounded schema-workbench targets for backend-driven Axis routes",
);
assert(
  contracts.backofficeMetadata.properties.navigation.items.properties
    .backendWorkspace,
  "navigation must expose bounded backend-driven Axis workspace metadata",
);
assert(
  contracts.backofficeMetadata.properties.navigation.items.properties
    .detailPanels,
  "navigation must expose bounded reusable schema detail panel metadata for Axis workspaces",
);
assert(
  contracts.backofficeMetadata.properties.navigation.items.properties.help,
  "navigation must expose bounded help metadata for backend-driven Axis workspace context",
);
assert(
  contracts.backofficeMetadata.properties.navigation.items.properties
    .lifecycleActions,
  "navigation must expose bounded lifecycle action metadata for Axis workspaces",
);
assert.strictEqual(
  contracts.navigationWorkbenchTarget.additionalProperties,
  false,
);
assert.strictEqual(
  contracts.navigationWorkbenchTarget.properties.mode.enum[0],
  "create",
);
assert.strictEqual(contracts.navigationDetailPanel.additionalProperties, false);
assert.deepStrictEqual(contracts.navigationDetailPanel.required, [
  "id",
  "label",
  "target",
]);
assert.strictEqual(contracts.navigationHelp.additionalProperties, false);
assert.strictEqual(
  contracts.navigationHelp.properties.documentationRoute.pattern,
  "^/docs(?:$|/)",
);
assert(contracts.moduleAvailability.required.includes("unknownInstances"));
assert(
  contracts.adminDetailData.properties.instances.items.properties.environment,
);
assert(contracts.adminDetailData.properties.instances.items.properties.server);
assert(contracts.adminDetailData.properties.instances.items.properties.node);
assert(
  contracts.adminDetailData.properties.instances.items.properties
    .clientCallable,
);
assert(
  routers.registryControl.register.requestBody.required,
  "registration body schema must be required",
);
assert(
  routers.registryControl.register.responses["200"],
  "registration response schema must be declared",
);
assert(
  routers.registryDiscovery.bootstrap.responses["200"],
  "bootstrap response schema must be declared",
);
assert(
  routers.registryDiscovery.publicBootstrap.responses["200"],
  "public bootstrap response schema must be declared",
);
assert(
  contracts.backofficeMetadata.properties.navigation.items.properties
    .workbenchPresentation.properties.summary,
  "navigation workbench presentation summary must be part of the public contract",
);
assert(
  contracts.backofficeMetadata.properties.navigation.items.properties
    .workbenchTarget.properties.publicationHandoffRoute,
  "documentation governance handoff route metadata must be part of the public contract",
);
assert(
  routers.registryDiscovery.diagnostics.responses["200"],
  "diagnostics response schema must be declared",
);
assert(
  routers.axisPolicy.get.responses["200"],
  "Axis policy response schema must be declared",
);
assert(
  routers.axisPolicy.update.responses["200"],
  "Axis policy update response schema must be declared",
);
[
  "SUC_BOF_00014",
  "SUC_BOF_00015",
  "SUC_BOF_00016",
  "SUC_BOF_00017",
  "SUC_BOF_00018",
  "SUC_BOF_00019",
  "SUC_BOF_00020",
].forEach((code) => {
  assert(
    statusDefinitions[code],
    code + " must be registered before its controller response is serialized",
  );
});

capabilities.forEach((metadata) => {
  assert(
    service.validateBackofficeMetadata(metadata),
    metadata.capabilityId + " must own valid BackOffice metadata",
  );
  assert(
    metadata.requiredPermissions.length > 0,
    metadata.capabilityId + " metadata must declare discovery permission",
  );
  assert(
    metadata.roles.length > 0,
    metadata.capabilityId + " metadata must declare BackOffice provider roles",
  );
  assert(
    metadata.discovery.openApiPath.startsWith("/"),
    metadata.capabilityId + " discovery path must remain relative",
  );
});
assert(
  service.validateBackofficeMetadata({
    enabled: true,
    capabilityId: "icon-contract",
    displayName: "Icon contract",
    category: "platform",
    icon: "module",
    contractVersion: 0,
    minimumClientContractVersion: 0,
    roles: ["FUNCTIONAL_CAPABILITY_PROVIDER"],
    requiredPermissions: ["icon.read"],
    navigation: [
      {
        id: "records",
        label: "Records",
        route: "/records",
        icon: "registry",
        order: 1,
        group: {
          id: "operations",
          label: "Operations",
          labelKey: "axis.group.operations",
          order: 600,
        },
        perspectives: ["operations"],
        contexts: ["environment", "tenant"],
        featureState: "ACTIVE",
        badgeProvider: { moduleName: "cms", operationId: "cms.pending.count" },
        workbenchTarget: { moduleName: "cms", schemaName: "cmsPage" },
        backendWorkspace: {
          contractVersion: 0,
          title: "Backend Workspace",
          renderer: "axis.workspace.backend-operations",
          tabs: [
            {
              id: "records",
              label: "Records",
              sections: [
                {
                  id: "record-list",
                  type: "listing",
                  title: "Records",
                  endpoint: {
                    method: "GET",
                    path: "/records/search",
                    resultPath: "data.items",
                  },
                  columns: [{ field: "code", label: "Code" }],
                  filters: [{ name: "code", label: "Code", type: "TEXT" }],
                },
              ],
            },
          ],
        },
        workbenchPresentation: {
          defaultColumns: ["code", "name", "status"],
          hiddenFields: ["internalNotes"],
          editableFields: ["name", "status"],
          readonlyFields: ["created", "updated"],
          forbiddenFields: ["secret", "password", "rawPayload"],
          detailSections: [
            {
              id: "summary",
              label: "Summary",
              fields: ["code", "name", "status"],
            },
          ],
          quickFilters: [
            {
              id: "active",
              label: "Active",
              field: "status",
              value: "ACTIVE",
            },
          ],
        },
        detailPanels: [
          {
            id: "slots",
            label: "Slots",
            target: { moduleName: "cms", schemaName: "cmsSlot" },
            relation: {
              sourceField: "code",
              targetField: "pageCode",
              cardinality: "MANY",
            },
          },
        ],
        help: {
          summary:
            "Review backend-owned records with a short business explanation.",
          documentationRoute:
            "/docs/capabilities/content-publishing/wcms-authoring-model",
          documentationFragment: "pages",
        },
        lifecycleActions: [
          {
            id: "activate-record",
            label: "Activate",
            intent: "ACTIVATE",
            permission: "cms.backoffice.manage",
            ownerModule: "cms",
            handlerAction: "DefaultCmsLifecycleService.activate",
            operationRoute: "/records/lifecycle",
            httpMethod: "PATCH",
            inputFields: [
              {
                name: "reason",
                label: "Reason",
                type: "MULTILINE",
                required: false,
                maximumLength: 512,
              },
            ],
            targetStatuses: ["DRAFT"],
          },
        ],
      },
    ],
  }),
);
assert.strictEqual(
  service.validateBackofficeMetadata({
    enabled: true,
    capabilityId: "invalid-backend-workspace-contract",
    navigation: [
      {
        id: "records",
        label: "Records",
        backendWorkspace: {
          contractVersion: 0,
          title: "Bad Workspace",
          renderer: "axis.workspace.backend-operations",
          tabs: [
            {
              id: "records",
              label: "Records",
              sections: [
                {
                  id: "bad",
                  type: "form",
                  title: "Bad",
                  endpoint: {
                    method: "POST",
                    path: "https://example.invalid/unsafe",
                  },
                },
              ],
            },
          ],
        },
      },
    ],
  }),
  false,
);
assert(
  service.validateBackofficeMetadata({
    navigation: [
      {
        id: "child",
        label: "Child",
        parentId: "parent",
        parentModuleName: "nodics.wcms",
      },
    ],
  }),
  "cross-module navigation parent references must be allowed when explicitly bounded",
);
assert.strictEqual(
  service.validateBackofficeMetadata({
    enabled: true,
    capabilityId: "invalid-icon-contract",
    navigation: [{ id: "records", label: "Records", icon: "x".repeat(65) }],
  }),
  false,
);
assert.strictEqual(
  service.validateBackofficeMetadata({
    navigation: [
      { id: "child", label: "Child", parentModuleName: "nodics.wcms" },
    ],
  }),
  false,
  "cross-module parent references must include a parent id",
);
assert.strictEqual(
  service.validateBackofficeMetadata({
    navigation: [
      { id: "parent", label: "Parent", parentId: "child" },
      { id: "child", label: "Child", parentId: "parent" },
    ],
  }),
  false,
  "navigation cycles must fail registration",
);
assert.strictEqual(
  service.validateBackofficeMetadata({
    navigation: [{ id: "child", label: "Child", parentId: "missing" }],
  }),
  false,
  "orphan navigation entries must fail registration",
);
assert.strictEqual(
  service.validateBackofficeMetadata({
    navigation: [
      { id: "hidden", label: "Hidden", contexts: ["secret-context"] },
    ],
  }),
  false,
  "unknown context dimensions must fail registration",
);
assert.strictEqual(
  service.validateBackofficeMetadata({
    navigation: [
      {
        id: "unsafe-target",
        label: "Unsafe target",
        workbenchTarget: { moduleName: "cms", schemaName: "../cmsPage" },
      },
    ],
  }),
  false,
  "unsafe workbench schema names must fail registration",
);
assert.strictEqual(
  service.validateBackofficeMetadata({
    navigation: [
      {
        id: "unsafe-mode",
        label: "Unsafe mode",
        workbenchTarget: {
          moduleName: "cms",
          schemaName: "cmsPage",
          mode: "delete",
        },
      },
    ],
  }),
  false,
  "unsupported workbench target modes must fail registration",
);
assert.strictEqual(
  service.validateBackofficeMetadata({
    navigation: [
      {
        id: "unsafe-action",
        label: "Unsafe action",
        lifecycleActions: [
          {
            id: "unsafe-action",
            label: "Unsafe",
            intent: "EXECUTE",
            operationRoute: "https://evil.example/execute",
          },
        ],
      },
    ],
  }),
  false,
  "external lifecycle operation routes must fail registration",
);
assert.strictEqual(
  service.validateBackofficeMetadata({
    navigation: [
      {
        id: "unsafe-method",
        label: "Unsafe method",
        lifecycleActions: [
          {
            id: "unsafe-method",
            label: "Unsafe method",
            intent: "EXECUTE",
            operationRoute: "/records/lifecycle",
            httpMethod: "TRACE",
          },
        ],
      },
    ],
  }),
  false,
  "unsupported lifecycle HTTP methods must fail registration",
);
assert.strictEqual(
  service.validateBackofficeMetadata({
    navigation: [
      {
        id: "unsafe-help",
        label: "Unsafe help",
        help: {
          summary: "Unsafe docs target",
          documentationRoute: "https://evil.example/docs",
        },
      },
    ],
  }),
  false,
  "external navigation help documentation routes must fail registration",
);
assert.strictEqual(
  service.validateBackofficeMetadata({
    navigation: [
      {
        id: "unsafe-help-fragment",
        label: "Unsafe help fragment",
        help: {
          summary: "Unsafe docs fragment",
          documentationRoute:
            "/docs/capabilities/content-publishing/wcms-authoring-model",
          documentationFragment: "../bad",
        },
      },
    ],
  }),
  false,
  "unsafe navigation help documentation fragments must fail registration",
);
assert(
  service.validateBackofficeMetadata({
    documentation: [
      {
        id: "guide",
        label: "Guide",
        type: "CMS",
        route: "/docs/guide",
        order: 1,
        connectionModule: "cms",
        site: "guideSite",
        catalog: "guideCatalog",
        defaultPage: "/docs/guide",
        packCode: "guideDocumentation",
        initializationProfile: "guidedocs",
        dashboard: {
          summary: "Guide documentation",
          kind: "Guide",
          icon: "content",
          audiences: ["developer"],
          coverage: {
            score: 80,
            status: "STRONG",
            signals: ["Overview"],
            gaps: ["Recipes"],
          },
        },
      },
      {
        id: "apis",
        label: "APIs",
        type: "OPENAPI",
        route: "/docs/apis",
        order: 2,
        connectionModule: "system",
        openApiPath: "/nodics/system/v0/contract/openapi",
        swaggerPath: "/nodics/system/v0/contract/swagger",
      },
    ],
  }),
);
assert.strictEqual(
  service.validateBackofficeMetadata({
    documentation: [
      {
        id: "bad-coverage",
        label: "Bad coverage",
        type: "OPENAPI",
        route: "/docs/bad",
        order: 1,
        connectionModule: "system",
        openApiPath: "/openapi",
        swaggerPath: "/swagger",
        dashboard: {
          summary: "Bad coverage",
          coverage: { score: 101, status: "STRONG" },
        },
      },
    ],
  }),
  false,
  "documentation dashboard coverage must remain bounded",
);
assert.strictEqual(
  service.validateBackofficeMetadata({
    documentation: [
      {
        id: "duplicate",
        label: "One",
        type: "CMS",
        route: "/docs/one",
        order: 1,
        connectionModule: "cms",
        site: "one",
        catalog: "one",
        defaultPage: "/docs/one",
        packCode: "one",
      },
      {
        id: "duplicate",
        label: "Two",
        type: "OPENAPI",
        route: "/docs/two",
        order: 2,
        connectionModule: "system",
        openApiPath: "/openapi",
        swaggerPath: "/swagger",
      },
    ],
  }),
  false,
  "duplicate documentation source ids must fail registration",
);
assert.strictEqual(
  service.validateBackofficeMetadata({
    documentation: [
      {
        id: "unsafe",
        label: "Unsafe",
        type: "OPENAPI",
        route: "//evil",
        order: 1,
        connectionModule: "system",
        openApiPath: "/openapi",
        swaggerPath: "/swagger",
      },
    ],
  }),
  false,
  "unsafe documentation routes must fail registration",
);
assert(capabilities[1].roles.includes("UI_COMPOSITION_PROVIDER"));
assert.strictEqual(
  capabilities[1].uiComposition.fallbackMode,
  "STATIC_RECOVERY_SHELL",
);

let registration = {
  moduleName: "cms",
  displayName: "Content Management",
  parentModule: "nodics.wcms",
  canonicalIdentity: "nodics.wcms/modules/cms",
  instanceId: "runtime-1",
  moduleIndex: "80.10",
  clientCallable: true,
  endpoint: "https://cms.example/nodics/cms",
  capabilities: ["router"],
  leaseTtlMs: 30000,
  authorityClaims: [
    {
      kind: "schema",
      moduleName: "cms",
      claimName: "cmsPage",
      authorityContext: "cms.cmsPage",
    },
  ],
  backoffice: capabilities[1],
};
assert(service.validateRegistration(registration));
assert(
  service.validateRegistration(
    Object.assign({}, registration, {
      activationDataPackages: [
        {
          code: "cms:core-reference",
          classification: "reference",
          owner: "cms",
          required: true,
          trigger: "ACTIVATION",
          targetModule: "cms",
          operation: "IMPORT",
          dataType: "core",
        },
      ],
    }),
  ),
);
assert.strictEqual(
  service.validateRegistration(
    Object.assign({}, registration, {
      activationDataPackages: [
        {
          code: "cms:core-reference",
          classification: "reference",
          owner: "cms",
          required: true,
          trigger: "AUTO",
          operation: "IMPORT",
          dataType: "core",
        },
      ],
    }),
  ),
  false,
  "activation package descriptors must fail closed when trigger semantics are not bounded",
);
assert.deepStrictEqual(
  service.getContractFieldNames(contracts.registration).sort(),
  Object.keys(contracts.registration.properties).sort(),
  "registration accepted fields must be derived from the API contract",
);
assert.strictEqual(
  service.hasOnlyContractFields(
    { moduleName: "cms", futureField: true },
    contracts.registration,
  ),
  false,
  "unknown registration fields must still fail closed",
);
let contentGroupRegistration = {
  moduleName: "nodics.wcms",
  displayName: "Content",
  canonicalIdentity: "nodics.wcms",
  instanceId: "runtime-1",
  moduleKind: "group",
  clientCallable: false,
};
assert(
  service.validateRegistrationBatch(
    {
      instanceId: "runtime-1",
      project: "example.project",
      environment: "resolvedByEnvModule",
      server: "runtimeComposition",
      node: null,
      runtimeRole: { code: "WCMS_STAGED", publication: "STAGED" },
      registrations: [contentGroupRegistration, registration],
    },
    10,
  ),
);
assert.strictEqual(
  service.validateRegistrationBatch(
    {
      instanceId: "runtime-1",
      runtimeRole: {
        code: "WCMS_STAGED",
        publication: "STAGED",
        secret: "invalid",
      },
      registrations: [registration],
    },
    10,
  ),
  false,
  "runtime role projection must reject undeclared metadata",
);
assert.strictEqual(
  service.validateRegistrationBatch(
    { instanceId: "runtime-1", registrations: [registration] },
    10,
  ),
  true,
  "batch hierarchy must allow a parent observed by another distributed runtime instance",
);
assert.strictEqual(
  service.validateRegistration(
    Object.assign({}, registration, { credential: "must-not-be-accepted" }),
  ),
  false,
);
assert.strictEqual(
  service.validateRegistration(
    Object.assign({}, registration, {
      healthPath: "https://evil.example/ready",
    }),
  ),
  false,
);
assert.strictEqual(
  service.validateRegistration(
    Object.assign({}, registration, {
      moduleIndex: 80.1,
    }),
  ),
  false,
);
assert.strictEqual(
  service.validateBackofficeMetadata(
    Object.assign({}, registration.backoffice, { secret: "invalid" }),
  ),
  false,
);
assert.strictEqual(
  service.validateBackofficeMetadata(
    Object.assign({}, registration.backoffice, { roles: ["UNKNOWN_PROVIDER"] }),
  ),
  false,
);
assert.strictEqual(
  service.validateBackofficeMetadata(
    Object.assign({}, registration.backoffice, {
      roles: ["FUNCTIONAL_CAPABILITY_PROVIDER"],
      uiComposition: capabilities[1].uiComposition,
    }),
  ),
  false,
);
assert.strictEqual(
  service.validateRegistrationBatch(
    { instanceId: "other", registrations: [registration] },
    10,
  ),
  false,
);
console.log("BackOffice API and module catalogue contracts validated");

// Runtime role code is display metadata; publication is explicit. The retired roles field is rejected.
for (const publication of ["STAGED", "ONLINE", "OPERATIONAL"]) {
  assert.equal(service.validateRegistrationBatch({ instanceId: "runtime-1",
    runtimeRole: { code: "ANY_DISPLAY_LABEL", publication }, registrations: [registration] }, 10), true);
}
for (const roles of [["COMMERCE"], ["COMMERCE", "LOYALTY"], [], undefined]) {
  assert.equal(service.validateRegistrationBatch({ instanceId: "runtime-1",
    runtimeRole: { code: "COMMERCE", roles, publication: "OPERATIONAL" },
    registrations: [registration] }, 10), false);
}
for (const publication of [undefined, "", "UNKNOWN"]) {
  assert.equal(service.validateRegistrationBatch({ instanceId: "runtime-1",
    runtimeRole: { code: "COMMERCE", publication }, registrations: [registration] }, 10), false);
}
assert.deepEqual(contracts.registrationBatch.properties.runtimeRole.required, ["code", "publication"]);
assert.deepEqual(Object.keys(contracts.registrationBatch.properties.runtimeRole.properties).sort(), ["code", "publication"]);
assert.deepEqual(contracts.registrationBatch.properties.runtimeRole.properties.publication.enum, ["STAGED", "ONLINE", "OPERATIONAL"]);
