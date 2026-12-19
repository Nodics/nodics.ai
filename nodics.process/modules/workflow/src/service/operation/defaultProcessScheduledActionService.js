/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module workflow/service/DefaultProcessScheduledActionService
 * @description Reconstructs a single owner action from the published graph and the original live Cron activation.
 * @layer service
 * @owner workflow
 * @override Preserve original firing, signed Enterprise, immutable owner graph, current activation and receiver checks.
 */
const { createHash, randomUUID } = require('node:crypto');
const { isDeepStrictEqual } = require('node:util');
const subjectWrites = new WeakSet();

module.exports = {
    /** Bind the scheduled subject and exact firing evidence to the existing JSON encoding. */
    digest: function (value) {
        return createHash('sha256').update(JSON.stringify(value)).digest('hex');
    },

    /** Rejects absent, revoked or ambiguous owner evidence. */
    fail: function () { throw new CLASSES.NodicsError('ERR_PROCESS_00019', 'Scheduled owner action evidence is unavailable'); },

    /** Persists a Process trigger carrying an employee-authorized subject only via this owner-issued insert. */
    writeTrigger: async function (service, method, write) {
        subjectWrites.add(write);
        try { return await service[method](write); } finally { subjectWrites.delete(write); }
    },

    /** Keeps generated commands from manufacturing a scheduling employee or changing the reviewed subject. */
    protectTriggerSubject: function (request) {
        if (subjectWrites.has(request)) return true;
        if (/\b(scheduledSubjectApproval|scheduledRelationshipId)\b/.test(JSON.stringify(request.model || {}))) this.fail();
        if (request.options?.insertOnly !== true && request.query)
            request.query = { ...request.query, scheduledRelationshipId: { $exists: false } };
        return true;
    },

    /** Issues a new relationship identity on an explicit transition of a domain's scheduled graph. */
    relationshipId: async function (request, trigger) {
        if (trigger.scheduledRelationshipId) return randomUUID();
        if (trigger.active !== true || trigger.status !== 'ACTIVE' || trigger.triggerType !== 'CRON' ||
            !Number.isSafeInteger(trigger.version) || trigger.version < 1) return undefined;
        const life = SERVICE.DefaultProcessRuntimeLifecycleService;
        const owner = SERVICE.DefaultProcessActionAdapterRegistryService;
        let scheduledOwner = false;
        owner.selectedOwnerDeclarations((_key, action) => { if (action.requiresScheduledTrigger) scheduledOwner = true; }, trigger.ownerModule);
        if (!scheduledOwner) return undefined;
        const version = await life.requireVersion(request, trigger.definitionCode, trigger.version);
        if (version.contributionOwner !== trigger.ownerModule) return undefined;
        const actions = version.graph?.nodes?.filter(node => node.type === 'ACTION');
        if (actions?.length !== 1) return undefined;
        const selected = owner.declaredOwnerAction(owner.actionKey(actions[0].action));
        if (selected?.requiresScheduledTrigger && selected.moduleName === trigger.ownerModule) return randomUUID();
    },

    /** Captures the signed employee and exact owner schedule at first creation, without accepting identity in the body. */
    bindSubject: async function (request, trigger, definition) {
        if (!trigger.schedule?.subject || trigger.ownerModule !== definition.contributionOwner) return;
        const life = SERVICE.DefaultProcessRuntimeLifecycleService;
        const version = await life.resolveStartVersion(request, { definitionCode: trigger.definitionCode, version: trigger.version });
        const actions = version.graph?.nodes?.filter(node => node.type === 'ACTION') || [];
        if (actions.length !== 1) return;
        const registry = SERVICE.DefaultProcessActionAdapterRegistryService;
        const selected = registry.declaredOwnerAction(registry.actionKey(actions[0].action));
        if (!selected?.scheduledSubjectPermission || selected.moduleName !== trigger.ownerModule) return;
        const auth = request.authData, access = SERVICE.DefaultSecuredRequestPipelineService;
        if (!auth || auth.principalType !== 'human' || auth.tokenType !== 'access' || auth.isSystem || auth.runtimeScope ||
            !request.tenant || request.tenant !== auth.tenant || !auth.entCode || !auth.loginId ||
            auth.entCode !== trigger.schedule.subject.enterpriseCode ||
            !access.isPermissionGranted(selected.scheduledSubjectPermission, access.getGrantedPermissions(request), {})) this.fail();
        trigger.version = version.version;
        trigger.scheduledSubjectApproval = { actor: auth.loginId, tenant: request.tenant, enterprise: auth.entCode,
            digest: this.digest([trigger.code, trigger.definitionCode, trigger.version, trigger.ownerModule,
                trigger.cronJobCode, trigger.schedule, version.contributionChecksum, selected.scheduledSubjectPermission]) };
    },

    /** Identifies an owner's complete single-action graph and exact receiver when preparing an activation. */
    declaration: function (trigger, version) {
        const nodes = version.graph?.nodes;
        if (nodes?.length !== 3 || version.graph.transitions?.length !== 2) return undefined;
        const start = nodes.find(node => node.type === 'START'), end = nodes.find(node => node.type === 'END');
        const action = nodes.find(node => node.type === 'ACTION');
        const registry = SERVICE.DefaultProcessActionAdapterRegistryService;
        if (!action || !start || !end || !registry?.declaredOwnerAction) return undefined;
        const key = registry.actionKey(action.action);
        const selected = registry.declaredOwnerAction(key);
        if (selected?.requiresScheduledTrigger !== true || !trigger.scheduledRelationshipId) return undefined;
        if (trigger.ownerModule !== version.contributionOwner || selected.moduleName !== version.contributionOwner ||
            ![version.checksum, version.contributionChecksum].every(hash => /^[a-f0-9]{64}$/.test(hash || '')) ||
            trigger.triggerType !== 'CRON' || !trigger.cronJobCode || trigger.version !== version.version ||
            !version.graph.transitions.every(t => !t.condition && (t.source === start.code && t.target === action.code ||
                t.source === action.code && t.target === end.code)) ||
            new Set(version.graph.transitions.map(t => t.source)).size !== 2) this.fail();
        const target = registry.resolveRemoteTarget(selected.remote, CONFIG.get('process')?.remoteActions?.targets?.[selected.remote.target] || {});
        if (!target.targetAuthority?.server || !target.targetAuthority.environment) this.fail();
        const schedule = trigger.schedule || {};
        // Historical triggers carry no original employee proof and keep their existing separately approved path.
        if (selected.scheduledSubjectPermission && !trigger.scheduledSubjectApproval) return undefined;
        if (selected.scheduledSubjectPermission && (!trigger.scheduledSubjectApproval.actor ||
            !schedule.subject || schedule.subject.enterpriseCode !== trigger.scheduledSubjectApproval.enterprise ||
            trigger.scheduledSubjectApproval.digest !== this.digest([trigger.code, trigger.definitionCode, trigger.version,
                trigger.ownerModule, trigger.cronJobCode, schedule, version.contributionChecksum, selected.scheduledSubjectPermission]))) this.fail();
        return { relationshipId: trigger.scheduledRelationshipId, ...(selected.scheduledSubjectPermission ? { approval: trigger.scheduledSubjectApproval } : {}), owner: selected.moduleName, key, node: action.code, definition: version.definitionCode,
            version: version.version, checksum: version.checksum, contributionChecksum: version.contributionChecksum,
            receiver: target.targetAuthority, schedule };
    },

    /** Accepts an actual tick only from the live owner-created Cron wrapper under the Process runtime identity. */
    capture: async function (request, trigger, body) {
        if (!request.job?.getDefinition?.()?.jobDetail?.scheduleLifecycle?.scheduledActionAuthority) return undefined;
        const life = SERVICE.DefaultProcessRuntimeLifecycleService;
        const { tenant, job } = request;
        const code = trigger.code;
        const input = () => ({ context: body.context, correlationId: body.correlationId, version: body.version });
        const original = structuredClone(input());
        const principal = () => {
            const actor = SERVICE.DefaultServiceTokenService.requireRuntimePrincipal(request, 'cronjob');
            if (request.tenant !== tenant || request.job !== job || trigger.code !== code || actor.isSystem ||
                actor.principalType !== 'service' || !actor.entCode || body.instanceCode !== undefined ||
                actor.runtimeScope.projectCode !== NODICS.getEnvironmentName() ||
                actor.runtimeScope.environmentCode !== NODICS.getSelectedEnvironmentName() ||
                actor.runtimeScope.serverCode !== NODICS.getServerName() ||
                actor.runtimeInstanceId !== SERVICE.DefaultModuleRegistrationAgentService.getInstanceId() ||
                !isDeepStrictEqual(original, input())) this.fail();
            return actor;
        };
        const { entCode: enterprise, runtimeInstanceId } = principal();
        const published = await life.inspectScheduleTrigger(request, code);
        const context = original.context || {};
        const verify = () => {
            const current = principal();
            if (current.entCode !== enterprise || current.runtimeInstanceId !== runtimeInstanceId ||
                published.triggerCode !== code || !published.scheduledAction || published.scheduledAction.approval &&
                published.scheduledAction.approval.tenant !== tenant ||
                original.version !== undefined && original.version !== published.version ||
                context.source !== 'cronjob' || context.cronJobCode !== published.cronJobCode ||
                context.cronJobTenant !== tenant ||
                !SERVICE.DefaultCronJobRuntimeService.ownsFiring(job, tenant, published.cronJobCode, context.firedAt)) this.fail();
        };
        verify();
        const reviewed = structuredClone(published);
        const cron = await SERVICE.DefaultCronJobScheduleLifecycleService.currentScheduledAction(request, published, published.cronJobCode, enterprise);
        verify();
        if (!isDeepStrictEqual(reviewed, published)) this.fail();
        const expected = { ...cron.context, source: 'cronjob', cronJobCode: published.cronJobCode, cronJobTenant: request.tenant,
            scheduledExpression: cron.expression, firedAt: context.firedAt };
        const correlationId = ['cron', published.cronJobCode, trigger.code, context.firedAt].join(':');
        const subject = published.scheduledAction.schedule.subject || {};
        if (!isDeepStrictEqual(context, expected) || body.correlationId !== correlationId ||
            [subject.enterpriseCode, context.enterpriseCode].some(value => value !== undefined && value !== enterprise) ||
            Object.keys(subject).some(key => Object.hasOwn(expected, key) && expected[key] !== subject[key]) ||
            published.scheduledAction.schedule.runAt !== undefined &&
                !(Date.parse(published.scheduledAction.schedule.runAt) <= Date.parse(context.firedAt))) this.fail();
        // A one-time publication schedule keeps the same occurrence on every later tick. Periodic actions use the tick time.
        const occurrence = published.scheduledAction.schedule.runAt || context.firedAt;
        const instanceCode = 'scheduled-' + this.digest([request.tenant, enterprise, trigger.code, cron.digest, occurrence]);
        return { instanceCode, triggerCode: trigger.code, cronJobCode: published.cronJobCode, tenant: request.tenant,
            enterprise, action: published.scheduledAction, activationDigest: cron.digest, activationRevision: cron.revision,
            actor: cron.actor, context: { ...expected, ...subject, enterpriseCode: enterprise, triggerCode: trigger.code, correlationId } };
    },

    /** Revalidates original Process and Cron rows before dispatch, claim or a retry by the original scope. */
    current: async function (request, execution, declaration) {
        const life = SERVICE.DefaultProcessRuntimeLifecycleService;
        const tenant = request.tenant, enterprise = request.authData?.entCode, code = execution.instance.code;
        const instance = await life.requireInstance(request, code);
        if (instance.code !== code || request.tenant !== tenant || request.authData?.entCode !== enterprise) this.fail();
        const firing = instance.scheduledFiring;
        if (!firing || firing.tenant !== request.tenant || !firing.enterprise || firing.instanceCode !== instance.code ||
            !['RUNNING', 'WAITING'].includes(instance.status) || !isDeepStrictEqual(instance.context, firing.context) ||
            firing.action.owner !== declaration.moduleName || firing.action.key !== SERVICE.DefaultProcessActionAdapterRegistryService.actionKey(declaration) ||
            firing.action.node !== execution.node.code || instance.definitionCode !== firing.action.definition ||
            instance.version !== firing.action.version || request.authData?.entCode !== firing.enterprise) this.fail();
        const original = structuredClone(firing);
        const verify = current => {
            if (tenant !== request.tenant || enterprise !== request.authData?.entCode || code !== execution.instance.code ||
                instance.code !== code || instance.definitionCode !== original.action.definition || instance.version !== original.action.version ||
                !isDeepStrictEqual(original, instance.scheduledFiring) || !isDeepStrictEqual(instance.context, original.context) ||
                !['RUNNING', 'WAITING'].includes(instance.status) || current.triggerCode !== original.triggerCode ||
                current.cronJobCode !== original.cronJobCode || !isDeepStrictEqual(current.scheduledAction, original.action) ||
                execution.node.code !== original.action.node || declaration.moduleName !== original.action.owner ||
                SERVICE.DefaultProcessActionAdapterRegistryService.actionKey(declaration) !== original.action.key) this.fail();
        };
        const current = await life.inspectScheduleTrigger(request, firing.triggerCode);
        verify(current);
        const cron = await SERVICE.DefaultCronJobScheduleLifecycleService.currentScheduledAction(request, current, firing.cronJobCode, firing.enterprise);
        verify(current);
        if (cron.digest !== firing.activationDigest || cron.revision !== firing.activationRevision || cron.actor !== firing.actor) this.fail();
        return { ...execution, instance, context: firing.context, actor: firing.actor, scheduled: true, body: {}, decision: {}, payload: {} };
    },
};
