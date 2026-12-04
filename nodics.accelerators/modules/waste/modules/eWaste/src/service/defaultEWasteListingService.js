/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

"use strict";
/**
 * @module eWaste/service/defaultEWasteListingService
 * @description Delegates new single-certificate listings to Digital manifests and common Commerce publication.
 * Historical intent remains with the separate read and reconciliation owner.
 * @layer service
 * @owner eWaste
 * @override Preserve original customer scope, revision fences and owner approval.
 */
module.exports = {
  /** Reports whether the retained asset requires owner reconciliation before a new listing. */
  requiresReconciliation: function (asset) {
    return Boolean(asset.metadata?.listingIntent || asset.metadata?.listingReconciliation || asset.assetStatus === "LISTING_REQUESTED");
  },
  /**
   * Delegates a reviewed single-certificate listing to the common Digital manifest/publication owner.
   * Historical listing intent is never backfilled, cancelled or repurposed by this command.
   */
  list: async function (request) {
    const xp = SERVICE.DefaultEWasteExperienceService, store = xp.store(), owner = store.customer(request);
    const input = request.payload || {};
    if (request.confirmed !== true || typeof request.idempotencyKey !== "string" || !request.idempotencyKey ||
        !Number.isSafeInteger(request.expectedRevision) || request.expectedRevision < 0)
      throw new Error("Confirm the original certificate revision and complete listing terms");
    const asset = store.owned(await store.one("wasteAsset", request, request.code), owner, "ownerRef");
    if (this.requiresReconciliation(asset))
      throw new Error("Historical listing intent requires owner reconciliation; no automatic migration or relisting");
    const remote = SERVICE.DefaultEWasteMarketplaceService;
    const manifest = await remote.customerRemote(request, "digitalCore", "/bundles", "POST", {
      ownerRef: { module: "profile", schema: "customer", code: owner.code },
      components: [{ kind: "CERTIFICATE", reference: { module: "wasteCore", schema: "wasteAsset", code: asset.code },
        quantity: "1", expectedRevision: request.expectedRevision }], idempotencyKey: request.idempotencyKey + ":manifest" });
    return remote.customerRemote(request, "digitalCore", "/bundles/listings", "POST", {
      manifestCode: manifest.code, manifestRevision: manifest.revision, idempotencyKey: request.idempotencyKey, confirmed: true,
      listingContextRef: input.listingContextRef,
      name: input.name, description: input.description, storeCode: input.storeCode, currency: input.currency,
      priceBookCode: input.priceBookCode, amount: input.amount, reward: input.reward, saleMode: input.saleMode,
      startsAt: input.startsAt, endsAt: input.endsAt, categoryCodes: input.categoryCodes });
  },
};
