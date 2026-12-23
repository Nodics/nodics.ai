/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module backoffice/schemas/ApiContracts
 * @description Defines provider-neutral JSON API schemas for registration, discovery, bootstrap, compatibility, and diagnostics.
 * @layer schema
 * @owner backoffice
 * @override Later modules may replace these schemas while preserving field meaning, security boundaries, and contract versions.
 */
const moduleName = {
  type: "string",
  pattern: "^[A-Za-z][A-Za-z0-9._-]{0,127}$",
};
const moduleRole = {
  enum: [
    "AUTHENTICATION_PROVIDER",
    "CONTROL_PLANE_PROVIDER",
    "UI_COMPOSITION_PROVIDER",
    "FUNCTIONAL_CAPABILITY_PROVIDER",
    "MONITORING_PROVIDER",
    "ASSISTANT_PROVIDER",
  ],
};
const uiComposition = {
  type: "object",
  additionalProperties: false,
  required: ["site", "catalog", "defaultPage", "fallbackMode"],
  properties: {
    site: { type: "string" },
    catalog: { type: "string" },
    defaultPage: { type: "string" },
    fallbackMode: { enum: ["STATIC_RECOVERY_SHELL"] },
  },
};
const discovery = {
  type: "object",
  additionalProperties: false,
  properties: {
    openApiPath: { type: "string" },
    contractVersion: { type: "integer", minimum: 1 },
  },
};
const documentationSource = {
  type: "object",
  additionalProperties: false,
  required: ["id", "label", "type", "route", "order", "connectionModule"],
  properties: {
    guide: { enum: ["framework", "axis", "project"] },
    projectId: moduleName,
    projectLabel: { type: "string", minLength: 1, maxLength: 256 },
    channelId: moduleName,
    channelLabel: { type: "string", minLength: 1, maxLength: 256 },
    channelReferences: {
      type: "array", maxItems: 128, uniqueItems: true,
      items: {
        type: "object", additionalProperties: false, required: ["sourceId", "channelId", "channelLabel"],
        properties: { sourceId: { type: "string", minLength: 1, maxLength: 128 }, channelId: moduleName,
          channelLabel: { type: "string", minLength: 1, maxLength: 256 } }
      }
    },
    articleRoutes: { type: "array", maxItems: 128, uniqueItems: true,
      items: { type: "string", pattern: "^/docs(/[A-Za-z0-9_-]+)+$", maxLength: 512 } },
    id: { type: "string", minLength: 1, maxLength: 128 },
    label: { type: "string", minLength: 1, maxLength: 256 },
    labelKey: { type: "string", minLength: 1, maxLength: 256 },
    type: { enum: ["CMS", "OPENAPI"] },
    route: { type: "string", pattern: "^/(?!/)", maxLength: 512 },
    order: { type: "integer" },
    connectionModule: moduleName,
    site: { type: "string", minLength: 1, maxLength: 128 },
    catalog: { type: "string", minLength: 1, maxLength: 128 },
    defaultPage: { type: "string", pattern: "^/(?!/)", maxLength: 512 },
    packCode: { type: "string", minLength: 1, maxLength: 128 },
    initializationProfile: {
      type: "string",
      pattern: "^[a-z][a-z0-9_-]{0,63}$",
    },
    openApiPath: { type: "string", pattern: "^/(?!/)", maxLength: 512 },
    swaggerPath: { type: "string", pattern: "^/(?!/)", maxLength: 512 },
    requiredPermissions: {
      type: "array",
      uniqueItems: true,
      items: { type: "string" },
    },
    dashboard: {
      type: "object",
      additionalProperties: false,
      properties: {
        summary: { type: "string", minLength: 1, maxLength: 320 },
        kind: { type: "string", minLength: 1, maxLength: 64 },
        icon: { type: "string", minLength: 1, maxLength: 64 },
        audiences: {
          type: "array",
          uniqueItems: true,
          maxItems: 12,
          items: { type: "string", minLength: 1, maxLength: 64 },
        },
        coverage: {
          type: "object",
          additionalProperties: false,
          required: ["score", "status"],
          properties: {
            score: { type: "integer", minimum: 0, maximum: 100 },
            status: { enum: ["STRONG", "PARTIAL", "NEEDS_WORK", "REFERENCE"] },
            signals: {
              type: "array",
              uniqueItems: true,
              maxItems: 12,
              items: { type: "string", minLength: 1, maxLength: 160 },
            },
            gaps: {
              type: "array",
              uniqueItems: true,
              maxItems: 12,
              items: { type: "string", minLength: 1, maxLength: 160 },
            },
          },
        },
      },
    },
  },
};
const documentationSelection = {
  type: "object",
  additionalProperties: false,
  required: documentationSource.required.concat(["ownerModule"]),
  properties: Object.assign(
    { ownerModule: moduleName },
    documentationSource.properties,
  ),
};
const capabilityOperation = {
  type: "object",
  additionalProperties: false,
  required: ["operationId", "path", "method", "permissions"],
  properties: {
    operationId: { type: "string" },
    path: { type: "string" },
    method: {
      enum: ["GET", "POST", "PUT", "PATCH", "DELETE", "HEAD", "OPTIONS"],
    },
    schemaName: { type: "string" },
    operation: { type: "string" },
    permissions: {
      type: "array",
      uniqueItems: true,
      items: { type: "string" },
    },
  },
};
const capabilitySnapshot = {
  type: "object",
  additionalProperties: false,
  required: [
    "moduleName",
    "contractType",
    "contractVersion",
    "operations",
    "schemas",
    "hash",
    "discoveredAt",
    "changeClassification",
  ],
  properties: {
    moduleName: moduleName,
    contractType: { enum: ["OPENAPI"] },
    contractVersion: { type: "integer", minimum: 1 },
    operations: { type: "array", items: capabilityOperation },
    schemas: { type: "array", uniqueItems: true, items: { type: "string" } },
    hash: { type: "string", pattern: "^[a-f0-9]{64}$" },
    discoveredAt: { type: "string", format: "date-time" },
    changeClassification: {
      enum: [
        "INITIAL",
        "UNCHANGED",
        "NON_BREAKING",
        "POTENTIALLY_BREAKING",
        "BREAKING",
      ],
    },
    latestChangeClassification: {
      enum: [
        "INITIAL",
        "UNCHANGED",
        "NON_BREAKING",
        "POTENTIALLY_BREAKING",
        "BREAKING",
      ],
    },
    candidateHash: { type: "string", pattern: "^[a-f0-9]{64}$" },
  },
};
const uiCompositionSelection = {
  type: "object",
  required: ["enabled", "fallbackMode"],
  properties: {
    enabled: { type: "boolean" },
    providerModule: moduleName,
    site: { type: "string" },
    catalog: { type: "string" },
    defaultPage: { type: "string" },
    fallbackMode: { enum: ["STATIC_RECOVERY_SHELL"] },
  },
};
const moduleAvailability = {
  type: "object",
  additionalProperties: false,
  required: [
    "state",
    "activeInstances",
    "healthyInstances",
    "unavailableInstances",
    "unknownInstances",
  ],
  properties: {
    state: { enum: ["UP", "DEGRADED", "UNAVAILABLE", "UNKNOWN"] },
    activeInstances: { type: "integer", minimum: 0 },
    healthyInstances: { type: "integer", minimum: 0 },
    unavailableInstances: { type: "integer", minimum: 0 },
    unknownInstances: { type: "integer", minimum: 0 },
  },
};
const instanceAvailability = {
  type: "object",
  additionalProperties: false,
  required: ["state", "freshness"],
  properties: {
    state: { enum: ["UP", "UNAVAILABLE", "UNKNOWN"] },
    freshness: { enum: ["FRESH", "STALE", "MISSING"] },
    observedAt: { type: "string", format: "date-time" },
    reasonCode: {
      enum: [
        "READINESS_NOT_UP",
        "OBSERVATION_TIMEOUT",
        "HEALTH_OBSERVATION_FAILED",
        "OBSERVATION_STALE",
        "OBSERVATION_MISSING",
      ],
    },
  },
};
const contractDecision = {
  type: "object",
  additionalProperties: false,
  required: ["reason", "expectedRevision"],
  properties: {
    reason: { type: "string", minLength: 1, maxLength: 1024 },
    expectedRevision: { type: "integer", minimum: 0 },
  },
};
const axisPolicy = {
  type: "object",
  additionalProperties: false,
  required: [
    "contractVersion",
    "screenLockEnabled",
    "idleTimeoutSeconds",
    "recentNavigationLimit",
    "revision",
    "source",
  ],
  properties: {
    contractVersion: { type: "integer", minimum: 0 },
    screenLockEnabled: { type: "boolean" },
    sessionRecoveryPresentation: {
      type: "object",
      additionalProperties: false,
      required: ["lockedMessage", "expiredMessage"],
      properties: {
        lockedMessage: { type: "string", minLength: 1, maxLength: 1024 },
        expiredMessage: { type: "string", minLength: 1, maxLength: 1024 },
      },
    },
    idleTimeoutSeconds: { type: "integer", minimum: 60, maximum: 86400 },
    recentNavigationLimit: { type: "integer", minimum: 1, maximum: 24 },
    revision: { type: "integer", minimum: 0 },
    source: { enum: ["DEFAULT", "PERSISTED"] },
  },
};
const axisPolicyUpdate = {
  type: "object",
  additionalProperties: false,
  required: ["screenLockEnabled", "idleTimeoutSeconds", "expectedRevision"],
  properties: {
    screenLockEnabled: { type: "boolean" },
    idleTimeoutSeconds: { type: "integer", minimum: 60, maximum: 86400 },
    recentNavigationLimit: { type: "integer", minimum: 1, maximum: 24 },
    expectedRevision: { type: "integer", minimum: 0 },
  },
};
const contractHistorySnapshot = {
  type: "object",
  additionalProperties: false,
  required: [
    "moduleName",
    "contractType",
    "contractVersion",
    "contractHash",
    "operations",
    "schemas",
    "state",
    "changeClassification",
    "revision",
    "discoveredAt",
  ],
  properties: {
    moduleName: moduleName,
    contractType: { enum: ["OPENAPI"] },
    contractVersion: { type: "integer", minimum: 1 },
    contractHash: { type: "string", pattern: "^[a-f0-9]{64}$" },
    operations: { type: "array", items: capabilityOperation },
    schemas: { type: "array", uniqueItems: true, items: { type: "string" } },
    state: {
      enum: [
        "DISCOVERED",
        "ACTIVE",
        "PENDING_APPROVAL",
        "REJECTED",
        "SUPERSEDED",
      ],
    },
    changeClassification: {
      enum: [
        "INITIAL",
        "UNCHANGED",
        "NON_BREAKING",
        "POTENTIALLY_BREAKING",
        "BREAKING",
      ],
    },
    revision: { type: "integer", minimum: 0 },
    activationRevision: { type: "integer", minimum: 1 },
    discoveredAt: { type: "string", format: "date-time" },
    decidedAt: { type: "string", format: "date-time" },
    decidedBy: { type: "string" },
    decisionReason: { type: "string", maxLength: 1024 },
  },
};
const contractActivation = {
  type: "object",
  required: ["moduleName", "activeHash", "revision"],
  properties: {
    moduleName: moduleName,
    activeHash: { type: "string", pattern: "^[a-f0-9]{64}$" },
    previousHash: { type: "string", pattern: "^[a-f0-9]{64}$" },
    revision: { type: "integer", minimum: 1 },
  },
};
const navigationGroup = {
  type: "object",
  additionalProperties: false,
  required: ["id", "label"],
  properties: {
    id: { type: "string", minLength: 1, maxLength: 128 },
    label: { type: "string", minLength: 1, maxLength: 256 },
    labelKey: { type: "string", minLength: 1, maxLength: 256 },
    order: { type: "integer" },
  },
};
const navigationBadgeProvider = {
  type: "object",
  additionalProperties: false,
  required: ["moduleName", "operationId"],
  properties: {
    moduleName: moduleName,
    operationId: { type: "string", minLength: 1, maxLength: 256 },
  },
};
const navigationWorkbenchTarget = {
  type: "object",
  additionalProperties: false,
  required: ["moduleName", "schemaName"],
  properties: {
    moduleName: moduleName,
    schemaName: {
      type: "string",
      minLength: 1,
      maxLength: 128,
      pattern: "^[A-Za-z][A-Za-z0-9._-]{0,127}$",
    },
    mode: { enum: ["create"] },
    governanceService: { type: "string", minLength: 1, maxLength: 128 },
    authoringModelRoute: {
      type: "string",
      minLength: 1,
      maxLength: 512,
      pattern: "^/(?!/)",
    },
    validationRoute: {
      type: "string",
      minLength: 1,
      maxLength: 512,
      pattern: "^/(?!/)",
    },
    renderProjectionRoute: {
      type: "string",
      minLength: 1,
      maxLength: 512,
      pattern: "^/(?!/)",
    },
    searchRoute: {
      type: "string",
      minLength: 1,
      maxLength: 512,
      pattern: "^/(?!/)",
    },
    publicationHandoffRoute: {
      type: "string",
      minLength: 1,
      maxLength: 512,
      pattern: "^/(?!/)",
    },
    migrationPlanRoute: {
      type: "string",
      minLength: 1,
      maxLength: 512,
      pattern: "^/(?!/)",
    },
  },
};
const navigationWorkbenchQuickFilter = {
  type: "object",
  additionalProperties: false,
  required: ["id", "label", "field"],
  properties: {
    id: { type: "string", minLength: 1, maxLength: 128 },
    label: { type: "string", minLength: 1, maxLength: 128 },
    field: { type: "string", minLength: 1, maxLength: 128 },
    value: { type: "string", maxLength: 128 },
    values: {
      type: "array",
      uniqueItems: true,
      maxItems: 32,
      items: { type: "string", minLength: 1, maxLength: 128 },
    },
    order: { type: "integer" },
  },
};
const navigationWorkbenchRecoveryAction = {
  type: "object",
  additionalProperties: false,
  required: ["id", "label", "intent"],
  properties: {
    id: { type: "string", minLength: 1, maxLength: 128 },
    label: { type: "string", minLength: 1, maxLength: 128 },
    intent: { type: "string", minLength: 1, maxLength: 128 },
    route: { type: "string", minLength: 1, maxLength: 512, pattern: "^/(?!/)" },
    order: { type: "integer" },
  },
};
const navigationWorkbenchDetailSection = {
  type: "object",
  additionalProperties: false,
  required: ["id", "label", "fields"],
  properties: {
    id: { type: "string", minLength: 1, maxLength: 128 },
    label: { type: "string", minLength: 1, maxLength: 128 },
    fields: {
      type: "array",
      uniqueItems: true,
      maxItems: 64,
      items: { type: "string", minLength: 1, maxLength: 256 },
    },
    order: { type: "integer" },
  },
};
const backendWorkspaceOwnerSelector = {
  type: "object",
  additionalProperties: false,
  minProperties: 1,
  properties: {
    runtimeRoleCode: {
      type: "string",
      minLength: 1,
      maxLength: 64,
      pattern: "^[A-Z][A-Z0-9_]{0,63}$",
    },
    publicationRole: { enum: ["STAGED", "ONLINE", "OPERATIONAL"] },
  },
};
const navigationWorkbenchPresentation = {
  type: "object",
  additionalProperties: false,
  properties: {
    ownerSelector: backendWorkspaceOwnerSelector,
    schemaDiscovery: {
      type: "object",
      additionalProperties: false,
      required: ["path", "apiVersion"],
      properties: {
        path: { type: "string", minLength: 2, maxLength: 256,
          pattern: "^/[A-Za-z0-9_-]+(?:/[A-Za-z0-9_-]+)*$" },
        apiVersion: { type: "string", pattern: "^v[0-9]{1,3}$" },
      },
    },
    summary: { type: "string", minLength: 1, maxLength: 320 },
    defaultColumns: {
      type: "array",
      uniqueItems: true,
      maxItems: 32,
      items: { type: "string", minLength: 1, maxLength: 256 },
    },
    hiddenFields: {
      type: "array",
      uniqueItems: true,
      maxItems: 64,
      items: { type: "string", minLength: 1, maxLength: 256 },
    },
    editableFields: {
      type: "array",
      uniqueItems: true,
      maxItems: 64,
      items: { type: "string", minLength: 1, maxLength: 256 },
    },
    readonlyFields: {
      type: "array",
      uniqueItems: true,
      maxItems: 64,
      items: { type: "string", minLength: 1, maxLength: 256 },
    },
    forbiddenFields: {
      type: "array",
      uniqueItems: true,
      maxItems: 64,
      items: { type: "string", minLength: 1, maxLength: 256 },
    },
    detailSections: {
      type: "array",
      uniqueItems: true,
      maxItems: 24,
      items: navigationWorkbenchDetailSection,
    },
    quickFilters: {
      type: "array",
      uniqueItems: true,
      maxItems: 24,
      items: navigationWorkbenchQuickFilter,
    },
    fixedFilters: {
      type: "array",
      uniqueItems: true,
      maxItems: 24,
      items: navigationWorkbenchQuickFilter,
    },
    recoveryActions: {
      type: "array",
      uniqueItems: true,
      maxItems: 16,
      items: navigationWorkbenchRecoveryAction,
    },
  },
};
const navigationDetailPanelRelation = {
  type: "object",
  additionalProperties: false,
  required: ["sourceField", "targetField"],
  properties: {
    sourceField: { type: "string", minLength: 1, maxLength: 128 },
    targetField: { type: "string", minLength: 1, maxLength: 128 },
    cardinality: { enum: ["ONE", "MANY"] },
  },
};
const navigationDetailPanel = {
  type: "object",
  additionalProperties: false,
  required: ["id", "label", "target"],
  properties: {
    id: { type: "string", minLength: 1, maxLength: 128 },
    label: { type: "string", minLength: 1, maxLength: 256 },
    summary: { type: "string", minLength: 1, maxLength: 320 },
    order: { type: "integer" },
    target: navigationWorkbenchTarget,
    relation: navigationDetailPanelRelation,
  },
};
const navigationHelp = {
  type: "object",
  additionalProperties: false,
  required: ["summary"],
  properties: {
    summary: { type: "string", minLength: 1, maxLength: 320 },
    documentationRoute: {
      type: "string",
      pattern: "^/docs(?:$|/)",
      maxLength: 512,
    },
    documentationFragment: {
      type: "string",
      pattern: "^[A-Za-z0-9._:-]{1,128}$",
    },
  },
};
const navigationReadiness = {
  type: "object",
  additionalProperties: false,
  required: ["kind", "ownerModule"],
  properties: {
    kind: { type: "string", minLength: 1, maxLength: 64 },
    ownerModule: moduleName,
    sourceModule: moduleName,
    sourceSchema: {
      type: "string",
      minLength: 1,
      maxLength: 128,
      pattern: "^[A-Za-z][A-Za-z0-9._-]{0,127}$",
    },
    statusField: {
      type: "string",
      minLength: 1,
      maxLength: 128,
      pattern: "^[A-Za-z][A-Za-z0-9._-]{0,127}$",
    },
    freshnessField: {
      type: "string",
      minLength: 1,
      maxLength: 128,
      pattern: "^[A-Za-z][A-Za-z0-9._-]{0,127}$",
    },
    desiredFreshnessSeconds: { type: "integer", minimum: 1, maximum: 31536000 },
    repairRoute: {
      type: "string",
      minLength: 1,
      maxLength: 512,
      pattern: "^/(?!/)",
    },
    summary: { type: "string", minLength: 1, maxLength: 320 },
  },
};
const navigationLifecycleAction = {
  type: "object",
  additionalProperties: false,
  required: ["id", "label", "intent"],
  properties: {
    id: { type: "string", minLength: 1, maxLength: 128 },
    label: { type: "string", minLength: 1, maxLength: 128 },
    intent: { type: "string", minLength: 1, maxLength: 64 },
    permission: { type: "string", minLength: 1, maxLength: 128 },
    summary: { type: "string", minLength: 1, maxLength: 320 },
    targetStatuses: {
      type: "array",
      uniqueItems: true,
      maxItems: 32,
      items: { type: "string", minLength: 1, maxLength: 256 },
    },
    featureState: { enum: ["ACTIVE", "PREVIEW", "DISABLED", "HIDDEN"] },
    ownerModule: moduleName,
    handlerAction: { type: "string", minLength: 1, maxLength: 128 },
    operationRoute: {
      type: "string",
      minLength: 1,
      maxLength: 512,
      pattern: "^/(?!/)",
    },
    httpMethod: { enum: ["GET", "POST", "PUT", "PATCH", "DELETE"] },
    inputFields: {
      type: "array",
      maxItems: 16,
      items: {
        type: "object",
        additionalProperties: false,
        required: ["name", "label", "type"],
        properties: {
          name: { type: "string", minLength: 1, maxLength: 128 },
          label: { type: "string", minLength: 1, maxLength: 128 },
          type: { enum: ["TEXT", "MULTILINE", "SELECT", "JSON", "HIDDEN"] },
          required: { type: "boolean" },
          options: {
            type: "array",
            uniqueItems: true,
            maxItems: 32,
            items: { type: "string", minLength: 1, maxLength: 256 },
          },
          valueFromRecord: { type: "string", minLength: 1, maxLength: 128 },
          defaultValue: { type: "string", minLength: 1, maxLength: 4000 },
          maximumLength: { type: "integer", minimum: 1, maximum: 4000 },
        },
      },
    },
    order: { type: "integer" },
  },
};
const backendWorkspaceOption = {
  type: "object",
  additionalProperties: false,
  required: ["value", "label"],
  properties: {
    value: { type: "string", minLength: 1, maxLength: 128 },
    label: { type: "string", minLength: 1, maxLength: 128 },
  },
};
const backendWorkspaceField = {
  type: "object",
  additionalProperties: false,
  required: ["name", "label", "type"],
  properties: {
    name: { type: "string", pattern: "^[A-Za-z][A-Za-z0-9._-]{0,127}$" },
    label: { type: "string", minLength: 1, maxLength: 128 },
    type: {
      enum: [
        "TEXT",
        "EMAIL",
        "PASSWORD",
        "MULTILINE",
        "SELECT",
        "MULTISELECT",
        "CHECKBOX",
        "HIDDEN",
        "IDEMPOTENCY",
      ],
    },
    required: { type: "boolean" },
    maximumLength: { type: "integer", minimum: 1, maximum: 4000 },
    minimumLength: { type: "integer", minimum: 1, maximum: 4000 },
    defaultValue: {},
    bindToPath: { type: "boolean" },
    defaultFromParameter: {
      type: "string",
      pattern: "^[A-Za-z][A-Za-z0-9_-]{0,127}$",
      maxLength: 128,
    },
    options: {
      type: "array",
      uniqueItems: true,
      maxItems: 64,
      items: backendWorkspaceOption,
    },
  },
};
const backendWorkspaceEndpoint = {
  type: "object",
  additionalProperties: false,
  required: ["method", "path"],
  properties: {
    method: { enum: ["GET", "POST", "PUT", "PATCH", "DELETE"] },
    path: { type: "string", pattern: "^/(?!/)", maxLength: 512 },
    resultPath: { type: "string", minLength: 1, maxLength: 256 },
    bodyShape: { enum: ["FIELDS", "MODEL"] },
    idempotencyField: {
      type: "string",
      pattern: "^[A-Za-z][A-Za-z0-9_]{0,63}$",
      maxLength: 64,
    },
  },
  allOf: [
    {
      if: {
        required: ["bodyShape"],
        properties: { bodyShape: { const: "MODEL" } },
      },
      then: {
        required: ["idempotencyField"],
        properties: { method: { enum: ["POST", "PUT", "PATCH", "DELETE"] } },
      },
    },
  ],
};
const backendWorkspaceColumn = {
  type: "object",
  additionalProperties: false,
  required: ["field", "label"],
  properties: {
    field: { type: "string", minLength: 1, maxLength: 128 },
    label: { type: "string", minLength: 1, maxLength: 128 },
  },
};
const backendWorkspaceMapping = {
  type: "object",
  minProperties: 1,
  maxProperties: 8,
  additionalProperties: false,
  patternProperties: {
    "^[A-Za-z][A-Za-z0-9_]{0,63}$": {
      type: "string",
      pattern: "^[A-Za-z][A-Za-z0-9_]{0,63}$",
      maxLength: 64,
    },
  },
};
const backendWorkspaceRowNavigation = {
  type: "object",
  additionalProperties: false,
  required: ["label", "route", "parameters"],
  properties: {
    label: { type: "string", minLength: 1, maxLength: 128 },
    route: {
      type: "string",
      maxLength: 512,
      pattern: "^/[A-Za-z0-9_-]+(?:/[A-Za-z0-9_-]+)*$",
    },
    parameters: backendWorkspaceMapping,
  },
};
const backendWorkspaceReadSource = {
  type: "object",
  additionalProperties: false,
  required: [
    "endpoint",
    "parameter",
    "fields",
    "commandId",
    "unavailableMessage",
  ],
  properties: {
    endpoint: {
      type: "object",
      additionalProperties: false,
      required: ["method", "path"],
      properties: {
        method: { const: "GET" },
        path: {
          type: "string",
          maxLength: 512,
          pattern:
            "^/(?:[A-Za-z0-9_-]+/)*\\{[A-Za-z][A-Za-z0-9_]{0,63}\\}(?:/[A-Za-z0-9_-]+)*$",
        },
        resultPath: {
          type: "string",
          maxLength: 256,
          pattern: "^[A-Za-z][A-Za-z0-9_]*(?:\\.[A-Za-z][A-Za-z0-9_]*)*$",
        },
      },
    },
    parameter: {
      type: "string",
      maxLength: 64,
      pattern: "^[A-Za-z][A-Za-z0-9_]{0,63}$",
    },
    fields: backendWorkspaceMapping,
    commandId: {
      type: "string",
      maxLength: 128,
      pattern: "^[A-Za-z][A-Za-z0-9._-]{0,127}$",
    },
    unavailableMessage: { type: "string", minLength: 1, maxLength: 512 },
    unavailableMessagePath: {
      type: "string",
      maxLength: 256,
      pattern:
        "^(?!(?:.*\\.)?(?:constructor|prototype|__proto__)(?:\\.|$))[A-Za-z][A-Za-z0-9_]*(?:\\.[A-Za-z][A-Za-z0-9_]*)*$",
    },
  },
};
const backendWorkspaceSection = {
  type: "object",
  additionalProperties: false,
  required: ["id", "type", "title", "endpoint"],
  properties: {
    id: { type: "string", minLength: 1, maxLength: 128 },
    type: { enum: ["listing", "form"] },
    title: { type: "string", minLength: 1, maxLength: 160 },
    submitLabel: { type: "string", minLength: 1, maxLength: 128 },
    successMessage: { type: "string", minLength: 1, maxLength: 512 },
    public: { type: "boolean" },
    endpoint: backendWorkspaceEndpoint,
    rowNavigation: backendWorkspaceRowNavigation,
    resultNavigation: backendWorkspaceRowNavigation,
    resultSummary: { type: "array", minItems: 1, maxItems: 8, uniqueItems: true, items: {
      type: "object", additionalProperties: false, required: ["field", "label"], properties: {
        field: { type: "string", pattern: "^[A-Za-z][A-Za-z0-9_]{0,63}$", maxLength: 64 },
        label: { type: "string", minLength: 1, maxLength: 128 }
      }
    } },
    readSource: backendWorkspaceReadSource,
    columns: {
      type: "array",
      uniqueItems: true,
      maxItems: 32,
      items: backendWorkspaceColumn,
    },
    filters: {
      type: "array",
      uniqueItems: true,
      maxItems: 24,
      items: backendWorkspaceField,
    },
    fields: {
      type: "array",
      uniqueItems: true,
      maxItems: 32,
      items: backendWorkspaceField,
    },
  },
  allOf: [
    { if: { anyOf: [{ required: ["resultNavigation"] }, { required: ["resultSummary"] }] }, then: { properties: { type: { const: "form" } } } },
    {
      if: { required: ["rowNavigation"] },
      then: { properties: { type: { const: "listing" } } },
    },
    {
      if: { required: ["readSource"] },
      then: {
        required: ["fields"],
        properties: {
          type: { const: "form" },
          public: { const: false },
          endpoint: {
            properties: {
              method: { const: "POST" },
              bodyShape: { const: "FIELDS" },
            },
          },
        },
      },
    },
  ],
};
const enterpriseSetupTaskLabels = [
  "title",
  "inspectLabel",
  "resumeLabel",
  "workingLabel",
  "reviewTitle",
  "confirmLabel",
  "cancelLabel",
  "enterpriseLabel",
  "tenantLabel",
  "administratorLabel",
  "statusLabel",
  "revisionLabel",
  "heldMessage",
  "completeMessage",
  "unavailableMessage",
  "uncertainMessage",
];
const enterpriseSetupReasons = [
  "ORIGINAL_INTENT_UNAVAILABLE",
  "NOMINATION_POLICY_CHANGED",
  "TENANT_NAMESPACE_UNSAFE",
  "ASSIGNMENT_READ_UNAVAILABLE",
  "NOMINATION_CHANGED",
  "OTHER_OPERATION_PENDING",
  "OPERATION_EVIDENCE_INVALID",
  "ORIGINAL_OPERATOR_REQUIRED",
  "STEP_OUTCOME_UNCONFIRMED",
  "COMPLETION_UNCONFIRMED",
];
// Older registrations can omit the progress labels consumed by Axis.
const enterpriseSetupProgressLabels = [
  "SETUP_PROGRESS",
  "CHECK_ACTIVATION",
  "CHECK_NOMINATION",
  "KEEP_ACTIVATION",
  "ACTIVATE_ENTERPRISE",
  "KEEP_NOMINATION",
  "CONTINUE_NOMINATION",
  "FINISH_ONLY",
  "NOMINATION_RECORDED",
];
const enterpriseSetupActionPath = {
  type: "string",
  minLength: 1,
  maxLength: 512,
  pattern:
    "^(?!.*(?:/\\.\\.?)(?:/|$))/(?:[A-Za-z0-9_.-]+/)*\\{enterpriseCode\\}(?:/[A-Za-z0-9_.-]+)*$",
};
const enterpriseSetupContinuation = {
  type: "object",
  additionalProperties: false,
  required: ["version", "type", "available", "presentation"],
  oneOf: [
    {
      required: ["actions"],
      properties: {
        available: { enum: [true] },
        actions: { required: ["inspect", "resume"] },
      },
    },
    {
      properties: {
        available: { enum: [false] },
        actions: {
          properties: {
            resume: { properties: { qualified: { enum: [false] } } },
          },
        },
      },
    },
  ],
  properties: {
    version: { enum: [1] },
    type: { enum: ["enterpriseSetupContinuation"] },
    available: { type: "boolean" },
    actions: {
      type: "object",
      additionalProperties: false,
      properties: {
        inspect: {
          type: "object",
          additionalProperties: false,
          required: ["method", "path"],
          properties: {
            method: { enum: ["GET"] },
            path: enterpriseSetupActionPath,
          },
        },
        resume: {
          type: "object",
          additionalProperties: false,
          required: ["method", "path", "qualified", "bodyFields"],
          properties: {
            method: { enum: ["POST"] },
            path: enterpriseSetupActionPath,
            qualified: { type: "boolean" },
            bodyFields: {
              type: "array",
              minItems: 1,
              maxItems: 1,
              items: { enum: ["expectedRevision"] },
            },
          },
        },
      },
    },
    presentation: {
      type: "object",
      additionalProperties: false,
      required: enterpriseSetupTaskLabels.concat("reasons"),
      properties: {
        ...Object.fromEntries(
          enterpriseSetupTaskLabels.map((key) => [
            key,
            {
              type: "string",
              minLength: 1,
              maxLength: key === "title" ? 160 : 512,
            },
          ]),
        ),
        reasons: {
          type: "object",
          additionalProperties: false,
          required: enterpriseSetupReasons,
          properties: Object.fromEntries(
            [...enterpriseSetupReasons, ...enterpriseSetupProgressLabels].map((key) => [
              key,
              { type: "string", minLength: 1, maxLength: 512 },
            ]),
          ),
        },
      },
    },
  },
};
const backendOperationsWorkspace = {
  type: "object",
  additionalProperties: false,
  required: ["contractVersion", "title", "renderer", "tabs"],
  properties: {
    contractVersion: { type: "integer", minimum: 0 },
    title: { type: "string", minLength: 1, maxLength: 160 },
    description: { type: "string", minLength: 1, maxLength: 512 },
    renderer: { enum: ["axis.workspace.backend-operations"] },
    ownerSelector: backendWorkspaceOwnerSelector,
    setupContinuation: enterpriseSetupContinuation,
    defaultTab: { type: "string", minLength: 1, maxLength: 128 },
    tabs: {
      type: "array",
      uniqueItems: true,
      minItems: 1,
      maxItems: 12,
      items: {
        type: "object",
        additionalProperties: false,
        required: ["id", "label", "sections"],
        properties: {
          id: { type: "string", minLength: 1, maxLength: 128 },
          label: { type: "string", minLength: 1, maxLength: 128 },
          icon: { type: "string", minLength: 1, maxLength: 64 },
          sections: {
            type: "array",
            uniqueItems: true,
            minItems: 1,
            maxItems: 12,
            items: backendWorkspaceSection,
          },
        },
      },
    },
  },
};
const backendWorkspace = {
  oneOf: [
    backendOperationsWorkspace,
    {
      type: "object",
      additionalProperties: false,
      required: [
        "contractVersion",
        "renderer",
        "workspaceCode",
        "viewCode",
        "title",
      ],
      properties: {
        contractVersion: { enum: [1] },
        renderer: { enum: ["axis.workspace.native"] },
        workspaceCode: {
          type: "string",
          maxLength: 128,
          pattern: "^[a-zA-Z][a-zA-Z0-9]*([._-][a-zA-Z0-9]+)*$",
        },
        viewCode: {
          type: "string",
          maxLength: 128,
          pattern: "^[a-zA-Z][a-zA-Z0-9]*([._-][a-zA-Z0-9]+)*$",
        },
        title: { type: "string", minLength: 1, maxLength: 160 },
        description: { type: "string", minLength: 1, maxLength: 512 },
        ownerSelector: backendWorkspaceOwnerSelector,
      },
    },
  ],
};
const publicFeatureAvailability = {
  type: "object", additionalProperties: false,
  required: ["contractVersion", "features"],
  properties: {
    contractVersion: { const: 1 },
    features: { type: "object", maxProperties: 32,
      propertyNames: { pattern: "^[A-Za-z][A-Za-z0-9]{0,63}$" },
      additionalProperties: { type: "boolean" } },
  },
};
const backofficeMetadata = {
  type: "object",
  additionalProperties: false,
  properties: {
    enabled: { type: "boolean" },
    capabilityId: { type: "string" },
    displayName: { type: "string" },
    category: { type: "string" },
    icon: { type: "string" },
    contractVersion: { type: "integer", minimum: 1 },
    minimumClientContractVersion: { type: "integer", minimum: 1 },
    roles: { type: "array", uniqueItems: true, items: moduleRole },
    discovery: discovery,
    publicFeatureAvailability: publicFeatureAvailability,
    uiComposition: uiComposition,
    documentation: { type: "array", maxItems: 32, items: documentationSource },
    requiredPermissions: {
      type: "array",
      uniqueItems: true,
      items: { type: "string" },
    },
    navigation: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["id", "label"],
        properties: {
          id: { type: "string" },
          label: { type: "string" },
          route: { type: "string" },
          icon: { type: "string", maxLength: 64 },
          order: { type: "integer" },
          labelKey: { type: "string", maxLength: 256 },
          parentId: { type: "string", maxLength: 128 },
          parentModuleName: moduleName,
          group: navigationGroup,
          perspectives: {
            type: "array",
            uniqueItems: true,
            maxItems: 16,
            items: { type: "string", maxLength: 128 },
          },
          contexts: {
            type: "array",
            uniqueItems: true,
            maxItems: 8,
            items: {
              enum: ["environment", "tenant", "enterprise", "site", "catalog"],
            },
          },
          featureState: { enum: ["ACTIVE", "PREVIEW", "DISABLED", "HIDDEN"] },
          badgeProvider: navigationBadgeProvider,
          workbenchTarget: navigationWorkbenchTarget,
          backendWorkspace: backendWorkspace,
          workbenchPresentation: navigationWorkbenchPresentation,
          detailPanels: {
            type: "array",
            uniqueItems: true,
            maxItems: 16,
            items: navigationDetailPanel,
          },
          help: navigationHelp,
          readiness: navigationReadiness,
          lifecycleActions: {
            type: "array",
            uniqueItems: true,
            maxItems: 24,
            items: navigationLifecycleAction,
          },
          requiredPermissions: {
            type: "array",
            uniqueItems: true,
            items: { type: "string" },
          },
        },
      },
    },
  },
};
const authorityClaim = {
  type: "object",
  additionalProperties: false,
  required: ["kind", "moduleName", "claimName", "authorityContext"],
  properties: {
    kind: { enum: ["schema", "service"] },
    moduleName: moduleName,
    claimName: { type: "string", minLength: 1, maxLength: 256 },
    authorityContext: { type: "string", minLength: 1, maxLength: 256 },
  },
};
const activationDataPackage = {
  type: "object",
  additionalProperties: false,
  required: [
    "code",
    "classification",
    "owner",
    "required",
    "trigger",
    "operation",
    "dataType",
  ],
  properties: {
    code: { type: "string", minLength: 1, maxLength: 256 },
    classification: { type: "string", minLength: 1, maxLength: 64 },
    owner: moduleName,
    required: { type: "boolean" },
    trigger: { enum: ["ACTIVATION", "USER"] },
    targetModule: moduleName,
    targetServer: { type: "string", maxLength: 128 },
    targetDatabase: { type: "string", maxLength: 128 },
    operation: { type: "string", minLength: 1, maxLength: 64 },
    dataType: { enum: ["init", "core", "sample"] },
  },
};
const registration = {
  type: "object",
  additionalProperties: false,
  required: [
    "moduleName",
    "displayName",
    "canonicalIdentity",
    "instanceId",
    "clientCallable",
  ],
  properties: {
    moduleName: moduleName,
    displayName: { type: "string", minLength: 1, maxLength: 160 },
    parentModule: moduleName,
    canonicalIdentity: { type: "string", minLength: 1, maxLength: 2048 },
    instanceId: { type: "string", minLength: 1 },
    version: { type: "string" },
    moduleIndex: { type: "string" },
    moduleKind: { type: "string" },
    capabilities: {
      type: "array",
      uniqueItems: true,
      items: { type: "string" },
    },
    clientCallable: { type: "boolean" },
    endpoint: { type: "string" },
    httpsEndpoint: { type: "string", maxLength: 2048, pattern: "^https://" },
    healthPath: { type: "string", maxLength: 512, pattern: "^/(?!/)" },
    leaseTtlMs: { type: "integer", minimum: 1000 },
    runtime: {
      type: "object",
      additionalProperties: false,
      properties: {
        router: { type: "boolean" },
        publish: { type: "boolean" },
        web: { type: "boolean" },
      },
    },
    functionalModule: {
      type: "object",
      additionalProperties: false,
      required: ["identity", "displayName", "type", "protected"],
      properties: {
        identity: moduleName,
        displayName: { type: "string", minLength: 1, maxLength: 160 },
        type: { enum: ["STANDARD", "EXTENSION"] },
        protected: { type: "boolean" },
      },
    },
    backoffice: backofficeMetadata,
    peerObservations: {
      type: "array", maxItems: 512,
      items: {
        type: "object", additionalProperties: false,
        required: ["instanceId", "moduleName", "outcome", "checkedAt"],
        properties: {
          instanceId: { type: "string", minLength: 1, maxLength: 160 },
          moduleName: { type: "string", minLength: 1, maxLength: 160 },
          outcome: { enum: ["RESPONDED", "DENIED", "FAILED"] },
          checkedAt: { type: "integer", minimum: 1 },
        },
      },
    },
    configurationObservation: {
      type: "object", additionalProperties: false, required: ["state", "checkedAt"],
      properties: {
        state: { enum: ["CURRENT", "NOT_CONFIGURED", "STALE", "RESTART_REQUIRED", "UNAVAILABLE"] },
        checkedAt: { type: "integer", minimum: 1 },
        expected: { type: "string", pattern: "^[a-f0-9]{64}$" },
        applied: { type: "string", pattern: "^[a-f0-9]{64}$" },
      },
    },
    localReset: {
      type: "object",
      additionalProperties: false,
      required: ["policyDigest"],
      properties: { policyDigest: { type: "string", pattern: "^[a-f0-9]{64}$" } },
    },
    authorityClaims: {
      type: "array",
      maxItems: 512,
      items: authorityClaim,
    },
    activationDataPackages: {
      type: "array",
      maxItems: 128,
      items: activationDataPackage,
    },
  },
};
const functionalModuleRegistration = {
  type: "object",
  additionalProperties: false,
  required: [
    "project",
    "functionalModule",
    "displayName",
    "registrationState",
    "enabled",
    "required",
    "runtimeState",
    "technicalModules",
    "catalogueRevision",
  ],
  properties: {
    allowedActions: { type: "array", uniqueItems: true, items: { enum: ["register", "activate", "rollback", "deactivate", "deregister", "installSampleData"] } },
    project: moduleName,
    functionalModule: moduleName,
    displayName: { type: "string", minLength: 1, maxLength: 160 },
    registeredVersion: { type: "string" },
    moduleIndex: { type: "string" },
    registrationState: { enum: ["AVAILABLE", "REGISTERED", "DEREGISTERED"] },
    enabled: { type: "boolean" },
    required: { type: "boolean" },
    runtimeState: { enum: ["ACTIVE", "OFFLINE", "DEGRADED", "INCOMPATIBLE"] },
    technicalModules: { type: "array", uniqueItems: true, items: moduleName },
    activationDataPackages: {
      type: "array",
      maxItems: 512,
      items: activationDataPackage,
    },
    observedServers: {
      type: "array",
      uniqueItems: true,
      items: { type: "string" },
    },
    runtimeObservations: {
      type: "array",
      maxItems: 128,
      items: {
        type: "object",
        additionalProperties: false,
        required: ["observedServer"],
        properties: {
          observedServer: { type: "string", minLength: 1, maxLength: 256 },
          environment: { type: "string", minLength: 1, maxLength: 120 },
          server: { type: "string", minLength: 1, maxLength: 120 },
          node: { type: "string", minLength: 1, maxLength: 120 },
          lastObservedAt: { type: "string", format: "date-time" },
          reasonCode: { type: "string", minLength: 1, maxLength: 128 },
          recoveryAction: { type: "string", minLength: 1, maxLength: 512 },
        },
      },
    },
    catalogueRevision: { type: "integer", minimum: 1 },
    registeredAt: { type: "string", format: "date-time" },
    lastObservedAt: { type: "string", format: "date-time" },
  },
};
const functionalModuleLifecycleDecision = {
  type: "object",
  additionalProperties: false,
  required: ["project", "expectedRevision", "reason"],
  properties: {
    project: moduleName,
    expectedRevision: { type: "integer", minimum: 1 },
    reason: { type: "string", minLength: 1, maxLength: 512 },
    dryRun: { type: "boolean" },
    includeActivationData: { type: "boolean" },
  },
};
const functionalModuleSelectionApply = {
  type: "object",
  additionalProperties: false,
  required: ["project", "modules", "reason"],
  properties: {
    project: moduleName,
    reason: { type: "string", minLength: 1, maxLength: 512 },
    modules: {
      type: "array",
      minItems: 1,
      maxItems: 128,
      items: {
        type: "object",
        additionalProperties: false,
        required: ["functionalModule", "expectedRevision", "selected"],
        properties: {
          functionalModule: moduleName,
          expectedRevision: { type: "integer", minimum: 1 },
          selected: { type: "boolean" },
        },
      },
    },
  },
};
const moduleLease = {
  type: "object",
  required: ["moduleName", "instanceId", "state", "lastSeenAt"],
  properties: {
    moduleName: moduleName,
    displayName: { type: "string", maxLength: 160 },
    parentModule: moduleName,
    canonicalIdentity: { type: "string", maxLength: 2048 },
    instanceId: { type: "string" },
    environment: { type: "string" },
    server: { type: "string" },
    node: { type: "string", nullable: true },
    version: { type: "string" },
    moduleKind: { type: "string" },
    capabilities: { type: "array", items: { type: "string" } },
    clientCallable: { type: "boolean" },
    endpoint: { type: "string" },
    healthPath: { type: "string" },
    state: { enum: ["UP"] },
    lastSeenAt: { type: "string", format: "date-time" },
    availability: instanceAvailability,
    backoffice: backofficeMetadata,
  },
};
const startupRepairMetadata = {
  type: "object",
  additionalProperties: false,
  required: [
    "available",
    "operation",
    "actionCode",
    "eligibility",
    "label",
    "idempotent",
    "requiresConfirmation",
  ],
  properties: {
    available: { type: "boolean" },
    operation: { type: "string", minLength: 1, maxLength: 160 },
    actionCode: { type: "string", minLength: 1, maxLength: 160 },
    eligibility: { enum: ["AUTOMATIC", "MANUAL", "NOT_AVAILABLE"] },
    label: { type: "string", minLength: 1, maxLength: 160 },
    idempotent: { type: "boolean" },
    requiresConfirmation: { type: "boolean" },
    unavailableReason: { type: "string", minLength: 1, maxLength: 512 },
  },
};
const startupFindingAcknowledgement = {
  type: "object",
  additionalProperties: false,
  required: ["acknowledged", "acknowledgedAt", "acknowledgedBy"],
  properties: {
    acknowledged: { type: "boolean" },
    evidenceCode: { type: "string", maxLength: 128 },
    expiresAt: { type: "string", format: "date-time" },
    acknowledgedAt: { type: "string", format: "date-time" },
    acknowledgedBy: { type: "string", minLength: 1, maxLength: 160 },
    reasonCode: { type: "string", minLength: 1, maxLength: 160 },
  },
};
const startupFindingAcknowledgementRequest = {
  type: "object",
  additionalProperties: false,
  required: ["reason"],
  properties: {
    propertyPath: { type: "string", minLength: 1, maxLength: 256 },
    reason: { type: "string", minLength: 8, maxLength: 1000 },
    reasonCode: { type: "string", minLength: 1, maxLength: 160 },
  },
};
const startupValidationFinding = {
  type: "object",
  additionalProperties: false,
  required: [
    "code",
    "severity",
    "owner",
    "ownerType",
    "message",
    "action",
    "dismissible",
    "auditRequired",
    "repair",
  ],
  properties: {
    code: { type: "string", minLength: 1, maxLength: 128 },
    severity: { enum: ["ERROR", "WARNING", "INFO"] },
    owner: { type: "string", minLength: 1, maxLength: 128 },
    ownerType: { type: "string", minLength: 1, maxLength: 128 },
    propertyPath: { type: "string", minLength: 1, maxLength: 256 },
    message: { type: "string", minLength: 1, maxLength: 512 },
    action: { type: "string", minLength: 1, maxLength: 1024 },
    dismissible: { type: "boolean" },
    auditRequired: { type: "boolean" },
    repair: startupRepairMetadata,
    acknowledgement: startupFindingAcknowledgement,
  },
};
const startupBootstrapCheck = {
  type: "object",
  additionalProperties: false,
  required: [
    "code",
    "state",
    "owner",
    "ownerType",
    "message",
    "action",
    "auditRequired",
  ],
  properties: {
    code: { type: "string", minLength: 1, maxLength: 128 },
    state: { enum: ["READY", "MISSING", "NEEDS_ATTENTION"] },
    owner: { type: "string", minLength: 1, maxLength: 128 },
    ownerType: { type: "string", minLength: 1, maxLength: 128 },
    propertyPath: { type: "string", minLength: 1, maxLength: 256 },
    message: { type: "string", minLength: 1, maxLength: 512 },
    action: { type: "string", minLength: 1, maxLength: 1024 },
    auditRequired: { type: "boolean" },
  },
};
const startupBootstrapChecks = {
  type: "object",
  additionalProperties: false,
  required: ["total", "ready", "missing", "needsAttention", "checks"],
  properties: {
    total: { type: "integer", minimum: 0 },
    ready: { type: "integer", minimum: 0 },
    missing: { type: "integer", minimum: 0 },
    needsAttention: { type: "integer", minimum: 0 },
    checks: { type: "array", maxItems: 128, items: startupBootstrapCheck },
  },
};
const startupValidationReport = {
  type: "object",
  additionalProperties: false,
  required: [
    "state",
    "checkedAt",
    "source",
    "summary",
    "bootstrapChecks",
    "findings",
  ],
  properties: {
    state: { enum: ["READY", "NEEDS_ATTENTION", "NOT_READY"] },
    checkedAt: { type: "string", format: "date-time" },
    source: { type: "string", minLength: 1, maxLength: 128 },
    summary: {
      type: "object",
      additionalProperties: false,
      required: [
        "total",
        "errors",
        "warnings",
        "info",
        "dismissible",
        "acknowledged",
      ],
      properties: {
        total: { type: "integer", minimum: 0 },
        errors: { type: "integer", minimum: 0 },
        warnings: { type: "integer", minimum: 0 },
        info: { type: "integer", minimum: 0 },
        dismissible: { type: "integer", minimum: 0 },
        acknowledged: { type: "integer", minimum: 0 },
      },
    },
    bootstrapChecks: startupBootstrapChecks,
    findings: { type: "array", maxItems: 128, items: startupValidationFinding },
  },
};
const operationalReadinessBlocker = {
  type: "object",
  additionalProperties: true,
  required: [
    "blockerCode",
    "code",
    "severity",
    "ownerType",
    "source",
    "action",
    "message",
    "disabledReason",
    "repair",
    "suggestedAction",
  ],
  properties: {
    blockerCode: { type: "string", minLength: 1, maxLength: 160 },
    code: { type: "string", minLength: 1, maxLength: 160 },
    severity: { type: "string", minLength: 1, maxLength: 64 },
    ownerType: { type: "string", minLength: 1, maxLength: 128 },
    source: { type: "string", minLength: 1, maxLength: 160 },
    action: { type: "string", minLength: 1, maxLength: 512 },
    message: { type: "string", minLength: 1, maxLength: 1024 },
    disabledReason: { type: "string", minLength: 1, maxLength: 1024 },
    repair: { type: "object" },
    suggestedAction: { type: "string", minLength: 1, maxLength: 1024 },
    businessImpact: { type: "string", minLength: 1, maxLength: 1024 },
    recoveryHint: { type: "string", minLength: 1, maxLength: 1024 },
  },
};
const operationalReadinessSection = {
  type: "object",
  additionalProperties: false,
  required: [
    "key",
    "title",
    "businessStatus",
    "ownerModule",
    "source",
    "route",
    "summary",
    "blockers",
    "nextAction",
  ],
  properties: {
    key: { type: "string", minLength: 1, maxLength: 128 },
    title: { type: "string", minLength: 1, maxLength: 160 },
    businessStatus: { type: "string", minLength: 1, maxLength: 64 },
    ownerModule: { type: "string", minLength: 1, maxLength: 128 },
    source: { type: "string", minLength: 1, maxLength: 160 },
    route: { type: "string", minLength: 1, maxLength: 256 },
    summary: { type: "object" },
    blockers: {
      type: "array",
      maxItems: 256,
      items: operationalReadinessBlocker,
    },
    nextAction: { type: "string", minLength: 1, maxLength: 1024 },
  },
};
const operationalReadinessReport = {
  type: "object",
  additionalProperties: false,
  required: [
    "contractVersion",
    "state",
    "checkedAt",
    "source",
    "summary",
    "sections",
  ],
  properties: {
    contractVersion: { enum: [1] },
    state: { enum: ["READY", "NEEDS_ATTENTION", "NOT_READY"] },
    checkedAt: { type: "string", format: "date-time" },
    source: { type: "string", minLength: 1, maxLength: 160 },
    summary: { type: "object" },
    sections: {
      type: "array",
      minItems: 1,
      maxItems: 32,
      items: operationalReadinessSection,
    },
  },
};
const readinessRepairRequest = {
  type: "object",
  additionalProperties: true,
  required: ["idempotencyKey", "operation", "action", "ownerModule"],
  properties: {
    idempotencyKey: { type: "string", minLength: 8, maxLength: 256 },
    dryRun: { type: "boolean" },
    operation: { type: "string", minLength: 1, maxLength: 256 },
    action: { type: "string", minLength: 1, maxLength: 256 },
    ownerModule: { type: "string", minLength: 1, maxLength: 128 },
    ownerType: { type: "string", maxLength: 128 },
    source: { type: "string", maxLength: 160 },
    blockerCode: { type: "string", maxLength: 160 },
    route: { type: "string", maxLength: 256 },
    eligibility: { enum: ["AUTOMATIC", "MANUAL", "NOT_AVAILABLE"] },
    available: { type: "boolean" },
    label: { type: "string", maxLength: 256 },
    reason: { type: "string", maxLength: 1000 },
    repairContractVersion: { type: "integer", minimum: 1 },
    correlationId: { type: "string", maxLength: 256 },
    timeoutMs: { type: "integer", minimum: 1000, maximum: 120000 },
    targetIdentifiers: { type: "object" },
    preview: { type: "object" },
    prerequisites: { type: "array", maxItems: 64, items: { type: "object" } },
    batch: { type: "boolean" },
    highImpact: { type: "boolean" },
    operatorNote: { type: "string", maxLength: 1000 },
    environmentPolicy: { type: "string", maxLength: 128 },
    context: { type: "object" },
  },
};
const readinessRepairResult = {
  type: "object",
  additionalProperties: false,
  required: [
    "contractVersion",
    "idempotencyKey",
    "dryRun",
    "state",
    "operation",
    "action",
    "ownerModule",
    "changedCount",
    "skippedCount",
    "blockersRemaining",
    "retryable",
    "nextAction",
    "message",
    "checkedAt",
  ],
  properties: {
    contractVersion: { enum: [1] },
    repairContractVersion: { type: "integer", minimum: 1 },
    idempotencyKey: { type: "string", minLength: 1, maxLength: 256 },
    correlationId: { type: "string", maxLength: 256 },
    dryRun: { type: "boolean" },
    state: { type: "string", minLength: 1, maxLength: 64 },
    operation: { type: "string", minLength: 1, maxLength: 256 },
    action: { type: "string", minLength: 1, maxLength: 256 },
    ownerModule: { type: "string", minLength: 1, maxLength: 128 },
    ownerType: { type: "string", maxLength: 128 },
    source: { type: "string", maxLength: 160 },
    blockerCode: { type: "string", maxLength: 160 },
    provider: { type: "object" },
    targetIdentifiers: { type: "object" },
    prerequisites: { type: "array", maxItems: 64, items: { type: "object" } },
    preview: { type: "object" },
    transaction: { type: "object" },
    policy: { type: "object" },
    retryPolicy: { type: "object" },
    safety: { type: "object" },
    plan: { type: "object" },
    lock: { type: "object" },
    receipt: { type: "object" },
    events: { type: "object" },
    changedCount: { type: "integer", minimum: 0 },
    skippedCount: { type: "integer", minimum: 0 },
    blockersRemaining: { type: "integer", minimum: 0 },
    retryable: { type: "boolean" },
    nextAction: { type: "string", minLength: 1, maxLength: 1024 },
    evidenceReference: { type: "string", maxLength: 512 },
    message: { type: "string", minLength: 1, maxLength: 1024 },
    checkedAt: { type: "string", format: "date-time" },
    idempotentReplay: { type: "boolean" },
  },
};

module.exports = {
  registrationResult: {
    type: "object",
    required: ["code", "data"],
    properties: {
      code: { type: "string" },
      data: {
        type: "object",
        required: ["instanceId", "registeredModules", "operationalState"],
        properties: {
          instanceId: { type: "string" },
          registeredModules: { type: "integer", minimum: 1 },
          reconciledFunctionalModules: { type: "integer", minimum: 0 },
          operationalState: {
            type: "object",
            required: ["instanceId", "projectCode", "expiresAt", "modules"],
            properties: {
              instanceId: { type: "string" },
              projectCode: { type: "string" },
              expiresAt: { type: "integer", minimum: 1 },
              modules: {
                type: "array",
                maxItems: 512,
                items: {
                  type: "object",
                  required: ["moduleName", "enabled", "catalogueRevision"],
                  properties: {
                    moduleName,
                    enabled: { type: "boolean" },
                    catalogueRevision: { type: "integer", minimum: 0 },
                  },
                },
              },
            },
          },
        },
      },
    },
  },
  axisPolicy: axisPolicy,
  axisPolicyUpdate: axisPolicyUpdate,
  moduleName: moduleName,
  moduleRole: moduleRole,
  uiComposition: uiComposition,
  discovery: discovery,
  documentationSource: documentationSource,
  documentationSelection: documentationSelection,
  capabilityOperation: capabilityOperation,
  capabilitySnapshot: capabilitySnapshot,
  uiCompositionSelection: uiCompositionSelection,
  moduleAvailability: moduleAvailability,
  instanceAvailability: instanceAvailability,
  startupValidationFinding: startupValidationFinding,
  startupRepairMetadata: startupRepairMetadata,
  startupFindingAcknowledgement: startupFindingAcknowledgement,
  startupFindingAcknowledgementRequest: startupFindingAcknowledgementRequest,
  startupBootstrapCheck: startupBootstrapCheck,
  startupBootstrapChecks: startupBootstrapChecks,
  startupValidationReport: startupValidationReport,
  operationalReadinessBlocker: operationalReadinessBlocker,
  operationalReadinessSection: operationalReadinessSection,
  operationalReadinessReport: operationalReadinessReport,
  readinessRepairRequest: readinessRepairRequest,
  readinessRepairResult: readinessRepairResult,
  adminListData: {
    type: "object",
    required: ["total", "offset", "limit", "items"],
    properties: {
      total: { type: "integer", minimum: 0 },
      offset: { type: "integer", minimum: 0 },
      limit: { type: "integer", minimum: 1, maximum: 100 },
      items: {
        type: "array",
        items: {
          type: "object",
          required: [
            "moduleName",
            "capabilities",
            "availability",
            "compatibility",
            "activeInstances",
          ],
          properties: {
            moduleName: moduleName,
            displayName: { type: "string", maxLength: 160 },
            parentModule: moduleName,
            canonicalIdentity: { type: "string", maxLength: 2048 },
            version: { type: "string" },
            moduleKind: { type: "string" },
            capabilities: { type: "array", items: { type: "string" } },
            environments: { type: "array", items: { type: "string" } },
            servers: { type: "array", items: { type: "string" } },
            availability: moduleAvailability,
            compatibility: { type: "object" },
            activeInstances: { type: "integer", minimum: 0 },
          },
        },
      },
    },
  },
  adminDetailData: {
    type: "object",
    required: ["moduleName", "instances"],
    properties: {
      moduleName: moduleName,
      displayName: { type: "string", maxLength: 160 },
      availability: moduleAvailability,
      instances: { type: "array", items: moduleLease },
    },
  },
  refreshData: {
    type: "object",
    required: ["moduleName", "refreshedInstances", "discoveryRequested"],
    properties: {
      moduleName: moduleName,
      refreshedInstances: { type: "integer", minimum: 0 },
      discoveryRequested: { type: "boolean" },
    },
  },
  runtimeRegistrySnapshotData: {
    type: "object",
    required: ["generatedAt", "ownerCount", "owners"],
    properties: {
      generatedAt: { type: "string", format: "date-time" },
      ownerCount: { type: "integer", minimum: 0 },
      owners: {
        type: "array",
        items: {
          type: "object",
          required: ["moduleName", "instanceId", "endpoint", "state"],
          properties: {
            moduleName: moduleName,
            connectionName: { type: "string" },
            instanceId: { type: "string" },
            environment: { type: "string" },
            server: { type: "string" },
            node: { type: "string" },
            runtimeRole: { type: "object" },
            endpoint: { type: "string" },
            httpsEndpoint: { type: "string", maxLength: 2048, pattern: "^https://" },
            state: { type: "string" },
            lastSeenAt: { type: "string", format: "date-time" },
            expiresAt: { type: "integer" },
            clientCallable: { type: "boolean" },
            authorityClaims: { type: "array", items: { type: "object" } },
          },
        },
      },
    },
  },
  contractDecision: contractDecision,
  navigationGroup: navigationGroup,
  navigationBadgeProvider: navigationBadgeProvider,
  navigationWorkbenchTarget: navigationWorkbenchTarget,
  navigationDetailPanel: navigationDetailPanel,
  navigationHelp: navigationHelp,
  navigationReadiness: navigationReadiness,
  backendWorkspace: backendWorkspace,
  enterpriseSetupContinuation: enterpriseSetupContinuation,
  contractHistorySnapshot: contractHistorySnapshot,
  contractActivation: contractActivation,
  contractCurrentData: {
    type: "object",
    required: ["snapshot"],
    properties: {
      snapshot: Object.assign({}, contractHistorySnapshot, { nullable: true }),
    },
  },
  contractHistoryData: {
    type: "object",
    required: ["moduleName", "snapshots"],
    properties: {
      moduleName: moduleName,
      snapshots: { type: "array", items: contractHistorySnapshot },
    },
  },
  contractComparisonData: {
    type: "object",
    required: [
      "moduleName",
      "activeHash",
      "candidateHash",
      "changeClassification",
      "addedOperations",
      "removedOperations",
    ],
    properties: {
      moduleName: moduleName,
      activeHash: { type: "string", nullable: true, pattern: "^[a-f0-9]{64}$" },
      candidateHash: { type: "string", pattern: "^[a-f0-9]{64}$" },
      changeClassification: {
        enum: [
          "INITIAL",
          "UNCHANGED",
          "NON_BREAKING",
          "POTENTIALLY_BREAKING",
          "BREAKING",
        ],
      },
      addedOperations: { type: "array", items: { type: "string" } },
      removedOperations: { type: "array", items: { type: "string" } },
    },
  },
  contractDecisionData: {
    type: "object",
    required: ["snapshot"],
    properties: {
      snapshot: contractHistorySnapshot,
      activation: contractActivation,
    },
  },
  backofficeMetadata: backofficeMetadata,
  activationDataPackage: activationDataPackage,
  registration: registration,
  functionalModuleRegistration: functionalModuleRegistration,
  functionalModuleLifecycleDecision: functionalModuleLifecycleDecision,
  functionalModuleSelectionApply: functionalModuleSelectionApply,
  functionalModuleSelectionApplyResult: {
    type: "object",
    required: ["project", "applied", "items"],
    properties: {
      project: moduleName,
      applied: { type: "integer", minimum: 0 },
      items: {
        type: "array",
        items: {
          type: "object",
          required: [
            "functionalModule",
            "selected",
            "action",
            "status",
            "module",
          ],
          properties: {
            functionalModule: moduleName,
            selected: { type: "boolean" },
            action: {
              enum: ["registerActivate", "activate", "deactivate", "unchanged"],
            },
            status: { enum: ["APPLIED", "UNCHANGED"] },
            module: functionalModuleRegistration,
          },
        },
      },
    },
  },
  functionalModuleCatalogueData: {
    type: "object",
    required: ["project", "items"],
    properties: {
      project: moduleName,
      items: { type: "array", items: functionalModuleRegistration },
    },
  },
  registrationBatch: {
    type: "object",
    additionalProperties: false,
    required: ["instanceId", "registrations"],
    properties: {
      instanceId: { type: "string", minLength: 1 },
      project: moduleName,
      environment: { type: "string" },
      server: { type: "string" },
      node: { type: "string", nullable: true },
      runtimeRole: {
        type: "object",
        additionalProperties: false,
        required: ["code", "publication"],
        properties: {
          code: { type: "string", minLength: 1, maxLength: 64 },
          publication: { type: "string", enum: ["STAGED", "ONLINE", "OPERATIONAL"] },
        },
      },
      registrations: { type: "array", minItems: 1, items: registration },
    },
  },
  moduleLease: moduleLease,
  discoveryData: {
    type: "object",
    required: ["modules"],
    properties: {
      modules: {
        type: "object",
        additionalProperties: { type: "array", items: moduleLease },
      },
    },
  },
  compatibility: {
    type: "object",
    required: ["clientContractVersion", "status"],
    properties: {
      clientContractVersion: { type: "integer", minimum: 1 },
      moduleContractVersion: { type: "integer", minimum: 1 },
      minimumClientContractVersion: { type: "integer", minimum: 1 },
      status: { enum: ["COMPATIBLE", "DEGRADED", "INCOMPATIBLE"] },
    },
  },
  publicBootstrapData: {
    type: "object",
    additionalProperties: false,
    required: [
      "contractVersion",
      "clientContractVersion",
      "endpoints",
      "endpointRoles",
      "uiComposition",
    ],
    properties: {
      featureAvailability: { type: "object", additionalProperties: publicFeatureAvailability },
      contractVersion: { type: "integer", minimum: 1 },
      clientContractVersion: { type: "integer", minimum: 1 },
      endpoints: {
        type: "object",
        additionalProperties: false,
        required: ["profile", "cms"],
        properties: {
          profile: { type: "string", format: "uri" },
          cms: { type: "string", format: "uri" },
          engagement: { type: "string", format: "uri" },
          editorial: { type: "string", format: "uri" },
          localization: { type: "string", format: "uri" },
        },
      },
      endpointRoles: {
        type: "object",
        additionalProperties: false,
        required: ["cms"],
        properties: {
          cms: { enum: ["ONLINE"] },
          editorial: { enum: ["ONLINE"] },
        },
      },
      uiComposition: {
        type: "object",
        additionalProperties: false,
        required: [
          "site",
          "catalog",
          "defaultPublicPage",
          "defaultAuthenticatedPage",
          "locale",
          "supportedLocales",
          "fallbackLocales",
          "channel",
          "fallbackMode",
        ],
        properties: {
          site: { type: "string" },
          catalog: { type: "string" },
          defaultPublicPage: { type: "string", pattern: "^/(?!/)" },
          defaultAuthenticatedPage: { type: "string", pattern: "^/(?!/)" },
          locale: { type: "string" },
          supportedLocales: {
            type: "array",
            items: { type: "string" },
            minItems: 1,
            uniqueItems: true,
          },
          fallbackLocales: {
            type: "array",
            items: { type: "string" },
            uniqueItems: true,
          },
          channel: { type: "string" },
          fallbackMode: { enum: ["STATIC_RECOVERY_SHELL"] },
        },
      },
    },
  },
  bootstrapData: {
    type: "object",
    required: [
      "compatibility",
      "modules",
      "availability",
      "uiComposition",
      "documentationSources",
      "axisPolicy",
      "startupValidation",
      "tenantCode",
    ],
    anyOf: [{ required: ["catalogue"] }, { required: ["projection", "effectiveNavigationComposition"] }],
    oneOf: [
      { required: ["operationalReadiness"] },
      { required: ["operationalReadinessObservation"] },
    ],
    properties: {
      axisInitializationAdmission: {
        enum: ["READY", "NOT_READY", "UNAVAILABLE"],
      },
      compatibility: { type: "object" },
      modules: { type: "object" },
      catalogue: { type: "object" },
      projection: { enum: ["axis-client-v1"] },
      effectiveNavigationComposition: { type: "object", required: ["navigation"], properties: { navigation: { type: "array", items: { type: "object" } } } },
      availability: {
        type: "object",
        additionalProperties: moduleAvailability,
      },
      uiComposition: uiCompositionSelection,
      documentationSources: { type: "array", items: documentationSelection },
      axisPolicy: axisPolicy,
      startupValidation: startupValidationReport,
      operationalReadiness: operationalReadinessReport,
      operationalReadinessObservation: {
        type: "object", additionalProperties: false, required: ["contractVersion", "mode"],
        properties: { contractVersion: { enum: [1] }, mode: { enum: ["ON_DEMAND"] },
          presentation: { type: "object", additionalProperties: false,
            required: ["openLabel","title","description","refreshLabel","closeLabel","loadingMessage","errorMessage","checkedAtLabel","receiptLabel","buildLabel","stateLabel","nextActionLabel","historicalMessage"],
            properties: Object.fromEntries(["openLabel","title","description","refreshLabel","closeLabel","loadingMessage","errorMessage","checkedAtLabel","receiptLabel","buildLabel","stateLabel","nextActionLabel","historicalMessage"].map(key => [key, { type: "string", minLength: 1, maxLength: 1024 }])) }
        },
      },
      tenantCode: { type: "string" },
    },
  },
  diagnosticsData: {
    type: "object",
    required: ["activeModuleLeases", "metrics", "store"],
    properties: {
      activeModuleLeases: { type: "integer", minimum: 0 },
      metrics: { type: "object" },
      runtimeRegistry: {
        type: "object",
        properties: {
          ownerCount: { type: "integer", minimum: 0 },
          generatedAt: { type: "string", format: "date-time" },
        },
      },
      store: { type: "object" },
      discovery: { type: "object" },
      availability: {
        type: "object",
        properties: {
          trackedInstances: { type: "integer", minimum: 0 },
          trackedModules: { type: "integer", minimum: 0 },
          inflight: { type: "integer", minimum: 0 },
          queued: { type: "integer", minimum: 0 },
          activeObservations: { type: "integer", minimum: 0 },
          inflightTransitions: { type: "integer", minimum: 0 },
          metrics: {
            type: "object",
            properties: {
              attempts: { type: "integer", minimum: 0 },
              successes: { type: "integer", minimum: 0 },
              failures: { type: "integer", minimum: 0 },
              readinessFailures: { type: "integer", minimum: 0 },
              transportFailures: { type: "integer", minimum: 0 },
              timeouts: { type: "integer", minimum: 0 },
              staleReads: { type: "integer", minimum: 0 },
              suppressedRefreshes: { type: "integer", minimum: 0 },
              inflightDeduplications: { type: "integer", minimum: 0 },
              queued: { type: "integer", minimum: 0 },
              queueRejected: { type: "integer", minimum: 0 },
              maxConcurrentObserved: { type: "integer", minimum: 0 },
              transitions: { type: "integer", minimum: 0 },
              publicationAttempts: { type: "integer", minimum: 0 },
              publicationSuccesses: { type: "integer", minimum: 0 },
              publicationFailures: { type: "integer", minimum: 0 },
              totalDurationMs: { type: "integer", minimum: 0 },
              maxDurationMs: { type: "integer", minimum: 0 },
              lastDurationMs: { type: "integer", minimum: 0 },
            },
          },
        },
      },
      security: { type: "object" },
      operations: {
        type: "object",
        properties: {
          state: { enum: ["READY", "DEGRADED", "NOT_READY"] },
          alerts: { type: "array", items: { type: "string" } },
          checkedAt: { type: "string", format: "date-time" },
        },
      },
      contracts: {
        type: "object",
        properties: {
          persistenceStatus: {
            enum: ["AVAILABLE", "UNAVAILABLE", "AUTH_CONTEXT_REQUIRED"],
          },
          pendingApprovals: { type: "integer", nullable: true, minimum: 0 },
          activeSelections: { type: "integer", nullable: true, minimum: 0 },
          countsCappedAt: { type: "integer", minimum: 1 },
          lastFailureCode: { type: "string" },
          metrics: { type: "object" },
        },
      },
    },
  },
};
