/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nodics.docs/scripts/audit-hardening
 * @description Checks reader navigation, catalogue coverage, documentation size and canonical content structure.
 * @layer module
 * @owner nodics.docs
 * @override Extend the owning command through its supported project inputs and preserve the documented output contract.
 */


import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import { validateFrameworkSourceEvidence } from './source-reference-evidence.mjs';
import { createRequire } from 'node:module';

const scriptDir = dirname(fileURLToPath(import.meta.url));
const docsRoot = resolve(scriptDir, '..');
const repoRoot = resolve(docsRoot, '..');
const require = createRequire(import.meta.url);
const documentationContract = require('../../nodics.foundation/modules/nTooling/src/service/defaultApplicationDocumentationContractService.js');
const documentationRecordValidation = require('../../nodics.foundation/modules/nTooling/src/service/defaultApplicationDocumentationRecordValidationService.js');
const catalogue = documentationContract.validateDataRelease(docsRoot);
const foundationSection = require('../config/properties').data.contentPacks.packs.nodicsDocumentationFoundation.source.manifestSection;
const standaloneFoundation = documentationContract.validateDataRelease(docsRoot, foundationSection);

function article(id, selection = catalogue) {
  const document = selection.documents.find(item => item.id === id);
  if (!document) fail(`Missing CMS article: ${id}`);
  return document.body;
}

const allowedAccessModes = new Set(['PUBLIC', 'AUTHENTICATED', 'ROLE_BASED', 'GROUP_BASED', 'PERMISSION_BASED', 'RESTRICTED']);
const expectedGeneratedFamilies = [
  'Site', 'Product', 'AccessPolicy', 'Navigation', 'Dashboard', 'LegacyNavigationCleanup',
  'Node', 'PageMetadata', 'PublicationState', 'SearchMetadata', 'Component', 'Page', 'Route'
];
const requiredCoverageTerms = [
  'Product Catalog and Discovery',
  'Base Commerce',
  'Cart and Checkout',
  'Pricing, Promotions, and Tax',
  'Inventory and Stock Management',
  'Order Management',
  'Payments',
  'Shipping and Fulfillment',
  'Returns, Refunds, and Cancellations',
  'Commerce Enterprise Operations',
  'Search and Discovery Providers',
  'WCMS Commerce References',
  'WCMS and Content Management',
  'CMS Entity Model',
  'Content Publication Lifecycle',
  'Media Management and Asset Delivery',
  'Localization and Internationalization',
  'Customer Identity and Profile',
  'Enterprise, Tenant, Group, Role, and Permission Management',
  'Customer Engagement',
  'Customer Feedback',
  'Customer Reviews',
  'Communication and Notification Templates',
  'Import, Export, and Migration',
  'Channel and Store Management',
  'Point of Service and Warehouse Management',
  'Coupon and Promotion Budget Governance',
  'Tax Policy and Decision Evidence',
  'Order History and Checkpoints',
  'Payment Reconciliation',
  'Consignments and Exceptions',
  'Return Receipts and Reversal Calculations',
  'Discovery Rules and Ranking',
  'Discovery Sources and Field Mappings',
  'Editorial Content',
  'Editorial Publication',
  'Contact Operations',
  'Engagement Automation',
  'Testimonials',
  'Tracking Events and Analytics Capture',
  'Process Workflows',
  'Cron and Scheduled Automation',
  'Data Installation and Seed Packs',
  'Routing and API Governance',
  'Accelerators and Industry Templates',
  'Agora Apparel',
  'TEE Solution Use Case',
  'DEAP Solution Use Case',
  'Reference Source Map and Glossary'
];

function fail(message) {
  throw new Error(message);
}

function loadGeneratedRecords(relativePath) {
  const suffix = relativePath.match(/Documentation(.+)Data\.js$/)?.[1];
  if (suffix) return documentationContract.readReleaseRecords(catalogue.releaseComposition, suffix).records;
  const moduleObject = { exports: {} };
  const source = readFileSync(join(docsRoot, relativePath), 'utf8');
  vm.runInNewContext(source, { module: moduleObject, exports: moduleObject.exports }, { filename: relativePath, timeout: 1000 });
  return Object.values(moduleObject.exports);
}

function walk(folder, predicate, results = []) {
  if (!existsSync(folder)) return results;
  for (const name of readdirSync(folder)) {
    const next = join(folder, name);
    if (next.includes('/node_modules/')) continue;
    const stat = statSync(next);
    if (stat.isDirectory()) walk(next, predicate, results);
    else if (predicate(next)) results.push(next);
  }
  return results;
}

function wordCount(value) {
  return String(value || '').trim().split(/\s+/).filter(Boolean).length;
}

function hasVisualEvidence(body) {
  return body.includes('```mermaid') || /^\| .+ \|$/m.test(body) || /^!\[.+\]\(.+\)/m.test(body);
}

function assertCatalogueShape() {
  const ids = new Set();
  const slugs = new Set();
  const contentPaths = new Set();
  const docsBySection = new Map();
  for (const document of catalogue.documents || []) {
    if (ids.has(document.id)) fail(`Duplicate document id: ${document.id}`);
    if (slugs.has(document.slug)) fail(`Duplicate document slug: ${document.slug}`);
    if (contentPaths.has(document.componentCode)) fail(`Duplicate component identity: ${document.componentCode}`);
    ids.add(document.id);
    slugs.add(document.slug);
    contentPaths.add(document.componentCode);
    docsBySection.set(document.navigationSectionCode, (docsBySection.get(document.navigationSectionCode) || 0) + 1);
    if (!Array.isArray(document.hierarchyPath) || document.hierarchyDepth !== document.hierarchyPath.length) fail(`Invalid hierarchy path: ${document.id}`);
    if (!allowedAccessModes.has(document.accessMode)) fail(`Invalid access mode: ${document.id}`);
    if (!Array.isArray(document.relatedPages) || !Array.isArray(document.sourceEvidence)) fail(`Missing related/source metadata: ${document.id}`);
    for (const relatedPage of document.relatedPages) if (!ids.has(relatedPage) && !(catalogue.documents || []).some(item => item.id === relatedPage)) fail(`Unknown related page ${relatedPage} in ${document.id}`);
    const bodyPath = join(document.ownerRoot || docsRoot, document.content);
    if (!existsSync(bodyPath)) fail(`Missing page content: ${document.content}`);
    const body = document.body;
    if (!body.startsWith('# ')) fail(`Page does not start with one H1: ${document.id}`);
    if (wordCount(body) < 500) fail(`Page is too shallow: ${document.id}`);
    if ((body.match(/^## /gm) || []).length < 5) fail(`Page lacks section depth: ${document.id}`);
    if (!hasVisualEvidence(body)) fail(`Page lacks visual evidence: ${document.id}`);
    if (!/\bbusiness\b/i.test(body) || !/\bdevelopers?\b/i.test(body) || !/\b(beginner|beginners)\b/i.test(body) || !/\b(operator|production|devops)\b/i.test(body)) fail(`Page lacks audience balance: ${document.id}`);
    if (!(/\bbusiness\b/i.test(body) && /\b(problem|context|solves|value|journey|decision)\b/i.test(body))) fail(`Page lacks business problem/context: ${document.id}`);
    if (!/(customization and extension|customization model|developer journey|extension guidance|customize|extension)/i.test(body)) fail(`Page lacks customization or extension guidance: ${document.id}`);
    if ((document.visualRequirements || []).includes('configuration-table') && !/\bconfiguration\b/i.test(body)) fail(`Configuration page lacks configuration behavior detail: ${document.id}`);
    if (!/^## Common mistakes\b/im.test(body) || !/^## Verification\b/im.test(body)) fail(`Page lacks common mistakes or verification: ${document.id}`);
  }
  for (const section of catalogue.navigationSections || []) {
    if (!docsBySection.has(section.code)) fail(`Navigation section has no pages: ${section.code}`);
  }
}

function assertGeneratedData() {
  const manifest = JSON.parse(readFileSync(join(docsRoot, 'data/manifest.json'), 'utf8'));
  const hashes = (((manifest.sections || {}).documentation || {}).generatedHashes) || {};
  const selectedFiles = Object.keys(hashes);
  for (const family of expectedGeneratedFamilies) {
    if (!selectedFiles.some(file => file.includes('/records/documentation/') && file.endsWith(family + 'Data.js')))
      fail(`Selected documentation release lacks required record family: ${family}`);
  }
  if (!selectedFiles.some(file => file.includes('/headers/') && file.endsWith('ContentPackHeader.js')))
    fail('Selected documentation release lacks its content-pack header');
  for (const [file, expected] of Object.entries(hashes)) {
    const absolute = join(docsRoot, 'data', file);
    if (!existsSync(absolute)) fail(`Missing selected generated data file: ${file}`);
    if (documentationContract.sha256(readFileSync(absolute)) !== expected)
      fail(`Selected generated data file checksum mismatch: ${file}`);
  }
  const nodes = loadGeneratedRecords('data/docs-v001/records/documentation/nodicsDocumentationNodeData.js');
  const dashboards = loadGeneratedRecords('data/docs-v001/records/documentation/nodicsDocumentationDashboardData.js');
  const publications = loadGeneratedRecords('data/docs-v001/records/documentation/nodicsDocumentationPublicationStateData.js');
  const search = loadGeneratedRecords('data/docs-v001/records/documentation/nodicsDocumentationSearchMetadataData.js');
  const pages = loadGeneratedRecords('data/docs-v001/records/documentation/nodicsDocumentationPageMetadataData.js');
  const policies = loadGeneratedRecords('data/docs-v001/records/documentation/nodicsDocumentationAccessPolicyData.js');
  if (!nodes.every(node => node.expandable === true || node.nodeLevel === 'PAGE_LINK')) fail('Container navigation nodes must be expandable');
  if (!nodes.every(node => node.nodeSummary && node.nodeContentArea)) fail('Every navigation node requires summary and content-area metadata');
  if (!nodes.every(node => node.accessPolicy && node.workflowRequired === true && Array.isArray(node.workflowTriggers) && node.workflowTriggers.length)) fail('Every navigation node requires access policy and workflow triggers');
  if (!dashboards.every(dashboard => dashboard.summary && dashboard.contentArea && Array.isArray(dashboard.cards))) fail('Dashboard records require summary, content area, and cards');
  if (!dashboards.every(dashboard => dashboard.accessPolicy && dashboard.workflowRequired === true && (dashboard.workflowTriggers || []).includes('DASHBOARD_CHANGE'))) fail('Dashboard records require access policy and dashboard workflow trigger');
  if (!pages.every(page => page.accessPolicy && page.workflowRequired === true && (page.workflowTriggers || []).includes('CONTENT_CHANGE') && page.searchMetadata)) fail('Page metadata records require access, workflow, and search linkage');
  if (!policies.every(policy => policy.workflowRequired === true && (policy.workflowTriggers || []).includes('ACCESS_POLICY_CHANGE'))) fail('Access policies must trigger documentation workflow');
  if (!policies.every(policy => policy.accessMode !== 'PUBLIC' || (policy.publiclyAvailable === true && policy.requiresAuthentication === false && policy.lifecycleVisibility.includes('ONLINE')))) fail('Public policies must be anonymous-readable and Online-only');
  documentationRecordValidation.assertReady(documentationRecordValidation.validateRecords({
    records: {
      products: loadGeneratedRecords('data/docs-v001/records/documentation/nodicsDocumentationProductData.js'),
      navigation: loadGeneratedRecords('data/docs-v001/records/documentation/nodicsDocumentationNavigationData.js'),
      nodes, dashboards, pages, accessPolicies: policies, publicationStates: publications, searchMetadata: search,
      cmsPages: loadGeneratedRecords('data/docs-v001/records/documentation/nodicsDocumentationPageData.js'),
      routes: loadGeneratedRecords('data/docs-v001/records/documentation/nodicsDocumentationRouteData.js'),
      components: loadGeneratedRecords('data/docs-v001/records/documentation/nodicsDocumentationComponentData.js'),
      manifestHashes: hashes,
    },
    options: { validationScope: 'AUTHORING', release: catalogue.release, source: 'nodics.docs/data/manifest.json', owner: 'nodics.docs' },
  }));
  if (!search.every(item => item.searchText && item.indexState === 'INDEX_READY' && item.accessPolicy && item.lifecycleState && Array.isArray(item.keywords) && item.facets && item.workflowRequired === true)) fail('Search metadata must be index-ready with access, lifecycle, keywords, facets, and workflow metadata');
  for (const page of pages) {
    const pageLinkNodes = nodes.filter(node => node.nodeLevel === 'PAGE_LINK' && node.targetDocumentationPage === page.code);
    if (pageLinkNodes.length !== 1) fail(`Page must belong to exactly one page-link node: ${page.documentId}`);
  }
}

function assertValidationReports() {
  const jsonPath = join(docsRoot, 'test/reports/framework-documentation-validation-report.json');
  const markdownPath = join(docsRoot, 'test/reports/framework-documentation-validation-report.md');
  if (!existsSync(jsonPath) || !existsSync(markdownPath)) fail('Documentation validation reports must be exported as JSON and Markdown');
  const report = JSON.parse(readFileSync(jsonPath, 'utf8'));
  if (report.contract !== 'nodics.documentation.validation/v1') fail('Validation report contract drifted');
  if (report.summary.readinessStatus !== 'READY' || report.summary.errors !== 0) fail('Validation report must be ready with zero blocking errors');
  for (const category of ['hierarchy', 'access', 'lifecycle', 'rendering', 'search', 'sourceEvidence']) {
    if (!report.categories[category]) fail(`Validation report missing category: ${category}`);
  }
  if (!/^[a-f0-9]{64}$/.test(report.integrity && report.integrity.checksum || '')) fail('Validation report integrity checksum is invalid');
  const markdown = readFileSync(markdownPath, 'utf8');
  if (!markdown.includes('Readiness Status: READY') || !markdown.includes('| Category | Errors | Warnings | Infos |')) {
    fail('Markdown validation report must expose readiness and category summary');
  }
}

function assertSourceEvidence() {
  for (const document of [...catalogue.documents, ...standaloneFoundation.documents]) {
    for (const evidence of document.sourceEvidence || []) {
      if (/^https?:\/\//.test(evidence)) continue;
      try {
        validateFrameworkSourceEvidence({ frameworkRoot: repoRoot, ownerRoot: document.ownerRoot || docsRoot, document, evidence });
      } catch (error) {
        fail(`Invalid source evidence for ${document.id}: ${evidence}: ${error.message}`);
      }
    }
  }
}

function assertCoverageMap() {
  const glossary = article('reference.source-map-glossary', standaloneFoundation);
  if (!glossary.includes('## Business Capability Coverage Map')) fail('Missing business capability coverage map');
  for (const term of requiredCoverageTerms) {
    if (!glossary.includes(term)) fail(`Coverage map is missing ${term}`);
  }
  const rows = glossary.split('\n').filter(line => /^\| \d+ \|/.test(line));
  if (rows.length !== requiredCoverageTerms.length) fail(`Coverage map is incomplete: ${rows.length} rows`);
  const tee = article('solutions.task-execution-engine');
  const deap = article('solutions.data-engineering-analytics-platform');
  const normalizedTee = tee.replace(/\s+/g, ' ');
  const normalizedDeap = deap.replace(/\s+/g, ' ');
  if (!normalizedTee.includes('Task Execution Engine, or TEE')) fail('TEE definition is missing');
  if (!normalizedDeap.includes('Data Engineering and Analytics Platform, or DEAP')) fail('DEAP definition is missing');
  if (/solution use case/i.test(normalizedTee) === false || /solution use case/i.test(normalizedDeap) === false) fail('TEE/DEAP must be described as solution use cases');
  const cron = article('cron.operations');
  const data = article('data.import-export-migration');
  const discovery = article('discovery.search-indexing');
  if (!cron.includes('Task Execution Engine')) fail('Cron docs must reference TEE');
  if (!data.includes('Data Engineering and Analytics Platform') || !discovery.includes('Data Engineering and Analytics Platform')) fail('Data and discovery docs must reference DEAP');
}

function assertUnsafeContent() {
  for (const document of catalogue.documents) {
    const file = document.id;
    const body = document.body;
    if (/\bPhase\s+\d+\b|future plan|future-plan|roadmap operation/i.test(body)) fail(`Roadmap/phase wording found in ${file}`);
    if (/local-archive|legacy-repositories|nodicsaxis|old nodics repository/i.test(body)) fail(`Legacy-only wording found in ${file}`);
    if (/password\s*[:=]\s*['"][^'"]+['"]|secret\s*[:=]\s*['"][^'"]+['"]|api[_-]?key\s*[:=]\s*['"][^'"]+['"]/i.test(body)) fail(`Unsafe secret-like example found in ${file}`);
    if (/nodics\.axis[^.\n]*(owns|owner|source)[^.\n]*(catalog|site|page|component|route|documentation data)/i.test(body)) fail(`Frontend authority wording found in ${file}`);
  }
}

function assertAgoraReferences() {
  const docsText = catalogue.documents.map(document => document.body).join('\n');
  if (!docsText.includes('nodics.agora.apparel')) fail('Missing Agora Apparel storefront reference');
}

/** Require a real link to a Component record in the owner's currently selected pack. */
export function assertReadmeDocumentationLink(root, relative, owner) {
  const body = readFileSync(join(root, relative), 'utf8');
  const section = body.split(/^## Documentation[ \t]*$/m)[1]?.split(/^## /m)[0];
  if (!section) fail(`README missing Documentation section: ${relative}`);
  const manifest = JSON.parse(readFileSync(join(root, owner, 'data/manifest.json'), 'utf8'));
  const selected = manifest.sections?.documentation;
  if (selected?.sourceMode !== 'cms-records') fail(`README owner has no CMS documentation selection: ${owner}`);
  const components = Object.entries(selected.generatedHashes || {})
    .filter(([file]) => file.endsWith('ComponentData.js'));
  if (!components.length) fail(`README owner has no selected documentation Component: ${owner}`);
  const targets = new Set();
  const markdownLinks = /\[[^\]]*\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g;
  for (const match of section.matchAll(markdownLinks)) {
    if (/^[a-z]+:/i.test(match[1])) continue;
    targets.add(resolve(root, dirname(relative), decodeURIComponent(match[1].split('#')[0])));
  }
  // Existing READMEs also use repository-relative code paths; link labels are not targets.
  const codePaths = section.replace(markdownLinks, '').matchAll(/`([^`\n]+)`/g);
  for (const match of codePaths) targets.add(resolve(root, match[1]));
  for (const [file, checksum] of components) {
    const target = resolve(root, owner, 'data', file);
    if (!targets.has(target)) continue;
    if (!existsSync(target) || !statSync(target).isFile())
      fail(`README selected documentation is missing: ${target}`);
    if (documentationContract.sha256(readFileSync(target)) !== checksum)
      fail(`README selected documentation checksum mismatch: ${target}`);
    return target;
  }
  fail(`README missing manifest-selected documentation link: ${relative} (${selected.version})`);
}

function assertReadmeThinness() {
  const readmes = walk(repoRoot, file => file.endsWith('/README.md'));
  const requiredDeepDocLinks = new Map([
    ['nodics.foundation/modules/nCache/cache/README.md', 'nodics.foundation/modules/nCache/cache'],
    ['nodics.foundation/modules/nConfig/README.md', 'nodics.foundation/modules/nConfig'],
    ['nodics.foundation/modules/nData/nImport/import/README.md', 'nodics.foundation/modules/nData/nImport/import'],
    ['nodics.foundation/modules/nDatabase/database/README.md', 'nodics.foundation/modules/nDatabase/database'],
    ['nodics.foundation/modules/nRouter/README.md', 'nodics.foundation/modules/nRouter'],
    ['nodics.platform/modules/profile/README.md', 'nodics.platform/modules/profile'],
    ['nodics.wcms/modules/cms/README.md', 'nodics.wcms/modules/cms'],
    ['nodics.wcms/modules/media/README.md', 'nodics.wcms/modules/media'],
    ['nodics.wcms/modules/media/llm/contracts/README.md', 'nodics.wcms/modules/media']
  ]);
  const oversized = readmes
    .filter(file => {
      const relative = file.slice(repoRoot.length + 1);
      if (relative.includes('/llm/')) return false;
      if (relative === 'README.md' || relative === 'nodics.platform/modules/installer/README.md') return false;
      return wordCount(readFileSync(file, 'utf8')) > 1500;
    });
  if (oversized.length) fail(`README thinness contract failed: ${oversized.map(file => file.slice(repoRoot.length + 1)).join(', ')}`);
  for (const [relative, owner] of requiredDeepDocLinks)
    assertReadmeDocumentationLink(repoRoot, relative, owner);
  return [];
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  assertCatalogueShape();
  assertGeneratedData();
  assertValidationReports();
  assertSourceEvidence();
  assertCoverageMap();
  assertUnsafeContent();
  assertAgoraReferences();
  const oversizedReadmes = assertReadmeThinness();

  console.log('Documentation hardening audit passed');
  console.log(`Documents: ${catalogue.documents.length}`);
  console.log(`Navigation sections: ${catalogue.navigationSections.length}`);
  console.log(`Coverage rows: ${requiredCoverageTerms.length}`);
  console.log(`Oversized non-exempt READMEs observed: ${oversizedReadmes.length}`);
}
