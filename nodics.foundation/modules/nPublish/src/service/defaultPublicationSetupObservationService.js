/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/* Nodics. Copyright (c) 2026. Governed by the root LICENSE. */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { isCompleteGeneratedFind } = require('../../../nDatabase/database/src/utils/utils');
const configurationInitializer = require('../../../nConfig/src/service/DefaultFrameworkInitializerService');

/**
 * @module nPublish/service/defaultPublicationSetupObservationService
 * @description Observes exact deployment plans selected by a reviewed owner recipe or explicit caller admission. Owns no readiness state or mutation authority.
 * @layer service
 * @owner publish
 * @override Preserve signed service identity, confined reviewed bytes and fresh generated owner reads.
 */
const { serviceRoutePermission } = require('../../../nAuth/src/utils/utils');
const observationRoute = require('../router/routers').publish.publicationLifecycle.setupObserve;

module.exports = {
    /**
     * Refuses invalid setup observation without changing readiness or publication state.
     * @returns {never} Always throws ERR_PUB_SETUP_OBSERVATION.
     */
    fail: function () { throw new CLASSES.NodicsError('ERR_PUB_SETUP_OBSERVATION'); },
    /**
     * Checks the bounded identifier syntax used by reviewed setup coordinates.
     * @param {*} value Candidate identifier; never coerced or mutated.
     * @returns {boolean} Whether the value matches the allowed 1..192-character syntax.
     */
    identifier: function (value) { return typeof value === 'string' && /^[A-Za-z0-9][A-Za-z0-9_.:-]{0,191}$/.test(value); },
    /**
     * Recursively sorts object keys and omits undefined object fields while preserving array order.
     * @param {*} value Acyclic JSON-like observation material; not mutated.
     * @returns {*} Canonicalized material for stable comparison and hashing.
     */
    canonical: function (value) {
        return Array.isArray(value) ? value.map(item => this.canonical(item)) : value && typeof value === 'object'
            ? Object.fromEntries(Object.keys(value).sort().filter(key => value[key] !== undefined).map(key => [key, this.canonical(value[key])])) : value;
    },
    /**
     * Hashes canonical JSON, using the literal undefined marker when serialization is absent.
     * @param {*} value Observation material; not mutated.
     * @returns {string} SHA-256 hexadecimal digest; canonicalization/serialization errors propagate.
     */
    digest: function (value) { return crypto.createHash('sha256').update(JSON.stringify(this.canonical(value)) ?? 'undefined').digest('hex'); },
    /** Compare an owner-resolved Sample capture with the reviewed selection without accepting a selector as a version. */
    matchesResolvedSelection: function (item, observed) {
        return typeof item.sourceVersion === 'string' && /^sample\.[a-f0-9]{64}$/.test(item.sourceVersion) &&
            observed.selectionVersion === item.sourceVersion && typeof observed.sourceVersion === 'string' &&
            /^[a-f0-9]{64}$/.test(observed.sourceVersion) && observed.sourceVersion === observed.targetVersion;
    },
    /** Returns whether the policy permits native adoption or explicitly enables a custom caller policy. */
    allowsObservation: function (policy) {
        return policy?.enabled === true || (policy?.enabled === null && policy.callers === null);
    },
    /** Reads the observation policy and validates its plan and source byte limits. */
    policy: function () {
        const policy = CONFIG.get('publish')?.setup?.observation;
        if (!this.allowsObservation(policy) || !Number.isSafeInteger(policy.maximumPlanBytes) ||
            policy.maximumPlanBytes < 1 || policy.maximumPlanBytes > 2097152 ||
            !Number.isSafeInteger(policy.maximumSourceBytes) || policy.maximumSourceBytes < 1 || policy.maximumSourceBytes > 67108864 ||
            !Number.isSafeInteger(policy.maximumSourcePayloadBytes) || policy.maximumSourcePayloadBytes < 1 ||
            policy.maximumSourcePayloadBytes > 16777216 || policy.maximumSourcePayloadBytes > policy.maximumSourceBytes) this.fail();
        return policy;
    },
    /** Reuses the same selected storefront projection as BackOffice. */
    profileDeclarations: function (configured, owners, read) {
        const releases = typeof SERVICE === 'undefined' ? undefined : SERVICE.DefaultDataReleaseService;
        return releases?.storefrontPreparationProfiles?.(configured, owners, read) || configured || {};
    },
    /** Reads the plan bound to the selected owner's effective preparation recipe. */
    selectedPlanCode: function (profileCode, owner, read, owners) {
        if (!this.identifier(profileCode) || !this.identifier(owner)) return undefined;
        const profile = ['backofficeApplicationInitialization', 'profiles', profileCode];
        const raw = read(profile);
        if (!raw || raw.enabled === false || (raw.code !== undefined && raw.code !== profileCode)) return undefined;
        const selected = this.profileDeclarations({ [profileCode]: raw }, owners, read)[profileCode];
        if (selected?.owner !== owner) return undefined;
        const selection = selected.preparationSelection;
        if (!this.identifier(selection)) return undefined;
        let plan = read(['backofficeApplicationInitialization', 'referencePreparation', selection, 'observationPlan']);
        if (plan === undefined && typeof SERVICE !== 'undefined') {
            const references = SERVICE.DefaultDataReleaseService
                ?.applicationPreparationRecipe?.(owner, profileCode, { declarationOnly: true })?.referencePreparation;
            if (references && Object.hasOwn(references, selection)) plan = references[selection].observationPlan;
        }
        if (plan !== undefined && !this.identifier(plan)) this.fail();
        return plan;
    },
    /** Select the read-only duty only for this coordinator's active, checksum-verified preparation.
     * An explicitly managed caller list retains its own enrollment. The receiver rechecks every request.
     */
    coordinatorDuty: function (placement, tenant) {
        const policy = CONFIG.get('publish')?.setup?.observation;
        if (!this.allowsObservation(policy) || policy.callers !== null || placement.runtimeRole?.publication !== 'OPERATIONAL' ||
            !['backoffice', 'publish'].every(name => placement.modules.includes(name) && !placement.remoteModules.includes(name)) ||
            !['projectCode', 'environmentCode', 'serverCode', 'instanceCode'].every(key =>
                placement[key] && placement[key] === CONFIG.get('runtimeIdentity')?.[key])) return;
        for (const [code, reference] of Object.entries(policy.plans || {})) {
            if (!placement.modules.includes(reference?.moduleName) || placement.remoteModules.includes(reference.moduleName)) continue;
            const { plan } = this.resolvePlan(code);
            if (plan.tenant === tenant && this.coordinatorPlanCode(plan.profileCode, reference.moduleName) === code)
                return serviceRoutePermission(observationRoute);
        }
    },
    /** Resolves the coordinator's selected plan from its normal layered properties. */
    coordinatorPlanCode: function (profileCode, owner) {
        if (!this.allowsObservation(CONFIG.get('publish')?.setup?.observation)) return undefined;
        return this.selectedPlanCode(profileCode, owner, ([key, ...parts]) =>
            parts.reduce((current, part) => current && Object.hasOwn(current, part) ? current[part] : undefined, CONFIG.get(key)));
    },
    /** Reads bounded module-owned bytes without require(), symlink traversal or caller-selected paths. */
    bytes: function (reference) {
        let fd;
        try {
            if (!reference || !this.identifier(reference.moduleName) || typeof reference.path !== 'string' ||
                reference.path.includes('\\') || path.isAbsolute(reference.path) ||
                reference.path.split('/').some(part => !part || part === '.' || part === '..') ||
                !/^[a-f0-9]{64}$/.test(reference.checksum || '')) this.fail();
            const owner = NODICS.getRawModule(reference.moduleName);
            if (!owner || owner.name !== reference.moduleName || !owner.path) this.fail();
            const root = fs.realpathSync(owner.path);
            let resolved = root;
            for (const part of reference.path.split('/')) {
                resolved = path.join(resolved, part);
                if (fs.lstatSync(resolved).isSymbolicLink()) this.fail();
            }
            if (!fs.realpathSync(resolved).startsWith(root + path.sep)) this.fail();
            fd = fs.openSync(resolved, fs.constants.O_RDONLY | fs.constants.O_NOFOLLOW);
            const before = fs.fstatSync(fd), limit = this.policy().maximumPlanBytes;
            if (!before.isFile() || before.size < 1 || before.size > limit) this.fail();
            const bytes = Buffer.alloc(before.size);
            let offset = 0;
            while (offset < bytes.length) {
                const count = fs.readSync(fd, bytes, offset, bytes.length - offset, offset);
                if (!count) this.fail();
                offset += count;
            }
            const after = fs.fstatSync(fd), current = fs.lstatSync(resolved);
            if (['dev', 'ino', 'size', 'mtimeMs', 'ctimeMs'].some(key => before[key] !== after[key] || after[key] !== current[key]) ||
                crypto.createHash('sha256').update(bytes).digest('hex') !== reference.checksum) this.fail();
            return bytes;
        } catch (_) { this.fail(); } finally { if (fd !== undefined) fs.closeSync(fd); }
    },
    /** Pins the entire effective profile, including shared BEFORE prerequisites, not a historical stage count. */
    profile: function (code) {
        const setup = SERVICE.DefaultBackofficeApplicationInitializationService;
        if (typeof setup?.profile === 'function') return setup.profile(code);
        const config = CONFIG.get('backofficeApplicationInitialization') || {};
        const raw = this.profileDeclarations(config.profiles)[code];
        if (!raw || raw.enabled === false || !raw.owner || !raw.baselineCode ||
            (raw.code !== undefined && raw.code !== code)) this.fail();
        const selected = typeof setup?.resolveProfileIdentity === 'function' ? setup.resolveProfileIdentity(raw, code) : raw;
        if (!selected || selected.code !== code || selected.enabled === false || !selected.owner || !selected.baselineCode) this.fail();
        const target = { ...config.target, ...selected.target };
        if (Object.hasOwn(target, 'runtimeRole') || target.publication !== 'STAGED') this.fail();
        const profile = { ...selected, target };
        return typeof setup?.resolvePreparationProfile === "function" ? setup.resolvePreparationProfile(profile) : profile;
    },
    /**
     * Projects the canonical preparation-step coordinates used in reviewed plans.
     * @param {Object} step Configured step with code, type, target and optional manifest/publication fields.
     * @returns {Object} Canonical descriptor with default phase/type; does not mutate the step.
     */
    stepIdentity: function (step) {
        return this.canonical({ code: step.code, type: step.type || 'DATA_RELEASE', phase: step.phase || 'BEFORE_PUBLICATION',
            dataType: step.dataType || (step.type === 'MEDIA_ASSET_MANIFEST' ? 'media' : ''), targetServer: step.targetServer || step.connectionName, targetRuntimeRole: step.targetRuntimeRole,
            operatorEnterpriseCode: step.operatorEnterpriseCode, publicationPlan: step.publicationPlan,
            manifestModule: step.manifestModule, manifestPath: step.manifestPath });
    },
    /**
     * Combines prerequisites with explicit preparation steps or derived legacy data packages.
     * @param {Object} profile Effective initialization profile including preparation and target defaults.
     * @returns {Object[]} Enabled required steps in configured order; does not mutate the profile.
     */
    configuredSteps: function (profile) {
        const preparation = profile.preparation || {};
        const raw = Array.isArray(preparation.steps) ? preparation.steps : [].concat(profile.dataPackages || []).map(pack => ({
            type: 'DATA_RELEASE', dataType: pack.dataType || (pack.type === 'MEDIA_ASSET_MANIFEST' ? 'media' : pack.kind === 'CORE_CONTENT' ? 'core' : 'sample'),
            targetServer: pack.targetServer || profile.target.connectionName,
            targetRuntimeRole: pack.targetRuntimeRole || profile.target.publication, ...pack,
        }));
        const steps = [].concat(preparation.prerequisites || [], raw);
        if (profile.preparationSelection || profile.releaseSelections || steps.some(step => step?.useOwnerRelease || step?.preparationTemplate)) this.fail();
        return steps.filter(step => step && step.enabled !== false && step.required !== false);
    },
    /** Review-only source identity from the destination's own canonical discovery, not a lifecycle receipt. */
    describeRelease: function (code, dataType) {
        const matches = SERVICE.DefaultDataReleaseService.discoverReleases(dataType).filter(item => item.releaseCode === code);
        if (matches.length !== 1 || matches[0].invalidManifest) this.fail();
        return Object.fromEntries(['moduleName', 'releaseCode', 'sectionCode', 'dataType', 'version', 'checksum',
            'sourceRoot', 'declaredFiles', 'prerequisites', 'installer', 'owningDomain', 'lifecycle', 'destinationRole', 'environmentScope', 'selectionPolicy']
            .filter(key => matches[0][key] !== undefined).map(key => [key, structuredClone(matches[0][key])]));
    },
    /** Reuses nImport confinement with a private read budget, never changing global installer limits. */
    sourceSnapshot: function (release) {
        const policy = this.policy(), owner = SERVICE.DefaultDataReleaseService, reader = Object.create(owner);
        reader.configuration = () => ({ ...owner.configuration(), maximumContributionBytes: policy.maximumSourceBytes,
            maximumContributionPayloadBytes: policy.maximumSourcePayloadBytes });
        return reader.contributionSourceSnapshot(NODICS.getRawModule(release.moduleName), release.sourceRoot, release.declaredFiles);
    },
    /** Read-only review material from effective configuration and canonical release discovery; never writes or installs a plan. */
    describePlan: function (profileCode, tenant, code, revision = 1) {
        if (!this.identifier(tenant) || !this.identifier(code) || !Number.isSafeInteger(revision) || revision < 1) this.fail();
        const profile = this.profile(profileCode), releases = SERVICE.DefaultDataReleaseService;
        const stages = this.configuredSteps(profile).map(step => {
            const descriptor = this.stepIdentity(step), binding = SERVICE.DefaultBackofficeApplicationInitializationService;
            const stage = { code: step.code, descriptor,
                server: typeof binding?.applicationTargetBinding === 'function'
                    ? binding.applicationTargetBinding(descriptor.targetServer, 'publish').connectionName : null,
                enterpriseCode: step.operatorEnterpriseCode || null };
            if (descriptor.type === 'DATA_RELEASE') {
                const matches = releases.discoverReleases(descriptor.dataType).filter(item => item.releaseCode === step.code);
                if (matches.length > 1 || matches[0]?.invalidManifest) this.fail();
                stage.release = matches.length ? this.describeRelease(step.code, descriptor.dataType) : null;
            }
            // Shared enterprise scope, Online coordinates and Media descriptors require explicit owner review.
            return stage;
        });
        return { contractVersion: 1, code, revision, tenant, profileCode, baselineCode: profile.baselineCode,
            profileDigest: this.digest(profile), stages };
    },
    /** Finds one selected coordinator pack for a receiver without that content pack. */
    coordinatorReference: function (code, coordinator) {
        if (!coordinator || !this.identifier(code) || CONFIG.get('runtimeRole')?.publication === 'ONLINE') return;
        const context = configurationInitializer.getPropertyBindingContext(__filename);
        if (context.projectCode !== coordinator.projectCode || context.environmentCode !== coordinator.environmentCode) return;
        const matches = [];
        for (const owner of coordinator.modules) {
            if (coordinator.remoteModules.includes(owner) ||
                NODICS.getRawModule(owner)?.metaData?.nodics?.kind !== 'content-pack') continue;
            const reference = context.readRuntimeProperty(coordinator.serverCode,
                ['publish', 'setup', 'observation', 'plans', code], coordinator.nodeCode || undefined, owner);
            if (reference?.moduleName === owner) matches.push(reference);
        }
        return matches.length === 1 ? matches[0] : undefined;
    },
    /** Plan files are reviewed input authority. Signed requests must also match the selected profile and stage. */
    resolvePlan: function (code, coordinator) {
        const policy = this.policy();
        if (!this.identifier(code)) this.fail();
        const reference = Object.hasOwn(policy.plans || {}, code) ? policy.plans[code] :
            policy.callers === null && policy.plans && this.coordinatorReference(code, coordinator);
        if (!reference) this.fail();
        let plan;
        try { plan = JSON.parse(this.bytes(reference).toString('utf8')); } catch (_) { this.fail(); }
        if (plan?.contractVersion !== 1 || plan.code !== code || !Number.isSafeInteger(plan.revision) || plan.revision < 1 ||
            (reference.revision !== undefined && plan.revision !== reference.revision) ||
            !this.identifier(plan.tenant) || !this.identifier(plan.profileCode) || !this.identifier(plan.baselineCode) ||
            !Array.isArray(plan.stages) || !plan.stages.length || plan.stages.length > 256 ||
            new Set(plan.stages.map(stage => stage.code)).size !== plan.stages.length) this.fail();
        if (!/^[a-f0-9]{64}$/.test(plan.profileDigest || '')) this.fail();
        // BackOffice checks its full effective profile before and after dispatch.
        // Target graphs may discover different profile contributions; their authority
        // is the exact locally approved file checksum plus runtime-owned stage reads.
        for (const stage of plan.stages) {
            if (!this.identifier(stage.code) || !this.identifier(stage.server) || !this.identifier(stage.enterpriseCode) ||
                !this.identifier(stage.descriptor?.targetServer) || !this.identifier(stage.descriptor?.targetRuntimeRole) ||
                (stage.descriptor.operatorEnterpriseCode !== undefined && stage.enterpriseCode !== stage.descriptor.operatorEnterpriseCode)) this.fail();
            if (stage.descriptor.type === 'GOVERNED_PUBLICATIONS') {
                const items = stage.descriptor.publicationPlan?.items;
                if (stage.descriptor.phase !== 'AFTER_PUBLICATION' || stage.descriptor.publicationPlan?.contractVersion !== 1 ||
                    !Array.isArray(items) || !items.length || items.length > 256 ||
                    !this.identifier(stage.online?.server) || !this.identifier(stage.online?.runtimeRole) ||
                    new Set(items.map(item => item.code)).size !== items.length ||
                    items.some(item => !['code', 'domain', 'rootType', 'rootCode', 'sourceVersion'].every(key => this.identifier(item[key])) ||
                        item.input?.publicationCode !== item.code) ||
                    stage.publications !== undefined && (!Array.isArray(stage.publications) || stage.publications.length > items.length ||
                        new Set(stage.publications.map(pin => pin.code)).size !== stage.publications.length ||
                        stage.publications.some(pin => !items.some(item => item.code === pin.code) ||
                            Object.keys(pin).some(key => !['code', 'revision', 'targetVersion', 'operationKey', 'previousOnlineVersion'].includes(key)) ||
                            pin.revision !== undefined && (!Number.isSafeInteger(pin.revision) || pin.revision < 0) ||
                            ['targetVersion', 'operationKey'].some(key => pin[key] !== undefined && !this.identifier(pin[key])) ||
                            pin.previousOnlineVersion !== undefined && pin.previousOnlineVersion !== null && !this.identifier(pin.previousOnlineVersion)))) this.fail();
            } else if (stage.descriptor.type === 'DATA_RELEASE') {
                if (!stage.release || stage.release.releaseCode !== stage.code ||
                    stage.release.moduleName !== stage.code.split(':')[0] || stage.release.dataType !== stage.descriptor.dataType ||
                    !this.identifier(stage.release.version) || !/^[a-f0-9]{64}$/.test(stage.release.checksum || '') ||
                    !Array.isArray(stage.release.declaredFiles) || !stage.release.declaredFiles.length ||
                    !Array.isArray(stage.release.prerequisites) || stage.release.prerequisites.length > 256 ||
                    !Array.isArray(stage.release.environmentScope)) this.fail();
            } else if (stage.descriptor.type === 'MEDIA_ASSET_MANIFEST') {
                if (!Array.isArray(stage.assets) || !stage.assets.length || stage.assets.length > 100 ||
                    stage.manifest?.moduleName !== stage.descriptor.manifestModule || stage.manifest?.path !== stage.descriptor.manifestPath) this.fail();
            } else this.fail();
        }
        if (plan.baseline && (!this.identifier(plan.baseline.enterpriseCode) ||
            !this.identifier(plan.baseline.server) || !this.identifier(plan.baseline.runtimeRole) ||
            !/^[a-f0-9]{64}$/.test(plan.baseline.descriptorDigest || '') ||
            plan.baseline.publication !== undefined && (!['code', 'rootType', 'rootCode', 'sourceVersion', 'targetVersion'].every(key =>
                this.identifier(plan.baseline.publication[key])) || !Number.isSafeInteger(plan.baseline.publication.revision) ||
                plan.baseline.publication.revision < 0))) this.fail();
        return { plan, checksum: reference.checksum, reference: structuredClone(reference) };
    },
    /** Returns the one native BackOffice placement named by the signed service principal.
     * @param {Object} auth Verified runtime service principal.
     * @returns {Object|undefined} Matching local coordinator, if unambiguous.
     */
    observationCoordinator: function (auth) {
        const scope = auth.runtimeScope, detail = CONFIG.get('defaultAuthDetail', auth.tenant);
        const coordinates = ['projectCode', 'environmentCode', 'serverCode', 'instanceCode'];
        if (!detail?.entCode || detail.entCode !== auth.entCode || auth.serviceId !== 'apiAdmin' ||
            scope.instanceCode !== auth.runtimeInstanceId || !coordinates.every(key => this.identifier(scope[key]))) return;
        const topology = SERVICE.DefaultDeploymentModuleOwnershipService?.runtimeTopology?.();
        if (!Array.isArray(topology)) return;
        const matches = topology.filter(placement =>
            coordinates.every(key => placement[key] === scope[key]) && placement.runtimeRole?.publication === 'OPERATIONAL' &&
            Array.isArray(placement.modules) && placement.modules.includes('backoffice') &&
            Array.isArray(placement.remoteModules) && !placement.remoteModules.includes('backoffice'));
        if (matches.length === 1) return matches[0];
    },

    /** Validates the exact placement of an explicitly configured caller.
     * @param {Object} caller Reviewed caller and optional deployment coordinates.
     * @param {Object} auth Verified runtime service principal.
     * @returns {boolean} Whether the signed principal satisfies the placement policy.
     */
    matchesObservationPlacement: function (caller, auth) {
        const scope = auth.runtimeScope;
        const coordinates = ['projectCode', 'environmentCode', 'serverCode', 'instanceCode'];
        if (['tenant', 'enterpriseCode', 'serviceId', ...coordinates].some(key => Object.hasOwn(caller, key))) {
            return caller.tenant === auth.tenant && caller.enterpriseCode === auth.entCode && caller.serviceId === auth.serviceId &&
                coordinates.every(key => this.identifier(caller[key]) && caller[key] === scope[key]) &&
                caller.instanceCode === auth.runtimeInstanceId;
        }
        return Boolean(this.observationCoordinator(auth));
    },

    /** Matches a reviewed profile selected by its exact native BackOffice coordinator.
     * @param {Object} resolved Locally approved plan and immutable module reference.
     * @param {Object} auth Verified runtime service principal.
     * @returns {boolean} Whether the coordinator currently selects the plan for its active owner.
     */
    matchesReviewedProfile: function (resolved, auth) {
        const coordinator = this.observationCoordinator(auth), owner = resolved.reference.moduleName;
        if (!coordinator || !coordinator.modules.includes(owner) || coordinator.remoteModules.includes(owner)) return false;
        const { projectCode, environmentCode, serverCode, nodeCode } = coordinator;
        const grantCode = SERVICE.DefaultServiceTokenService.runtimeDeploymentGrantCode(environmentCode, serverCode);
        if (!this.identifier(grantCode) || auth.runtimeScope.assignmentCode !== grantCode) return false;
        const serverPath = NODICS.getServerPath?.();
        if (!serverPath) return false;
        try {
            const context = configurationInitializer.getPropertyBindingContext(path.join(serverPath, 'config', 'properties.js'));
            if (context.projectCode !== projectCode || context.environmentCode !== environmentCode ||
                !configurationInitializer.discoverDeploymentServers(context).some(server => server.code === serverCode)) return false;
            const read = property => context.readRuntimeProperty(serverCode, property, nodeCode || undefined, owner);
            const observation = ['publish', 'setup', 'observation'];
            const enabled = read([...observation, 'enabled']) ?? null;
            const callers = read([...observation, 'callers']) ?? null;
            if (!this.allowsObservation({ enabled, callers })) return false;
            const owners = coordinator.modules.filter(module => !coordinator.remoteModules.includes(module));
            const code = this.selectedPlanCode(resolved.plan.profileCode, owner, read, owners);
            if (code !== resolved.plan.code) return false;
            const reference = read([...observation, 'plans', code]);
            return reference?.moduleName === owner && reference.checksum === resolved.checksum &&
                (reference.revision === undefined || reference.revision === resolved.plan.revision);
        } catch (_) {
            return false;
        }
    },

    /** Dedicated recognized permission plus an exact approved deployment; never expands or rewrites signed claims. */
    authorize: function (request, input) {
        const policy = this.policy(), permission = serviceRoutePermission(observationRoute);
        const expectedKeys = input?.mode === 'TARGET' ? 'checksum,contractVersion,mode,operations,planCode,revision,stageCode' :
            'checksum,contractVersion,mode,planCode,revision,stageCode';
        if (!input || Object.keys(input).sort().join(',') !== expectedKeys ||
            input.contractVersion !== 1 || !['SOURCE', 'TARGET', 'INSTALLATION', 'MEDIA', 'BASELINE'].includes(input.mode) ||
            !this.identifier(input.stageCode)) this.fail();
        // This fixed capability contract is not an editable vocabulary lookup.
        // The independently issued runtime grant below remains mandatory.
        const auth = SERVICE.DefaultServiceTokenService.requireRuntimePrincipal(request, 'publish');
        if (auth !== request.authData || auth.principalType !== 'service' || auth.isSystem ||
            !Array.isArray(auth.permissions) || !auth.permissions.includes(permission) ||
            [auth.enterpriseCode, request.enterpriseCode, request.entCode].some(value => value !== undefined && value !== auth.entCode) ||
            [auth.tenantCode, request.tenantCode, request.httpRequest?.headers?.tenant, request.httpRequest?.headers?.['x-tenant-code']]
                .some(value => value !== undefined && value !== auth.tenant) ||
            [request.httpRequest?.headers?.['x-enterprise-code'], request.httpRequest?.headers?.enterpriseCode]
                .some(value => value !== undefined && value !== auth.entCode) ||
            auth.runtimeScope.environmentCode !== NODICS.getSelectedEnvironmentName()) this.fail();
        if (policy.callers !== null) {
            const callers = Object.values(policy.callers || {}).filter(caller => caller &&
                this.identifier(caller.assignmentCode) && caller.assignmentCode === auth.runtimeScope.assignmentCode &&
                Array.isArray(caller.plans) && caller.plans.includes(input.planCode) && this.matchesObservationPlacement(caller, auth));
            if (callers.length !== 1) this.fail();
        }
        const resolved = this.resolvePlan(input.planCode,
            policy.callers === null ? this.observationCoordinator(auth) : undefined), { plan } = resolved;
        if (input.checksum !== resolved.checksum || input.revision !== plan.revision || request.tenant !== plan.tenant ||
            (policy.callers === null && !this.matchesReviewedProfile(resolved, auth))) this.fail();
        const stage = input.mode === 'BASELINE' ? plan.baseline : plan.stages.find(item => item.code === input.stageCode);
        if (!stage || (input.mode === 'BASELINE' && input.stageCode !== plan.baselineCode)) this.fail();
        if (input.mode === 'TARGET' && (!Array.isArray(input.operations) ||
            input.operations.length !== stage.descriptor.publicationPlan.items.length ||
            stage.descriptor.publicationPlan.items.some(item => input.operations.filter(operation =>
                operation && Object.keys(operation).sort().join(',') === 'code,operationKey' && operation.code === item.code &&
                this.identifier(operation.operationKey)).length !== 1))) this.fail();
        const target = input.mode === 'TARGET' ? stage.online : input.mode === 'BASELINE' ? stage :
            { server: stage.server, runtimeRole: stage.descriptor.targetRuntimeRole };
        if (target?.server !== NODICS.getServerName() || target?.runtimeRole !== CONFIG.get('runtimeRole')?.code ||
            (input.mode === 'SOURCE' || input.mode === 'TARGET') && stage.descriptor.type !== 'GOVERNED_PUBLICATIONS' ||
            input.mode === 'INSTALLATION' && stage.descriptor.type !== 'DATA_RELEASE' ||
            input.mode === 'MEDIA' && stage.descriptor.type !== 'MEDIA_ASSET_MANIFEST') this.fail();
        // Enterprise is a reviewed target scope, not a substituted authentication principal.
        const ownerRequest = { tenant: plan.tenant, enterpriseCode: stage.enterpriseCode, authData: request.authData };
        return { ...resolved, stage, ownerRequest, operations: input.operations, policyDigest: this.digest(policy) };
    },
    /** Rejects failed/ambiguous owner reads; all calls explicitly bypass item caches. */
    readOne: async function (service, request, query) {
        if (typeof service?.get !== 'function') this.fail();
        const response = await service.get({ tenant: request.tenant, authData: request.authData, query,
            options: { skipItemCache: true, recursive: false }, searchOptions: { limit: 2, pageSize: 2, pageNumber: 1 } });
        if (!isCompleteGeneratedFind(response, 1) || response.result.some(row =>
            row.code !== query.code || [row.tenant, row.tenantCode].some(value => value !== undefined && value !== request.tenant))) this.fail();
        return response.result[0];
    },
    /**
     * Resolves the source version provider only when domain adapter and workflow registrations exist.
     * @param {string} domain Publication domain from the reviewed stage.
     * @returns {Object} Registered provider without invoking it; throws when registration is incomplete.
     */
    provider: function (domain) {
        const config = CONFIG.get('publish')?.providers, name = config?.versionProviders?.[domain], provider = name && SERVICE[name];
        if (!provider || !config.domainAdapters?.[domain] || !config.workflowProviders?.[domain]) this.fail();
        return provider;
    },
    /** Target-only registration never requires source adapters, workflows or publishing authority. */
    targetObserver: function (domain) {
        const name = this.policy().targetObservers?.[domain], owner = typeof name === 'string' && SERVICE[name];
        if (!this.identifier(domain) || !this.identifier(name) || !NODICS.isModuleActive(domain) ||
            typeof owner?.observeSetupTarget !== 'function') this.fail();
        return owner;
    },
    /**
     * Reads source publication approval, activation and committed receipt evidence, fencing row drift.
     * @param {Object} context Authorized stage with ownerRequest and optional exact publication pins.
     * @returns {Promise<Object>} Read-only ready/items projection; rejects invalid scope, pins or owner failures.
     */
    source: async function (context) {
        const { stage, ownerRequest: request } = context, items = [];
        for (const item of stage.descriptor.publicationPlan.items) {
            const provider = this.provider(item.domain), pin = stage.publications?.find(row => row.code === item.code) || {};
            const publication = await this.readOne(SERVICE.DefaultPublicationRequestService, request, { code: item.code });
            if (!publication) { items.push({ code: item.code, status: 'NOT_CURRENT' }); continue; }
            const legacyProduct = item.domain === 'product' && typeof provider.getPublicationEnterprise === 'function' &&
                (publication.tenantCode === undefined || publication.enterpriseCode === undefined);
            const selected = provider.isSetupSelection?.(item) === true;
            if (['code', 'domain', 'rootType', 'rootCode'].some(key => publication[key] !== item[key]) ||
                (!selected && publication.sourceVersion !== item.sourceVersion) ||
                [publication.tenantCode, publication.tenant].some(value => value !== undefined && value !== request.tenant) ||
                publication.tenantCode === undefined && !legacyProduct ||
                publication.enterpriseCode !== undefined && publication.enterpriseCode !== request.enterpriseCode ||
                !Number.isSafeInteger(publication.revision) || publication.revision < 0 ||
                pin.revision !== undefined && publication.revision !== pin.revision) this.fail();
            // Legacy Product journals predate both scope stamps. Only its sealed
            // root owner may resolve absence; explicit foreign scope never falls back.
            const enterpriseCode = legacyProduct
                ? await provider.getPublicationEnterprise(publication, request) : publication.enterpriseCode;
            if (enterpriseCode !== request.enterpriseCode) this.fail();
            const version = await provider.validateSetup(publication, request, item);
            if (selected && (!this.identifier(version) || publication.sourceVersion !== version)) this.fail();
            const receipt = publication.auditTrail?.filter(entry => entry.toState === 'ONLINE').at(-1)?.details?.receipt;
            const operation = publication.activationOperation;
            const current = publication.state === 'ONLINE' && publication.targetVersion === version &&
                (pin.targetVersion === undefined || version === pin.targetVersion) &&
                publication.auditTrail?.some(entry => entry.toState === 'APPROVED') &&
                this.identifier(operation?.key) && (pin.operationKey === undefined || operation.key === pin.operationKey) &&
                (operation.previousOnlineVersion === null || this.identifier(operation.previousOnlineVersion)) &&
                (pin.previousOnlineVersion === undefined || operation.previousOnlineVersion === pin.previousOnlineVersion) &&
                await provider.isSetupReceiptCommitted(publication, request, receipt) === true &&
                receipt?.operationKey === operation.key && receipt.publicationCode === item.code &&
                receipt.sourceVersion === publication.sourceVersion && receipt.targetVersion === version;
            const final = await this.readOne(SERVICE.DefaultPublicationRequestService, request, { code: item.code });
            if (this.digest(publication) !== this.digest(final)) this.fail();
            items.push({ code: item.code, domain: item.domain, rootType: item.rootType, rootCode: item.rootCode,
                sourceVersion: publication.sourceVersion, targetVersion: publication.targetVersion, revision: publication.revision,
                ...(selected ? { selectionVersion: item.sourceVersion } : {}),
                operationKey: operation?.key, previousOnlineVersion: operation?.previousOnlineVersion,
                status: current ? 'CURRENT' : 'NOT_CURRENT' });
        }
        return { ready: items.every(item => item.status === 'CURRENT'), items };
    },
    /**
     * Reads target-owner version and receipt evidence against the reviewed activation operations.
     * @param {Object} context Authorized stage, ownerRequest and exact per-publication operations.
     * @returns {Promise<Object>} Read-only ready/items projection; rejects pin conflicts or observer failures.
     */
    target: async function (context) {
        const { stage, ownerRequest: request } = context, items = [];
        for (const item of stage.descriptor.publicationPlan.items) {
            const pin = stage.publications?.find(row => row.code === item.code) || {}, provider = this.targetObserver(item.domain);
            if (typeof provider.observeSetupTarget !== 'function') this.fail();
            const operationKey = context.operations.find(operation => operation.code === item.code).operationKey;
            if (pin.operationKey !== undefined && pin.operationKey !== operationKey) this.fail();
            const target = await provider.observeSetupTarget({ ...item, targetVersion: pin.targetVersion,
                activationOperation: { key: operationKey, previousOnlineVersion: pin.previousOnlineVersion } }, request);
            const receipt = target?.receipt;
            // The target owner verifies the retained selection before returning its exact version.
            const sourceVersion = provider.isSetupSelection?.(item) === true ? target?.version : item.sourceVersion;
            // These typed owners omit a null predecessor in persistence. Their
            // read hook proves the applied receipt against the actual pointer CAS;
            // normalize only that scoped, revision-backed absence in projection.
            const typedNoPredecessor = ['pricing', 'inventory', 'tax', 'promotion'].includes(item.domain) &&
                receipt?.previousOnlineVersion === undefined && receipt?.applied === true &&
                receipt.tenant === request.tenant && receipt.enterpriseCode === request.enterpriseCode &&
                receipt.fingerprint === sourceVersion && Number.isSafeInteger(receipt.expectedRevision) &&
                receipt.expectedRevision >= 0 && target.revision === receipt.expectedRevision + 1;
            const previousOnlineVersion = typedNoPredecessor ? null : receipt?.previousOnlineVersion;
            const current = this.identifier(target?.version) && (pin.targetVersion === undefined || target.version === pin.targetVersion) &&
                receipt?.operationKey === operationKey &&
                receipt.publicationCode === item.code && receipt.sourceVersion === sourceVersion &&
                receipt.targetVersion === target.version &&
                (previousOnlineVersion === null || this.identifier(previousOnlineVersion)) &&
                (pin.previousOnlineVersion === undefined || previousOnlineVersion === pin.previousOnlineVersion);
            items.push({ code: item.code, domain: item.domain, rootType: item.rootType, rootCode: item.rootCode,
                sourceVersion, targetVersion: target?.version ?? null, revision: target?.revision,
                operationKey: receipt?.operationKey, previousOnlineVersion,
                status: current ? 'CURRENT' : 'NOT_CURRENT' });
        }
        return { ready: items.every(item => item.status === 'CURRENT'), items };
    },
    /**
     * Verifies discovered release bytes against reviewed pins and reads its installation receipt.
     * @param {Object} context Authorized data-release stage and scoped ownerRequest.
     * @returns {Promise<Object>} Read-only installation readiness; rejects release drift or invalid receipt identity.
     */
    installation: async function (context) {
        const { stage, ownerRequest: request } = context, owner = SERVICE.DefaultDataReleaseService;
        const pin = stage.release;
        const release = owner.discoverManifestRelease(pin, pin.dataType);
        if (!release || release.releaseCode !== stage.code) this.fail();
        if (release.invalidManifest || ['moduleName', 'releaseCode', 'dataType', 'sectionCode', 'version', 'checksum', 'sourceRoot',
            'installer', 'owningDomain', 'lifecycle', 'destinationRole'].some(key => release[key] !== pin[key]) ||
            this.digest(release.environmentScope) !== this.digest(pin.environmentScope) ||
            this.digest(release.prerequisites) !== this.digest(pin.prerequisites) ||
            this.digest(release.declaredFiles) !== this.digest(pin.declaredFiles)) this.fail();
        owner.validateDestination(release);
        const snapshot = this.sourceSnapshot(release);
        const hashes = release.declaredFiles.slice().sort().map(name => {
            const bytes = snapshot.files.get(name); if (!Buffer.isBuffer(bytes)) this.fail();
            return name + ':' + crypto.createHash('sha256').update(bytes).digest('hex');
        });
        if (crypto.createHash('sha256').update(hashes.join('|'))
            .update(release.prerequisites.length ? '|prerequisites:' + JSON.stringify(release.prerequisites) : '')
            .digest('hex') !== pin.checksum) this.fail();
        const code = owner.installationCode(request.tenant, release);
        const receipt = await this.readOne(SERVICE.DefaultDataInstallationService, request, { code });
        if (receipt && (receipt.code !== code || receipt.tenant !== request.tenant ||
            receipt.environment !== NODICS.getSelectedEnvironmentName() ||
            ['moduleName', 'releaseCode', 'sectionCode', 'dataType'].some(key => receipt[key] !== release[key]))) this.fail();
        const ready = Boolean(receipt && receipt.active === true && receipt.status === 'CURRENT' &&
            receipt.version === pin.version && receipt.checksum === pin.checksum && this.identifier(receipt.executionId));
        let installationStatus = 'UNKNOWN';
        if (ready) installationStatus = 'CURRENT';
        else if (!receipt && !owner.activeExecutions?.has(request.tenant + ':' + pin.dataType)) installationStatus = 'NOT_INSTALLED';
        else if (receipt?.active === true && ['FAILED', 'RUNNING'].includes(receipt.status) &&
            receipt.availableVersion === pin.version && receipt.availableChecksum === pin.checksum &&
            this.identifier(receipt.executionId)) installationStatus = receipt.status;
        // An unsuccessful attempt may retain a previous successful run ID.
        return { ready, releaseCode: stage.code, version: release.version, releaseChecksum: release.checksum,
            status: ready ? 'CURRENT' : 'NOT_CURRENT', installationStatus,
            installationRunId: ready ? receipt.runId : undefined, executionId: ready ? receipt.executionId : undefined };
    },
    /**
     * Verifies the reviewed manifest bytes and inspects matching persisted Media metadata.
     * @param {Object} context Authorized manifest/assets stage and ownerRequest with matching enterprise.
     * @returns {Promise<Object>} Read-only metadata readiness without stored-byte verification; rejects mismatched evidence.
     */
    media: async function (context) {
        this.bytes(context.stage.manifest);
        const owner = SERVICE.DefaultMediaReadinessService;
        if (typeof owner?.inspect !== 'function' || context.ownerRequest.authData.entCode !== context.stage.enterpriseCode) this.fail();
        const evidence = await owner.inspect({ assets: context.stage.assets }, context.ownerRequest);
        if (evidence?.contractVersion !== 1 || evidence.owner !== 'media' || evidence.evidenceKind !== 'PERSISTED_CURRENT_METADATA' ||
            !Array.isArray(evidence.items) || evidence.items.length !== context.stage.assets.length ||
            evidence.items.some((item, index) => item.mediaCode !== context.stage.assets[index].mediaCode ||
                item.checksum !== context.stage.assets[index].checksum || item.storedBytesVerified !== false)) this.fail();
        return { ready: evidence.items.every(item => item.metadataMatched === true),
            evidenceKind: evidence.evidenceKind, items: evidence.items };
    },
    /**
     * Reads CMS baseline authority, active version and Media qualification against the reviewed descriptor.
     * @param {Object} context Authorized plan, baseline stage and scoped ownerRequest.
     * @returns {Promise<Object>} Read-only ready/authority projection; rejects descriptor, publication or owner mismatches.
     */
    baseline: async function (context) {
        const { plan, stage, ownerRequest: request } = context, owner = SERVICE.DefaultCmsPublicationBaselineService;
        if (!owner) this.fail();
        const descriptor = owner.descriptor(plan.baselineCode);
        if (this.digest(descriptor) !== stage.descriptorDigest) this.fail();
        const publicationCode = owner.publicationCode(descriptor);
        const row = await this.readOne(SERVICE.DefaultPublicationRequestService, request, { code: publicationCode });
        if (!row) return { ready: false, authority: { baselineCode: plan.baselineCode, readiness: 'NOT_IMPORTED' } };
        if (row.code !== publicationCode || !Number.isSafeInteger(row.revision) || row.revision < 0 ||
            [row.tenant, row.tenantCode].some(value => value !== undefined && value !== request.tenant) ||
            row.enterpriseCode !== undefined && row.enterpriseCode !== stage.enterpriseCode ||
            stage.publication && ['code', 'revision', 'sourceVersion', 'targetVersion', 'rootType', 'rootCode'].some(key => row[key] !== stage.publication[key]) ||
            ['rootType', 'rootCode', 'sourceVersion'].some(key => row[key] !== descriptor[key]) ||
            row.domain !== 'cms') this.fail();
        const evidence = await owner.status(plan.baselineCode, request);
        if (evidence?.baselineCode !== plan.baselineCode || evidence.publication?.code !== row.code ||
            evidence.publication.revision !== row.revision || evidence.publication.state !== row.state ||
            evidence.publication.sourceVersion !== row.sourceVersion ||
            evidence.publication.targetVersion !== row.targetVersion ||
            row.workflowRef !== undefined && evidence.publication.workflowRef !== row.workflowRef) this.fail();
        const diagnostic = evidence.publication.approvalDiagnostic;
        if (diagnostic && (diagnostic.publicationCode !== undefined && diagnostic.publicationCode !== row.code ||
            diagnostic.publicationRevision !== undefined && diagnostic.publicationRevision !== row.revision ||
            diagnostic.publicationState !== undefined && diagnostic.publicationState !== row.state ||
            diagnostic.workflowRef !== undefined && diagnostic.workflowRef !== evidence.publication.workflowRef)) this.fail();
        const provider = SERVICE.DefaultCmsPublicationVersionProviderService;
        const active = evidence.readiness !== 'READY' ? undefined : descriptor.rootType === 'site'
            ? await provider.transport().getStatus({ scope: { site: descriptor.rootCode, bundle: true } }, request)
            : await provider.getOnlineVersion(row, request);
        const ready = Boolean(row.state === 'ONLINE' && this.identifier(row.targetVersion) &&
            row.auditTrail?.some(entry => entry.toState === 'APPROVED') &&
            active?.version === row.targetVersion && evidence.readiness === 'READY' && evidence.releaseStatus === 'CURRENT' &&
            evidence.publication.state === 'ONLINE' && evidence.mediaDependencies?.qualified === true);
        const readiness = ready ? 'READY' : ['NOT_IMPORTED', 'IMPORTING', 'IMPORTED', 'PUBLICATION_PENDING',
            'RETIRED', 'ROLLED_BACK', 'REJECTED', 'FAILED', 'MEDIA_DEPENDENCIES_PENDING'].includes(evidence.readiness)
            ? evidence.readiness : 'BLOCKED';
        return { ready, authority: { baselineCode: plan.baselineCode, readiness,
            ...this.baselineFields(evidence, ['releaseCode', 'releaseVersion']),
            releaseStatus: evidence.releaseStatus,
            publicationDiagnostic: this.baselineFields(evidence.publicationDiagnostic,
                ['source', 'owner', 'status', 'severity', 'publicationCode', 'publicationState', 'workflowRef',
                    'approvalStatus', 'message', 'suggestedAction', 'disabledReason']),
            publication: { code: row.code, state: row.state, revision: row.revision, sourceVersion: row.sourceVersion, targetVersion: row.targetVersion,
                ...this.baselineFields(evidence.publication, ['workflowRef', 'correlationId']),
                approvalDiagnostic: this.baselineFields(diagnostic, ['source', 'owner', 'status', 'publicationCode',
                    'publicationState', 'workflowRef', 'taskCode', 'taskStatus', 'assignee', 'queue',
                    'message', 'suggestedAction', 'disabledReason'], ['publicationRevision']),
                approvalTask: this.baselineFields(evidence.publication.approvalTask,
                    ['code', 'status', 'assignee', 'queue'], [], ['requiresAssignee']) },
            mediaDependencies: { contractVersion: 1, owner: 'media', qualified: evidence.mediaDependencies?.qualified === true,
                status: evidence.mediaDependencies?.status, dependencies: [].concat(evidence.mediaDependencies?.dependencies || []).map(item => ({
                    owner: item.owner, mediaCode: item.mediaCode, versionId: item.versionId, checksum: item.checksum,
                    publicationCode: item.publicationCode, status: item.status, qualified: item.qualified === true })) } } };
    },
    /** Projects only named, bounded scalar owner fields; never returns raw workflow, errors or persistence context. */
    baselineFields: function (value, strings, integers = [], booleans = []) {
        if (!value || typeof value !== 'object' || Array.isArray(value)) return undefined;
        return Object.fromEntries([
            ...strings.filter(key => typeof value[key] === 'string' && value[key].length <= 2048),
            ...integers.filter(key => Number.isSafeInteger(value[key]) && value[key] >= 0),
            ...booleans.filter(key => typeof value[key] === 'boolean')
        ].map(key => [key, value[key]]));
    },
    /** Two fresh observations fence drift; every call rechecks policy, plan bytes and configuration. No result is retained. */
    observe: async function (request, input) {
        try {
            input = structuredClone(input);
            const context = this.authorize(request, input), method = { SOURCE: 'source', TARGET: 'target',
                INSTALLATION: 'installation', MEDIA: 'media', BASELINE: 'baseline' }[input.mode];
            const identity = SERVICE.DefaultIdentityGovernanceService;
            if (typeof identity?.getSystemAuthData !== 'function') this.fail();
            const persistenceAuth = identity.getSystemAuthData();
            if (persistenceAuth?.isSystem !== true) this.fail();
            // Only these fixed read-only owner methods receive private persistence
            // authority after exact deployment/plan admission. Never return it or
            // mutate the external principal; lifecycle/action methods are unreachable.
            context.ownerRequest = { ...context.ownerRequest,
                authData: { ...context.ownerRequest.authData, ...persistenceAuth } };
            const first = await this[method](context), second = await this[method](context);
            const final = this.authorize(request, input);
            if (context.policyDigest !== final.policyDigest || this.digest(first) !== this.digest(second)) this.fail();
            return { ...second, contractVersion: 1, planCode: input.planCode, checksum: context.checksum, revision: context.plan.revision,
                profileCode: context.plan.profileCode, baselineCode: context.plan.baselineCode, tenant: context.plan.tenant,
                stageCode: input.stageCode, enterpriseCode: context.stage.enterpriseCode, mode: input.mode,
                server: NODICS.getServerName(), runtimeRole: CONFIG.get('runtimeRole').code };
        } catch (_) { this.fail(); }
    },
};
