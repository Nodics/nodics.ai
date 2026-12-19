/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
/**
 * @module circa.ewaste/data/sample-v001/media-intake/records/circaPendingMediaUseData
 * @description Declare pending targets for the existing Media rights review. The selected receiver supplies tenant scope.
 * @owner circa.ewaste
 * @layer data
 * @override Keep the consuming owner, placement and Enterprise exact. Never grant rights through Sample import.
 * @lifecycle REFERENCE
 * @destination WCMS_STAGED
 */
const uses = [
  ["product", "CIRCA_ASSET_EWA-1047", "circa-asset-laptop", "GREENPERKS_ONLINE", 1],
  ["product", "CIRCA_ASSET_EWA-1051", "circa-asset-monitor", "GREENPERKS_ONLINE", 1],
  ["product", "CIRCA_ASSET_EWA-1052", "circa-asset-router", "GREENPERKS_ONLINE", 1],
  ["product", "CIRCA_ASSET_EWA-1055", "circa-asset-camera", "GREENPERKS_ONLINE", 1],
  ["product", "CIRCA_ASSET_EWA-1092", "circa-asset-router", "GREENPERKS_ONLINE", 1],
  ["product", "CIRCA_COUPON_CPN-GRN-30", "circa-coupon-market", "GREENPERKS_ONLINE", 1],
  ["product", "CIRCA_COUPON_CPN-ECO-15", "circa-coupon-market", "GREENPERKS_ONLINE", 1],
  ["product", "CIRCA_COUPON_CPN-SVC-50", "circa-coupon-market", "GREENPERKS_ONLINE", 1],
  ["product", "CIRCA_COUPON_GP-C01", "circa-coupon-market", "GREENPERKS_ONLINE", 1],
  ["product", "CIRCA_COUPON_GP-C02", "circa-coupon-market", "GREENPERKS_ONLINE", 1],
  ["product", "CIRCA_COUPON_GP-C03", "circa-coupon-market", "GREENPERKS_ONLINE", 1],
  ["product", "CIRCA_COUPON_GP-C04", "circa-coupon-market", "GREENPERKS_ONLINE", 1],
  ["product", "CIRCA_COUPON_GP-C05", "circa-coupon-market", "GREENPERKS_ONLINE", 1],
  ["product", "CIRCA_COUPON_GP-C06", "circa-coupon-market", "GREENPERKS_ONLINE", 1],
  ["product", "CIRCA_COUPON_GP-C07", "circa-coupon-market", "GREENPERKS_ONLINE", 1],
  ["product", "CIRCA_COUPON_GP-C08", "circa-coupon-market", "GREENPERKS_ONLINE", 1],
  ["product", "CIRCA_COUPON_GP-C09", "circa-coupon-market", "GREENPERKS_ONLINE", 1],
  ["product", "CIRCA_COUPON_GP-C10", "circa-coupon-market", "GREENPERKS_ONLINE", 1],
  ["product", "CIRCA_COUPON_GP-C11", "circa-coupon-market", "GREENPERKS_ONLINE", 1],
  ["product", "CIRCA_COUPON_GP-C12", "circa-coupon-market", "GREENPERKS_ONLINE", 1],
  ["product", "CIRCA_COUPON_GP-B01", "circa-coupon-market", "GREENPERKS_ONLINE", 1],
  ["product", "CIRCA_COUPON_GP-B02", "circa-coupon-market", "GREENPERKS_ONLINE", 1],
  ["product", "CIRCA_COUPON_GP-B03", "circa-coupon-market", "GREENPERKS_ONLINE", 1],
  ["product", "CIRCA_COUPON_GP-B04", "circa-coupon-market", "GREENPERKS_ONLINE", 1],
  ["product", "CIRCA_COUPON_GP-B05", "circa-coupon-market", "GREENPERKS_ONLINE", 1],
  ["product", "CIRCA_COUPON_GP-B06", "circa-coupon-market", "GREENPERKS_ONLINE", 1],
  ["product", "CIRCA_COUPON_GP-B07", "circa-coupon-market", "GREENPERKS_ONLINE", 1],
  ["product", "CIRCA_COUPON_GP-B08", "circa-coupon-market", "GREENPERKS_ONLINE", 1],
  ["product", "CIRCA_COUPON_GP-B09", "circa-coupon-market", "GREENPERKS_ONLINE", 1],
  ["product", "CIRCA_COUPON_GP-B10", "circa-coupon-market", "GREENPERKS_ONLINE", 1],
  ["product", "CIRCA_COUPON_GP-B11", "circa-coupon-market", "GREENPERKS_ONLINE", 1],
  ["product", "CIRCA_COUPON_GP-B12", "circa-coupon-market", "GREENPERKS_ONLINE", 1],
  ["product", "CIRCA_COUPON_GP-A01", "circa-coupon-market", "GREENPERKS_ONLINE", 1],
  ["product", "CIRCA_COUPON_GP-A02", "circa-coupon-market", "GREENPERKS_ONLINE", 1],
  ["product", "CIRCA_COUPON_GP-A03", "circa-coupon-market", "GREENPERKS_ONLINE", 1],
  ["product", "CIRCA_COUPON_GP-A04", "circa-coupon-market", "GREENPERKS_ONLINE", 1],
  ["product", "CIRCA_COUPON_GP-A05", "circa-coupon-market", "GREENPERKS_ONLINE", 1],
  ["product", "CIRCA_COUPON_GP-A06", "circa-coupon-market", "GREENPERKS_ONLINE", 1],
  ["product", "CIRCA_COUPON_GP-A07", "circa-coupon-market", "GREENPERKS_ONLINE", 1],
  ["product", "CIRCA_COUPON_GP-A08", "circa-coupon-market", "GREENPERKS_ONLINE", 1],
  ["product", "CIRCA_COUPON_GP-A09", "circa-coupon-market", "GREENPERKS_ONLINE", 1],
  ["product", "CIRCA_COUPON_GP-A10", "circa-coupon-market", "GREENPERKS_ONLINE", 1],
  ["product", "CIRCA_COUPON_GP-A11", "circa-coupon-market", "GREENPERKS_ONLINE", 1],
  ["cmsComponent", "circaShell", "circa-mark", "default", 1],
  ["cmsComponent", "circaShell", "circa-mark-light-v4", "default", 2],
  ["cmsComponent", "circaHero", "circa-hero-second-life", "default", 1],
  ["cmsComponent", "circaHero", "circa-hero-community", "default", 2],
  ["cmsComponent", "circaHero", "circa-hero-circular-value", "default", 3],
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
