/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module product/acceptance/defaultCommercePublicationAcceptanceService
 * @description Governed publication prerequisite and customer delivery acceptance.
 * @layer service
 * @owner product
 * @override Extend the runner through its existing acceptance inputs and preserve the product receiver
 *   checks.
 */
import { createHash } from 'node:crypto';
import { isDeepStrictEqual } from 'node:util';
import sourceManifest from '../../../../../../../../nodics.foundation/modules/nTooling/src/service/project/defaultProjectDataManifestService.js';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createAcceptanceContext, isVerifiedNativeAcceptanceEndpoint, unwrapAcceptanceOwnerData } from '../../../../../../../../nodics.foundation/modules/nTooling/src/service/project/defaultProjectAcceptanceService.mjs';
import { projectRuntimeAcceptance, projectRuntime } from '../../../../../../../../nodics.foundation/modules/nTooling/src/service/project/defaultProjectEnvironmentConfigurationService.mjs';
import commands from '../../../../../../../../nodics.foundation/modules/nTooling/src/service/defaultToolingCommandService.js';
import probe from '../../../../../../../../nodics.foundation/modules/nTooling/src/service/project/defaultProjectConfigurationProbeService.js';
import { mediaSeedAssets } from '../../../../../../../../nodics.wcms/modules/media/src/service/acceptance/defaultMediaSeedAcceptanceService.mjs';

/** Reads expected Product roots from one active Store's immutable owner preparation release, independently of Online receipts. */
export function commercePublicationPlanProducts(storeCode, profiles, modules, declarations = {}) {
  requireValue(typeof storeCode === 'string' && storeCode.trim(), 'Publication selection requires the exact Store');
  const matches = [];
  for (const [profileCode, profile] of Object.entries(profiles || {})) {
    if (profile.enabled === false) continue;
    const steps = [
      ...(profile.preparation?.prerequisites || []).map(step => ({ step, location: 'prerequisites' })),
      ...(profile.preparation?.steps ?? profile.dataPackages ?? []).map(step => ({ step, location: 'steps' })),
    ];
    for (const {step, location} of steps) {
      if (step.enabled === false || step.type !== 'GOVERNED_PUBLICATIONS' || step.phase !== 'AFTER_PUBLICATION' ||
          step.targetRuntimeRole !== 'COMMERCE_STAGED' || step.dataType !== 'sample') continue;
      const plan = step.publicationPlan;
      if (plan?.contractVersion !== 1 || !Array.isArray(plan.items) ||
          !plan.items.some(item => item?.domain === 'product' && item.input?.storeCode === storeCode)) continue;
      const parts = typeof step.code === 'string' ? step.code.split(':') : [];
      const owners = modules.filter(module => module.name === profile.owner);
      requireValue(parts.length === 2 && parts[0] === profile.owner && owners.length === 1, 'Publication plan requires its selected own release');
      const { release, records } = sourceManifest.readReleasePayloads(owners[0].path, parts[1]);
      const snapshots = Object.values(records);
      requireValue(release.releaseCode === step.code && release.moduleName === profile.owner &&
        release.dataType === 'sample' && release.selectionPolicy === 'EXPLICIT' &&
        release.lifecycle === 'PUBLISHABLE' && release.publicationPolicy === 'REQUIRED' &&
        release.initialPublicationPolicy === 'ADMIN_INITIATED' && release.destinationRole === step.targetRuntimeRole && snapshots.length === 1,
        'A governed publication plan requires its admitted Sample');
      const selected = sourceManifest.readPreparationPublicationPlan(owners[0].path, profileCode, step.code,
        location, declarations[profileCode]?.preparationSelection);
      requireValue(isDeepStrictEqual(selected, plan), 'Projected publication plan differs from its selected Sample');
      const products = plan.items.filter(item => item.domain === 'product' && item.input?.storeCode === storeCode);
      requireValue(products.every(item => item.rootType === 'product' && typeof item.rootCode === 'string' &&
        item.rootCode.trim() && item.rootCode.length <= 192 && item.rootCode === item.input.productCode &&
        item.code === item.input.publicationCode && Number.isSafeInteger(item.input.versionId) &&
        item.input.versionId >= 0 && String(item.input.versionId + 1) === item.sourceVersion),
        'Invalid Product roots in the owner publication plan');
      const codes = products.map(item => item.rootCode);
      requireValue(codes.length <= 100 && new Set(codes).size === codes.length, 'Owner publication roots must be unique and bounded');
      matches.push(codes);
    }
  }
  requireValue(matches.length === 1, 'Expected one active owner publication plan for this Store');
  return matches[0];
}

/** Resolves selected manifests, including shared CMS-owned media, through Media's confined resolver without changing asset ownership. */
export function resolveCommercePublicationFixtures(config, context, options = {}) {
  let profiles = options.profiles;
  let modules = options.modules;
  let declarations = options.profileDeclarations;
  return { ...config, catalogs: config.catalogs?.map(catalog => {
    const deriveProducts = !Object.hasOwn(catalog, 'productCodes');
    if (!catalog.mediaModules && !deriveProducts) return catalog;
    if (catalog.mediaModules) requireValue(!catalog.media, 'Select media fixtures or mediaModules, not both');
    const frameworkRoot = fileURLToPath(new URL('../../../../../../../../', import.meta.url));
    if (!profiles) {
      const projection = probe.read({ projectRoot: context.projectRoot, frameworkRoot,
        environment: context.configuration.environment, server: projectRuntime(context.configuration, { role: 'PLATFORM' }).server,
        inheritEnvironment: true, includeApplicationProfiles: true });
      profiles = projection.applicationProfiles;
      declarations = projection.properties.backofficeApplicationInitialization?.profiles;
    }
    modules ||= commands.collectModules(context.projectRoot, commands.collectModules(frameworkRoot, []));
    const resolved = { ...catalog };
    if (deriveProducts) resolved.productCodes = commercePublicationPlanProducts(catalog.storeCode, profiles, modules, declarations);
    if (catalog.mediaModules) resolved.media = mediaSeedAssets({ profiles, modules, selectedModules: catalog.mediaModules })
      .map(entry => ({ mediaCode: entry.asset.mediaCode, checksum: entry.checksum }));
    return resolved;
  }) };
}

const requiredDomains = ['product', 'pricing', 'promotion', 'inventory', 'tax', 'media'];
const defaultAcceptanceName = 'commercePublication';
const stagedRoutes = { '/nodics/product/v0/products/publication/search': 'post' };
const onlineRoutes = {
  '/nodics/product/v0/products/discovery': 'get',
  '/nodics/product/v0/products/{productCode}': 'get',
};
function requireValue(condition, message) { if (!condition) throw new Error(message); }
function requireSafeProduct(product, label) {
  requireValue(product?.productCode && product.name, label + ' is incomplete');
  for (const field of ['sku', 'warehouseCode', 'priceRowCode', 'supplierCost', 'internalOnly']) {
    requireValue(!JSON.stringify(product).includes('"' + field + '"'), label + ' leaked ' + field);
  }
}

/** Resolves one bounded customer-owned acceptance profile name from CLI arguments. */
export function commercePublicationAcceptanceArgument(argv = []) {
  const values = argv.filter(argument => argument === '--acceptance' || argument.startsWith('--acceptance='));
  requireValue(values.length <= 1, 'Commerce publication accepts one --acceptance=<name> selection');
  if (values.length === 0) return defaultAcceptanceName;
  const name = values[0].startsWith('--acceptance=') ? values[0].slice('--acceptance='.length) : '';
  requireValue(/^[A-Za-z][A-Za-z0-9]{0,127}$/.test(name),
    'Commerce publication acceptance selection must use 1..128 letters or digits and start with a letter');
  return name;
}

/** Selects a customer fixture without embedding application identities in Product. */
export function selectCommercePublicationAcceptance(profiles, name = defaultAcceptanceName) {
  requireValue(/^[A-Za-z][A-Za-z0-9]{0,127}$/.test(name), 'Commerce publication acceptance selection is invalid');
  const selected = profiles && Object.hasOwn(profiles, name) ? profiles[name] : undefined;
  requireValue(selected && typeof selected === 'object' && !Array.isArray(selected),
    'Commerce publication acceptance profile is unavailable: ' + name);
  return selected;
}

/** Normalizes exact Product root evidence without treating a representative receipt as catalogue coverage. */
export function commerceProductPublicationFixtures(catalog) {
  const configured = catalog.publications?.product;
  const receipts = Array.isArray(configured) ? configured : [configured];
  requireValue(receipts.length > 0 && receipts.length <= 100, 'Each catalog requires 1..100 exact Product publication receipts');
  const roots = new Set(), codes = new Set();
  for (const receipt of receipts) {
    requireValue(receipt?.code && receipt.rootCode && receipt.sourceVersion && receipt.targetVersion,
      'Governed Online prerequisite missing for product: provide exact publication code, rootCode, sourceVersion and targetVersion; use the owner approved lifecycle, not internal restore APIs');
    requireValue(!roots.has(receipt.rootCode) && !codes.has(receipt.code), 'Product publication fixtures contain duplicate roots or publication codes');
    requireValue(catalog.productCodes.includes(receipt.rootCode), 'Product publication fixture is outside the expected catalogue: ' + receipt.rootCode);
    roots.add(receipt.rootCode);
    codes.add(receipt.code);
  }
  const missing = catalog.productCodes.filter(code => !roots.has(code));
  requireValue(missing.length === 0, 'Governed Online Product receipt coverage is missing: ' + missing.join(', '));
  return receipts;
}

/** Compare ordered shopper-visible references. Only the owner manifest can supply delivery paths and hashes. */
function shopperMedia(product, selected) {
  const media = product.media;
  const code = item => {
    requireValue(selected.has(item?.mediaCode), 'Product media is outside the governed fixture manifest');
    const path = '/nodics/media/v0/content/' + encodeURIComponent(item.mediaCode);
    requireValue(item.deliveryUrl === path && (item.publicUrl === undefined || item.publicUrl === path) &&
      (item.url === undefined || item.url === path) && (item.code === undefined || item.code === item.mediaCode),
    'Product media delivery must use the canonical Media reference');
    return item.mediaCode;
  };
  requireValue(media?.primary?.mediaCode && media.primary.deliveryUrl, 'Product is missing renderable media');
  requireValue(media.gallery === undefined || Array.isArray(media.gallery), 'Product media gallery is invalid');
  return { primary: code(media.primary), secondary: media.secondary === undefined ? undefined : code(media.secondary),
    gallery: (media.gallery || []).map(code) };
}

/** Reads every bounded public discovery page and rejects repeats, changing totals and incomplete pagination. */
export async function readCommercePublicationCatalogue(catalog, request) {
  const policy = catalog.discoveryPagination || {};
  const pageSize = policy.pageSize ?? 24, maximum = policy.maximumProducts ?? 1000;
  requireValue(Number.isSafeInteger(pageSize) && pageSize >= 1 && pageSize <= 100 &&
    Number.isSafeInteger(maximum) && maximum >= catalog.productCodes.length && maximum <= 10000,
  'Commerce discovery pagination limits are invalid');
  const products = [], seen = new Set();
  let effectivePageSize = pageSize, total;
  for (let page = 1; page <= Math.ceil(maximum / effectivePageSize) + 1; page += 1) {
    const query = new URLSearchParams({ storeCode: catalog.storeCode, locale: catalog.locale,
      pageSize: String(pageSize), page: String(page), sortCode: 'name-asc' });
    const listing = await request('COMMERCE', '/nodics/product/v0/products/discovery?' + query, { credentials: 'omit' });
    requireValue(Array.isArray(listing?.products), 'Online discovery returned invalid Product cards');
    requireValue(listing.discovery?.source === 'SEARCH_INDEX', 'Online discovery must be search-index backed');
    if (listing.page !== undefined) requireValue(listing.page === page, 'Online discovery returned an unexpected page');
    if (listing.pagination?.page !== undefined) requireValue(listing.pagination.page === page, 'Online discovery returned an unexpected pagination page');
    const reportedPageSize = listing.pageSize ?? listing.pagination?.pageSize ?? effectivePageSize;
    requireValue(Number.isSafeInteger(reportedPageSize) && reportedPageSize >= 1 && reportedPageSize <= pageSize &&
      (page === 1 || reportedPageSize === effectivePageSize), 'Online discovery page size is invalid or changed');
    if (listing.pageSize !== undefined && listing.pagination?.pageSize !== undefined)
      requireValue(listing.pageSize === listing.pagination.pageSize, 'Online discovery page sizes disagree');
    effectivePageSize = reportedPageSize;
    requireValue(listing.products.length <= effectivePageSize, 'Online discovery exceeded its page size');
    const reportedTotal = listing.total ?? listing.pagination?.total;
    if (reportedTotal !== undefined) {
      requireValue(Number.isSafeInteger(reportedTotal) && reportedTotal >= 0 && reportedTotal <= maximum &&
        (total === undefined || reportedTotal === total), 'Online discovery total is invalid, changed or exceeds its bound');
      if (listing.total !== undefined && listing.pagination?.total !== undefined)
        requireValue(listing.total === listing.pagination.total, 'Online discovery totals disagree');
      total = reportedTotal;
    } else requireValue(total === undefined, 'Online discovery lost its total during pagination');
    const hasNext = listing.pagination?.hasNextPage;
    requireValue(hasNext === undefined || typeof hasNext === 'boolean', 'Online discovery next-page evidence is invalid');
    for (const product of listing.products) {
      requireValue(typeof product?.productCode === 'string' && product.productCode && !seen.has(product.productCode),
        'Online discovery repeated or omitted a Product identity');
      requireSafeProduct(product, 'Product card');
      seen.add(product.productCode);
      products.push(product);
      requireValue(products.length <= maximum, 'Online discovery exceeded its configured Product bound');
    }
    if (total !== undefined) {
      requireValue(products.length <= total, 'Online discovery exceeded its reported total');
      if (products.length === total) {
        requireValue(hasNext !== true, 'Online discovery next-page evidence contradicts its total');
        return products;
      }
      requireValue(hasNext !== false && listing.products.length === effectivePageSize, 'Online discovery ended before its reported total');
    } else if (hasNext === false || hasNext === undefined && listing.products.length < effectivePageSize) return products;
    else requireValue(listing.products.length > 0, 'Online discovery promised another page without progress');
  }
  throw new Error('Online discovery did not terminate within its configured Product bound');
}

/** Verifies governed delivery; optional legacy projection qualification never substitutes for approval or target activation. */
export async function runCommercePublicationAcceptance(options = {}) {
  requireValue(options.execute === true && options.approvePublications === true,
    'Explicit --execute --approve-publications is required for Staged publication acceptance');
  const context = await createAcceptanceContext(options);
  const selected = options.acceptance || selectCommercePublicationAcceptance(
    projectRuntimeAcceptance(context.projectRoot, context.configuration, { role: 'COMMERCE_STAGED' }, context.environment, [options.acceptanceName || defaultAcceptanceName]),
    options.acceptanceName || defaultAcceptanceName,
  );
  const config = resolveCommercePublicationFixtures(selected, context, options);
  requireValue(Array.isArray(config.catalogs) && config.catalogs.length > 0 && config.catalogs.length <= 100,
    'Commerce publication requires 1..100 catalog fixtures');
  for (const catalog of config.catalogs) {
    requireValue(catalog.catalogVersion && catalog.storeCode && catalog.locale, 'Each catalog needs catalogVersion, storeCode and locale');
    requireValue(Array.isArray(catalog.productCodes) && catalog.productCodes.length > 0 && catalog.productCodes.length <= 100,
      'Each catalog requires 1..100 expected productCodes');
    requireValue(catalog.productCodes.every(code => typeof code === 'string' && code.trim() && code.length <= 192) &&
      new Set(catalog.productCodes).size === catalog.productCodes.length, 'Expected productCodes must be bounded unique identities');
    commerceProductPublicationFixtures(catalog);
    for (const domain of requiredDomains) {
      if (domain === 'product') continue;
      const receipt = catalog.publications?.[domain];
      requireValue(receipt?.code && receipt.rootCode && receipt.sourceVersion && receipt.targetVersion,
        'Governed Online prerequisite missing for ' + domain + ': provide exact publication code, rootCode, sourceVersion and targetVersion; use the owner approved lifecycle, not internal restore APIs');
    }
    requireValue(Array.isArray(catalog.media) && catalog.media.length > 0 && catalog.media.length <= 1000,
      'Each catalog requires governed media fixtures');
    requireValue(new Set(catalog.media.map(item => item?.mediaCode)).size === catalog.media.length,
      'Media requires unique fixture codes');
    for (const asset of catalog.media) requireValue(typeof asset?.mediaCode === 'string' && asset.mediaCode.trim() &&
      asset.mediaCode !== '.' && asset.mediaCode !== '..' && typeof asset.checksum === 'string' &&
      /^[a-f0-9]{64}$/.test(asset.checksum), 'Media requires mediaCode and SHA-256 checksum');
  }
  const { request, raw } = context;
  const headers = await context.authenticate();

  // Existing lifecycle evidence is mandatory: no service credentials, approval bypass or direct ingestion fallback.
  for (const catalog of config.catalogs) {
    for (const domain of requiredDomains) {
      const receipts = domain === 'product' ? commerceProductPublicationFixtures(catalog) : [catalog.publications[domain]];
      for (const expected of receipts) {
      const role = domain === 'media' ? 'WCMS_STAGED' : 'COMMERCE_STAGED';
      const receipt = await request(role, '/nodics/publish/v0/publications/' + encodeURIComponent(expected.code), { headers });
      requireValue(receipt?.code === expected.code && receipt.domain === domain && receipt.rootCode === expected.rootCode &&
        receipt.sourceVersion === expected.sourceVersion && receipt.targetVersion === expected.targetVersion && receipt.state === 'ONLINE' &&
        receipt.auditTrail?.some(entry => entry.toState === 'APPROVED'),
      'Governed Online prerequisite not satisfied for ' + domain + ': exact approved ONLINE publication required; do not restore or import directly');
      if (domain === 'product') {
        const activation = receipt.auditTrail?.filter(entry => entry.toState === 'ONLINE').at(-1)?.details;
        const proof = activation?.receipt;
        requireValue(proof?.committed === true && proof.operationKey === receipt.activationOperation?.key &&
          typeof proof.operationKey === 'string' && proof.operationKey.length > 0 &&
          proof.publicationCode === receipt.code && proof.sourceVersion === receipt.sourceVersion &&
          proof.targetVersion === expected.targetVersion && activation.version === expected.targetVersion &&
          proof.previousOnlineVersion === receipt.activationOperation?.previousOnlineVersion &&
          proof.previousOnlineVersion === activation.previousOnlineVersion &&
          (proof.previousOnlineVersion === receipt.previousOnlineVersion ||
            (proof.previousOnlineVersion === null && !Object.hasOwn(receipt, 'previousOnlineVersion'))) &&
          (proof.previousOnlineVersion === null || typeof proof.previousOnlineVersion === 'string' && proof.previousOnlineVersion.length > 0),
        'Product qualified activation receipt is missing or mismatched');
      }
      }
    }
  }
  const contracts = options.legacyProjectionQualification === true ? [['COMMERCE_STAGED', stagedRoutes], ['COMMERCE', onlineRoutes]] : [['COMMERCE', onlineRoutes]];
  for (const [role, required] of contracts) {
    const contract = await request(role, '/nodics/system/v0/contract/openapi', { headers });
    const paths = contract?.paths || contract?.openapi?.paths || {};
    for (const [route, method] of Object.entries(required)) requireValue(paths[route]?.[method], role + ' contract is missing ' + route);
  }
  const summaries = [];
  for (const catalog of config.catalogs) {
    let summary;
    if (options.legacyProjectionQualification === true) {
      summary = await request('COMMERCE_STAGED', '/nodics/product/v0/products/publication/search', {
      method: 'POST', headers, body: JSON.stringify({ catalogVersion: catalog.catalogVersion, storeCode: catalog.storeCode, includeProjectionSnapshots: true }),
    });
    requireValue(Number(summary?.published) > 0 && Number(summary?.projectionCount) > 0 &&
      Array.isArray(summary.projectionSnapshots) && summary.projectionSnapshots.length > 0,
    'Staged publication produced no Product projections or handoff snapshots');
    }
    const query = new URLSearchParams({ storeCode: catalog.storeCode, locale: catalog.locale });
    const products = await readCommercePublicationCatalogue(catalog, request);
    const missing = catalog.productCodes.filter(code => !products.some(product => product.productCode === code));
    requireValue(missing.length === 0, 'Expected Online product is missing: ' + missing.join(', '));
    const selected = new Set(catalog.media.map(asset => asset.mediaCode));
    const cards = new Map(products.map(card => [card.productCode, shopperMedia(card, selected)]));
    for (const productCode of catalog.productCodes) {
      const detail = await request('COMMERCE', '/nodics/product/v0/products/' + encodeURIComponent(productCode) + '?' + query, { credentials: 'omit' });
      requireSafeProduct(detail?.product, 'Product PDP');
      requireValue(detail.product.productCode === productCode, 'Product PDP resolved an unexpected identity');
      requireValue(isDeepStrictEqual(shopperMedia(detail.product, selected), cards.get(productCode)),
        'Product PDP media does not match the discovery card: ' + productCode);
    }
    for (const asset of catalog.media) {
      const response = await raw('WCMS_ONLINE', '/nodics/media/v0/content/' + encodeURIComponent(asset.mediaCode),
        { credentials: 'omit', secureTransport: { required: true }, redirect: 'error' });
      requireValue(response.ok, 'Governed Online Media delivery is unavailable: ' + asset.mediaCode);
      const checksum = createHash('sha256').update(Buffer.from(await response.arrayBuffer())).digest('hex');
      requireValue(checksum === asset.checksum, 'Online Media checksum mismatch: ' + asset.mediaCode);
    }
    summaries.push({ catalogVersion: catalog.catalogVersion, storeCode: catalog.storeCode,
      expectedProductCount: catalog.productCodes.length, discoveredProductCount: products.length,
      qualifiedProductReceiptCount: commerceProductPublicationFixtures(catalog).length,
      legacyProjectionQualification: summary ? { published: summary.published, projectionCount: summary.projectionCount } : null });
  }
  return { state: 'PASSED', onlineTransfer: 'EXTERNAL_GOVERNED_PREREQUISITE', summaries };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (process.argv.includes('--help')) console.log('acceptance:commerce-publication --execute --approve-publications [--acceptance=<name>] [--legacy-projection-qualification]; reads the commercePublication profile from nTooling project acceptance inputs and permits one bounded customer-owned named profile. Exact sourceVersion/targetVersion and approved Online receipts are required for six domains. Default checks governed delivery without publication writes. Optional legacy qualification writes Staged projections only. Never approves, restores or imports Online.');
  else runCommercePublicationAcceptance({ execute: process.argv.includes('--execute'), approvePublications: process.argv.includes('--approve-publications'), acceptanceName: commercePublicationAcceptanceArgument(process.argv.slice(2)), legacyProjectionQualification: process.argv.includes('--legacy-projection-qualification') }).then(result => console.log(JSON.stringify(result))).catch(error => { console.error(error.message); process.exitCode = 1; });
}


const republishIdentifier = (value) =>
  typeof value === "string" && /^[A-Za-z0-9_.:@-]{1,180}$/u.test(value);
const republishExactKeys = (value, keys) =>
  value && typeof value === "object" && !Array.isArray(value) &&
  Object.keys(value).length === keys.length &&
  Object.keys(value).every((key) => keys.includes(key));
const republishRequired = (condition, code) => {
  if (!condition) throw Object.assign(new Error(code), { code });
};

function republishOwnerData(value) {
  return unwrapAcceptanceOwnerData(value, { prefix: 'PRODUCT_OWNER_RESPONSE' });
}

function republishRequestContext(evidence, environment, projectSelection) {
  republishRequired(republishExactKeys(projectSelection, ['tenant', 'enterpriseCode', 'storeCode']) && Object.values(projectSelection).every(republishIdentifier), 'EXACT_PRODUCT_SELECTION_REQUIRED');
  const keys = [
    "caseCode",
    "productCode",
    "previousPublicationCode",
    "replacementPublicationCode",
    "cancelledRoundCode",
  ];
  republishRequired(republishExactKeys(evidence, keys), "EXACT_PRODUCT_REPUBLISH_EVIDENCE_REQUIRED");
  republishRequired(
    evidence.caseCode === "cancellationRepublish" &&
      keys.slice(1).every((key) => republishIdentifier(evidence[key])) &&
      evidence.previousPublicationCode !== evidence.replacementPublicationCode &&
      /^bundle-operation:[a-f0-9]{64}$/u.test(evidence.replacementPublicationCode),
    "REVIEWED_PRODUCT_REPUBLISH_EVIDENCE_REQUIRED",
  );

  let origin;
  try {
    origin = new URL(environment.NODICS_BIDDING_PRODUCT_ORIGIN);
  } catch {
    republishRequired(false, "LOCAL_PRODUCT_ORIGIN_REQUIRED");
  }
  republishRequired(
    isVerifiedNativeAcceptanceEndpoint(origin),
    "LOCAL_PRODUCT_ORIGIN_REQUIRED",
  );
  const token = environment.NODICS_BIDDING_PRODUCT_TOKEN;
  republishRequired(typeof token === "string" && /^[^\s]{1,16384}$/u.test(token), "PRODUCT_RUNTIME_TOKEN_REQUIRED");
  const timeoutMs = Number(environment.NODICS_BIDDING_PRODUCT_TIMEOUT_MS);
  republishRequired(Number.isSafeInteger(timeoutMs) && timeoutMs >= 1 && timeoutMs <= 300000,
    "PRODUCT_REQUEST_TIMEOUT_REQUIRED");
  return { evidence: structuredClone(evidence), origin: origin.origin, token, timeoutMs, projectSelection };
}

async function republishInvokeProduct(context, phase, fetchRequest) {
  let response;
  try {
    response = await fetchRequest(
      new URL(`/nodics/product/v0/internal/products/bundle-listings/${phase}`, context.origin),
      {
        method: "POST",
        redirect: "error",
        cache: "no-store",
        signal: AbortSignal.timeout(context.timeoutMs),
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
          Authorization: `Bearer ${context.token}`,
          tenant: context.projectSelection.tenant,
          "x-enterprise-code": context.projectSelection.enterpriseCode,
          "x-correlation-id": context.evidence.cancelledRoundCode,
        },
        body: JSON.stringify({
          operationCode: context.evidence.replacementPublicationCode,
          storeCode: context.projectSelection.storeCode,
        }),
      },
    );
  } catch {
    republishRequired(false, "PRODUCT_OWNER_OUTCOME_UNCONFIRMED");
  }
  let value;
  try {
    value = await response.json();
  } catch {
    republishRequired(false, "PRODUCT_OWNER_RESPONSE_INVALID");
  }
  republishRequired(response.ok, `PRODUCT_OWNER_HTTP_${response.status}`);
  return republishOwnerData(value);
}

/**
 * Invokes Product's canonical automatic bundle preparation and publication authority.
 * @param {Object} evidence Exact cancellation/republication coordinates supplied by Bidding.
 * @param {Object} projectSelection Exact tenant, enterprise and store selected by the caller.
 * @param {Object} [dependencies] Test-only transport/environment injection; production uses globals.
 * @returns {Promise<Object>} Bounded Product owner receipt for the replacement publication.
 */
export async function advanceBundleRepublish(evidence, projectSelection, dependencies = {}) {
  const context = republishRequestContext(evidence, dependencies.environment || process.env, projectSelection);
  const fetchRequest = dependencies.fetch || globalThis.fetch;
  republishRequired(typeof fetchRequest === "function", "PRODUCT_OWNER_TRANSPORT_REQUIRED");

  const prepared = await republishInvokeProduct(context, "prepare", fetchRequest);
  republishRequired(
    prepared.confirmed === true &&
      prepared.publicationCode === context.evidence.replacementPublicationCode &&
      prepared.productCode === context.evidence.productCode,
    "PRODUCT_REPLACEMENT_PREPARATION_UNCONFIRMED",
  );
  const published = await republishInvokeProduct(context, "publish", fetchRequest);
  republishRequired(
    published.confirmed === true && published.status === "ONLINE" &&
      published.publicationCode === context.evidence.replacementPublicationCode &&
      published.productCode === context.evidence.productCode &&
      published.storeCode === context.projectSelection.storeCode,
    "PRODUCT_REPLACEMENT_PUBLICATION_UNCONFIRMED",
  );
  return Object.freeze({
    confirmed: true,
    productCode: published.productCode,
    publicationCode: published.publicationCode,
    storeCode: published.storeCode,
    status: published.status,
    receiptCode: published.receiptCode,
  });
}
