/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nAuth/config/Properties
 * @description Defines layered authentication security, principal classification, migration controls and auth-cache defaults; persisted Profile records own permissions and grants.
 * @layer config
 * @owner auth
 * @override Later layers may tighten security policy; permission contributions belong in module-owned data packs, never configuration grants.
 * @property {Object} tooling Registers commands supplied by this module for the Nodics CLI.
 * @property {Object} data Maps release types to their owner installation handlers.
 * @property {Object} defaultAuthDetail Identifies the initial service authentication context before request-specific resolution.
 * @property {Object} authSecurity Sets credential, session and authorization checks for authenticated requests.
 * @property {Object} cache Registers cache channels for authentication state.
 * @property {Object} identityGovernance Defines principal, administrative group and service scope rules used in identity checks.
 */

module.exports = {
  tooling: { commands: {
    "auth:preview-receiver-approval": {
      projectHome: true, handler: "@nTooling/node-script", script: "src/utils/previewReceiverApproval.js",
    },
  } },
  data: { dataReleases: { installers: {
    RUNTIME_RECEIVER_APPROVALS: "DefaultRuntimeReceiverApprovalService",
  } } },
  defaultAuthDetail: {
    apiKey: { $config: "env", name: "NODICS_API_KEY", fallback: null },
  },
  authSecurity: {
    sessionContextValidation: {
      qualified: false,
      validatorService: "DefaultModuleSessionContextValidationService",
      requiredPrincipalTypes: [],
      localValidatorService: null,
      connectionName: null,
      remoteQualified: false,
      captureProtectionQualified: false,
      allowInsecureLoopback: false,
      timeoutMs: 5000,
      permission: "profile.sessionContext.validate",
    },
    authorizationPolicy: { enabled: false, qualified: false, version: 1 },
    jwt: {
      secret: {
        $config: "env",
        name: "NODICS_JWT_SECRET",
        fallback: null,
      },
      minimumSecretLength: 32,
      issuer: "nodics",
      audience: "nodics-services",
      algorithms: ["HS256"],
      requireJti: true,
      accessTokenExpiresIn: "3h",
      serviceTokenExpiresIn: "15m",
      serviceTokenRefreshIntervalMs: 600000,
    },
    refreshToken: {
      expiresInSeconds: 2592000,
      requireDistributedCache: true,
    },
    browserAccess: {
      enabled: false,
      accessTokenExpiresIn: "5m",
      audiencePrefix: "nodics-module:",
      moduleAudiences: {},
      moduleNamePattern: "^[A-Za-z][A-Za-z0-9_.-]{0,127}$",
      rejectServiceAndCronCredentials: true,
    },
    apiKey: {
      defaultLifetimeSeconds: 7776000,
      requireScopes: true,
      allowLegacyHumanPrincipals: false,
      allowLegacyPlaintextLookup: false,
      pepper: {
        $config: "env",
        name: "NODICS_API_KEY_PEPPER",
        fallback: null,
      },
      minimumPepperLength: 32,
    },
    audit: {
      enabled: true,
      publisherService: null,
      failClosed: false,
    },
    securityStamp: {
      enabled: true,
      failClosed: true,
      allowMissingStamp: false,
      cacheModuleName: "auth",
    },
    internalToken: {
      maximumLifetimeSeconds: 300,
      renewalConcurrency: 4,
      runtimeAccessGroups: ["userGroup", "serviceAccountUserGroup"],
      routePermission: "auth.internal.token.read",
      maxDeclaredModules: 512,
      moduleNamePattern: "^[A-Za-z][A-Za-z0-9_.-]{0,127}$",
    },
    compatibility: {
      allowInsecureDevelopmentSecret: false,
      allowLocalBootstrapIdentity: false,
      allowNonExpiringTokens: false,
      allowPasswordHeaders: false,
    },

  },
  cache: {
    auth: {
      channels: {
        auth: {
          ttl: 0,
          enabled: true,
          fallback: false,
          engine: "redis",
          events: {
            expired:
              "DefaultAuthTokenInvalidationService.publishTokenExpiredEvent",
            del: "DefaultAuthTokenInvalidationService.publishTokenDeletedEvent",
          },
        },
      },
    },
  },
  identityGovernance: {
    administrativeGroups: [
      "adminGroup",
      "runtimeConfigAdminUserGroup",
      "serviceAccountUserGroup",
    ],
    systemAccessGroups: ["serviceAccountUserGroup"],
    principalPolicy: {
      allowedTypes: ["human", "service", "customer"],
      serviceType: "service",
      serviceGroup: "serviceAccountUserGroup",
      minimumServiceApiKeyLength: 32,
    },
  },
};
