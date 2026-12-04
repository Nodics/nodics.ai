/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
/**
 * @module pricing/data/init-v001/records/identity/pricingAdministrativeAuthoringPermissionData
 * @description Defines bounded native row authoring permission without changing installed catalogues or grants.
 * @owner pricing
 * @layer data
 * @override Extend the Pricing native authoring permission dataset through its owner’s Init release and keep its PLATFORM destination.
 */
module.exports = {
  record0: { code: "commerce.pricing.write", name: "commerce.pricing.write", active: true, ownerModule: "pricing" },
};
