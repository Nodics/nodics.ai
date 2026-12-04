/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/* Copyright (c) 2026 Nodics. Governed by the root LICENSE. */
/**
 * @module editorial/test/helpers/editorialOwnerServices
 * @description Actual local owner bindings shared by isolated Editorial fixtures; references do not grant Media authority.
 * @layer test
 * @owner editorial
 * @override Place a project-specific fixture in the project test tree and import it from the tests that require it.
 */
module.exports = {
    DefaultEditorialArticleAuthoringService: require('../../src/service/defaultEditorialArticleAuthoringService'),
    DefaultEditorialAuthorPolicyService: require('../../src/service/defaultEditorialAuthorPolicyService'),
    DefaultEditorialContentTypePolicyService: require('../../src/service/defaultEditorialContentTypePolicyService'),
    DefaultEditorialSeriesPolicyService: require('../../src/service/defaultEditorialSeriesPolicyService'),
    DefaultEditorialTaxonomyPolicyService: require('../../src/service/defaultEditorialTaxonomyPolicyService'),
    DefaultEditorialFeaturedMediaService: require('../../src/service/defaultEditorialFeaturedMediaService'),
    DefaultEditorialReadinessService: require('../../src/service/defaultEditorialReadinessService'),
};
