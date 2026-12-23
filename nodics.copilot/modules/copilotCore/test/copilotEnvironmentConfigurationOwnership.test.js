/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
'use strict';
/**
 * @module copilotCore/test/copilotEnvironmentConfigurationOwnership
 * @description Proves trusted context projection follows active capability ownership and
 *   customer-overridable without provider or API activation.
 * @layer test
 * @owner copilotCore
 * @override Extend the copilotCore test fixtures and expectations when this owner contract changes.
 */
const assert = require('node:assert/strict');
const test = require('node:test');
const binding = require('../../../../nodics.foundation/modules/nConfig/src/service/defaultConfigurationBindingService');
const properties = require('../config/properties');

test('environment metadata follows the active owner and remains deployment-overridable', () => {
    assert.equal(properties.copilot.runtimeRoleProfiles, undefined);
    for (const environmentCode of ['catalogueDeployment', 'recoveryDeployment']) {
        const resolved = binding.resolve(properties, {}, { environmentCode, environmentVariables: {} });
        for (const code of ['PLATFORM', 'CUSTOM_HOST']) {
            const configuration = binding.merge(resolved, { runtimeRole: { code } });
            assert.equal(configuration.copilot.core.environment, environmentCode);
            assert.equal(Object.hasOwn(configuration.copilot.core, 'customerProject'), false);
            assert.equal(configuration.copilot.api?.enabled, undefined);
            assert.equal(configuration.copilot.providers?.enabled, undefined);
        }
        const later = binding.merge(resolved, { copilot: { core: { environment: 'customer-selected' } } });
        assert.equal(later.copilot.core.environment, 'customer-selected');
    }
    const missing = binding.resolve(properties, {}, { environmentVariables: {} });
    assert.equal(missing.copilot.core.environment, undefined);
});

test("Workbench derives its common Staged receiver and preserves explicit execution targets", t => {
    const workbench = require("../src/service/defaultCopilotOrchestrationService");
    const before = global.SERVICE;
    t.after(() => { if (before === undefined) delete global.SERVICE; else global.SERVICE = before; });
    let owner = { environment: "sample", server: "catalogue", connectionName: "catalogueAlias" };
    global.SERVICE = { DefaultDeploymentModuleOwnershipService: {
        commonFunctionalModuleReceiver(modules, publication) {
            assert.deepEqual(modules, ["product", "pricing"]);
            assert.equal(publication, "STAGED");
            return owner;
        },
    } };
    const target = { productModule: "product", pricingModule: "pricing" };
    const config = { workbench: { target } };
    const derived = workbench.actionTarget(config);
    assert.deepEqual(derived, {
        ...target, connectionName: "catalogueAlias", targetAuthority: { publication: "STAGED" },
    });
    target.targetAuthority = { publication: "STAGED" };
    assert.equal(JSON.stringify(derived), JSON.stringify(workbench.actionTarget(config)));
    target.targetAuthority.server = "anotherServer";
    assert.equal(workbench.actionTarget(config).connectionName, null);
    delete target.targetAuthority.server;
    target.targetAuthority.environment = "anotherDeployment";
    assert.equal(workbench.actionTarget(config).connectionName, null);
    delete target.targetAuthority;

    target.targetAuthority = null;
    assert.equal(workbench.actionTarget(config).connectionName, null);
    delete target.targetAuthority;
    target.connectionName = "explicit";
    assert.deepEqual(workbench.actionTarget(config), { ...target, targetAuthority: null });
    delete target.connectionName;

    owner = undefined;
    assert.deepEqual(workbench.actionTarget(config), {
        ...target, connectionName: null, targetAuthority: null,
    });
});

test("Copilot derives the default project scope from nConfig and keeps explicit scopes", t => {
    const owner = require("../src/service/defaultCopilotOrchestrationService");
    const previous = { NODICS: global.NODICS, CONFIG: global.CONFIG };
    t.after(() => Object.assign(global, previous));
    global.NODICS = { getEnvironmentName: () => "legacy.project" };
    global.CONFIG = { get: key => key === "runtimeIdentity" ? { projectCode: "deployment.project" } : undefined };
    const original = global.SERVICE;
    t.after(() => { global.SERVICE = original; });
    global.SERVICE = { DefaultSecuredRequestPipelineService: require("../../../../nodics.foundation/modules/nRouter/src/service/request/defaultSecuredRequestPipelineService"),
        DefaultCopilotPolicyService: require("../../copilotPolicy/src/service/defaultCopilotPolicyService") };
    const request = { tenant: "tenant", authData: { loginId: "employee", tenant: "tenant", principalType: "human", tokenType: "access" },
        body: { customerProject: "untrusted" } };
    assert.equal(owner.securityContext(request, { core: {} }).customerProject, "deployment.project");
    assert.equal(owner.securityContext(request, { core: { customerProject: "legacy-alias" } }).customerProject, "legacy-alias");
    global.CONFIG = { get: () => undefined };
    assert.equal(owner.securityContext(request, { core: {} }).customerProject, "legacy.project");
    request.authData.customerProject = "authenticated";
    assert.equal(owner.securityContext(request, { core: { customerProject: "legacy-alias" } }).customerProject, "authenticated");
});

test("Axis inherits provider enablement from its API without using image-only transports or profiles", () => {
    const core = require("../src/service/defaultCopilotOrchestrationService");
    const transport = require("../../copilotProviders/modules/copilotProvider/src/service/defaultCopilotProviderService");
    const providers = {
        enabled: null,
        default: { profile: "conversation" },
        adapters: {
            local: { enabled: true, locality: "LOCAL_PROCESS" },
            external: { enabled: true, locality: "EXTERNAL" },
            mock: { enabled: true, locality: "IN_PROCESS" },
        },
        profiles: {
            conversation: { webSearch: false },
            photo: { imageDetail: "high" },
            assessment: { webSearch: true },
        },
        accounting: { period: "MONTH" },
    };
    const configuration = { api: { enabled: true }, providers };
    const before = structuredClone(configuration);
    const bound = core.providerConfiguration(configuration);
    assert.equal(bound.enabled, true);
    assert.deepEqual(Object.keys(bound.adapters), ["local"]);
    assert.deepEqual(Object.keys(bound.profiles), ["conversation"]);
    assert.equal(transport.getEffectiveConfiguration(bound).adapterName, "local");
    assert.equal(bound.accounting, providers.accounting);

    const image = transport.getEffectiveConfiguration({ configuration: providers, adapter: "external", profile: "photo" });
    assert.equal(image.adapter, providers.adapters.external);
    assert.equal(image.profile, providers.profiles.photo);
    assert.equal(providers.enabled, null);
    assert.deepEqual(configuration, before);

    const unavailable = core.providerConfiguration({ ...configuration, providers: {
        ...providers, adapters: { external: providers.adapters.external, mock: providers.adapters.mock },
    } });
    assert.equal(transport.getEffectiveConfiguration(unavailable).adapterName, undefined);
    assert.equal(core.providerConfiguration({ ...configuration, providers: { ...providers, enabled: false } }).enabled, false);
    assert.equal(core.providerConfiguration({ ...configuration, providers: { ...providers, enabled: undefined } }).enabled, true);
    for (const api of [undefined, { enabled: false }]) {
        assert.equal(core.providerConfiguration({ api, providers: { ...providers, enabled: true } }).enabled, false);
    }
});

test("an explicit Axis adapter keeps only its own external transport and must still select a text profile", () => {
    const core = require("../src/service/defaultCopilotOrchestrationService");
    const transport = require("../../copilotProviders/modules/copilotProvider/src/service/defaultCopilotProviderService");
    const settings = {
        api: { enabled: true },
        providers: {
            default: { adapter: "approved", profile: "conversation" },
            adapters: {
                local: { enabled: true, locality: "LOCAL_PROCESS" },
                approved: { enabled: true, locality: "EXTERNAL" },
                image: { enabled: true, locality: "EXTERNAL" },
            },
            profiles: { conversation: {}, photo: { imageDetail: "auto" }, assessed: { webSearch: true } },
        },
    };
    const selected = core.providerConfiguration(settings);
    assert.deepEqual(Object.keys(selected.adapters), ["local", "approved"]);
    assert.equal(transport.getEffectiveConfiguration(selected).adapterName, "approved");
    for (const profile of ["photo", "assessed"]) {
        const bound = core.providerConfiguration({ ...settings, providers: {
            ...settings.providers, default: { ...settings.providers.default, profile },
        } });
        assert.equal(transport.getEffectiveConfiguration(bound).profile, undefined);
    }
});

test("request policy and its approved revision come from the authenticated tenant", async (t) => {
    const core = require("../src/service/defaultCopilotOrchestrationService");
    const administration = require("../../copilotPolicy/src/service/defaultCopilotAdministrationService");
    const lifecycle = require("../../copilotConversation/src/service/defaultCopilotConversationLifecycleService");
    const audit = require("../../copilotConversation/src/service/defaultCopilotAuditRetentionService");
    const defaults = require("../../copilotConversation/config/properties").copilot.conversation;
    const before = { SERVICE: global.SERVICE, CONFIG: global.CONFIG, CLASSES: global.CLASSES };
    t.after(() => Object.assign(global, before));
    const request = { tenant: "dedicated", authData: { loginId: "reviewer" }, body: { tenant: "default" } };
    const defaultPolicy = { core: {}, api: { enabled: true }, conversation: defaults };
    const dedicated = { core: {}, api: { enabled: false }, conversation: {
        ...defaults, recording: { enabled: false, version: "2" },
        auditRetention: { ...defaults.auditRetention, enterprisePolicies: [{
            tenantCode: "dedicated", enterpriseCode: "retail", kind: "ACTION", retentionDays: 27,
            holdAll: true, conversationCodes: [], recordCodes: [],
        }] },
    } };
    global.CLASSES = { NodicsError: Error };
    global.CONFIG = { get(key, tenant) { assert.equal(key, "copilot"); return tenant === "dedicated" ? dedicated : defaultPolicy; } };
    global.SERVICE = { DefaultRuntimePropertyPersistenceService: {
        policy: () => ({ enabled: true }),
        refresh: async (scope) => { assert.equal(scope.tenant, "dedicated"); return { revision: 14 }; },
    } };
    assert.equal(core.configuration(request), dedicated);
    assert.equal(core.configuration({ tenant: "default" }), defaultPolicy);
    assert.throws(() => core.getActivity(request), /COPILOT_DISABLED/);
    assert.deepEqual(await administration.current(request), { configuration: dedicated, revision: 14 });
    assert.equal(audit.policy({ tenantCode: "dedicated", enterpriseCode: "retail" }, "ACTION").holdAll, true);
    assert.throws(() => audit.policy({ tenantCode: "default", enterpriseCode: "retail" }, "ACTION"), /ERR_CPC_/);
    assert.equal(lifecycle.policy(dedicated.conversation, { tenantCode: "dedicated", enterpriseCode: "retail" }).retentionDays, defaults.retentionDays);
});

test("presentation bindings retain translations, purpose approvals and independent route admission", () => {
    const api = require("../../copilotApi/config/properties");
    const conversation = require("../../copilotConversation/config/properties");
    const labels = require("../../copilotConversation/data/backoffice/conversationPresentation.json");
    const effective = binding.merge(conversation, { copilot: { conversation: {
        transcriptInspection: { presentation: { open: "Examiner" } },
    } } }).copilot.conversation;
    assert.equal(effective.transcriptInspection.presentation.open, "Examiner");
    assert.equal(effective.transcriptInspection.presentation.close, labels.transcriptInspection.close);
    assert.deepEqual(effective.transcriptInspection.purposes, conversation.copilot.conversation.transcriptInspection.purposes);
    assert.equal(effective.transcriptInspection.enabled, false);
    assert.equal(effective.writerFence.enabled, false);
    assert.equal(effective.replayEventLimit, 500);
    assert.deepEqual(api.copilot.api, { enabled: false });
    assert.equal(api.apiExposure.categories.copilotApi.enabled, true);
});
