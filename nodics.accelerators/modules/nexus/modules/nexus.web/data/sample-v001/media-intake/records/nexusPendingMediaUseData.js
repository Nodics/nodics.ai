/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
/**
 * @module nexus.web/data/sample-v001/media-intake/records/nexusPendingMediaUseData
 * @description Declare pending targets for the existing Media rights review. The selected receiver supplies tenant scope.
 * @owner nexus.web
 * @layer data
 * @override Keep the consuming owner, placement and Enterprise exact. Never grant rights through Sample import.
 * @lifecycle REFERENCE
 * @destination WCMS_STAGED
 */
const uses = [
  ["cmsComponent", "nexusMicroservicesBanner", "nodicsMicroservicesHero", "default", 10],
  ["cmsComponent", "nexusModularBanner", "nodicsModularHero", "default", 20],
  ["cmsComponent", "nexusSecureBanner", "nodicsSecureHero", "default", 30],
  ["cmsComponent", "nexusHomeAbout", "nodicsAboutCollaboration", "default", 40],
  ["cmsComponent", "nexusHomeWhy", "nodicsFeaturesArchitecture", "default", 50],
  ["cmsComponent", "nexusHomeProducts", "nexusProduct-waste-home", "default", 60],
  ["cmsComponent", "nexusHomeProducts", "nexusProduct-waste-mobile", "default", 70],
  ["cmsComponent", "nexusHomeProducts", "nexusProduct-apparel-home-v2", "default", 80],
  ["cmsComponent", "nexusHomeProducts", "nexusProduct-apparel-mobile-v2", "default", 90],
  ["cmsComponent", "nexusHomeTechnology", "nodicsAboutArchitecture", "default", 150],
  ["cmsComponent", "nexusHomeDevelopers", "nodicsDeveloperExperience", "default", 160],
  ["cmsComponent", "nexusHomeGithub", "nodicsDeveloperExperience", "default", 170],
  ["cmsComponent", "nexusHomeNews", "nexusNewsPublicExperience", "default", 210],
  ["cmsComponent", "nexusHomeNews", "nexusNewsAxisRuntime", "default", 220],
  ["cmsComponent", "nexusHomeNews", "nexusNewsEngagementApi", "default", 230],
  ["cmsComponent", "nexusHomeNews", "nexusNewsEditorialRelease", "default", 240],
  ["cmsComponent", "nexusHomeBlogs", "nexusBlogCustomerEngagement", "default", 250],
  ["cmsComponent", "nexusHomeBlogs", "nexusBlogEditorialPublication", "default", 260],
  ["cmsComponent", "nexusHomeBlogs", "nexusBlogRuntimeDiscovery", "default", 270],
  ["cmsComponent", "nexusHomeBlogs", "nexusBlogAxisOperations", "default", 280],
  ["cmsComponent", "nexusHomeContact", "nodicsContactArchitecture", "default", 290],
  ["cmsComponent", "nexusAboutHero", "nodicsAboutArchitecture", "default", 300],
  ["cmsComponent", "nexusFeaturesHero", "nodicsFeaturesArchitecture", "default", 310],
  ["cmsComponent", "nexusSupportHero", "nodicsSecureHero", "default", 330],
  ["cmsComponent", "nexusInvestorsHero", "nodicsAboutArchitecture", "default", 340],
  ["cmsComponent", "nexusDonateHero", "nodicsAboutCollaboration", "default", 350],
  ["cmsComponent", "nexusPlatformHero", "nodicsMicroservicesHero", "default", 360],
  ["cmsComponent", "nexusDevelopersHero", "nodicsDeveloperExperience", "default", 370],
  ["cmsComponent", "nexusEcosystemHero", "nodicsAboutCollaboration", "default", 380],
  ["cmsComponent", "nexusContactHero", "nodicsContactArchitecture", "default", 390],
  ["cmsComponent", "nexusPrivacyHero", "nodicsSecureHero", "default", 400],
  ["cmsComponent", "nexusTermsHero", "nodicsSecureHero", "default", 410],
  ["cmsComponent", "nexusCookiesHero", "nodicsSecureHero", "default", 420],
  ["cmsComponent", "nexusEditorialListingHero", "nodicsAboutArchitecture", "default", 430],
  ["cmsComponent", "nexusEditorialDetailHero", "nodicsFeaturesArchitecture", "default", 440],
  ["cmsComponent", "nexusContactContent", "nodicsContactArchitecture", "default", 490],
  ["cmsComponent", "nexusFeaturesArchitecture", "nodicsMicroservicesHero", "default", 500],
  ["cmsComponent", "nexusFeaturesJourney", "nodicsDeveloperExperience", "default", 510],
  ["cmsComponent", "nexusSupportRequestChecklist", "nodicsDeveloperExperience", "default", 520],
  ["cmsComponent", "nexusNewsListingHero", "nexusNewsPublicExperience", "default", 530],
  ["cmsComponent", "nexusNewsListing", "nexusNewsPublicExperience", "default", 540],
  ["cmsComponent", "nexusNewsListing", "nexusNewsAxisRuntime", "default", 550],
  ["cmsComponent", "nexusNewsListing", "nexusNewsEngagementApi", "default", 560],
  ["cmsComponent", "nexusNewsListing", "nexusNewsEditorialRelease", "default", 570],
  ["cmsComponent", "nexusNewsPublicExperienceHero", "nexusNewsPublicExperience", "default", 580],
  ["cmsComponent", "nexusNewsPublicExperienceDetail", "nexusNewsPublicExperience", "default", 590],
  ["cmsComponent", "nexusNewsAxisBusinessJourneyHero", "nexusNewsAxisRuntime", "default", 600],
  ["cmsComponent", "nexusNewsAxisBusinessJourneyDetail", "nexusNewsAxisRuntime", "default", 610],
  ["cmsComponent", "nexusNewsEngagementPublicApiHero", "nexusNewsEngagementApi", "default", 620],
  ["cmsComponent", "nexusNewsEngagementPublicApiDetail", "nexusNewsEngagementApi", "default", 630],
  ["cmsComponent", "nexusNewsEditorialReleaseFlowHero", "nexusNewsEditorialRelease", "default", 640],
  ["cmsComponent", "nexusNewsEditorialReleaseFlowDetail", "nexusNewsEditorialRelease", "default", 650],
  ["cmsComponent", "nexusBlogListingHero", "nexusBlogEditorialPublication", "default", 660],
  ["cmsComponent", "nexusBlogListing", "nexusBlogCustomerEngagement", "default", 670],
  ["cmsComponent", "nexusBlogListing", "nexusBlogEditorialPublication", "default", 680],
  ["cmsComponent", "nexusBlogListing", "nexusBlogRuntimeDiscovery", "default", 690],
  ["cmsComponent", "nexusBlogListing", "nexusBlogAxisOperations", "default", 700],
  ["cmsComponent", "nexusBlogEngagementFrameworkHero", "nexusBlogCustomerEngagement", "default", 710],
  ["cmsComponent", "nexusBlogEngagementFrameworkDetail", "nexusBlogCustomerEngagement", "default", 720],
  ["cmsComponent", "nexusBlogEditorialPublicationHero", "nexusBlogEditorialPublication", "default", 730],
  ["cmsComponent", "nexusBlogEditorialPublicationDetail", "nexusBlogEditorialPublication", "default", 740],
  ["cmsComponent", "nexusBlogRuntimeDiscoveryHero", "nexusBlogRuntimeDiscovery", "default", 750],
  ["cmsComponent", "nexusBlogRuntimeDiscoveryDetail", "nexusBlogRuntimeDiscovery", "default", 760],
  ["cmsComponent", "nexusBlogAxisBusinessOperationsHero", "nexusBlogAxisOperations", "default", 770],
  ["cmsComponent", "nexusBlogAxisBusinessOperationsDetail", "nexusBlogAxisOperations", "default", 780],
  ["cmsComponent", "nexusProductsDashboard", "nexusProduct-waste-home", "default", 790],
  ["cmsComponent", "nexusProductsDashboard", "nexusProduct-waste-mobile", "default", 800],
  ["cmsComponent", "nexusProductsDashboard", "nexusProduct-apparel-home-v2", "default", 810],
  ["cmsComponent", "nexusProductsDashboard", "nexusProduct-apparel-mobile-v2", "default", 820],
  ["cmsComponent", "nexusProductWasteHero", "nexusProduct-waste-home", "default", 870],
  ["cmsComponent", "nexusProductApparelHero", "nexusProduct-apparel-home-v2", "default", 910],
  ["cmsComponent", "nexusSolutionsHero", "nodicsModularHero", "default", 1040],
];

module.exports = Object.fromEntries(uses.map(([ownerSchema, ownerCode, mediaCode, enterpriseCode, position], index) => [
  'record' + index,
  {
    code: ownerCode + '-' + mediaCode,
    ownerModule: ownerSchema === 'product' ? 'product' : 'cms',
    ownerSchema, ownerCode, mediaCode, enterpriseCode, position,
    relationType: ownerSchema === 'product' ? 'PRIMARY_IMAGE' : 'COMPONENT_MEDIA',
    status: 'INACTIVE', active: true, revision: 1,
    evidence: {
      source: 'NODICS_SAMPLE_DATA', rightsStatus: 'REPLACEMENT_REQUIRED',
      approvalStatus: 'PENDING_ASSET_INTAKE', approvedReferenceSiteAsset: false,
      checksumRequired: true, reviewerRequired: true, productionUseAllowed: false
    }
  }
]));
