/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nodics.localization/test/localizationAdopterContributionContract.test
 * @description Validates each adopter’s Localization contribution through the owner’s message validator.
 * @layer test
 * @owner nodics.localization
 * @override Extend the nodics.localization test fixtures and expectations when this owner contract changes.
 */
'use strict';
const assert = require('node:assert/strict');
const path = require('node:path');
const root = path.resolve(__dirname, '../..');
const contributionValidator = require('../modules/localizationCore/src/service/defaultLocalizationContributionService');
const localization = require('../modules/localizationCore/config/properties').localization;
const authenticationStatuses = require(path.join(root, 'nodics.foundation/modules/nAuth/src/utils/statusDefinitions'));
global.CONFIG = { get: (key) => key === 'localization' ? localization : undefined };
global.SERVICE = {
    DefaultLocalizationMessageValidationService: require('../modules/localizationCore/src/service/defaultLocalizationMessageValidationService')
};
const sources = [
    ['axis', 'nodics.platform/modules/axis/src/service/defaultAxisBackofficeCapabilityService.js'],
    ['localizationCore', 'nodics.localization/modules/localizationCore/src/service/defaultLocalizationCoreLocalizationContributionService.js'],
    ['nAuth', 'nodics.foundation/modules/nAuth/src/service/defaultAuthLocalizationContributionService.js'],
    ['commsCore', 'nodics.communication/modules/commsCore/src/service/defaultCommunicationLocalizationContributionService.js'],
    ['profile', 'nodics.platform/modules/profile/src/service/defaultProfileLocalizationContributionService.js'],
    ['workflow', 'nodics.process/modules/workflow/src/service/defaultProcessLocalizationContributionService.js'],
    ['engagementCore', 'nodics.engagement/modules/engagementCore/src/service/defaultEngagementLocalizationContributionService.js'],
    ['cronjob', 'nodics.process/modules/cronjob/src/service/defaultCronjobLocalizationContributionService.js']
];
sources.forEach(([owner, file]) => {
    let contribution = require(path.join(root, file)).getLocalizationContribution();
    assert.equal(contribution.ownerModule, owner);
    assert.equal(contribution.formatVersion, 1);
    assert(contribution.entries.length > 0);
    assert(contribution.entries.every(entry => entry.namespace && entry.key && entry.defaultMessage && entry.exposure));
    const normalized = contributionValidator.validate(contribution);
    if (owner === 'nAuth') {
        assert(normalized.entries.some(entry => `${entry.namespace}.${entry.key}` === authenticationStatuses.ERR_AUTH_00002.messageKey));
    }
});
[
    ['product', 'nodics.commerce/modules/baseCommerce/modules/product/src/service/defaultProductLocalizationContributionService.js'],
    ['cart', 'nodics.commerce/modules/checkout/modules/cart/src/service/defaultCartLocalizationContributionService.js'],
    ['order', 'nodics.commerce/modules/checkout/modules/order/src/service/defaultOrderLocalizationContributionService.js']
].forEach(([owner, file]) => {
    let contribution = require(path.join(root, file)).getLocalizationContribution();
    assert.equal(contribution.ownerModule, owner);
    assert.equal(contribution.formatVersion, 1);
    assert(contribution.entries.length > 0);
});
assert(require('../modules/localizationCore/src/service/defaultLocalizationCoreBackofficeCapabilityService').getCapability().navigation.length >= 5);
// Public first-use copy is available for governed localization before the managed login exists.
const firstRunAxis = require(path.join(root, sources[0][1])).getLocalizationContribution().entries;
const recovery = require(path.join(root, 'nodics.platform/modules/profile/src/service/defaultProfileLocalizationContributionService')).getLocalizationContribution().entries;
const recoveryTitle = require(path.join(root, 'nodics.platform/modules/profile/config/properties')).profileEmployeeRecovery.presentation.title;
for (const [entries, namespace, key, message] of [
    [firstRunAxis, 'common', 'authentication.first-run.introduction', 'Sign in with your employee account to continue.'],
    [firstRunAxis, 'common', 'authentication.first-run.login-id', 'Login ID'],
    [recovery, 'profile', 'employee-recovery.title', recoveryTitle],
    [recovery, 'profile', 'employee-recovery.title.source', recoveryTitle]
]) {
    const entry = entries.find(item => item.namespace === namespace && item.key === key);
    assert.equal(entry?.exposure, 'PUBLIC');
    assert.equal(entry?.defaultMessage, message);
    assert.equal(entry.translations, undefined);
}
// Review references stay in the source. Actual module discovery only contributes the English key contract.
const profileMessages = require(path.join(root, 'nodics.platform/modules/profile/src/service/localization/workflowMessages.json')).entries;
const axisMessages = require(path.join(root, 'nodics.platform/modules/axis/src/service/localization/workflowMessages.json')).entries;
for (const [reference, definitions, key, sourceBound] of [
    [axisMessages, firstRunAxis, 'authentication.axisemployeeloginformcomponent.submitlabel', true],
    [axisMessages, firstRunAxis, 'authentication.first-run.introduction', false],
    [axisMessages, firstRunAxis, 'context.enterprise-code', false],
    [axisMessages, firstRunAxis, 'authentication.first-run.login-id', false],
    [axisMessages, firstRunAxis, 'authentication.axisemployeeloginformcomponent.passwordlabel', true],
    [axisMessages, firstRunAxis, 'authentication.join-enterprise', true],
    [profileMessages, recovery, 'employee-recovery.title', true]
]) {
    const entry = reference.find(item => item.key === key);
    assert.match(entry.translations.ar, /\p{Script=Arabic}/u);
    const definition = definitions.find(item => item.namespace === entry.namespace && item.key === key);
    assert.equal(entry.defaultMessage, definition.defaultMessage);
    assert.equal(definition.translations, undefined);
    if (sourceBound) {
        const marker = reference.find(item => item.namespace === entry.namespace && item.key === key + '.source');
        assert.equal(marker.translations.ar, definition.defaultMessage);
    }
}
// The owner resource supplies the first shell message and remains independent of the returned definition.
const axisProvider = require(path.join(root, sources[0][1]));
const resource = require(path.join(root, 'nodics.platform/modules/axis/src/service/localization/workflowMessages.json'));
const skipLink = resource.entries.find(entry => entry.namespace === 'common' && entry.key === 'skip-to-main-content');
const originalLabel = skipLink.defaultMessage;
try {
    skipLink.defaultMessage = 'Updated owner label';
    const first = axisProvider.getLocalizationContribution().entries[0];
    assert.equal(first.defaultMessage, skipLink.defaultMessage);
    assert.equal(first.translations, undefined);
    const sourceEntry = resource.entries[0];
    const pick = () => axisProvider.getLocalizationContribution().entries.find(entry =>
        entry.namespace === sourceEntry.namespace && entry.key === sourceEntry.key);
    const definition = pick();
    definition.parameters.push('callerMutation');
    assert(!sourceEntry.parameters.includes('callerMutation'));
    assert(!pick().parameters.includes('callerMutation'));
} finally {
    skipLink.defaultMessage = originalLabel;
}
console.log('localizationAdopterContributionContract.test.js passed');
