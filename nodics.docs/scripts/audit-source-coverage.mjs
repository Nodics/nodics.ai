/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nodics.docs/scripts/audit-source-coverage
 * @description Reconciles module source evidence with the selected documentation articles and reports unresolved coverage.
 * @layer module
 * @owner nodics.docs
 * @override Extend the owning command through its supported project inputs and preserve the documented output contract.
 */


import {
    existsSync,
    mkdirSync,
    readFileSync,
    readdirSync,
    realpathSync,
    statSync,
    writeFileSync,
} from 'node:fs';
import { dirname, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { qualifySemanticReview } from './semantic-review-contract.mjs';

const scriptDir = dirname(fileURLToPath(import.meta.url));
const docsRoot = resolve(scriptDir, '..');
const frameworkRoot = resolve(docsRoot, '..');
// Default coverage belongs to this framework checkout. Other owners must select
// their source, catalogue and output together; sibling presence never selects scope.
const options = Object.fromEntries(
    process.argv
        .slice(2)
        .filter((value) => value.startsWith('--') && value.includes('='))
        .map((value) => {
            const index = value.indexOf('=');
            return [value.slice(2, index), value.slice(index + 1)];
        }),
);
const selectedRoots = process.argv
    .slice(2)
    .filter((value) => value.startsWith('--source-root='))
    .map((value) => resolve(value.slice(14)));
const customScope = selectedRoots.length > 0;
if (customScope && (!options.catalogue || !options['output-dir']))
    throw new Error('Selected source coverage requires --catalogue and --output-dir owned by that project');
if (!customScope && (options.catalogue || options['output-dir']))
    throw new Error('Custom catalogue/output requires an explicit --source-root');
const cataloguePath = resolve(options.catalogue || resolve(docsRoot, 'data/manifest.json'));
const contentRoot = customScope ? dirname(dirname(cataloguePath)) : docsRoot;
const workspaceRoot = customScope
    ? resolve(options['path-base'] || contentRoot)
    : resolve(frameworkRoot, '..');
const checkOnly = process.argv.includes('--check');
const require = createRequire(import.meta.url);
const documentationContract = require('../../nodics.foundation/modules/nTooling/src/service/defaultApplicationDocumentationContractService.js');
const catalogue = cataloguePath.endsWith('/data/manifest.json')
    ? documentationContract.readDataCatalogue(contentRoot)
    : JSON.parse(readFileSync(cataloguePath, 'utf8'));
function canonicalPath(value) {
    const absolute = resolve(value);
    let existing = absolute;
    while (!existsSync(existing)) existing = dirname(existing);
    return resolve(realpathSync(existing), relative(existing, absolute));
}
const outputRoot = canonicalPath(options['output-dir'] || resolve(docsRoot, 'test/reports'));
if (
    customScope &&
    (outputRoot === canonicalPath(frameworkRoot) || outputRoot.startsWith(canonicalPath(frameworkRoot) + sep))
)
    throw new Error('Selected project coverage cannot overwrite framework artifacts');
const reportJsonPath = resolve(outputRoot, 'source-backed-documentation-coverage-report.json');
const reportMarkdownPath = resolve(outputRoot, 'source-backed-documentation-coverage-report.md');
const ignoredSegments = new Set([
    '.git',
    'node_modules',
    'coverage',
    'dist',
    'build',
    'generated',
    'local-archive',
    'legacy-repositories',
]);
const scanRoots = customScope
    ? selectedRoots
    : readdirSync(frameworkRoot, { withFileTypes: true })
          .filter(
              (entry) =>
                  entry.isDirectory() &&
                  existsSync(resolve(frameworkRoot, entry.name, 'package.json')) &&
                  readJson(resolve(frameworkRoot, entry.name, 'package.json')).nodics,
          )
          .map((entry) => resolve(frameworkRoot, entry.name))
          .sort();
if (scanRoots.some((folder) => !existsSync(folder)))
    throw new Error('A selected source coverage root is unavailable');
const frameworkDocumentationBacklog = [
    {
        priority: 'P0',
        item: 'Axis setup and user-safe error contracts',
        classification: 'needs-deeper-section',
        sourceAreas: ['nodics.platform/modules/backoffice', 'nodics.platform/modules/axis'],
        action: 'Document status states, setup blockers, retry actions, technical evidence, and user-safe message rules.',
    },
    {
        priority: 'P0',
        item: 'CMS exact source map',
        classification: 'needs-deeper-section',
        sourceAreas: ['nodics.wcms/modules/cms'],
        action: 'Split authoring, delivery, publication manifest, migration, cache, and documentation governance coverage.',
    },
    {
        priority: 'P0',
        item: 'Media operations runbook',
        classification: 'needs-deeper-section',
        sourceAreas: [
            'nodics.wcms/modules/media',
            'nodics.foundation/modules/nData/nImport/import/src/service/media',
        ],
        action: 'Document upload, import hydration, storage providers, cleanup lifecycle, replication queue, and delivery failures.',
    },
    {
        priority: 'P0',
        item: 'Import/export provider guides',
        classification: 'needs-page',
        sourceAreas: ['nodics.foundation/modules/nData/nImport', 'nodics.foundation/modules/nData/nExport'],
        action: 'Document JavaScript, JSON, CSV, Excel, generated exports, parser behavior, safety, masking, and customization.',
    },
    {
        priority: 'P0',
        item: 'Commerce product, price, inventory, and fulfillment authoring',
        classification: 'needs-page-or-deeper-section',
        sourceAreas: ['nodics.commerce/modules/baseCommerce', 'nodics.commerce/modules/fulfillment'],
        action: 'Document data dependencies, creation lanes, publication, search projection, fulfillment evidence, and browser proof.',
    },
    {
        priority: 'P0',
        item: 'Documentation publishing runbook',
        classification: 'needs-deeper-section',
        sourceAreas: ['nodics.docs', 'nodics.wcms/modules/cms', 'nodics.foundation/modules/nPublish'],
        action: 'Document canonical CMS data, optional CONTENT_PACK selection, Staged import, review, Online publication, rollback, and rendering.',
    },
    {
        priority: 'P1',
        item: 'Module Registry journey',
        classification: 'needs-deeper-section',
        sourceAreas: ['nodics.platform/modules/backoffice', 'nodics.platform/modules/moduleRegistry'],
        action: 'Document registration, activation, dependencies, required capability checks, status projection, and Axis visibility.',
    },
    {
        priority: 'P1',
        item: 'Commerce Search guide',
        classification: 'needs-deeper-section',
        sourceAreas: ['nodics.commerce/modules/baseCommerce/modules/commerceSearch'],
        action: 'Document ranking rules, projections, publishing, index ownership, and storefront impact.',
    },
    {
        priority: 'P1',
        item: 'Localization depth',
        classification: 'needs-page-or-deeper-section',
        sourceAreas: [
            'nodics.localization/modules/localizationCore',
            'nodics.localization/modules/localizationApi',
        ],
        action: 'Document locale records, fallback behavior, content and product localization, import data, and API boundary.',
    },
    {
        priority: 'P1',
        item: 'Payment Core and provider split',
        classification: 'needs-page-or-owner-mapping',
        sourceAreas: ['nodics.commerce/modules/payment'],
        action: 'Document payment decisions, method/provider separation, reconciliation, and safe customer payloads.',
    },
    {
        priority: 'P1',
        item: 'Shopping List Commerce boundary',
        classification: 'needs-page-or-owner-mapping',
        sourceAreas: [
            'nodics.commerce/modules/baseCommerce/modules/shoppingList',
            'nodics.platform/modules/profile',
        ],
        action: 'Document why shopping-intent lists belong to Base Commerce and what Profile owns.',
    },
    {
        priority: 'P1',
        item: 'NMS runtime monitoring',
        classification: 'needs-page-or-owner-mapping',
        sourceAreas: ['nodics.foundation/modules/nNms'],
        action: 'Document node monitoring, topology, health checks, runtime evidence, and operator recovery.',
    },
    {
        priority: 'P1',
        item: 'Service runtime and override precedence',
        classification: 'needs-page-or-owner-mapping',
        sourceAreas: ['nodics.foundation/modules/nService', 'nodics.foundation/modules/nService/vService'],
        action: 'Document generated services, virtual service behavior, override precedence, and extension safety.',
    },
    {
        priority: 'P1',
        item: 'Cache provider runbooks',
        classification: 'needs-page-or-owner-mapping',
        sourceAreas: [
            'nodics.foundation/modules/nCache',
            'nodics.foundation/modules/nCache/redisCache',
            'nodics.foundation/modules/nCache/hazelcastCache',
        ],
        action: 'Document Redis, Hazelcast, Node cache, key strategy, invalidation, and production behavior.',
    },
    {
        priority: 'P1',
        item: 'Database provider boundaries',
        classification: 'needs-page-or-owner-mapping',
        sourceAreas: ['nodics.foundation/modules/nDatabase'],
        action: 'Document MongoDB, virtual DB, Cassandra, Elasticsearch, configuration, provider contracts, and validation.',
    },
    {
        priority: 'P1',
        item: 'OTP and security flow',
        classification: 'needs-page-or-owner-mapping',
        sourceAreas: ['nodics.foundation/modules/nOtp'],
        action: 'Document OTP generation, verification, expiry, retry, throttling, audit, and security controls.',
    },
    {
        priority: 'P1',
        item: 'Communication providers',
        classification: 'needs-page-or-deeper-section',
        sourceAreas: [
            'nodics.communication/modules/smtpCommsProvider',
            'nodics.communication/modules/smsCommsProvider',
        ],
        action: 'Document SMTP/SMS providers, templates, retry, failed delivery evidence, and extension rules.',
    },
    {
        priority: 'P1',
        item: 'Engagement and contact submission',
        classification: 'needs-deeper-section',
        sourceAreas: ['nodics.engagement/modules/contactSubmission'],
        action: 'Document contact forms, moderation, workflow, notification, audit, and recovery.',
    },
    {
        priority: 'P1',
        item: 'Workflow and BPM source map',
        classification: 'needs-deeper-section',
        sourceAreas: ['nodics.foundation/modules/nbpm', 'nodics.process'],
        action: 'Document workflow definitions, transitions, tasks, callbacks, history, and operator visibility.',
    },
    {
        priority: 'P1',
        item: 'Cron job data authoring',
        classification: 'needs-deeper-section',
        sourceAreas: ['nodics.process/modules/cronjob'],
        action: 'Document job records, schedules, execution policy, retry, idempotency, and Process server ownership.',
    },
    {
        priority: 'P1',
        item: 'Release and upgrade compatibility',
        classification: 'needs-deeper-section',
        sourceAreas: ['nodics.docs', 'nodics.foundation/modules/nSetup', 'all module data folders'],
        action: 'Document version freeze, upgrade path, rollback, checksum drift, generated manifest policy, and customer extension compatibility.',
    },
    {
        priority: 'P2',
        item: 'Internal-only classification register',
        classification: 'needs-owner-decision',
        sourceAreas: ['all low-score utility modules'],
        action: 'Decide which technical modules remain internal and which broader page owns their explanation.',
    },
];

const documentationBacklog = customScope
    ? catalogue.documentationBacklog || []
    : frameworkDocumentationBacklog;

const semanticReviewPath = resolve(docsRoot, 'test/evidence/semantic-documentation-closure.json');
const semanticReview = !customScope && existsSync(semanticReviewPath)
    ? JSON.parse(readFileSync(semanticReviewPath, 'utf8')) : undefined;

function isIgnored(pathValue) {
    return pathValue.split(sep).some((segment) => ignoredSegments.has(segment)) ||
        /\/src\/(?:controller|facade|service)\/gen(?:\/|$)/.test(pathValue.split(sep).join('/'));
}

function walk(folder, visitor) {
    if (!existsSync(folder) || isIgnored(folder)) return;
    for (const name of readdirSync(folder)) {
        const next = resolve(folder, name);
        if (isIgnored(next)) continue;
        const stat = statSync(next);
        if (stat.isDirectory()) walk(next, visitor);
        else visitor(next);
    }
}

function slug(value) {
    return String(value || '')
        .replace(/([a-z])([A-Z])/g, '$1 $2')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, ' ')
        .trim();
}

function unique(values) {
    return Array.from(new Set(values.filter(Boolean)));
}

function workspaceRelative(pathValue) {
    return relative(workspaceRoot, pathValue).replace(/\\/g, '/');
}

function readJson(pathValue) {
    try {
        return JSON.parse(readFileSync(pathValue, 'utf8'));
    } catch (_error) {
        return {};
    }
}

function collectPackageBoundaries() {
    const packages = [];
    for (const root of scanRoots) {
        walk(root, (file) => {
            if (!file.endsWith('/package.json')) return;
            const packageJson = readJson(file);
            const packageRoot = dirname(file);
            const relativePath = workspaceRelative(packageRoot);
            if (/\/llm\/|\/test\/fixtures\//.test(relativePath)) return;
            packages.push({
                name: packageJson.name || relativePath.split('/').pop(),
                displayName: packageJson.nodics?.displayName || packageJson.description || '',
                kind: packageJson.nodics?.kind || 'package',
                runtimeModule: Boolean(packageJson.nodics?.runtimeModule),
                path: packageRoot,
                relativePath,
                packageJsonPath: workspaceRelative(file),
                counts: {
                    schemas: 0,
                    services: 0,
                    controllers: 0,
                    routers: 0,
                    dataHeaders: 0,
                    dataRecords: 0,
                    assets: 0,
                    tests: 0,
                    frontends: 0,
                },
                examples: {
                    schemas: [],
                    services: [],
                    controllers: [],
                    routers: [],
                    dataHeaders: [],
                    dataRecords: [],
                    assets: [],
                    tests: [],
                    frontends: [],
                },
            });
        });
    }
    packages.sort((left, right) => left.relativePath.localeCompare(right.relativePath));
    return packages;
}

function addExample(entry, type, file) {
    entry.counts[type] += 1;
    if (entry.examples[type].length < 4) entry.examples[type].push(workspaceRelative(file));
}

function collectSignals(entry) {
    walk(entry.path, (file) => {
        const relativeFile = workspaceRelative(file);
        if (relativeFile.endsWith('/src/schemas/schemas.js')) addExample(entry, 'schemas', file);
        if (relativeFile.includes('/src/service/') && relativeFile.endsWith('.js'))
            addExample(entry, 'services', file);
        if (relativeFile.includes('/src/controller/') && relativeFile.endsWith('.js'))
            addExample(entry, 'controllers', file);
        if (relativeFile.includes('/src/router/') && relativeFile.endsWith('.js'))
            addExample(entry, 'routers', file);
        if (/\/data\/[^/]+\/(?:[^/]+\/)?headers\/.+\.js$/.test(relativeFile))
            addExample(entry, 'dataHeaders', file);
        if (/\/data\/[^/]+\/(?:[^/]+\/)?records\/.+\.js$/.test(relativeFile))
            addExample(entry, 'dataRecords', file);
        if (
            relativeFile.includes('/data/') &&
            (relativeFile.includes('/assets/') || relativeFile.endsWith('/assetManifest.js'))
        )
            addExample(entry, 'assets', file);
        if (relativeFile.includes('/test/') && file.endsWith('.js')) addExample(entry, 'tests', file);
        if (
            /\/src\/App\.(jsx|tsx|js|ts)$/.test(relativeFile) ||
            /\/src\/main\.(jsx|tsx|js|ts)$/.test(relativeFile)
        )
            addExample(entry, 'frontends', file);
    });
}

function resolveEvidencePath(evidence, ownerRoot = contentRoot) {
    if (!evidence || /^https?:\/\//.test(evidence)) return undefined;
    return resolve(ownerRoot, evidence);
}

const documents = catalogue.documents.map((document) => {
    const contentPath = resolve(document.ownerRoot || contentRoot, document.content);
    const body = document.body ?? (existsSync(contentPath) ? readFileSync(contentPath, 'utf8') : '');
    const evidencePaths = (document.sourceEvidence || []).map(evidence => resolveEvidencePath(evidence, document.ownerRoot || contentRoot)).filter(Boolean);
    return {
        id: document.id,
        title: document.title,
        content: document.content,
        text: slug(
            [
                document.id,
                document.title,
                document.summary,
                document.functionalModule,
                document.technicalModule,
                document.searchKeywords?.join(' '),
                document.topicKeywords?.join(' '),
                body,
            ].join(' '),
        ),
        evidencePaths,
        source: document,
    };
});

function documentMatches(entry, document) {
    const entryPath = entry.path + sep;
    if (
        document.evidencePaths.some((evidence) => evidence === entry.path || evidence.startsWith(entryPath))
    ) {
        return true;
    }
    const candidates = unique(
        [
            entry.name,
            entry.name.replace(/^nodics\./, ''),
            entry.relativePath.split('/').pop(),
            entry.displayName,
        ].map(slug),
    ).filter((value) => value.length >= 3);
    return candidates.some((candidate) => document.text.includes(candidate));
}

function score(entry) {
    return (
        entry.counts.schemas * 7 +
        entry.counts.services * 3 +
        entry.counts.controllers * 4 +
        entry.counts.routers * 4 +
        entry.counts.dataHeaders * 3 +
        entry.counts.dataRecords * 3 +
        entry.counts.assets * 2 +
        entry.counts.tests * 2 +
        entry.counts.frontends * 5
    );
}

function classify(entry, matches, priorityScore) {
    if (matches.length > 2) return 'covered';
    if (matches.length > 0 && priorityScore >= 40) return 'needs-deeper-section';
    if (matches.length > 0) return 'covered';
    if (priorityScore >= 15) return 'needs-page-or-owner-mapping';
    return 'internal-only-candidate';
}

const modules = collectPackageBoundaries();
modules.forEach(collectSignals);
// Explicit depth claims bind real source files to substantial, anchored sections.
// Mention-based matches remain triage only; they are not implementation proof.
const declaredCoverage = new Map();
const declaredOwnership = new Map();
for (const document of documents) {
    const source = document.source;
    // A reviewed shared-guide mapping settles ownership, not documentation depth.
    const ownership = source.sourceOwnership || [];
    if (!Array.isArray(ownership)) throw new Error(`Invalid sourceOwnership: ${document.id}`);
    for (const claim of ownership) {
        const fail = reason => { throw new Error(`Invalid sourceOwnership for ${document.id}: ${reason}`); };
        if (!claim || typeof claim.modulePath !== 'string' ||
            !['IMPLEMENTED', 'SCHEMA_DEFINED', 'COMPOSITION_ONLY'].includes(claim.implementationState) ||
            typeof claim.rationale !== 'string' || claim.rationale.trim().length < 80) fail('explicit owner decision required');
        const target = canonicalPath(resolve(source.ownerRoot || contentRoot, claim.modulePath));
        if (!modules.some(module => canonicalPath(module.path) === target)) fail('module outside selected source boundaries');
        if (!source.blocks?.some(block => block.kind === 'heading' && block.anchor === claim.anchor)) fail('canonical section required');
        if (!Array.isArray(claim.evidence) || new Set(claim.evidence).size < 2) fail('two distinct source files required');
        for (const evidence of claim.evidence) {
            if (typeof evidence !== 'string' || /^https?:/.test(evidence)) fail('local source evidence required');
            const file = canonicalPath(resolve(source.ownerRoot || contentRoot, evidence));
            if (!existsSync(file) || !statSync(file).isFile() || !file.startsWith(target + sep) ||
                !document.evidencePaths.some(path => canonicalPath(path) === file) || /[\\/]data[\\/]/.test(file)) fail('declared owner source required');
        }
        if (!declaredOwnership.has(target)) declaredOwnership.set(target, []);
        declaredOwnership.get(target).push({ documentId: document.id, ...claim });
    }
    const claims = source.sourceCoverage || [];
    if (!Array.isArray(claims)) throw new Error(`Invalid sourceCoverage: ${document.id}`);
    for (const claim of claims) {
        const fail = reason => { throw new Error(`Invalid sourceCoverage for ${document.id}: ${reason}`); };
        if (!claim || typeof claim.modulePath !== 'string') fail('modulePath required');
        const target = canonicalPath(resolve(source.ownerRoot || contentRoot, claim.modulePath));
        const entry = modules.find(module => canonicalPath(module.path) === target);
        if (!entry) fail('module outside selected source boundaries');
        if (!['IMPLEMENTED', 'SCHEMA_DEFINED', 'COMPOSITION_ONLY'].includes(claim.implementationState))
            fail('implementationState required');
        if (!Array.isArray(claim.anchors) || claim.anchors.some(anchor => typeof anchor !== 'string' || !anchor) ||
            new Set(claim.anchors).size < 3 || new Set(claim.anchors).size !== claim.anchors.length)
            fail('three distinct anchors required');
        if (!Array.isArray(claim.evidence) || claim.evidence.length < 2) fail('two source files required');
        for (const evidence of claim.evidence) {
            if (typeof evidence !== 'string' || /^https?:/.test(evidence)) fail('local source evidence required');
            const file = canonicalPath(resolve(source.ownerRoot || contentRoot, evidence));
            if (!existsSync(file) || !statSync(file).isFile() ||
                !file.startsWith(target + sep) ||
                !document.evidencePaths.some(path => canonicalPath(path) === file) ||
                /[\\/]data[\\/]/.test(file)) fail('evidence must be declared non-data source inside module');
        }
        const blocks = source.blocks;
        if (!Array.isArray(blocks)) fail('canonical content blocks required');
        const sections = [];
        for (const anchor of claim.anchors) {
            const start = blocks.findIndex(block => block.kind === 'heading' && block.anchor === anchor);
            if (start < 0) fail('missing section anchor');
            let end = start + 1;
            while (end < blocks.length && !(blocks[end].kind === 'heading' && blocks[end].level <= blocks[start].level)) end++;
            sections.push(...blocks.slice(start + 1, end));
        }
        const prose = sections.filter(block => ['paragraph', 'table', 'list'].includes(block.kind));
        const words = JSON.stringify(prose).split(/\s+/).filter(Boolean).length;
        if (words < 800 || !sections.some(block => block.kind === 'diagram') || !sections.some(block => block.kind === 'table'))
            fail('sections require 800 words, a diagram and a table');
        if (!declaredCoverage.has(target)) declaredCoverage.set(target, []);
        declaredCoverage.get(target).push({ documentId: document.id, implementationState: claim.implementationState,
            anchors: claim.anchors, evidence: claim.evidence, words });
    }
}
const rows = modules
    .map((entry) => {
        const matches = documents.filter((document) => documentMatches(entry, document));
        const priorityScore = score(entry);
        const claims = declaredCoverage.get(canonicalPath(entry.path)) || [];
        const ownership = declaredOwnership.get(canonicalPath(entry.path)) || [];
        return {
            name: entry.name,
            kind: entry.kind,
            runtimeModule: entry.runtimeModule,
            path: entry.relativePath,
            packageJsonPath: entry.packageJsonPath,
            priorityScore,
            classification: claims.length ? 'covered' : ownership.length ? 'shared-guide-mapped' : classify(entry, matches, priorityScore),
            coverageBasis: claims.length ? 'validated-source-sections' : ownership.length ? 'owner-reviewed-reference' : 'mention-based-triage',
            sourceCoverage: claims,
            ...(ownership.length ? { sourceOwnership: ownership } : {}),
            matchedDocuments: matches.slice(0, 6).map((document) => document.id),
            counts: entry.counts,
            examples: entry.examples,
        };
    })
    .sort((left, right) => {
        const severity = {
            'needs-page-or-owner-mapping': 0,
            'needs-deeper-section': 1,
            'internal-only-candidate': 2,
            'shared-guide-mapped': 3,
            covered: 3,
        };
        return (
            severity[left.classification] - severity[right.classification] ||
            right.priorityScore - left.priorityScore ||
            left.path.localeCompare(right.path)
        );
    });

const summary = rows.reduce(
    (result, row) => {
        result[row.classification] = (result[row.classification] || 0) + 1;
        return result;
    },
    { totalModules: rows.length, documents: catalogue.documents.length },
);

const report = {
    contract: 'nodics.documentation.sourceCoverage/v1',
    release: catalogue.release,
    scope: scanRoots.map(workspaceRelative),
    summary,
    policy: {
        blocking: false,
        reason: 'Open documentation gaps are tracked as release work; this report fails only when stale or malformed.',
        classifications: [
            'needs-page-or-owner-mapping',
            'needs-deeper-section',
            'covered',
            'internal-only-candidate',
            'shared-guide-mapped',
        ],
    },
    documentationBacklog: documentationBacklog.map((item) => ({
        ...item,
        ...qualifySemanticReview(item, semanticReview, catalogue.documents, frameworkRoot),
    })),
    rows,
};
summary.semanticReviewClosed = report.documentationBacklog.filter(item => item.status === 'closed-with-evidence').length;
summary.semanticReviewOpen = report.documentationBacklog.length - summary.semanticReviewClosed;

function markdown(reportValue) {
    const topGaps = reportValue.rows.filter((row) => !['covered', 'shared-guide-mapped'].includes(row.classification)).slice(0, 40);
    const lines = [
        '# Source-Backed Documentation Coverage Report',
        '',
        'This generated report maps source boundaries to the authoring catalogue, including drafts. Validated source sections bind anchored content to real module files; other matches are mention-based triage only. Coverage is documentation evidence, not proof of implementation, publication, runtime qualification or browser acceptance.',
        '',
        '## Summary',
        '',
        '| Metric | Count |',
        '| --- | --- |',
        `| Catalogue documents | ${reportValue.summary.documents} |`,
        `| Source boundaries scanned | ${reportValue.summary.totalModules} |`,
        `| Needs page or owner mapping | ${reportValue.summary['needs-page-or-owner-mapping'] || 0} |`,
        `| Needs deeper section | ${reportValue.summary['needs-deeper-section'] || 0} |`,
        `| Covered | ${reportValue.summary.covered || 0} |`,
        `| Internal-only candidate | ${reportValue.summary['internal-only-candidate'] || 0} |`,
        `| Reviewed shared-guide mapping (not depth certification) | ${reportValue.summary['shared-guide-mapped'] || 0} |`,
        `| Classified backlog items | ${reportValue.documentationBacklog.length} |`,
        `| Source-editorial backlog closed with current evidence | ${reportValue.summary.semanticReviewClosed} |`,
        `| Source-editorial backlog still open | ${reportValue.summary.semanticReviewOpen} |`,
        '',
        '## Classified Backlog',
        '',
        '| Priority | Status | Item | Classification | Source areas | Action |',
        '| --- | --- | --- | --- | --- | --- |',
    ];
    reportValue.documentationBacklog.forEach((item) => {
        lines.push(
            `| ${item.priority} | ${item.status} | ${item.item} | ${item.classification} | ${item.sourceAreas.map((source) => `\`${source}\``).join('<br/>')} | ${item.action} |`,
        );
    });
    lines.push(
        '',
        '## Top Open Items',
        '',
        '| Classification | Score | Source boundary | Current matches | Key signals |',
        '| --- | ---: | --- | --- | --- |',
    );
    topGaps.forEach((row) => {
        const signals = Object.entries(row.counts)
            .filter(([, count]) => count > 0)
            .map(([key, count]) => `${key}:${count}`)
            .join(', ');
        lines.push(
            `| ${row.classification} | ${row.priorityScore} | \`${row.path}\` | ${row.matchedDocuments.join(', ') || 'None'} | ${signals || 'package only'} |`,
        );
    });
    lines.push(
        '',
        '## Verification',
        '',
        'Regenerate this report with:',
        '',
        '```bash',
        'npm --prefix nodics.docs run audit:source-coverage',
        'npm --prefix nodics.docs run audit:source-coverage:check',
        '```',
        '',
        'Use this report with the source-backed documentation coverage CMS article to decide whether each item needs a new page, a deeper section, or an explicit internal-only classification.',
        '',
    );
    return lines.join('\n');
}

const json = JSON.stringify(report, null, 2) + '\n';
const md = markdown(report);

if (checkOnly) {
    const currentJson = existsSync(reportJsonPath) ? readFileSync(reportJsonPath, 'utf8') : '';
    const currentMarkdown = existsSync(reportMarkdownPath) ? readFileSync(reportMarkdownPath, 'utf8') : '';
    if (currentJson !== json || currentMarkdown !== md) {
        throw new Error('Source-backed documentation coverage report is not generated');
    }
} else {
    mkdirSync(dirname(reportJsonPath), { recursive: true });
    writeFileSync(reportJsonPath, json, 'utf8');
    writeFileSync(reportMarkdownPath, md, 'utf8');
}

console.log('Source-backed documentation coverage audit passed');
console.log(`Source boundaries: ${summary.totalModules}`);
console.log(`Catalogue documents: ${summary.documents}`);
for (const basis of ['validated-source-sections', 'owner-reviewed-reference', 'mention-based-triage']) {
    console.log(`${basis}: ${rows.filter(row => row.coverageBasis === basis).length}`);
}
console.log(`Needs page or owner mapping: ${summary['needs-page-or-owner-mapping'] || 0}`);
console.log(`Needs deeper section: ${summary['needs-deeper-section'] || 0}`);
console.log(`Semantic backlog: ${summary.semanticReviewClosed} closed, ${summary.semanticReviewOpen} open`);
