/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

"use strict";

/** @module eWaste/service/defaultEWasteAcceptanceReadinessService @description Owns eWaste channel, AI, media and accept/reject scenario readiness without calling external providers or moving authority into BackOffice. @owner eWaste @layer service @override Later layers may configure channel applications, credentials, provider adapters and media cleanup policy; readiness remains owner-owned and reports masked operator guidance only. */
module.exports = {
  /** Reads one layered configuration object without throwing when the runtime registry is unavailable. */
  config: function (key, tenant) {
    return (global.CONFIG && typeof CONFIG.get === "function" && CONFIG.get(key, tenant)) || {};
  },
  /** Checks whether an owner dependency is loaded in the current runtime. */
  hasService: function (name) {
    return !!(global.SERVICE && SERVICE[name]);
  },
  /** Uses Copilot's pure reference resolver and returns status only, never secret material or resolver diagnostics. */
  credentialReadiness: function (reference) {
    if (typeof reference !== "string" || !reference) return "UNCONFIGURED";
    const resolver = global.SERVICE && SERVICE.DefaultCopilotSecretResolverService;
    if (typeof resolver?.resolveReference !== "function") return "INSPECTION_UNAVAILABLE";
    try {
      const value = resolver.resolveReference(reference);
      return typeof value === "string" && value.length > 0 ? "CONFIGURED" : "UNCONFIGURED";
    } catch {
      return "INSPECTION_UNAVAILABLE";
    }
  },
  /** Builds one eWaste-owned readiness blocker with stable operator recovery fields. */
  blocker: function (code, severity, action, message, options) {
    options = options || {};
    return {
      blockerCode: code,
      code,
      severity: severity || "NEEDS_ATTENTION",
      ownerType: "EWASTE_ACCEPTANCE",
      source: "EWASTE_ACCEPTANCE_READINESS",
      action,
      message,
      disabledReason: options.disabledReason || message,
      suggestedAction: options.suggestedAction || action,
      businessImpact: options.businessImpact || "eWaste cannot complete a reliable customer acceptance scenario until this owner readiness issue is resolved.",
      recoveryHint: options.recoveryHint || options.suggestedAction || action,
      repair: {
        available: false,
        operation: options.repairOperation || "eWaste.acceptance.configure",
        action: options.repairAction || code,
        eligibility: "NOT_AVAILABLE",
        label: options.repairLabel || action,
      },
    };
  },
  /** Checks channel policy and obtains redacted enrollment readiness from a co-located Profile owner. */
  channelReadiness: async function (request = {}) {
    const channelOwner = global.SERVICE?.DefaultEWasteChannelAuthenticationService;
    let settings;
    try {
      settings = await channelOwner.configuration(request);
    } catch (_) {
      settings = {};
    }
    const channelConfig = settings.channelAuthentication || {};
    const telegram = (channelConfig.channels || {}).TELEGRAM || {};
    const profile = global.SERVICE && SERVICE.DefaultExternalIdentityService;
    const appCode = channelOwner?.applicationCode?.(settings, "TELEGRAM");
    const blockers = [];
    if (channelConfig.enabled !== true || telegram.enabled !== true) blockers.push(this.blocker(
      "EWASTE_TELEGRAM_CHANNEL_DISABLED",
      "NEEDS_ATTENTION",
      "Review Telegram channel admission for this eWaste application",
      "The Telegram launch channel is not enabled in the eWaste channel policy.",
      { recoveryHint: "Review the tenant’s eWaste journey policy and active Profile enrollment." }
    ));
    if (typeof appCode !== "string" || !appCode) blockers.push(this.blocker(
      "EWASTE_TELEGRAM_APPLICATION_MISSING",
      "NEEDS_ATTENTION",
      "Select the application for Telegram sign-in",
      "The Telegram channel has no selected application module or explicit Profile application reference."
    ));
    if (typeof telegram.seamlessSignIn !== "boolean") blockers.push(this.blocker(
      "EWASTE_TELEGRAM_CHANNEL_POLICY_INVALID",
      "NEEDS_ATTENTION",
      "Configure the Telegram sign-in mode as a boolean",
      "The Telegram seamless sign-in setting must be true or false, matching channel admission."
    ));
    const channelPolicyConfigured = blockers.length === 0;
    let inspection;
    if (profile && typeof appCode === "string" && appCode && typeof profile.inspectApplication === "function") {
      try {
        inspection = await profile.inspectApplication(
          appCode,
          request.authData?.entCode || request.entCode,
          request.authData?.tenant || request.tenant,
          "TELEGRAM"
        );
      } catch {
        // Profile diagnostics remain private. Report only inspection availability.
      }
    }
    const credentialReadinessStatus = profile
      ? inspection?.credentialReadinessStatus ?? "INSPECTION_UNAVAILABLE"
      : "REMOTE_OWNER_NOT_INSPECTED";
    const profileApplicationConfigured = inspection?.status === "ACTIVE";
    if (inspection?.status === "DISABLED") blockers.push(this.blocker(
      "PROFILE_EXTERNAL_IDENTITY_DISABLED",
      "NEEDS_ATTENTION",
      "Activate the Profile external application enrollment",
      "The Profile enrollment is disabled, so Telegram proof cannot be exchanged for a customer handoff.",
      { businessImpact: "Telegram users will be forced into reconnect/login paths even when their channel proof is valid." }
    ));
    if (inspection?.status === "MISSING") blockers.push(this.blocker(
      "PROFILE_EXTERNAL_APPLICATION_MISSING",
      "NEEDS_ATTENTION",
      "Enroll the application through Profile",
      "Profile has no external identity enrollment matching this application and enterprise."
    ));
    if (inspection?.status === "PROVIDER_MISMATCH") blockers.push(this.blocker(
      "PROFILE_EXTERNAL_PROVIDER_MISMATCH",
      "BLOCKED",
      "Align the Profile application provider with Telegram",
      "The configured Profile external-identity application is not mapped to the Telegram provider."
    ));
    if (credentialReadinessStatus === "UNCONFIGURED") blockers.push(this.blocker(
      "TELEGRAM_BOT_CREDENTIAL_MISSING",
      "NEEDS_ATTENTION",
      "Configure the Telegram bot credential through runtime configuration",
      "The Telegram bot credential reference is missing or unresolved.",
      { businessImpact: "Profile cannot verify Telegram launch assertions without the configured bot credential.",
        recoveryHint: "Use the governed credential source scoped to Profile verification and Communication delivery." }
    ));
    if (!profile || credentialReadinessStatus === "INSPECTION_UNAVAILABLE") blockers.push(this.blocker(
      "EWASTE_PROFILE_OWNER_READINESS_UNKNOWN",
      "NEEDS_ATTENTION",
      "Inspect Telegram configuration at the Profile owner",
      "Telegram verification configuration has not been inspected at its owning Profile runtime.",
      { recoveryHint: "Use the Profile owner's authorized enrollment inspection and a separate native acceptance check." }
    ));
    const profileConfigurationReady = profileApplicationConfigured && credentialReadinessStatus === "CONFIGURED";
    const profileOwnerReadinessStatus = !profile ? "REMOTE_OWNER_NOT_INSPECTED" :
      credentialReadinessStatus === "INSPECTION_UNAVAILABLE" ? "LOCAL_INSPECTION_UNAVAILABLE" :
        profileConfigurationReady ? "LOCAL_CONFIGURATION_READY" : "LOCAL_CONFIGURATION_REQUIRED";
    if (!this.hasService("DefaultEWasteChannelAuthenticationService")) blockers.push(this.blocker(
      "EWASTE_CHANNEL_SERVICE_UNAVAILABLE",
      "BLOCKED",
      "Start the eWaste channel authentication service",
      "The eWaste channel authentication service is not available in this runtime."
    ));
    if (!this.hasService("DefaultModuleService")) blockers.push(this.blocker(
      "MODULE_SERVICE_UNAVAILABLE",
      "BLOCKED",
      "Start runtime module invocation support",
      "eWaste cannot invoke Profile or Media owner APIs without the module service."
    ));
    return {
      configured: blockers.length === 0 && profileConfigurationReady,
      channelPolicyConfigured,
      profileOwnerReadinessStatus,
      credentialReadinessStatus,
      blockers,
      applicationCode: appCode || null,
      seamlessSignIn: telegram.seamlessSignIn === true,
      profileApplicationConfigured: profile ? profileApplicationConfigured : null,
      credentialReferenceConfigured: profile ? inspection?.credentialReferenceConfigured === true : null,
    };
  },
  /** Inspects the same Waste photo selection used by recognition, with local credential presence only. */
  imageAnalysisReadiness: async function (request) {
    const tenant = request?.tenant || request?.authData?.tenant;
    const metadata = this.config("wasteSubmission", tenant).metadataSuggestion || {};
    const maximumPhotoBytes = this.config("eWaste", tenant).preparation?.maximumPhotoBytes;
    const maximumPhotoBytesConfigured = Number.isSafeInteger(maximumPhotoBytes) && maximumPhotoBytes > 0;
    const blockers = [];
    [
      "DefaultEWasteSubmissionPreparationService",
      "DefaultWasteMetadataAnalysisService",
      "DefaultWasteItemDescriptorService",
      "DefaultWastePersistenceService",
      "DefaultModuleService",
    ].forEach(name => {
      if (!this.hasService(name)) blockers.push(this.blocker(
        "EWASTE_IMAGE_SERVICE_UNAVAILABLE",
        "BLOCKED",
        "Start eWaste image preparation dependencies",
        name + " is not available for customer photo preparation.",
        { repairAction: "START_IMAGE_PREPARATION_DEPENDENCIES" }
      ));
    });
    const dependenciesReady = blockers.length === 0;
    if (!maximumPhotoBytesConfigured) blockers.push(this.blocker(
      "EWASTE_IMAGE_PREPARATION_LIMIT_MISSING",
      "NEEDS_ATTENTION",
      "Configure the bounded eWaste photo preparation limit",
      "The customer photo preparation limit is missing or invalid."
    ));
    const manualReviewFallbackReady = metadata.manualReviewFallback === true && !!metadata.fallbackItemTypeCode;
    if (!manualReviewFallbackReady) blockers.push(this.blocker(
      "EWASTE_IMAGE_MANUAL_FALLBACK_MISSING",
      "NEEDS_ATTENTION",
      "Configure a manual-review image-analysis fallback",
      "Image analysis does not have a configured manual-review fallback item type."
    ));
    if (!Array.isArray(metadata.allowedFamilyCodes) || metadata.allowedFamilyCodes.length === 0) blockers.push(this.blocker(
      "EWASTE_IMAGE_ALLOWED_FAMILIES_MISSING",
      "NEEDS_ATTENTION",
      "Configure supported eWaste item families",
      "Image analysis is missing the allowed eWaste item family list."
    ));

    let selection;
    try {
      const provider = SERVICE.DefaultWastePhotoMetadataProviderService;
      const { settings } = await provider.settingsFor({ ...request, tenant },
        original => SERVICE.DefaultEWasteJourneyService.photoMetadataConsent(original));
      selection = provider.resolve(settings, this.config("copilot", tenant).providers);
    } catch {
      // The reported blocker is bounded and never includes selection diagnostics.
    }
    if (!selection) blockers.push(this.blocker(
      "EWASTE_IMAGE_PROVIDER_NOT_CONFIGURED",
      "NEEDS_ATTENTION",
      "Configure the Waste photo recognition provider",
      "The selected Waste photo policy, adapter or profile cannot prepare a recognition request."
    ));

    const credentialStatus = selection?.credentialReference != null
      ? this.credentialReadiness(selection.credentialReference)
      : selection ? "NOT_REQUIRED" : "NOT_INSPECTED";
    if (credentialStatus === "UNCONFIGURED") blockers.push(this.blocker(
      "EWASTE_IMAGE_CREDENTIAL_MISSING",
      "NEEDS_ATTENTION",
      "Configure the Waste photo recognition credential",
      "The selected photo recognition credential is unavailable."
    ));
    if (credentialStatus === "INSPECTION_UNAVAILABLE") blockers.push(this.blocker(
      "EWASTE_IMAGE_CREDENTIAL_INSPECTION_UNAVAILABLE",
      "NEEDS_ATTENTION",
      "Inspect the photo recognition credential at the provider owner",
      "The selected photo recognition credential could not be inspected."
    ));
    return {
      configured: dependenciesReady && maximumPhotoBytesConfigured && !!selection &&
        ["CONFIGURED", "NOT_REQUIRED"].includes(credentialStatus),
      blockers,
      manualReviewFallbackReady,
    };
  },
  /** Inspects the selected OpenAI assessment path independently from photo recognition and the WARM fallback. */
  environmentalAssessmentReadiness: async function (request) {
    const tenant = request?.tenant || request?.authData?.tenant;
    const blockers = [];
    const submission = global.SERVICE?.DefaultWasteSubmissionOperationService;
    if (submission?.requiresEnvironmentalAssessment?.(tenant) !== true) blockers.push(this.blocker(
      "EWASTE_ENVIRONMENTAL_ASSESSMENT_NOT_REQUIRED",
      "NEEDS_ATTENTION",
      "Require environmental assessment before submit",
      "eWaste submissions are not configured to require environmental impact assessment before submit."
    ));

    const services = global.SERVICE || {};
    const calculation = services.DefaultWasteImpactCalculationService;
    const assessment = services.DefaultEWasteOpenAiImpactProviderService;
    let selection, selectedAssessmentReady = false;
    try {
      const settings = await calculation.settingsForStoredProfile(request, {
        providerService: "DefaultEWasteOpenAiImpactProviderService",
      });
      if (calculation.provider(settings) === assessment) {
        selection = assessment.selectProvider(settings, this.config("copilot", tenant).providers);
        assessment.qualifyProvider(selection);
        selectedAssessmentReady = true;
      }
    } catch {
      // Configuration checks must never surface provider diagnostics or call transport.
    }
    const effective = selection?.effective, adapter = effective?.adapter;
    const credentialRef = adapter?.credential?.secretRef;
    const credentialReadinessStatus = this.credentialReadiness(credentialRef);
    if (!effective?.profile || !adapter || (adapter.enabled === true && !selectedAssessmentReady)) blockers.push(this.blocker(
      "EWASTE_OPENAI_ASSESSMENT_PROFILE_MISSING",
      "NEEDS_ATTENTION",
      "Configure the OpenAI environmental assessment profile",
      "The selected eWaste OpenAI environmental assessment adapter or profile is unavailable or incomplete."
    ));
    if (adapter && adapter.enabled !== true) blockers.push(this.blocker(
      "EWASTE_OPENAI_ADAPTER_DISABLED",
      "NEEDS_ATTENTION",
      "Enable the configured OpenAI provider adapter when AI assessment is required",
      "The configured OpenAI adapter is disabled.",
      { businessImpact: "AI-assisted environmental assessment is not ready." }
    ));
    if (adapter?.enabled === true && credentialReadinessStatus === "UNCONFIGURED") blockers.push(this.blocker(
      "EWASTE_OPENAI_CREDENTIAL_MISSING",
      "NEEDS_ATTENTION",
      "Configure the OpenAI credential reference",
      "The configured OpenAI credential reference is unresolved.",
      { recoveryHint: "Provide the configured secret reference through private layered configuration or persisted runtime configuration; readiness only reports presence." }
    ));
    if (adapter?.enabled === true && credentialReadinessStatus === "INSPECTION_UNAVAILABLE") blockers.push(this.blocker(
      "EWASTE_OPENAI_CREDENTIAL_INSPECTION_UNAVAILABLE",
      "NEEDS_ATTENTION",
      "Inspect credential resolution at the Copilot provider owner",
      "The configured provider credential could not be inspected.",
      { recoveryHint: "Restore the Copilot owner's credential resolver and inspect readiness again. No provider request was made." }
    ));
    return {
      configured: selectedAssessmentReady && credentialReadinessStatus === "CONFIGURED",
      blockers,
      openAiCredentialReferenceConfigured: !!credentialRef,
      openAiCredentialReadinessStatus: credentialReadinessStatus,
    };
  },
  /** Reports draft, rejected and accepted media lifecycle policy readiness. */
  mediaLifecycleReadiness: function (tenant) {
    const policy = ((this.config("eWaste", tenant).acceptanceReadiness || {}).draftMedia) || {};
    const blockers = [];
    if (!this.hasService("DefaultEWasteSubmissionPreparationService")) blockers.push(this.blocker(
      "EWASTE_DRAFT_MEDIA_PREPARATION_UNAVAILABLE",
      "BLOCKED",
      "Start eWaste submission preparation",
      "Draft customer media cannot be attached because the eWaste preparation service is unavailable."
    ));
    if (!policy.rejectedCleanupStatus) blockers.push(this.blocker(
      "EWASTE_REJECTED_DRAFT_CLEANUP_POLICY_MISSING",
      "NEEDS_ATTENTION",
      "Configure rejected draft media cleanup policy",
      "Rejected or abandoned eWaste draft media cleanup policy is not declared."
    ));
    const cleanup = SERVICE.DefaultEWasteDraftMediaRetentionService?.readiness?.(tenant) || {
      ownerInspectionCapabilityAvailable: false, ownerCleanupCapabilityAvailable: false,
      inspectionEnabled: false, dryRunOnly: true, executionEnabled: false, deletionEnabled: false,
      executionSupported: false, retentionPolicyConfigured: false,
      retentionApprovalStatus: "NOT_ESTABLISHED", schedulerActivationStatus: "UNKNOWN_NOT_PROVISIONED_BY_EWASTE",
      permanentDemoDataPolicy: "PRESERVE_OWNER_DATA_PACKS_UNCONDITIONALLY",
      packProvenanceStatus: "UNAVAILABLE_THROUGH_SCOPED_WASTE_CONTRACT",
    };
    if (!cleanup.retentionPolicyConfigured || cleanup.retentionApprovalStatus !== "APPROVED") blockers.push(this.blocker(
      "EWASTE_DRAFT_MEDIA_RETENTION_DECISION_REQUIRED",
      "NEEDS_ATTENTION",
      "Review separate abandoned, rejected and replaced media retention policies",
      "User-created abandoned drafts require a future retention decision. Permanent owner /data demo packs must be preserved; configuration is not approval."
    ));
    if (!cleanup.executionSupported) blockers.push(this.blocker(
      "EWASTE_DRAFT_MEDIA_CLEANUP_CONTRACT_UNQUALIFIED",
      "NEEDS_ATTENTION",
      "Qualify exact protected Media cleanup before scheduling deletion",
      "Only read-only inspection is supported. Media cleanup cannot yet fence Waste references and retained evidence for exact resumable deletion."
    ));
    return {
      configured: blockers.length === 0,
      blockers,
      draftPhotoRetentionStatus: policy.retentionStatus || "NOT_DECLARED",
      rejectedDraftCleanupStatus: policy.rejectedCleanupStatus || "NOT_DECLARED",
      acceptedEvidenceRetentionStatus: policy.acceptedEvidenceRetentionStatus || "NOT_DECLARED",
      customerUploadPathReady: this.hasService("DefaultModuleService"),
      cleanup,
    };
  },
  /** Checks service/config prerequisites for governed accept and reject scenarios. */
  scenarioReadiness: function (tenant) {
    const required = [
      "DefaultEWasteExperienceService",
      "DefaultWasteVerificationOperationService",
      "DefaultEWasteRewardAssessmentOperationService",
      "DefaultWasteImpactAssessmentService",
      "DefaultEWasteOutcomeCommunicationService",
    ];
    const blockers = [];
    required.forEach(name => {
      if (!this.hasService(name)) blockers.push(this.blocker(
        "EWASTE_ACCEPT_REJECT_SERVICE_UNAVAILABLE",
        "BLOCKED",
        "Start eWaste accept/reject scenario dependencies",
        name + " is not available for governed accept/reject scenario readiness.",
        { repairAction: "START_ACCEPT_REJECT_DEPENDENCIES" }
      ));
    });
    const policy = (this.config("eWaste", tenant).acceptanceReadiness || {}).scenarios || {};
    const dependenciesReady = blockers.length === 0;
    const acceptEnabled = policy.accept?.enabled === undefined || policy.accept.enabled === true;
    const rejectEnabled = policy.reject?.enabled === undefined || policy.reject.enabled === true;
    if (!acceptEnabled) blockers.push(this.blocker(
      "EWASTE_ACCEPT_SCENARIO_DISABLED",
      "NEEDS_ATTENTION",
      "Enable the accepted-asset scenario readiness gate",
      "Accepted-asset scenario validation is disabled by eWaste readiness policy."
    ));
    if (!rejectEnabled) blockers.push(this.blocker(
      "EWASTE_REJECT_SCENARIO_DISABLED",
      "NEEDS_ATTENTION",
      "Enable the rejected-asset scenario readiness gate",
      "Rejected-asset scenario validation is disabled by eWaste readiness policy."
    ));
    return {
      configured: blockers.length === 0,
      blockers,
      acceptScenarioReady: dependenciesReady && acceptEnabled,
      rejectScenarioReady: dependenciesReady && rejectEnabled,
    };
  },
  /** Require the same signed operator and scope when BackOffice calls the owner in-process. */
  readiness: async function (request) {
    const definition = require("../router/routers").eWaste.experience.acceptanceReadiness;
    const security = SERVICE.DefaultSecuredRequestPipelineService;
    if (!security?.allowsHumanRoute?.(request, definition) ||
        (request.router && !security.allowsHumanRoute(request, request.router)))
      throw new CLASSES.NodicsError("ERR_AUTH_00003", "An authorized readiness operator is required");
    const channel = await this.channelReadiness(request);
    const image = await this.imageAnalysisReadiness(request);
    const assessment = await this.environmentalAssessmentReadiness(request);
    const tenant = request?.authData?.tenant || request?.tenant;
    const media = this.mediaLifecycleReadiness(tenant);
    const scenarios = this.scenarioReadiness(tenant);
    const blockers = [].concat(channel.blockers, image.blockers, assessment.blockers, media.blockers, scenarios.blockers);
    return {
      contractVersion: 1,
      source: "EWASTE_ACCEPTANCE_READINESS",
      ownerModule: "eWaste",
      businessStatus: blockers.some(blocker => blocker.severity === "BLOCKED") ? "BLOCKED" :
        blockers.length ? "NEEDS_ATTENTION" : "READY",
      summary: {
        telegramChannelConfigured: channel.configured,
        telegramChannelPolicyConfigured: channel.channelPolicyConfigured,
        telegramCredentialReadinessStatus: channel.credentialReadinessStatus,
        profileOwnerReadinessStatus: channel.profileOwnerReadinessStatus,
        profileExternalIdentityConfigured: channel.profileApplicationConfigured,
        customerAccountLinkReady: channel.configured,
        imageAnalysisConfigured: image.configured,
        manualReviewFallbackReady: image.manualReviewFallbackReady,
        openAiEnvironmentalAssessmentConfigured: assessment.configured,
        openAiCredentialReferenceConfigured: assessment.openAiCredentialReferenceConfigured,
        openAiCredentialReadinessStatus: assessment.openAiCredentialReadinessStatus,
        draftPhotoRetentionStatus: media.draftPhotoRetentionStatus,
        rejectedDraftCleanupStatus: media.rejectedDraftCleanupStatus,
        draftMediaCleanup: media.cleanup,
        acceptedEvidenceRetentionStatus: media.acceptedEvidenceRetentionStatus,
        acceptScenarioReady: scenarios.acceptScenarioReady,
        rejectScenarioReady: scenarios.rejectScenarioReady,
        blockerCount: blockers.length,
      },
      blockers,
      nextAction: blockers.length ? "Open eWaste configuration/readiness guidance and resolve the listed owner blockers." :
        "eWaste channel, AI, media and accept/reject scenario prerequisites are ready.",
    };
  },
};
