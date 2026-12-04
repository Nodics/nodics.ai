/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/** @module editorial/service/DefaultEditorialValidationService @description Validates Editorial authoring records without starting workflow or publication. @layer service @owner editorial @override Later modules may add validation rules while preserving the result contract. */
module.exports = {
    /** Distinguishes incomplete draft copy from a complete ready localization without granting workflow authority. */
    localizationComplete: function (item) {
        if (!item || ['articleCode', 'localeCode', 'title', 'slug'].some(field => typeof item[field] !== 'string' || !item[field].trim())) return false;
        const body = item.body;
        return typeof body === 'string' ? Boolean(body.trim()) : Boolean(body && typeof body === 'object' &&
            (Array.isArray(body.blocks) && body.blocks.length > 0 || typeof body.markdown === 'string' && body.markdown.trim()));
    },
    /** Validates an article and its supplied localization contributions. */
    validate: function (article, localizations, policy) {
        article = article || {};
        localizations = Array.isArray(localizations) ? localizations : [];
        policy = policy || {};
        let errors = [];
        let required = ['code', 'contentTypeCode', 'internalName', 'slug'];
        required.forEach(field => { if (!article[field]) errors.push({ code: 'REQUIRED_FIELD', field: field, message: field + ' is required' }); });
        if (!Array.isArray(article.siteCodes) || !article.siteCodes.length) errors.push({ code: 'REQUIRED_SITES', field: 'siteCodes', message: 'At least one site is required' });
        if (!Array.isArray(article.authorCodes) || !article.authorCodes.length) errors.push({ code: 'REQUIRED_AUTHORS', field: 'authorCodes', message: 'At least one author is required' });
        const times = {};
        for (const field of ['publishFrom', 'publishUntil']) {
            const value = article[field];
            if (value === undefined || value === null || value === '') continue;
            const dateLike = typeof value === 'string' || typeof value === 'number' || value instanceof Date;
            const time = dateLike ? new Date(value).getTime() : NaN;
            if (Number.isFinite(time)) times[field] = time;
            else errors.push({ code: 'INVALID_PUBLICATION_WINDOW', field, message: field + ' must be a valid date' });
        }
        if (times.publishFrom >= times.publishUntil) errors.push({ code: 'INVALID_PUBLICATION_WINDOW', field: 'publishUntil', message: 'publishUntil must be later than publishFrom' });
        let requiredLocales = Array.isArray(policy.requiredLocaleCodes) ? policy.requiredLocaleCodes : [];
        let readyLocales = localizations.filter(item => item && item.status === 'READY' && item.articleCode === article.code && this.localizationComplete(item)).map(item => item.localeCode);
        requiredLocales.filter(locale => readyLocales.indexOf(locale) < 0).forEach(locale => errors.push({ code: 'MISSING_LOCALE', field: 'localizations', localeCode: locale, message: 'A ready localization is required for ' + locale }));
        localizations.forEach((item, index) => {
            if (!item || item.status !== 'READY') return;
            if (item.articleCode !== article.code) errors.push({ code: 'INVALID_LOCALIZATION', field: 'localizations[' + index + '].articleCode', message: 'Ready localization belongs to a different article' });
            ['articleCode', 'localeCode', 'title', 'body', 'slug'].forEach(field => { if (!item || !item[field]) errors.push({ code: 'INVALID_LOCALIZATION', field: 'localizations[' + index + '].' + field, message: field + ' is required' }); });
            if (!this.localizationComplete(item)) errors.push({ code: 'INCOMPLETE_READY_LOCALIZATION', field: 'localizations[' + index + ']', message: 'Ready localized copy requires a title, URL slug and nonempty story' });
        });
        if (!readyLocales.length) errors.push({ code: 'REQUIRED_READY_LOCALIZATION', field: 'localizations', message: 'At least one complete ready localization is required' });
        return { valid: errors.length === 0, errors: errors,
            warnings: localizations.filter(item => item && item.status === 'DRAFT').map(item => ({
                code: 'DRAFT_LOCALIZATION_EXCLUDED', localeCode: item.localeCode,
                message: 'Draft localized copy is retained and will not be published'
            })), checkedAt: new Date().toISOString() };
    }
};
