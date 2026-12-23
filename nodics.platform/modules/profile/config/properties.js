/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nodics.platform/modules/profile/config/properties
 * @description Defines default profile configuration used during module startup and layering.
 * @layer config
 * @owner profile
 * @override Project, environment, server, node, tenant, or customer layers may override these defaults through Nodics configuration layering.
 * @property {Object} bootstrapIdentity Binds private launch credentials for initial administrator and service identities.
 * @property {Object} profileNotificationRecipients Limits how many recipient groups Profile examines for notification delivery.
 * @property {Object} profileGiftNotifications Restricts gift recipient lookup to the permitted source and audience.
 * @property {Object} profileAuctionNotifications Bounds recipient selection and source lookups for auction messages.
 * @property {Object} commandReceipts Controls persistence and replay of commands identified by their original request keys.
 * @property {Object} profileCouponNotifications Defines how to obtain eligible recipients for coupon notifications.
 * @property {Object} profileTransferNotifications Controls recipient selection and lookup limits for reward transfers.
 * @property {Object} profilePlatformAdministratorEvidence Restricts which permissions can be checked as evidence of platform administration.
 * @property {Object} profileParticipantDirectory Bounds participant searches and shapes directory results for the customer workspace.
 * @property {Object} runtimeConfigurationSchemas Describes settings available for governed runtime edits and validation.
 * @property {Object} profileRuntimeEnterpriseResolution Controls Enterprise resolution requests from authorized runtimes.
 * @property {Object} authSecurity Sets credential, session and authorization checks for authenticated requests.
 * @property {Object} tooling Registers commands supplied by this module for the Nodics CLI.
 * @property {Object} identityGovernance Defines principal, administrative group and service scope rules used in identity checks.
 * @property {Object} data Contributes release definitions and selection rules to the import catalogue.
 * @property {Object} profileCustomerParticipation Controls customer participation checks and retention of consent history.
 * @property {Object} profileCustomerEligibility Specifies qualification requirements for eligibility evidence and enforcement.
 * @property {Object} profileCommerceNotifications Restricts commerce notifications to qualified sources and verified contact handling.
 * @property {Object} profileVerifiedContacts Governs contact verification, protected updates and private reads.
 * @property {Object} profileCustomerEvidence Controls whether Profile can provide evidence for approved customer lookups.
 * @property {Object} profileReferenceRead Restricts reference lookup by record type and maximum code count.
 * @property {Object} cache Registers cache channels used for Profile records.
 * @property {Object} profileInitialization Lists employee identities required for initial Profile readiness.
 * @property {Object} dataResetProvider Lists profile resources for an explicitly authorized reset. This inventory cannot enable reset.
 * @property {Object} schemaPolicies Supplies named profile policy fragments that nDatabase merges before schema inheritance.
 * @property {Object} mandatoryBootstrapServices Declares Profile services that must be available during bootstrap.
 * @property {number} attemptsToLockAccount Sets the failed sign-in threshold for account lockout.
 * @property {number} passwordLengthLimit Caps password length for credential processing.
 * @property {Object} profileCustomerRegistrationForm Sets browser registration controls and input length limits.
 * @property {Object} profileExternalIdentity Bounds external identity assertions, clock skew and browser handoff lifetime.
 * @property {Object} profileCustomerBrowserSession Sets customer refresh and CSRF cookie names, paths and transport restrictions.
 * @property {Object} profileBrowserSession Sets employee refresh and CSRF cookie names, paths and transport restrictions.
 * @property {Object} profileEmployeeRecovery Defines verification, credential update and rate limit requirements for employee recovery.
 * @property {Object} enterpriseManagement Controls Enterprise creation, setup continuation and access assignment.
 * @property {Object} principalAuthorizationScopes Restricts the scope types, effects and inheritance available when assigning access.
 * @property {Object} profile Defines login identifier validation and Enterprise tenant provisioning.
 * @property {Object} apiExposure Defines route categories for profile. The router checks exposure separately from caller permissions.
 * @property {Object} backofficeApplicationInitialization Identifies profile releases used by guided preparation before application activation.
 * @property {Object} process Registers owner actions available to workflow definitions.
 */
module.exports = {
  bootstrapIdentity: {
    source: "environment",
    adminPassword: {
      $config: "env",
      name: "NODICS_BOOTSTRAP_ADMIN_PASSWORD",
      fallback: null,
    },
    servicePassword: {
      $config: "env",
      name: "NODICS_BOOTSTRAP_SERVICE_PASSWORD",
      fallback: null,
    },
    serviceApiKey: { $config: "ref", path: "defaultAuthDetail.apiKey" },
  },
  profileNotificationRecipients: {
    maximumGroups: 100,
  },
  profileGiftNotifications: {
    enabled: false, qualified: false, sourceConnectionName: "commerce", timeoutMs: 10000,
    maxResponseBytes: 8192,
    allowInsecureLoopback: false, maximumRecipients: 20,
    permission: "profile.commerce.notification.recipient.resolve",
    events: ["PENDING", "CANCELLED", "ACCEPTED", "DECLINED", "EXPIRED"],
    recipientSelection: {
      preferencesField: "giftNotificationPreferences", recipientsField: "giftNotificationRecipients",
      recipientPermission: "commerce.digital.bundle.manage", capabilityCodes: ["digitalCore", "digitalCommerce"],
    },
  },
  profileAuctionNotifications: {
    enabled: false, qualified: false, sourceConnectionName: "commerce", timeoutMs: 5000,
    maxResponseBytes: 8192,
    allowInsecureLoopback: false, maximumRecipients: 20,
    permission: "profile.commerce.notification.recipient.resolve",
    sourceTypes: ["AUCTION_SELECTED", "AUCTION_CANCELLED", "AUCTION_UNSELECTED_RELEASED", "AUCTION_WINNER_PENDING", "AUCTION_UNSOLD"],
    recipientSelection: {
      preferencesField: "auctionNotificationPreferences", recipientsField: "auctionNotificationRecipients",
      recipientPermission: "commerce.bid.participate", capabilityCodes: ["bidding"],
    },
  },
  commandReceipts: {
    enabled: { $config: "env", name: "NODICS_PROFILE_COMMAND_RECEIPTS_ENABLED", aliases: ["NODICS_LOCAL_PROFILE_COMMAND_RECEIPTS_ENABLED"], type: "boolean" },
    owners: { profile: { $config: "env", name: "NODICS_PROFILE_COMMAND_RECEIPTS_ENABLED", aliases: ["NODICS_LOCAL_PROFILE_COMMAND_RECEIPTS_ENABLED"], type: "boolean" } },
  },
  profileCouponNotifications: {
    sourceConnectionName: "commerce", timeoutMs: 10000,
    maxResponseBytes: 8192,
    maximumRecipients: 20,
    permission: "profile.commerce.notification.recipient.resolve",
    recipientSelection: {
      preferencesField: "couponReminderPreferences", recipientsField: "couponReminderRecipients",
      recipientPermission: "commerce.digital.own.read", capabilityCodes: ["digitalCore", "digitalCommerce"],
    },
  },
  profileTransferNotifications: {
    enabled: false,
    qualified: false,
    sourceConnectionName: "loyaltyApi",
    timeoutMs: 5000,
    maxResponseBytes: 8192,
    allowInsecureLoopback: false,
    maximumRecipients: 20,
    permission: "profile.transfer.notification.recipient.resolve",
    recipientSelection: {
      preferencesField: "transferNotificationPreferences",
      recipientsField: "transferNotificationRecipients",
      recipientPermission: "loyalty.wallet.read",
      capabilityCodes: ["loyaltyWallet", "loyaltyCore"],
    },
  },
  profilePlatformAdministratorEvidence: {
    enabled: true,
    allowedPermissions: ["identity.credential.rotate", "system.schema.manage", "loyalty.program.partnerEligibility.manage", "loyalty.wallet.testCredit", "loyalty.transfers.manage", "commerce.promotion.approve",
      "commerce.promotion.read", "commerce.promotion.draft.write", "commerce.promotion.manage",
      "commerce.product.read", "commerce.product.write", "commerce.product.archive",
      "commerce.pricing.read", "commerce.pricing.write", "commerce.pricing.publish"],
    maximumGroups: 100,
  },
  profileParticipantDirectory: {
    enabled: true,
    minimumSearchLength: 3,
    maximumSearchLength: 100,
    maximumResults: 20,
    customerWorkspacePresentation: {
      title: "Customer directory",
      description: "Find existing active customers by name prefix or exact customer reference. Enter at least {minimumSearchLength} characters. Up to {maximumResults} matches are shown; refine your search for more precise results. This directory shows display names and references only.",
      tabLabel: "Find customers",
      sectionTitle: "Find a customer",
      searchLabel: "Customer name or reference",
      searchButtonLabel: "Search customers",
      referenceLabel: "Customer reference",
      nameLabel: "Display name",
    },
  },
  runtimeConfigurationSchemas: {
    telegramExternalIdentity: {
      code: "telegramExternalIdentity",
      ownerModule: "profile",
      label: "Telegram external identity",
      description:
        "Logical bot credential for verified Telegram external identity. Schema discovery does not enable identity providers or applications.",
      refreshBehavior: "runtime",
      updatePermission: "runtime.config.request.create",
      viewPermission: "runtime.config.effective.view",
      fields: [
        {
          code: "botToken",
          label: "Telegram bot token",
          type: "string",
          required: true,
          sensitive: true,
          defaultCredentialReference: "telegram.bot.identity",
          credentialReferenceResolver: "DefaultExternalIdentityService",
          pattern: "^\\d+:[^\\s]+$",
          restartRequired: false,
          unconfiguredValues: ["", "sample", "placeholder", "changeme"],
        },
      ],
    },
  },
  // Only an effective Profile scope assignment can admit a runtime Enterprise lookup.
  profileRuntimeEnterpriseResolution: { enabled: true },
  authSecurity: {
    bootstrapIdentity: {
      required: true,
      allowedSources: [
        "environment",
        "externalProperty",
        "secretManager",
        "runtimeSecret",
      ],
      localSources: ["localSample", "test"],
      minimumPasswordLength: 16,
      minimumApiKeyLength: 32,
    },
    sessionContextValidation: {
      localValidatorService: "DefaultProfileSessionContextValidationService",
      requiredPrincipalTypes: ["customer"],
    },
  },
  tooling: {
    commands: {
      "profile:prepare-sample-actors": {
        projectHome: true, handler: "@nTooling/node-script", script: "src/utils/prepareSampleActors.js",
      },
      "acceptance:runtime-grants": {
        acceptanceContract: true,
        projectHome: true,
        handler: "@nTooling/node-script",
        script:
          "src/service/acceptance/defaultRuntimeDeploymentGrantAcceptanceService.mjs",
      },
      "acceptance:enterprise-actor-owner": {
        acceptanceContract: true,
        projectHome: true,
        handler: "@nTooling/node-script",
        script:
          "src/service/acceptance/defaultEnterpriseActorOwnerAcceptanceService.mjs",
      },
    },
  },
  identityGovernance: {
    serviceScopeManagement: {
      permission: "identity.credential.rotate",
      maximumScopeCodes: 128,
      maximumIdentifierLength: 192,
      maximumLoginIdLength: 320,
    },
    customerRegistration: {
      group: "customerUserGroup",
      principalType: "customer",
      active: true,
      importPlacement: {
        metadataOwnerService: "DefaultModelImportProcessService",
      },
    },
    securityStampInventory: { pageSize: 100, maximumPages: 100 },
    migration: {
      canonicalLinking: {
        enabled: false,
        inventoryQualified: false,
        auditCodeIndexQualified: false,
        mutationGuardsQualified: false,
        credentialRetirementQualified: false,
        consumerReconciliationQualified: false,
        recoveryQualified: false,
        proofMaximumAgeMs: 120000,
      },
      reviewedApplyEnabled: false,
      reviewedApplyQualified: false,
      reviewedRollbackEnabled: false,
      reviewedRollbackQualified: false,
      reviewedRecoveryEnabled: false,
      reviewedRecoveryQualified: false,
      recoveryInspectionEnabled: false,
      recoveryInspectionQualified: false,
      recoveryInspectionMaximumChanges: 1000,
      assessment: {
        enabled: {
          "$config": "env",
          "name": "NODICS_IDENTITY_ASSESSMENT_ENABLED",
          "type": "boolean",
          "fallback": false
        },
        bootstrapReview: {
          enabled: false,
          ownerService: "DefaultProfileBootstrapIdentityAssessmentService",
          maximumAgeMs: 300000,
          sources: [{ releaseCode: "profile:init-v001", version: "0.0.0" }],
        },
        pageSize: 100,
        maximumPages: 100,
        maximumTenants: 100,
        maximumRecords: 50000,
      },
    },
  },
  data: {
    dataReleases: {
      targetValidators: { profile: "DefaultCustomerRegistrationService" },
      installers: {
        PROFILE_REFERENCE_ROLE_ASSIGNMENTS: "DefaultProfileReferenceRoleAssignmentService",
        RUNTIME_ENTERPRISE_LOOKUP: "DefaultRuntimeCallerApprovalService",
        RUNTIME_CUSTOMER_EVIDENCE: "DefaultRuntimeCallerApprovalService",
        CUSTOMER_BROWSER_SIGNUP_ADMISSION: "DefaultCustomerBrowserSignupAdmissionService",
        EXTERNAL_APPLICATION_ENROLLMENT: "DefaultExternalApplicationEnrollmentService",
      },
      initializationProfiles: {
        platformFoundation: { template: "platformFoundation" },
      },
      initializationProfileDefaults: {
        "platformFoundation": {
          "label": "Platform foundation",
          "description": "Review the eligible identity and platform reference releases for this installation.",
          "completionMessage": "Platform setup is current. Review optional application and demonstration releases separately.",
          "steps": {
            "$config": "ref",
            "path": "data.dataReleases.initializationProfileDefaults.foundation.steps"
          }
        }
      },
    },
  },
  profileCustomerParticipation: {
    enabled: false,
    qualified: false,
    sessionQualified: false,
    lifecycleQualified: false,
    browserContextQualified: false,
    maximumConsentHistory: 100,
    terms: null,
    eligibilityService: "DefaultKycDecisionEnforcementService",
    presentation: {
      title: "Customer participation",
      refreshLabel: "Refresh",
      consentLabel: "I accept these customer terms",
      acceptLabel: "Accept customer terms",
      continueLabel: "Continue as customer",
      renewLabel: "Renew customer terms",
      withdrawLabel: "Withdraw customer participation",
      withdrawReviewTitle: "Withdraw customer participation?",
      confirmLabel: "Confirm",
      cancelLabel: "Cancel",
      acceptedMessage:
        "Customer participation accepted. Your employee session has not changed.",
      uncertainMessage:
        "Acceptance is unconfirmed. Review current terms before retrying.",
    },
  },
  profileCustomerEligibility: {
    enabled: false,
    enforcementQualified: false,
    publishedPolicyQualified: false,
    evidenceProviderQualified: false,
    nativeSessionQualified: false,
    decisionAuditQualified: false,
    decisionInvalidationQualified: false,
    recoveryQualified: false,
    maximumDecisionHistory: 100,
    policyType: null,
    propertyProviderCode: "profile.customerEligibility",
    propertyCatalogueVersion: "1",
    approvalOutcomeType: "PROFILE_CUSTOMER_ELIGIBILITY_ALLOW",
    denialOutcomeTypes: ["PROFILE_CUSTOMER_ELIGIBILITY_DENY"],
    platformScopeCode: null,
    domainScopeCode: null,
  },
  profileCommerceNotifications: {
    enabled: false,
    qualified: false,
    sourceConnectionName: "digitalCore",
    sourceAuthority: null,
    timeoutMs: 5000,
    allowInsecureLoopback: false,
    verifiedContactService: "DefaultProfileVerifiedContactService",
    permission: "profile.commerce.notification.recipient.resolve",
  },
  profileVerifiedContacts: {
    enabled: false,
    qualified: false,
    contactCasQualified: false,
    crudProtectionQualified: false,
    readPrivacyQualified: false,
    verificationTransportQualified: false,
    deliveryQualified: false,
    receiptRepairQualified: false,
    permission: "profile.customer.contact.manage",
    maximumContacts: 100,
    maximumVerifiedAgeSeconds: null,
    clockSkewSeconds: 0,
    transport: {
      timeoutMs: 5000,
      allowInsecureLoopback: false,
      targetAuthority: null,
    },
    rates: {
      ISSUE: { limit: 3, windowSeconds: 300 },
      VERIFY: { limit: 10, windowSeconds: 300 },
      CONSUME: { limit: 5, windowSeconds: 300 },
    },
    purposes: {
      DIGITAL_COUPON_PURCHASED: {
        category: "TRANSACTIONAL",
        channels: ["EMAIL", "SMS"],
        requiresConsent: true,
        version: 1,
      },
      DIGITAL_COUPON_REFUNDED: {
        category: "TRANSACTIONAL",
        channels: ["EMAIL", "SMS"],
        requiresConsent: true,
        version: 1,
      },
    },
    purposeLabels: {
      DIGITAL_COUPON_PURCHASED: "Coupon purchase notifications",
      DIGITAL_COUPON_REFUNDED: "Coupon refund notifications",
    },
    presentation: {
      title: "Contact verification and notifications",
      inspectLabel: "Refresh",
      emptyMessage: "No contact options are available.",
      workingLabel: "Working...",
      reviewTitle: "Confirm this notification preference?",
      confirmLabel: "Confirm",
      cancelLabel: "Cancel",
      uncertainMessage:
        "The outcome is unconfirmed. Inspect the original command.",
      unavailableMessage: "Contact preferences are unavailable.",
      recordedMessage: "Contact preference saved.",
      channelLabel: "Channel",
      purposeLabel: "Notification",
      ownerLabel: "Account",
      verificationCodeLabel: "Verification code",
      beginLabel: "Send verification code",
      verifyLabel: "Verify contact",
      consentLabel: "Notification consent",
      suppressionLabel: "Notification suppression",
      grantedLabel: "Allow this notification",
      suppressedLabel: "Suppress this notification",
    },
  },
  // Exact stored approval and private capture remain mandatory for every evidence read.
  profileCustomerEvidence: { enabled: true },
  profileReferenceRead: {
    maximumCodes: 100,
    types: {
      address: {
        serviceName: "DefaultAddressService",
        permission: "profile.address.reference.read",
        fields: ["code", "addressLine1", "addressLine2", "city", "countryCode"],
      },
      enterprise: {
        serviceName: "DefaultEnterpriseService",
        permission: "profile.enterprise.reference.read",
        fields: ["code", "name", "active"],
      },
    },
  },
  // Profile owns sessions and distributed public-identity operation limits.
  cache: {
    profile: {
      channels: {
        auth: { $config: "ref", path: "cache.auth.channels.auth" },
        rateLimit: { enabled: true, fallback: false, engine: "redis" },
      },
    },
  },
  profileInitialization: { requiredEmployeeLogins: ["admin", "apiAdmin"] },
  // Inert inventory; an allowed local server must explicitly select this capability.
  dataResetProvider: {
    contributions: {
      profile: {
        serviceNames: {
          DefaultAddressService: true,
          DefaultContactService: true,
          DefaultCustomerService: true,
          DefaultEmployeeService: true,
          DefaultEnterpriseService: true,
          DefaultIdentityMigrationAuditService: true,
          DefaultPasswordService: true,
          DefaultPrincipalScopeAssignmentService: true,
          DefaultTenantService: true,
          DefaultUserGroupService: true,
          DefaultUserStateService: true,
        },
      },
    },
  },

  schemaPolicies: {
    profile: {
      administrative: {
        accessGroups: {
          adminGroup: 10,
          runtimeConfigAdminUserGroup: 10,
          serviceAccountUserGroup: 10,
        },
      },
      customerOwned: {
        accessGroups: {
          adminGroup: 10,
          runtimeConfigAdminUserGroup: 10,
          serviceAccountUserGroup: 10,
          customerUserGroup: 10,
        },
        ownership: {
          enabled: true,
          ownerProperty: "ownerId",
          bypassGroups: {
            adminGroup: true,
            runtimeConfigAdminUserGroup: true,
            serviceAccountUserGroup: true,
          },
          subjectGroups: {
            customerUserGroup: true,
          },
          principalTypes: {
            customer: true,
          },
        },
      },
    },
  },
  mandatoryBootstrapServices: {
    profileIdentity: {
      enabled: true,
      order: 100,
      service: "DefaultMandatoryIdentityBootstrapService",
    },
  },
  attemptsToLockAccount: 5,
  passwordLengthLimit: 128,
  profileCustomerRegistrationForm: {
    browser: {
      rates: {
        request: { limit: 20, windowSeconds: 600 },
        identity: { limit: 5, windowSeconds: 3600 },
      },
    },
    minimumPasswordCharacters: 12,
    maximumPasswordCharacters: 128,
    maximumEmailCharacters: 180,
    maximumNameCharacters: 160,
    maximumNamePartCharacters: 80,
  },
  profileExternalIdentity: {
    enabled: false,
    maximumAssertionAgeSeconds: 3600,
    browserHandoffLifetimeSeconds: 60,
    clockSkewSeconds: 30,
    maximumAssertionCharacters: 16384,
    providers: {
      TELEGRAM: {
        service: "DefaultTelegramIdentityProviderService",
        launchCredential: { name: "NODICS_TELEGRAM_BOT_TOKEN", type: "string", fallback: null },
      },
    },
    applications: {},
  },
  profileCustomerBrowserSession: {
    refreshCookieName: "nodics_customer_refresh",
    csrfCookieName: "nodics_customer_csrf",
    cookiePath: "/nodics/profile/v0/customer/browser",
    csrfCookiePath: "/",
    sameSite: "Strict",
    secure: true,
    allowInsecureLoopback: false,
    maximumAgeSeconds: 86400,
  },
  profileBrowserSession: {
    refreshCookieName: "nodics_axis_refresh",
    csrfCookieName: "nodics_axis_csrf",
    cookiePath: "/nodics/profile/v0/employee/browser",
    csrfCookiePath: "/",
    sameSite: "Strict",
    secure: true,
    allowInsecureLoopback: false,
    maximumAgeSeconds: 86400,
  },

  profileEmployeeRecovery: {
    enabled: {
      "$config": "env",
      "name": "NODICS_EMPLOYEE_RECOVERY_ENABLED",
      "type": "boolean",
      "fallback": false
    },
    method: "PASSWORD",
    inventoryQualified: {
      "$config": "env",
      "name": "NODICS_RECOVERY_INVENTORY_QUALIFIED",
      "type": "boolean",
      "fallback": false
    },
    credentialWriteQualified: {
      "$config": "env",
      "name": "NODICS_RECOVERY_CREDENTIAL_WRITE_QUALIFIED",
      "type": "boolean",
      "fallback": false
    },
    requireDistributedRateLimit: true,
    verificationPurpose: "EMPLOYEE_PASSWORD_RECOVERY",
    continuationSeconds: {
      $config: "ref",
      path: "enterpriseManagement.registration.continuationSeconds",
    },
    maximumInventoryPages: {
      $config: "ref",
      path: "enterpriseManagement.registration.maximumInventoryPages",
    },
    pageSize: {
      $config: "ref",
      path: "enterpriseManagement.registration.pageSize",
    },
    minimumPasswordLength: {
      $config: "ref",
      path: "enterpriseManagement.registration.minimumPasswordLength",
    },
    maximumPasswordLength: {
      $config: "ref",
      path: "enterpriseManagement.registration.maximumPasswordLength",
    },
    rates: {
      $config: "ref",
      path: "enterpriseManagement.registration.rates",
    },
    mail: {
      templateCode: "profileEmployeeRecoveryCode",
      purpose: "EMPLOYEE_PASSWORD_RECOVERY",
      locale: "en",
      timeoutMilliseconds: {
        $config: "ref",
        path: "enterpriseManagement.registration.mail.timeoutMilliseconds",
      },
    },
    confirmation: {
      templateCode: "profileEmployeePasswordReset",
      purpose: "EMPLOYEE_PASSWORD_RESET_CONFIRMATION",
    },
    endpoints: {
      start: "/nodics/profile/v0/employee-recovery/start",
      verify: "/nodics/profile/v0/employee-recovery/verify",
      resend: "/nodics/profile/v0/employee-recovery/resend",
      status: "/nodics/profile/v0/employee-recovery/status",
      complete: "/nodics/profile/v0/employee-recovery/reset",
    },
    presentation: {
      title: "Recover your account",
      subtitle:
        "Verify your email and choose a new password. This does not change enterprise approval or permissions.",
      emailLabel: "Email",
      emailHelp: "Use the email associated with your employee account.",
      sendLabel: "Send verification code",
      codeLabel: "Verification code",
      codeHelp: "Enter the newest code from your email.",
      verifyLabel: "Verify email",
      resendLabel: "Send a new code",
      statusLabel: "Check progress",
      restartLabel: "Start again",
      enterpriseLabel: "Enterprise",
      firstNameLabel: "First name",
      lastNameLabel: "Last name",
      passwordLabel: "New password",
      passwordHelp:
        "Use between {{minimumPasswordLength}} and {{maximumPasswordLength}} characters.",
      recoveryPasswordLabel: "New password you just submitted",
      recoveryPasswordHelp:
        "Re-enter that same password to check the result. A different value requires fresh verification.",
      completeLabel: "Reset password",
      retryLabel: "Check reset result",
      workingLabel: "Working…",
      signInLabel: "Return to sign in",
      recoveryLabel: "Account recovery",
      signInPath: "/login",
      recoveryPath: "/forgot-password",
      emailStep: "Verify email",
      detailsStep: "New password",
      completeStep: "Complete",
      sentMessage:
        "A verification email was requested. Use the newest code when it arrives.",
      deliveryMessage:
        "We could not confirm email delivery. Try the permitted resend after the waiting period.",
      invalidCodeMessage:
        "That code is not valid. Check your latest email and try again.",
      lockedCodeMessage:
        "This code is no longer usable. Request a new code when available.",
      resolvingMessage:
        "Email verified. Checking the supported account-recovery method.",
      existingMessage: "Use your supported account sign-in method.",
      noInvitationMessage:
        "Password recovery is not available for this account. Contact your enterprise administrator or use your identity provider’s recovery process.",
      completeMessage:
        "Your password was reset. Return to normal sign-in. Enterprise access and approval status have not changed.",
      recoveryMessage:
        "The reset response was interrupted. Re-enter the same new password to confirm the saved result.",
      statusErrorMessage:
        "Recovery progress could not be confirmed. Do not assume your password changed.",
      confirmationUnavailableMessage:
        "Your password was reset, but the confirmation email could not be confirmed.",
    },
  },

  enterpriseManagement: {
    businessAccessPresentation: {
      employeeLabel: "Employee email",
      areaLabel: "Business area",
      levelLabel: "Access level",
      scopeLabel: "Enterprise scope",
      noAccess: "No access",
      view: "View",
      edit: "Edit",
      fullControl: "Full control",
      advancedLabel: "Additional responsibilities",
      advancedMessage:
        "These separately assigned responsibilities are retained. No access removes only this business area's standard assignment.",
      refreshLabel: "Refresh employees",
      responsibilityLabel: "Business access",
      emptyMessage: "No active employees in this enterprise.",
      reviewTitle: "Review employee access",
      reviewMessage:
        "Confirm the selected business-area changes. Other responsibilities, credentials and enterprise scope will remain unchanged.",
      confirmLabel: "Confirm change",
      cancelLabel: "Cancel",
      inspectLabel: "Inspect current access",
      retryLabel: "Resume reviewed change",
      uncertainMessage:
        "The outcome is unconfirmed. Inspect current access before reviewing another change; do not assume it failed.",
      successMessage: "Employee access updated.",
    },
    setupContinuation: {
      inspectionQualified: {
        "$config": "env",
        "name": "NODICS_ENTERPRISE_SETUP_INSPECTION_QUALIFIED",
        "type": "boolean",
        "fallback": false
      },
      resumeQualified: {
        "$config": "env",
        "name": "NODICS_ENTERPRISE_SETUP_RESUME_QUALIFIED",
        "type": "boolean",
        "fallback": false
      },
      privateGuardsQualified: {
        "$config": "env",
        "name": "NODICS_ENTERPRISE_SETUP_PRIVACY_QUALIFIED",
        "type": "boolean",
        "fallback": false
      },
      workspace: {
        presentation: {
          title: "Enterprise setup",
          inspectLabel: "Inspect setup",
          resumeLabel: "Continue setup",
          workingLabel: "Working...",
          reviewTitle: "Continue the original enterprise setup?",
          confirmLabel: "Confirm continuation",
          cancelLabel: "Cancel",
          enterpriseLabel: "Enterprise",
          tenantLabel: "Tenant",
          administratorLabel: "Original administrator",
          statusLabel: "Setup status",
          revisionLabel: "Revision",
          heldMessage:
            "Setup is held. Review the recorded reason before continuing.",
          completeMessage: "Enterprise setup is complete.",
          unavailableMessage: "Enterprise setup inspection is unavailable.",
          uncertainMessage:
            "The result is unconfirmed. Inspect setup before another action.",
          reasons: {
            ORIGINAL_INTENT_UNAVAILABLE:
              "Original setup intent was not retained.",
            NOMINATION_POLICY_CHANGED:
              "Administrator policy differs from the original nomination.",
            TENANT_NAMESPACE_UNSAFE:
              "Enterprise storage setup needs administrator attention.",
            ASSIGNMENT_READ_UNAVAILABLE:
              "The original administrator assignment could not be confirmed.",
            NOMINATION_CHANGED:
              "The original administrator assignment changed or expired.",
            OTHER_OPERATION_PENDING: "Another enterprise operation is pending.",
            OPERATION_EVIDENCE_INVALID:
              "The retained operation evidence could not be verified.",
            ORIGINAL_OPERATOR_REQUIRED:
              "The original operator must continue this pending operation.",
            SETUP_PROGRESS: "{count} of 2 setup steps confirmed.",
            CHECK_ACTIVATION: "Check Enterprise activation before continuing. Do not create the Enterprise again.",
            CHECK_NOMINATION: "Check the administrator assignment before continuing. Do not send another invitation.",
            KEEP_ACTIVATION: "Keep the current activation.",
            ACTIVATE_ENTERPRISE: "Activate this Enterprise.",
            KEEP_NOMINATION: "Keep the recorded nomination without another invitation.",
            CONTINUE_NOMINATION: "Continue the original administrator nomination.",
            FINISH_ONLY: "Only the final setup acknowledgement remains.",
            NOMINATION_RECORDED: "The administrator nomination is recorded. Sign-in is verified separately.",
            STEP_OUTCOME_UNCONFIRMED:
              "A setup step has an unconfirmed outcome and will not be replayed.",
            COMPLETION_UNCONFIRMED:
              "Current setup completion could not be confirmed.",
          },
        },
      },
    },
    hierarchy: { maximumDepth: 32 },
    administrationConsent: {
      enabled: false,
      externalInvalidationQualified: false,
      stampRepairQualified: false,
      stampRepairPermission:
        "profile.enterpriseAdministration.repairSecurityStamps",
      stampRepairPresentation: {
        title: "Consent security stamp repair",
        inspectLabel: "Inspect",
        emptyMessage: "No committed grants are available for repair.",
        workingLabel: "Working...",
        reviewTitle: "Repair selected committed stamps?",
        confirmLabel: "Confirm repair",
        cancelLabel: "Cancel",
        uncertainMessage:
          "Repair is unconfirmed. Inspect the original command.",
        unavailableMessage: "Stamp repair is unavailable.",
        recordedMessage: "Committed security stamps repaired.",
        grantLabel: "Grant",
        revisionLabel: "Revision",
        statusLabel: "Status",
      },
      enforcementQualified: false,
      reparentQualified: false,
      reparentPermission: "profile.enterpriseAdministration.reparent",
      creationDefault: false,
      maximumGrants: 100,
      maximumLifetimeDays: 30,
      permission: "profile.enterpriseAdministration.manageConsent",
      allowedRoleCodes: ["OPERATOR", "VIEWER"],
      administratorRoleCodes: ["ENTERPRISE_ADMIN"],
      onwardQualified: false,
      maximumDelegationDepth: 4,
      accessManagementPermission:
        "profile.enterpriseAdministration.manageAccess",
      hierarchyRecoveryQualified: false,
      hierarchyRecoveryPermission:
        "profile.enterpriseAdministration.recoverHierarchy",
      creationRights: null,
      workspace: {
        version: 1,
        presentation: {
          title: "Enterprise Administration",
          grantLabel: "Grant Access",
          revokeLabel: "Revoke Access",
          sourceLabel: "Source Enterprise",
          assignmentLabel: "Administrator",
          roleLabel: "Assignable Roles",
          actionLabel: "Allowed Actions",
          recipientLabel: "Invitation Recipients",
          expiryLabel: "Expires At",
          confirmMessage: "Confirm this inspected access change.",
          uncertainMessage:
            "The result could not be confirmed. Inspect before retrying.",
          emptyMessage: "No administration grants.",
          inspectLabel: "Inspect",
          workingLabel: "Working",
          reviewTitle: "Review Access Change",
          confirmLabel: "Confirm",
          cancelLabel: "Cancel",
          unavailableMessage: "Enterprise administration is unavailable.",
          recordedMessage: "Access change recorded.",
        },
      },
    },
    search: {
      defaultResultCount: 25,
      maximumResultCount: 100,
      maximumPageNumber: 10000,
      maximumCodeLength: 128,
      maximumNameLength: 256,
      projectedFields: [
        "code",
        "name",
        "active",
        "tenant",
        "superEnterprise",
        "createdAt",
        "updatedAt",
      ],
    },
    create: {
      defaultAdministrator: {
        roleCode: "ENTERPRISE_ADMIN",
        maximumContacts: 100,
      },
      maximumCodeLength: 128,
      maximumNameLength: 256,
      allowedRoleCodes: [
        "PLATFORM_OWNER",
        "PROGRAM_OPERATOR",
        "SERVICE_PROVIDER",
        "MARKETPLACE_VENDOR",
        "ISSUER",
        "ASSET_OWNER",
        "BUSINESS_PARTNER",
      ],
      projectedFields: [
        "code",
        "name",
        "active",
        "tenant",
        "superEnterprise",
        "roleCodes",
        "createdAt",
      ],
    },
    accessAssignments: {
      defaultResultCount: 25,
      maximumResultCount: 100,
      maximumPageNumber: 10000,
      maximumEmailLength: 320,
      maximumMessageLength: 1000,
      defaultExpiryDays: 14,
      statuses: [
        "PENDING",
        "ACTIVE",
        "REGISTERED",
        "SUSPENDED",
        "EXPIRED",
        "REVOKED",
      ],
      activeStatuses: ["PENDING", "ACTIVE"],
      projectedFields: [
        "code",
        "email",
        "enterpriseCode",
        "tenantCode",
        "roleCode",
        "groupCodes",
        "scopeType",
        "scopeCode",
        "status",
        "expiresAt",
        "invitedBy",
        "registeredLoginId",
        "registeredAt",
        "createdAt",
        "updatedAt",
      ],
      registrationVerification: {
        enabled: {
          "$config": "env",
          "name": "NODICS_ENTERPRISE_ONBOARDING_ENABLED",
          "type": "boolean",
          "fallback": false
        },
        mode: "REMOTE",
        connectionName: "commsApi",
        purpose: "ENTERPRISE_EMPLOYEE_REGISTRATION",
        timeoutMilliseconds: 10000,
        maximumResponseBytes: 16384,
      },
    },
    workspace: {
      contractVersion: 0,
      title: "Enterprise and User Management",
      description:
        "Manage your authorised enterprises and invite employees to complete their access in Axis.",
      renderer: "axis.workspace.backend-operations",
      defaultTab: "enterprises",
      tabs: [
        {
          id: "enterprises",
          label: "Enterprises",
          icon: "organization",
          sections: [
            {
              id: "enterprise-list",
              type: "listing",
              title: "Enterprise Registry",
              endpoint: {
                method: "GET",
                path: "/nodics/profile/v0/enterprises/search",
                resultPath: "items",
              },
              columns: [
                { field: "code", label: "Code" },
                { field: "name", label: "Name" },
                { field: "tenantCode", label: "Tenant" },
                { field: "superEnterpriseCode", label: "Parent" },
                { field: "active", label: "Active" },
              ],
              filters: [
                { name: "code", label: "Enterprise code", type: "TEXT" },
                { name: "name", label: "Enterprise name", type: "TEXT" },
                {
                  name: "active",
                  label: "Active",
                  type: "SELECT",
                  options: [
                    { value: "", label: "Any" },
                    { value: "true", label: "Active" },
                    { value: "false", label: "Inactive" },
                  ],
                },
              ],
            },
            {
              id: "create-enterprise",
              type: "form",
              title: "Create Enterprise",
              submitLabel: "Create enterprise",
              successMessage:
                "Enterprise saved and administrator enrolment prepared. The administrator must verify their email in Axis to finish registration.",
              endpoint: {
                method: "POST",
                path: "/nodics/profile/v0/enterprises",
                bodyShape: "MODEL",
                idempotencyField: "idempotencyKey",
              },
              fields: [
                {
                  name: "code",
                  label: "Enterprise code",
                  type: "TEXT",
                  required: true,
                  maximumLength: 128,
                },
                {
                  name: "name",
                  label: "Enterprise name",
                  type: "TEXT",
                  required: true,
                  maximumLength: 256,
                },
                {
                  name: "adminEmail",
                  label: "Administrator email",
                  type: "EMAIL",
                  required: false,
                  maximumLength: 320,
                },
                {
                  name: "contacts",
                  label: "Or use an existing business email contact code",
                  type: "TEXT",
                  required: false,
                  maximumLength: 128,
                },
                {
                  name: "superEnterprise",
                  label: "Parent enterprise",
                  type: "TEXT",
                  required: false,
                  maximumLength: 128,
                },
                {
                  name: "roleCodes",
                  label: "Enterprise roles",
                  type: "MULTISELECT",
                  required: false,
                  options: [
                    { value: "PROGRAM_OPERATOR", label: "Program Operator" },
                    { value: "SERVICE_PROVIDER", label: "Service Provider" },
                    {
                      value: "MARKETPLACE_VENDOR",
                      label: "Marketplace Vendor",
                    },
                    { value: "ISSUER", label: "Issuer" },
                    { value: "ASSET_OWNER", label: "Asset Owner" },
                    { value: "BUSINESS_PARTNER", label: "Business Partner" },
                  ],
                },
                {
                  name: "active",
                  label: "Active",
                  type: "CHECKBOX",
                  required: false,
                  defaultValue: true,
                },
                {
                  name: "idempotencyKey",
                  label: "Idempotency key",
                  type: "IDEMPOTENCY",
                  required: true,
                },
              ],
            },
          ],
        },
        {
          id: "users",
          label: "Pre-assigned Users",
          icon: "security",
          sections: [
            {
              id: "assignment-list",
              type: "listing",
              title: "Access Assignments",
              endpoint: {
                method: "GET",
                path: "/nodics/profile/v0/enterprises/access-assignments",
                resultPath: "items",
              },
              columns: [
                { field: "email", label: "Email" },
                { field: "enterpriseCode", label: "Enterprise" },
                { field: "roleCode", label: "Responsibility" },
                { field: "status", label: "Status" },
                { field: "registeredLoginId", label: "Registered as" },
              ],
              filters: [
                {
                  name: "enterpriseCode",
                  label: "Enterprise code",
                  type: "TEXT",
                },
                { name: "email", label: "Email", type: "TEXT" },
                { name: "roleCode", label: "Responsibility", type: "SELECT", options: [{ value: "", label: "Any responsibility" }] },
                {
                  name: "status",
                  label: "Status",
                  type: "SELECT",
                  options: [
                    { value: "", label: "Any" },
                    { value: "PENDING", label: "Pending" },
                    { value: "ACTIVE", label: "Active" },
                    { value: "REGISTERED", label: "Registered" },
                    { value: "REVOKED", label: "Revoked" },
                  ],
                },
              ],
            },
            {
              id: "assign-user",
              type: "form",
              title: "Pre-assign User",
              submitLabel: "Assign access",
              endpoint: {
                method: "POST",
                path: "/nodics/profile/v0/enterprises/{enterpriseCode}/access-assignments",
              },
              fields: [
                {
                  name: "enterpriseCode",
                  label: "Enterprise code",
                  type: "TEXT",
                  required: true,
                  maximumLength: 128,
                  bindToPath: true,
                  defaultFromParameter: "enterpriseCode",
                },
                {
                  name: "email",
                  label: "Email",
                  type: "EMAIL",
                  required: true,
                  maximumLength: 320,
                },
                {
                  name: "roleCode",
                  label: "Role",
                  type: "SELECT",
                  required: true,
                  options: [
                    { value: "ENTERPRISE_ADMIN", label: "Enterprise Admin" },
                    { value: "CONTENT_MANAGER", label: "Content Manager" },
                    { value: "OPERATOR", label: "Operator" },
                    { value: "VIEWER", label: "Viewer" },
                  ],
                },
                {
                  name: "message",
                  label: "Message",
                  type: "MULTILINE",
                  required: false,
                  maximumLength: 1000,
                },
                {
                  name: "idempotencyKey",
                  label: "Idempotency key",
                  type: "IDEMPOTENCY",
                  required: true,
                },
              ],
            },
          ],
        },
      ],
    },
    // Profile owns the invited-employee journey. Deployments opt in only after the
    // referenced inventory, unique-claim index, cache and runtime grants are qualified.
    // Qualification is evidence, not a customer-specific journey switch.
    memberships: {
      enabled: false,
      inventoryQualified: false,
      sessionBindingQualified: false,
      assignmentClaimIndexQualified: false,
      browserContextSwitchQualified: false,
      presentation: {
        title: "My enterprise memberships",
        refreshLabel: "Refresh memberships",
        enterpriseLabel: "Enterprise",
        responsibilityLabel: "Responsibility",
        statusLabel: "Status",
        ACCEPT: "Accept invitation",
        SWITCH: "Enter enterprise",
        reviewTitle: "Review membership action",
        reviewMessage: "Confirm the selected enterprise and responsibility.",
        confirmLabel: "Confirm",
        cancelLabel: "Cancel",
        inspectLabel: "Inspect current state",
        uncertainMessage:
          "Acceptance may have completed. Refresh current state before another action.",
        successMessage:
          "Membership accepted. Entering an enterprise is a separate action.",
        emptyMessage: "No memberships or invitations are available.",
        PENDING: "Invitation pending",
        ACTIVE: "Prepared",
        REGISTERED: "Registered",
        SUSPENDED: "Suspended",
        REVOKED: "Revoked",
      },
      pageSize: 50,
      maximumInventoryPages: 100,
    },
    teamAdministration: {
      genericMutationGuard: {
        enabled: false,
        installedCoverageQualified: false,
        maximumRecords: 100,
        superAdministratorRoleCodes: ["ENTERPRISE_ADMIN"],
        nativeSuperAdministratorGroupCodes: ["adminGroup", "platformAdministratorUserGroup"],
      },
      historicalLinkRetirementQualified: false,
      enabled: {
        "$config": "env",
        "name": "NODICS_INVITATION_WITHDRAWAL_ENABLED",
        "type": "boolean",
        "fallback": false
      },
      serializedWritesQualified: {
        "$config": "env",
        "name": "NODICS_TEAM_SERIALIZATION_QUALIFIED",
        "type": "boolean",
        "fallback": false
      },
      operatorRecoveryQualified: false,
      invitationWithdrawalQualified: {
        "$config": "env",
        "name": "NODICS_INVITATION_WITHDRAWAL_QUALIFIED",
        "type": "boolean",
        "fallback": false
      },
      recoveryPresentation: {
        title: "Team operation recovery",
        inspectLabel: "Inspect",
        reviewTitle: "Review committed-operation recovery",
        confirmLabel: "Reconcile committed operation",
        cancelLabel: "Cancel",
        unavailableMessage: "No committed operation is eligible for recovery.",
        uncertainMessage:
          "The operation outcome is unconfirmed. Inspect the same enterprise before another command.",
      },
      presentation: {
        title: "Team administration",
        refreshLabel: "Refresh team",
        emailLabel: "Team member",
        responsibilityLabel: "Responsibility",
        statusLabel: "Status",
        designatedLabel: "Default administrator",
        emptyMessage: "No active team assignments in this enterprise.",
        SUSPEND: "Suspend access",
        REVOKE: "Revoke access",
        RESUME: "Resume access",
        HANDOVER: "Make default administrator",
        WITHDRAW: "Withdraw invitation",
        reviewTitle: "Review team change",
        reviewMessage:
          "Confirm the selected team change. It does not reset credentials or affect customer participation.",
        confirmLabel: "Confirm change",
        cancelLabel: "Cancel",
        inspectLabel: "Inspect current state",
        retryLabel: "Resume same operation",
        uncertainMessage:
          "The change may have applied. Inspect current state before explicitly resuming the same operation. Do not submit another change.",
        pendingMessage:
          "A team operation is pending. New changes are unavailable until its outcome is reconciled.",
        successMessage:
          "The team operation completed. Current team state has been refreshed.",
        reconcileMessage:
          "Registration or membership reconciliation is still required for this assignment.",
        PENDING: "Invitation pending",
        ACTIVE: "Prepared",
        REGISTERED: "Registered",
        SUSPENDED: "Suspended",
        REVOKED: "Revoked",
      },
    },
    notifications: {
      enabled: false,
      qualified: false,
      timeoutMilliseconds: 10000,
      INVITATION: {
        templateCode: "profile.employee.invitation",
        purpose: "EMPLOYEE_INVITATION",
        locale: "en",
        nextStep:
          "Open your enterprise account page and verify the invited email to review access.",
      },
      ACCOUNT_READY: {
        templateCode: "profile.employee.accountReady",
        purpose: "EMPLOYEE_ACCOUNT_READY",
        locale: "en",
        nextStep:
          "Sign in to your enterprise using your existing account credentials.",
      },
    },
    registration: {
      enabled: {
        "$config": "env",
        "name": "NODICS_ENTERPRISE_ONBOARDING_ENABLED",
        "type": "boolean",
        "fallback": false
      },
      method: "PASSWORD",
      continuationSeconds: 1800,
      maximumInventoryPages: 100,
      pageSize: 100,
      maximumNameLength: 128,
      minimumPasswordLength: 12,
      maximumPasswordLength: { $config: "ref", path: "passwordLengthLimit" },
      requireDistributedRateLimit: true,
      inventoryQualified: {
        "$config": "env",
        "name": "NODICS_REGISTRATION_INVENTORY_QUALIFIED",
        "type": "boolean",
        "fallback": false
      },
      assignmentClaimIndexQualified: {
        "$config": "env",
        "name": "NODICS_REGISTRATION_CLAIM_INDEX_QUALIFIED",
        "type": "boolean",
        "fallback": false
      },
      rates: {
        request: { limit: 60, windowSeconds: 60 },
        email: { limit: 5, windowSeconds: 600 },
        complete: { limit: 10, windowSeconds: 600 },
      },
      mail: {
        templateCode: "profile.employee.emailVerification",
        purpose: "EMPLOYEE_EMAIL_VERIFICATION",
        locale: "en",
        timeoutMilliseconds: 10000,
      },
      endpoints: {
        start: "/nodics/profile/v0/enterprise-access/start",
        verify: "/nodics/profile/v0/enterprise-access/verify",
        resend: "/nodics/profile/v0/enterprise-access/resend",
        status: "/nodics/profile/v0/enterprise-access/status",
        complete: "/nodics/profile/v0/enterprise-access/register",
      },
      presentation: {
        title: "Join your enterprise",
        subtitle: "Verify your work email, then complete your employee account.",
        emailLabel: "Email address",
        emailHelp: "Use the address your enterprise administrator invited.",
        sendLabel: "Send verification code",
        codeLabel: "Verification code",
        codeHelp:
          "Enter the code from your email. You can paste the complete code.",
        verifyLabel: "Verify email",
        resendLabel: "Send a new code",
        statusLabel: "Check progress",
        restartLabel: "Start again",
        enterpriseLabel: "Enterprise",
        firstNameLabel: "First name",
        lastNameLabel: "Last name",
        passwordLabel: "Password",
        recoveryPasswordLabel: "Password you chose",
        recoveryPasswordHelp:
          "Enter the password from your original registration. Resuming setup does not change it.",
        passwordHelp:
          "Use at least 12 characters. When resuming, use the password you first submitted.",
        existingAccountMessage:
          "Use your existing account password to accept this enterprise invitation. Your account and password will stay unchanged.",
        existingPasswordLabel: "Existing account password",
        existingPasswordHelp: "Enter the password used for your original account.",
        acceptMembershipLabel: "Accept enterprise invitation",
        completeLabel: "Complete registration",
        retryLabel: "Resume registration",
        workingLabel: "Working…",
        signInLabel: "Sign in",
        recoveryLabel: "Forgot password",
        signInPath: "/login",
        recoveryPath: "/forgot-password",
        emailStep: "Verify email",
        detailsStep: "Your details",
        completeStep: "Access ready",
        sentMessage:
          "Your verification request has been accepted. Check your email; delivery may take a moment.",
        deliveryMessage:
          "We could not confirm delivery. Use Send a new code when the resend period has passed.",
        invalidCodeMessage:
          "That code was not accepted. Check the code and try again.",
        lockedCodeMessage:
          "This code can no longer be used. Request a new code when available.",
        resolvingMessage: "Email verified. Checking your enterprise invitation.",
        existingMessage:
          "You already have an account. Sign in rather than registering again. Enterprise membership remains separately authorised.",
        noInvitationMessage:
          "Your email is verified, but no eligible invitation is available. Ask your enterprise administrator to invite you.",
        completeMessage:
          "Registration is complete. Sign in to use your assigned enterprise access.",
        recoveryMessage:
          "Registration needs to finish. Your saved account will not be duplicated. Re-enter your original details and password to resume.",
        statusErrorMessage:
          "Progress could not be confirmed. Keep this page open and check again.",
      },
    },
    // Application intake is independent of approval execution. No enablement is inherited from SMTP.
    applications: {
      enabled: false,
      maximumChoices: 100,
      maximumNoteLength: 1000,
      pageSize: 25,
      allowedRoleCodes: [
        "OPERATOR",
        "VIEWER",
        "CONTENT_MANAGER",
        "MERCHANT_OPERATOR",
      ],
      reviewPermission: "profile.enterpriseAccess.search",
      submitPath: "/nodics/profile/v0/enterprise-access/apply",
      lifecycle: {
        qualified: false,
        maximumAttempts: 5,
        maximumHistoryBytes: 65536,
        expiryDays: null,
        withdrawPath: "/nodics/profile/v0/enterprise-access/withdraw-application",
      },
      presentation: {
        title: "Request enterprise access",
        description:
          "Choose your enterprise and submit your details for review. This does not create an active employee account.",
        enterpriseLabel: "Enterprise",
        noteLabel: "Message to your administrator",
        noteHelp:
          "Explain which team you are joining. Do not include passwords or sensitive documents.",
        submitLabel: "Submit for review",
        pendingTitle: "Application submitted",
        pendingMessage:
          "Your request is saved and awaiting administrator review. You cannot use employee functions until approval and account setup are complete.",
        previousTitle: "Your submitted applications",
        submittedLabel: "Submitted",
        deadlineLabel: "Deadline",
        pendingLabel: "Awaiting review",
        approvedLabel: "Approved; account setup pending",
        rejectedLabel: "Rejected",
        registeredLabel: "Account setup completed",
        withdrawnLabel: "Withdrawn",
        expiredLabel: "Expired",
        withdrawLabel: "Withdraw application",
        cancelLabel: "Cancel",
        withdrawConfirm:
          "Withdraw this application? It will no longer be eligible for approval.",
        resubmitLabel: "Verify email again to submit a new attempt",
        closedMessage:
          "This application is closed. Verify your email again to submit corrected details if the enterprise still accepts applications.",
        approvedMessage:
          "Your request is approved. Start again with email verification to complete account setup. Approval is not an active login.",
        rejectedMessage:
          "Your request was rejected. Contact the enterprise administrator. This decision grants no employee access.",
        reviewNotConfirmedMessage:
          "Your request is saved, but review startup is not confirmed. Contact your administrator; do not submit a duplicate request.",
      },
      reviewWorkspace: {
        id: "employee-applications",
        label: "Employee applications",
        icon: "users",
        sections: [
          {
            id: "pending-employee-applications",
            type: "listing",
            title: "Employee applications awaiting review",
            endpoint: {
              method: "GET",
              path: "/nodics/profile/v0/enterprise-access/applications",
              resultPath: "items",
            },
            columns: [
              { field: "name", label: "Applicant" },
              { field: "email", label: "Email" },
              { field: "enterpriseName", label: "Enterprise" },
              { field: "status", label: "Status" },
              { field: "submittedAt", label: "Submitted" },
              { field: "note", label: "Message" },
            ],
            filters: [],
          },
        ],
      },
      // Domain review policy is inert until the deployment qualifies Process and its runtime grants.
      review: {
        enabled: false,
        retirementQualified: false,
        operatorRecoveryQualified: false,
        recoveryPresentation: {
          title: "Application review recovery",
          inspectLabel: "Inspect",
          reviewTitle: "Review application recovery",
          RETRY_REVIEW_START: "Reconcile review start",
          RETRY_NOTIFICATION: "Reconcile decision notification",
          RETRY_REVIEW_RETIREMENT: "Reconcile closed review",
          confirmLabel: "Confirm",
          cancelLabel: "Cancel",
          uncertainMessage:
            "The outcome is unconfirmed. Inspect the application before another action.",
        },
        definitionCode: "profileEmployeeApplicationReview",
        definitionVersion: 1,
        connectionName: null,
        timeoutMilliseconds: 10000,
        decisionPermission: "profile.enterpriseAccess.assign",
        callbackPermission: "profile.enterpriseAccess.applyDecision",
        mail: {
          enabled: false,
          templateCode: "profile.employee.applicationOutcome",
          purpose: "EMPLOYEE_APPLICATION_OUTCOME",
          locale: "en",
          approvedNextStep:
            "Open Axis and complete your account setup. Approval alone does not create a login.",
          rejectedNextStep:
            "Contact your enterprise administrator for guidance. This decision grants no employee access.",
        },
      },
    },
    lifecycle: {
      employeeFields: ["name", "description", "active", "addresses", "contacts"],
      enterpriseFields: ["name", "description", "active", "addresses", "contacts"],
      maximumPrincipals: 100,
      maximumGroups: 100,
    },
  },

  principalAuthorizationScopes: {
    enabled: true,
    principalTypes: ["human", "service", "customer", "group"],
    effects: ["ALLOW", "DENY"],
    statuses: ["ACTIVE", "INACTIVE", "EXPIRED"],
    scopeTypes: [
      "RUNTIME_DEPLOYMENT",
      "RUNTIME_ENTERPRISE_RESOLUTION",
      "RUNTIME_CUSTOMER_EVIDENCE",
      "GLOBAL",
      "TENANT",
      "ENTERPRISE",
      "CATALOG",
      "CHANNEL",
      "STORE",
      "REGION",
      "BUSINESS_UNIT",
    ],
    inheritanceModes: ["DIRECT", "GROUP", "GROUP_AND_DESCENDANTS"],
    maximumAssignmentsPerPrincipal: 500,
    maximumScopeCodeLength: 128,
    defaultEffect: "ALLOW",
    defaultStatus: "ACTIVE",
    defaultInheritanceMode: "DIRECT",
  },

  profile: {
    loginIdFormat: "default",
    loginIdFormatValidators: {
      email: "DefaultLoginIdAsEmailValidatorService",
    },
    tenantProvisioning: {
      enabled: {
        $config: "env",
        name: "NODICS_TENANT_PROVISIONING_ENABLED",
        type: "boolean",
        fallback: false,
      },
      runtimeDeploymentBootstrapEnabled: true,
      runtimeRemoteModuleExtensions: [],
      permission: "profile.tenant.namespace.bind",
      inventoryPermission: "profile.enterprise.search",
    },
  },
  apiExposure: {
    categories: {
      profileEmployeeBrowserSession: {
        receiverSelectable: true,
        compatibilityEnabledConfig: "profileBrowserSession.enabled",
      },
      profileCustomerBrowserSession: {
        receiverSelectable: true,
        compatibilityEnabledConfig: "profileCustomerBrowserSession.enabled",
      },
      profileTenantProvisioning: {
        enabled: { $config: "ref", path: "profile.tenantProvisioning.enabled", fallback: false },
      },
      profileManagement: {
        enabled: true,
      },
      profileRegistration: {
        enabled: true,
      },
      profileEmployeeRecovery: {
        enabled: { $config: "ref", path: "profileEmployeeRecovery.enabled", fallback: false },
      },
      profileMembership: { enabled: false },
      profileTeam: {
        enabled: { $config: "ref", path: "enterpriseManagement.teamAdministration.enabled", fallback: false },
      },
      profileVerifiedContacts: { enabled: false },
      profileInternal: {
        receiverSelectable: true,
      },
    },
  },
  backofficeApplicationInitialization: {
    preparationReleases: {
      profile: {
        "profile:enterpriseRoles": {
          "kind": "Enterprise team roles",
          "required": true,
          "trigger": "USER"
        }
      },
    },
  },
  process: {
    actionAdapters: {
      definitions: {
        "profile.applyEmployeeApplicationDecision": {
          remote: {
            target: "profile",
            targetAuthority: { publication: "OPERATIONAL" },
            apiName: "/enterprise-access/applications/process-decision",
            reviewedOwnerRecord: true,
            requiresCompletedTask: true,
          },
        },
      },
    },
  },
};
