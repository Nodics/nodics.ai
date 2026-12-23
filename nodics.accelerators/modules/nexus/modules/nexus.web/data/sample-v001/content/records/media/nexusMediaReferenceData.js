/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

"use strict";

/**
 * @module modules/nexus.web/data/sample-v001/content/records/media/nexusMediaReferenceData
 * @description Defines Nexus media reference records for corporate CMS, Editorial, and testimonial delivery.
 * @layer data
 * @owner nexus.web
 * @override Customer projects may extend or replace this artifact in their own project layer.
 */

/** @lifecycle PUBLISHABLE @destination WCMS_STAGED @owner nexus.web */

const evidence = {
  source: "NODICS_SAMPLE_DATA",
  rightsStatus: "REPLACEMENT_REQUIRED",
  approvalStatus: "PENDING_ASSET_INTAKE",
  targetType: "NEXUS_CORPORATE_MEDIA",
  approvedReferenceSiteAsset: false,
  checksumRequired: true,
  reviewerRequired: true,
  productionUseAllowed: false,
  requiredProof: [
    "original filename",
    "source system",
    "checksum",
    "intake run",
  ],
  approvalChecklist: [
    "license type",
    "asset owner",
    "reviewer",
    "approval timestamp",
  ],
  activationChecklist: [
    "target type",
    "target code",
    "usage scope",
    "activation revision",
  ],
  rollbackChecklist: [
    "previous reference",
    "deactivation reason",
    "audit trail",
    "recovery note",
  ],
};

const reference = function (
  index,
  mediaCode,
  ownerSchema,
  ownerCode,
  relationType,
  code = ownerCode + "-" + mediaCode,
) {
  return {
    code,
    tenant: "default",
    ownerModule: ownerSchema === "editorialArticle" ? "editorial" : "cms",
    ownerSchema,
    ownerCode,
    mediaCode,
    relationType,
    position: index + 1,
    status: "INACTIVE",
    revision: 1,
    active: true,
    evidence: structuredClone(evidence),
  };
};

module.exports = {
  "nexusBlogAxisOperations-nexusBlogAxisOperations": reference(
    0,
    "nexusBlogAxisOperations",
    "editorialArticle",
    "nexus-blog-axis-business-operations",
    "EDITORIAL_FEATURED_MEDIA",
    "nexusBlogAxisOperations-nexusBlogAxisOperations",
  ),
  "nexusBlogCustomerEngagement-nexusBlogCustomerEngagement": reference(
    1,
    "nexusBlogCustomerEngagement",
    "editorialArticle",
    "nexus-blog-engagement-framework",
    "EDITORIAL_FEATURED_MEDIA",
    "nexusBlogCustomerEngagement-nexusBlogCustomerEngagement",
  ),
  "nexusBlogEditorialPublication-nexusBlogEditorialPublication": reference(
    2,
    "nexusBlogEditorialPublication",
    "editorialArticle",
    "nexus-blog-editorial-publication",
    "EDITORIAL_FEATURED_MEDIA",
    "nexusBlogEditorialPublication-nexusBlogEditorialPublication",
  ),
  "nexusBlogRuntimeDiscovery-nexusBlogRuntimeDiscovery": reference(
    3,
    "nexusBlogRuntimeDiscovery",
    "editorialArticle",
    "nexus-blog-runtime-discovery",
    "EDITORIAL_FEATURED_MEDIA",
    "nexusBlogRuntimeDiscovery-nexusBlogRuntimeDiscovery",
  ),
  "nexusNewsAxisRuntime-nexusNewsAxisRuntime": reference(
    4,
    "nexusNewsAxisRuntime",
    "editorialArticle",
    "nexus-news-axis-business-journey",
    "EDITORIAL_FEATURED_MEDIA",
    "nexusNewsAxisRuntime-nexusNewsAxisRuntime",
  ),
  "nexusNewsEditorialRelease-nexusNewsEditorialRelease": reference(
    5,
    "nexusNewsEditorialRelease",
    "editorialArticle",
    "nexus-news-editorial-release-flow",
    "EDITORIAL_FEATURED_MEDIA",
    "nexusNewsEditorialRelease-nexusNewsEditorialRelease",
  ),
  "nexusNewsEngagementApi-nexusNewsEngagementApi": reference(
    6,
    "nexusNewsEngagementApi",
    "editorialArticle",
    "nexus-news-engagement-public-api",
    "EDITORIAL_FEATURED_MEDIA",
    "nexusNewsEngagementApi-nexusNewsEngagementApi",
  ),
  "nexusNewsPublicExperience-nexusNewsPublicExperience": reference(
    7,
    "nexusNewsPublicExperience",
    "editorialArticle",
    "nexus-news-public-experience",
    "EDITORIAL_FEATURED_MEDIA",
    "nexusNewsPublicExperience-nexusNewsPublicExperience",
  ),
  "nodicsAboutVerticalOperations-nodicsAboutVerticalOperations": reference(
    13,
    "nodicsAboutVerticalOperations",
    "cmsComponent",
    "nexusAboutPromise",
    "COMPONENT_MEDIA",
    "nodicsAboutVerticalOperations-nodicsAboutVerticalOperations",
  ),
  "nodicsAboutVerticalWorkshop-nodicsAboutVerticalWorkshop": reference(
    14,
    "nodicsAboutVerticalWorkshop",
    "cmsComponent",
    "nexusAboutContent",
    "COMPONENT_MEDIA",
    "nodicsAboutVerticalWorkshop-nodicsAboutVerticalWorkshop",
  ),
  "nodicsDeveloperContractWorkshop-nodicsDeveloperContractWorkshop": reference(
    16,
    "nodicsDeveloperContractWorkshop",
    "cmsComponent",
    "nexusDevelopersContent",
    "COMPONENT_MEDIA",
    "nodicsDeveloperContractWorkshop-nodicsDeveloperContractWorkshop",
  ),
  "nodicsProductOperatingModel-nodicsProductOperatingModel": reference(
    21,
    "nodicsProductOperatingModel",
    "cmsComponent",
    "nexusProductsHero",
    "COMPONENT_MEDIA",
    "nodicsProductOperatingModel-nodicsProductOperatingModel",
  ),
  "oxaviaHeroTwo-oxaviaHeroTwo": reference(
    23,
    "oxaviaHeroTwo",
    "cmsComponent",
    "nexusHomePlatform",
    "COMPONENT_MEDIA",
    "oxaviaHeroTwo-oxaviaHeroTwo",
  ),
  "nexusProductWasteStory-nexusProduct-waste-home": reference(
    24,
    "nexusProduct-waste-home",
    "cmsComponent",
    "nexusProductWasteStory",
    "COMPONENT_MEDIA",
  ),
  "nexusProductWasteStory-nexusProduct-waste-shop": reference(
    25,
    "nexusProduct-waste-shop",
    "cmsComponent",
    "nexusProductWasteStory",
    "COMPONENT_MEDIA",
  ),
  "nexusProductWasteStory-nexusProduct-waste-mobile": reference(
    26,
    "nexusProduct-waste-mobile",
    "cmsComponent",
    "nexusProductWasteStory",
    "COMPONENT_MEDIA",
  ),
  "nexusProductApparelStory-nexusProduct-apparel-home-v2": reference(
    27,
    "nexusProduct-apparel-home-v2",
    "cmsComponent",
    "nexusProductApparelStory",
    "COMPONENT_MEDIA",
  ),
  "nexusProductApparelStory-nexusProduct-apparel-shop-v2": reference(
    28,
    "nexusProduct-apparel-shop-v2",
    "cmsComponent",
    "nexusProductApparelStory",
    "COMPONENT_MEDIA",
  ),
  "nexusProductApparelStory-nexusProduct-apparel-mobile-v2": reference(
    29,
    "nexusProduct-apparel-mobile-v2",
    "cmsComponent",
    "nexusProductApparelStory",
    "COMPONENT_MEDIA",
  ),
  "nexusProductApparelStory-nexusProduct-apparel-menu": reference(
    36,
    "nexusProduct-apparel-menu",
    "cmsComponent",
    "nexusProductApparelStory",
    "COMPONENT_MEDIA",
  ),
};
