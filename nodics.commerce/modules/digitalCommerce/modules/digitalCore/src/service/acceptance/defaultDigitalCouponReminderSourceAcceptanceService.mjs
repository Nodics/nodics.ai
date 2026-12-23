/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
/**
 * @module digitalCore/acceptance/defaultDigitalCouponReminderSourceAcceptanceService
 * @description Verifies reviewed reminder-source eligibility through Digital's private owner API; delivery
 *   remains Communication-owned.
 * @layer service
 * @owner digitalCore
 * @override Extend the runner through its existing acceptance inputs and preserve the digitalCore receiver
 *   checks.
 */
import { isDeepStrictEqual as same } from 'node:util';
import { pathToFileURL } from 'node:url';
import releases from '../../../../../../../../nodics.foundation/modules/nData/nImport/import/src/service/release/defaultDataReleaseService.js';
import receiverApprovals from '../../../../../../../../nodics.foundation/modules/nAuth/src/service/identity/defaultRuntimeReceiverApprovalService.js';
import routerAdmission from '../../../../../../../../nodics.foundation/modules/nRouter/src/service/request/defaultRequestHandlerPipelineService.js';
import templateOwner from '../../../../../../../../nodics.communication/modules/commsCore/src/service/defaultCommunicationTemplateService.js';
import serviceTokens from '../../../../../../../../nodics.foundation/modules/nAuth/src/service/identity/defaultServiceTokenService.js';
import manifestSource from '../../../../../../../../nodics.foundation/modules/nTooling/src/service/project/defaultProjectDataManifestService.js';
import properties from '../../../config/properties.js';
import schemas from '../../schemas/schemas.js';
import { createAcceptanceContext, isVerifiedNativeAcceptanceEndpoint, unwrapAcceptanceOwnerData } from '../../../../../../../../nodics.foundation/modules/nTooling/src/service/project/defaultProjectAcceptanceService.mjs';
import { projectEndpointUrl, projectRuntimeAcceptanceContext } from '../../../../../../../../nodics.foundation/modules/nTooling/src/service/project/defaultProjectEnvironmentConfigurationService.mjs';
const defaultAcceptanceName = 'digitalCouponReminderSource';
const object = value => value && typeof value === 'object' && !Array.isArray(value);
const id = value => typeof value === 'string' && /^[A-Za-z0-9][A-Za-z0-9_.:@-]{0,191}$/.test(value);
const required = (condition, code) => { if (!condition) throw Object.assign(new Error(code), { code }); };
function unwrap(value) {
  return unwrapAcceptanceOwnerData(value);
}
export function selectDigitalCouponReminderSourceAcceptance(profiles, name = defaultAcceptanceName) {
  required(object(profiles) && Object.hasOwn(profiles, name), 'DIGITAL_REMINDER_ACCEPTANCE_UNAVAILABLE'); return profiles[name];
}
export function digitalCouponReminderSourceAcceptanceArgument(args = []) { const values = args.filter(value => value.startsWith('--acceptance='));
  required(values.length <= 1, 'ONE_ACCEPTANCE_SELECTION_REQUIRED'); const name = values[0]?.slice(13) || defaultAcceptanceName;
  required(/^[A-Za-z][A-Za-z0-9_]{0,127}$/.test(name), 'ACCEPTANCE_NAME_INVALID'); return name; }
function input(options) {
  required(options.execute === true, 'EXPLICIT_EXECUTION_REQUIRED'); let url;
  try { url = new URL(options.baseUrl); } catch { required(false, 'LOCAL_HTTP_TARGET_REQUIRED'); }
  required(isVerifiedNativeAcceptanceEndpoint(url), 'LOCAL_HTTP_TARGET_REQUIRED');
  const selection = structuredClone(options.selection), keys = ['contractVersion', 'approvalReference', 'tenant', 'runtimeEnterpriseCode', 'sources'];
  required(object(selection) && Object.keys(selection).length === keys.length && keys.every(key => Object.hasOwn(selection, key)) &&
    selection.contractVersion === 1 && ['approvalReference', 'tenant', 'runtimeEnterpriseCode'].every(key => id(selection[key])) &&
    Array.isArray(selection.sources) && selection.sources.length > 0, 'REVIEWED_REMINDER_SELECTION_REQUIRED');
  const policy = { ...properties.tooling.commands['acceptance:digital-coupon-reminder-source'].policy, ...(options.policy || {}) };
  required(object(policy) && Object.keys(policy).length === 2 && Number.isSafeInteger(policy.requestTimeoutMs) &&
    policy.requestTimeoutMs >= 1 && policy.requestTimeoutMs <= 300000 && Number.isSafeInteger(policy.maximumSources) &&
    policy.maximumSources >= 1 && policy.maximumSources <= 1000 && selection.sources.length <= policy.maximumSources,
  'DIGITAL_REMINDER_ACCEPTANCE_POLICY_REQUIRED');
  const seen = new Set();
  for (const source of selection.sources) {
    const sourceKeys = ['enterpriseCode', 'entitlementCode', 'occurrenceKey', 'eligible'];
    required(object(source) && Object.keys(source).length === sourceKeys.length && sourceKeys.every(key => Object.hasOwn(source, key)) &&
      id(source.enterpriseCode) && id(source.entitlementCode) && /^COUPON_EXPIRY_[a-f0-9]{64}$/.test(source.occurrenceKey) &&
      typeof source.eligible === 'boolean' && !seen.has(source.occurrenceKey), 'REVIEWED_REMINDER_SOURCE_REQUIRED'); seen.add(source.occurrenceKey);
  }
  const session = options.session; required(object(session) && Object.keys(session).length === 2 &&
    /^Bearer [^\s]{1,16384}$/i.test(session.authorization || '') && session.enterpriseCode === selection.runtimeEnterpriseCode,
  'ORIGINAL_REMINDER_SERVICE_SESSION_REQUIRED');
  return { selection, policy, session, baseUrl: url.origin };
}
export async function runDigitalCouponReminderSourceAcceptance(options = {}) {
  const { selection: s, policy, session, baseUrl } = input(options), fetchRequest = options.fetch || globalThis.fetch, evidence = [];
  for (const expected of s.sources) {
    const body = { channel: 'IN_APP', enterpriseCode: expected.enterpriseCode, entitlementCode: expected.entitlementCode,
      occurrenceKey: expected.occurrenceKey };
    let response; try { response = await fetchRequest(new URL('/nodics/digitalCore/v0/internal/coupons/reminder-source', baseUrl), {
      method: 'POST', redirect: 'error', cache: 'no-store', signal: AbortSignal.timeout(policy.requestTimeoutMs),
      headers: { Accept: 'application/json', 'Content-Type': 'application/json', tenant: s.tenant,
        'x-enterprise-code': session.enterpriseCode, Authorization: session.authorization,
        'x-correlation-id': s.approvalReference }, body: JSON.stringify(body),
    }); } catch { required(false, 'HTTP_OUTCOME_UNCONFIRMED'); }
    let value; try { value = await response.json(); } catch { required(false, 'OWNER_RESPONSE_INVALID'); }
    required(response.ok, 'HTTP_' + response.status); const result = unwrap(value);
    required(result.contractVersion === 1 && result.tenant === s.tenant && result.sourceModule === 'digitalCore' &&
      result.sourceType === 'DIGITAL_COUPON_EXPIRING' && same(result.source, body) &&
      result.eligible === expected.eligible && (!result.eligible || object(result.ownerRef) &&
        Number.isFinite(Date.parse(result.expiresAt)) && Date.parse(result.expiresAt) > Date.now()), 'REMINDER_SOURCE_UNCONFIRMED');
    evidence.push({ enterpriseCode: expected.enterpriseCode, entitlementCode: expected.entitlementCode,
      occurrenceKey: expected.occurrenceKey, eligible: result.eligible });
  }
  return { contractVersion: 1, state: 'PASSED', approvalReference: s.approvalReference, sources: evidence,
    deliveryQualified: false, deliveryOwner: 'communication' };
}
export async function runConfiguredDigitalCouponReminderSourceAcceptance(options = {}) {
  const context = await createAcceptanceContext(options);
  const receiver = options.selection && options.configuration
    ? { properties: options.configuration }
    : projectRuntimeAcceptanceContext(context.projectRoot, context.configuration, { role: 'COMMERCE' }, context.environment, [options.acceptanceName || defaultAcceptanceName]);
  const selection = options.selection || selectDigitalCouponReminderSourceAcceptance(receiver.acceptance, options.acceptanceName || defaultAcceptanceName);
  const raw = context.environment.NODICS_DIGITAL_REMINDER_SOURCE_TOKEN || '';
  const session = options.session || { authorization: raw.startsWith('Bearer ') ? raw : raw ? 'Bearer ' + raw : '',
    enterpriseCode: selection.runtimeEnterpriseCode };
  return runDigitalCouponReminderSourceAcceptance({ ...options, selection, session,
    policy: { ...(receiver.properties.tooling?.commands?.['acceptance:digital-coupon-reminder-source']?.policy || {}), ...options.policy },
    baseUrl: options.baseUrl || projectEndpointUrl(context.configuration, { role: 'COMMERCE' }, 'backends', 'secure') });
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (process.argv.includes('--help')) console.log('acceptance:digital-coupon-reminder-source --execute [--acceptance=<name>]; source-only qualification using NODICS_DIGITAL_REMINDER_SOURCE_TOKEN; Communication delivery is separate.');
  else runConfiguredDigitalCouponReminderSourceAcceptance({ execute: process.argv.includes('--execute'),
    acceptanceName: digitalCouponReminderSourceAcceptanceArgument(process.argv.slice(2)) })
    .then(result => console.log(JSON.stringify(result))).catch(error => { console.error(error.message); process.exitCode = 1; });
}


/** Source-only reminder relationship inspection; runtime readiness and delivery receipts remain independent. */
const reminderTemplate = "DIGITAL_COUPON_EXPIRING_IN_APP";
const reminderAction = Object.freeze({ moduleName: "digitalCore", operation: "couponExpirySweep" });

/** Digital's workflow, trigger and inactive schedule are explicit owner releases discoverable on the Process receiver. */
export const reminderJobReleases = ["couponReminderWorkflow", "couponReminderTrigger", "couponReminderSchedule"]
  .map(sectionCode => ({ moduleName: "digitalCore", sectionCode, dataType: "init" }));

function sourceRecords(source) {
  if (source?.selectionPolicy !== "EXPLICIT") return [];
  const snapshot = manifestSource.readReleasePayloads(source.moduleRoot, source.sectionCode);
  if (snapshot.release.checksum !== source.checksum || snapshot.release.version !== source.version)
    throw new Error("Reminder release changed after receiver discovery");
  return Object.values(snapshot.records);
}

export function selectedCouponReminderJobs(sources = []) {
  const [workflow, triggerData, scheduleData] = reminderJobReleases.map(({ moduleName, sectionCode }) => {
    const matches = sources.filter(item => item.moduleName === moduleName && item.sectionCode === sectionCode &&
      item.dataType === "init" && item.capability?.code === "digitalCouponReminders");
    const values = matches.length === 1 ? sourceRecords(matches[0]) : [];
    return values.length === 1 ? values[0] : {};
  });
  const trigger = triggerData.record1, job = scheduleData.record1;
  const definition = workflow.definitions?.find(row => row.code === trigger?.definitionCode);
  if (!trigger || !job || !definition?.graph.nodes.some(node => node.type === "ACTION" &&
      node.action?.moduleName === reminderAction.moduleName && node.action.operation === reminderAction.operation) ||
      trigger.triggerType !== "CRON" || job.jobDetail?.processTrigger?.triggerCode !== trigger.code ||
      trigger.cronJobCode !== job.code) return [];
  return [job];
}

function sourcePolicy(source, tenant, identity, moduleName, scopeCode) {
  if (source?.selectionPolicy !== "EXPLICIT" || source.dataType !== "sample" || !identity) return [];
  const receiver = { project: identity.projectCode, environment: identity.environmentCode, server: identity.serverCode };
  const { payload } = source;
  let policies;
  if ([3, 4].includes(payload?.contractVersion)) {
    // The independent nImport projection has verified this source against its own receiver's topology.
    if (!same(source.reviewedReceiver, { ...receiver, payloadDigest: receiverApprovals.digest(payload) }) ||
        !releases.matchesContributionTenant(payload, tenant, { portable: true })) return [];
    policies = payload.contractVersion === 4 ? source.reviewedPolicies : payload.policies;
    if (!Array.isArray(policies) || policies.length !== payload.policies.length ||
        policies.some((policy, index) => {
          const original = payload.policies[index];
          return policy.moduleName !== original.moduleName || policy.scopeCode !== original.scopeCode ||
            policy.action !== original.action || policy.digest !== original.digest ||
            (policy.action === "ADOPT" && receiverApprovals.digest(policy.entries) !== original.digest);
        })) return [];
  } else policies = receiverApprovals.sourcePolicies(payload, tenant, receiver, releases);
  const selected = policies.find(row => row.moduleName === moduleName && row.scopeCode === scopeCode);
  return selected?.action === "ADOPT" ? selected.entries : [];
}

function callerSubjects(entries, tenant, identity) {
  if (!identity || !["projectCode", "environmentCode", "serverCode", "instanceCode"].every(key => id(identity[key]))) return [];
  const assignment = identity.assignmentCode || serviceTokens.runtimeDeploymentGrantCode(identity.environmentCode, identity.serverCode);
  return entries.filter(row => row?.tenant === tenant && row.assignmentCode === assignment &&
    ["projectCode", "environmentCode", "serverCode", "instanceCode"].every(key => row[key] === identity[key]) &&
    [row.principalEnterpriseCode, row.enterpriseCode, row.serviceId].every(id))
    .map(row => ({ principal: row.principalEnterpriseCode, enterprise: row.enterpriseCode, serviceId: row.serviceId }));
}

function templateSourceMatches(source, tenant, digitalPolicy, communication, digitalModule) {
  if (!digitalModule || !digitalPolicy || communication?.templateResources?.modules?.digitalCore === false ||
      communication?.templateResources?.enabled !== true) return false;
  // Verify Digital's packaged resource independently of any historical import. Installed overrides and delivery require their own qualification.
  const owner = Object.create(templateOwner);
  owner.layers = () => [{ name: "digitalCore", path: digitalModule.moduleRoot }];
  const resource = owner.resolve({ templateCode: reminderTemplate, channel: digitalPolicy.channel, locale: digitalPolicy.locale },
    { ...communication, templateResources: { ...communication.templateResources,
      selections: { ...communication.templateResources.selections, [reminderTemplate]: true } } }, "digitalCore");
  if (source === undefined) return resource?.ownerModule === "digitalCore" &&
    resource.requiresSelection === true && resource.purpose === "DIGITAL_COUPON_EXPIRING" &&
    resource.sourceModules.includes("digitalCore") && resource.channel === "IN_APP" &&
    /^[a-f0-9]{64}$/.test(resource.resourceIdentity.checksum);
  // A supplied historical selection must still match its exact source and scope.
  const rows = sourceRecords(source).flatMap(Object.values);
  const parents = rows.filter(row => row?.tenant === tenant && row.code === reminderTemplate);
  if (parents.length !== 1) return false;
  const [parent] = parents;
  const versions = rows.filter(row => row?.tenant === tenant && row.templateCode === parent.code &&
    row.version === parent.currentVersion && row.channel === "IN_APP" && row.locale === digitalPolicy?.locale);
  const [version] = versions;
  return resource?.ownerModule === "digitalCore" && resource.version === parent.currentVersion && parent.status === "ACTIVE" && parent.active === true && parent.purpose === "DIGITAL_COUPON_EXPIRING" &&
    parent.channels?.includes("IN_APP") && parent.sourceModules?.includes("digitalCore") && versions.length === 1 &&
    version.status === "ACTIVE" && version.active === true && version.resourceCode === reminderTemplate &&
    version.checksum === resource.resourceIdentity.checksum;
}

function couponReminderBindings(process, commerce, platform, sources, selection) {
  const tenant = selection?.tenant || process.properties.defaultTenant;
  const processId = process.properties.runtimeIdentity, commerceId = commerce.properties.runtimeIdentity;
  const profileId = platform.properties.runtimeIdentity, digitalPolicy = commerce.properties.digitalCore?.couponReminders?.delivery;
  const subjects = [["sourceCallers", profileId], ["sweepCallers", processId], ["dispatchCallers", processId]]
    .map(([scope, identity]) => callerSubjects(
      sourcePolicy(sources.digital, tenant, commerceId, "digitalCore", scope), tenant, identity));
  const hasBusinessScope = enterprise => subjects.every(group => group.some(row => row.enterprise === enterprise));
  const requestedScopes = selection?.sources;
  const digitalScopeSelected = selection ? Array.isArray(requestedScopes) && requestedScopes.length > 0 &&
    requestedScopes.every(expected => hasBusinessScope(expected.enterpriseCode) &&
      subjects[0].some(row => row.principal === selection.runtimeEnterpriseCode && row.enterprise === expected.enterpriseCode)) :
    subjects[0].some(row => hasBusinessScope(row.enterprise));
  const communication = process.properties.communication;
  // Fresh source checks establish availability only. A historic selection must still match its exact sender.
  const senderMatches = !Object.hasOwn(sources, "communication") ||
    sourcePolicy(sources.communication, tenant, processId, "commsSchema", "intentSources").includes("digitalCore");
  const hasOwner = (runtime, name) => runtime.ownershipEvidence?.registrations?.some(row =>
    row.moduleName === name && row.clientCallable === true) === true;
  // A fresh deployment has no caller Sample. Check only whether all three choices can be
  // resolved. The signed operations still have to prove each installed Enterprise decision.
  const definitions = schemas.digitalCore.digitalCoreDelegationControl.delegationActions;
  const available = [["sourceCallers", platform], ["sweepCallers", process], ["dispatchCallers", process]]
    .every(([scope, caller]) => {
      const definition = definitions[scope];
      const choice = definition?.choices?.[0];
      return definition?.receiver === commerce.properties.runtimeRole?.publication &&
        definition.choices.length === 1 && choice.enterprise === true &&
        choice.publication === caller.properties.runtimeRole?.publication &&
        caller.ownershipEvidence?.registrations?.filter(row => row.moduleName === choice.callerModule).length === 1;
    });
  const selectable = available && (!selection || (id(tenant) && id(selection.runtimeEnterpriseCode) &&
    Array.isArray(requestedScopes) && requestedScopes.length > 0 && requestedScopes.every(row => id(row?.enterpriseCode))));
  return {
    digitalConfigured: hasOwner(commerce, "digitalCore") && commerce.properties.runtimeRole?.publication === "OPERATIONAL" &&
      (Object.hasOwn(sources, "digital") ? digitalScopeSelected : selectable),
    profileConfigured: hasOwner(platform, "profile") && routerAdmission.isApiExposureEnabled("profileInternal",
      { requireAdmission: true }, { get: name => platform.properties[name] }) &&
      !!platform.properties.profileCouponNotifications?.permission,
    communicationConfigured: hasOwner(process, "commsApi") && senderMatches &&
      communication?.dispatchEligibilityOwners?.digitalCore?.DIGITAL_COUPON_EXPIRING?.moduleName === "digitalCore" &&
      digitalPolicy?.templateCode === reminderTemplate && templateSourceMatches(sources.templates, tenant, digitalPolicy, communication,
        process.dataReleaseSources.find(item => item.moduleName === "digitalCore")),
  };
}

function couponReminderProfileConsistency(profiles, jobs, acceptanceNames) {
  const digital = profiles?.[acceptanceNames.digital];
  const cron = profiles?.[acceptanceNames.cron];
  const communication = profiles?.[acceptanceNames.communication];
  const job = jobs.length === 1 ? jobs[0] : null;
  const commands = communication?.scenarios && Object.values(communication.scenarios)
    .map(scenario => scenario?.command);
  const communicationSourcesValid = Array.isArray(commands) && commands.length === 3 && commands.every(command =>
    command?.sourceType === "DIGITAL_COUPON_EXPIRING" && command?.purpose === "DIGITAL_COUPON_EXPIRING" &&
    command?.sourceModule === undefined && command?.templateCode === reminderTemplate &&
    command?.channel === "IN_APP" && command?.requiresSourceEligibility === true);
  return {
    digitalProfilePresent: Boolean(digital),
    cronProfilePresent: Boolean(cron),
    communicationProfilePresent: Boolean(communication),
    cronProfileMatchesJob: Boolean(job && cron?.jobCode === job.code &&
      cron?.expectedExpression === job.trigger?.expression),
    communicationProfileBoundToDigital: communication?.sourceModule === "digitalCore" && communicationSourcesValid,
  };
}


export function inspectCouponReminderPrerequisite({ process, commerce, platform, sources, profiles: selections, acceptanceNames }) {
  const jobs = selectedCouponReminderJobs(process.dataReleaseSources);
  const bindings = couponReminderBindings(process, commerce, platform, sources, selections?.[acceptanceNames.digital]);
  const profiles = couponReminderProfileConsistency(selections, jobs, acceptanceNames);
  const job = jobs.length === 1 ? jobs[0] : null;
  const evidence = Object.freeze({
    acceptanceNames,
    sourceOnly: true,
    receiverAdoptionVerified: false,
    reminderJobCount: jobs.length,
    reminderJobInactive: Boolean(job && job.active === false && job.runOnInit === false),
    reminderJobExpressionPresent: Boolean(job && typeof job.trigger?.expression === "string" && job.trigger.expression.length > 0),
    ...bindings,
    ...profiles,
  });

  if (jobs.length !== 1 || !evidence.reminderJobInactive || !evidence.reminderJobExpressionPresent) {
    return Object.freeze({ ready: false, reasonCode: "COUPON_REMINDER_CRON_JOB_REQUIRED", evidence });
  }
  if (!bindings.digitalConfigured) {
    return Object.freeze({ ready: false, reasonCode: "COUPON_REMINDER_DIGITAL_BINDING_REQUIRED", evidence });
  }
  if (!bindings.profileConfigured) {
    return Object.freeze({ ready: false, reasonCode: "COUPON_REMINDER_PROFILE_BINDING_REQUIRED", evidence });
  }
  if (!bindings.communicationConfigured) {
    return Object.freeze({ ready: false, reasonCode: "COUPON_REMINDER_COMMUNICATION_BINDING_REQUIRED", evidence });
  }
  if (!profiles.digitalProfilePresent || !profiles.cronProfilePresent || !profiles.communicationProfilePresent) {
    return Object.freeze({ ready: false, reasonCode: "COUPON_REMINDER_ACCEPTANCE_PROFILES_REQUIRED", evidence });
  }
  if (!profiles.cronProfileMatchesJob || !profiles.communicationProfileBoundToDigital) {
    return Object.freeze({ ready: false, reasonCode: "COUPON_REMINDER_ACCEPTANCE_PROFILE_MISMATCH", evidence });
  }
  return Object.freeze({ ready: true, reasonCode: null, evidence });
}
