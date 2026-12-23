/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nexus.web/test/nexusReleaseClassification.test
 * @description Covers the scenarios “Nexus reference releases retain immutable destination classification” and “the current corporate baseline follows the CMS selection and cannot downgrade a completed release”.
 * @layer test
 * @owner nexus.web
 * @override Add project-specific cases in the contributing module’s test suite.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
const require = createRequire(import.meta.url);
const recoverFixtureSource = require('../../../../../../nodics.foundation/modules/nTooling/test/helpers/readFrozenFixtureSource');
const memberDocumentation = require('./fixtures/historicalMemberDocumentation.json');
const dataRoot = fileURLToPath(new URL('../data/', import.meta.url));

test('Nexus Media uses business keys and keeps the guided asset list in author order', () => {
  const assets = require('../data/sample-v001/content/assets/nexus-cms-media/assetManifest');
  assert.ok(Array.isArray(assets) && !Object.isFrozen(assets));
  const records = '../data/sample-v001/content/records/media/';
  const media = require(records + 'nexusMediaData');
  assert.deepEqual(Object.keys(media), assets.map(asset => asset.mediaCode));
  const references = require(records + 'nexusMediaReferenceData');
  for (const rows of [media, references, require(records + 'nexusComponentMediaData')]) {
    assert.equal(Object.isFrozen(rows), false);
    assert.deepEqual(Object.keys(rows), Object.values(rows).map(row => row.code));
  }
  const evidence = Object.values(references).map(row => row.evidence);
  assert.equal(new Set(evidence).size, evidence.length);
});

test('Nexus reference releases retain immutable destination classification', () => {
  const manifest = JSON.parse(fs.readFileSync(new URL('../data/manifest.json', import.meta.url), 'utf8'));
  assert.equal(manifest.contractVersion, 2);
  assert(manifest.sections.nexusCorporateSite);
  const releases = Object.values(manifest.sections).filter(section => section.kind === 'DATA_RELEASE');
  assert(releases.length);
  for (const release of releases) assert(release.version && release.lifecycle && release.destinationRole);
});

test('the current corporate baseline follows the CMS selection and cannot downgrade a completed release', () => {
  const release = require('../data/manifest.json').sections.nexusCorporateSite;
  const checksum = createHash('sha256').update(Object.entries(release.files).sort()
    .map(([file, hash]) => file + ':' + hash).join('|')).digest('hex');
  const installed = { version: '0.0.4', checksum: '234ff770871da8eba09592471ad4307c65735a7a17c33e876b91e582ab7091d6' };
  const owner = require('../../../../../../nodics.foundation/modules/nData/nImport/import/src/service/release/defaultDataReleaseService');
  const reader = Object.create(owner);
  reader.configuration = () => ({ allowDowngrade: false });
  const selection = { version: release.version, checksum };
  assert.equal(reader.validateUpgradePolicy(selection), true);
  assert.throws(() => reader.validateUpgradePolicy(selection, installed), /downgrade/);
  assert.throws(() => reader.validateUpgradePolicy(selection, { ...installed, version: release.version }), /content changed/);
  assert.equal(require('../config/properties').cms.publication.baselines.nexus.releaseVersion, release.version);
});

test('one corporate baseline retains final copy and graph without shipping repair or proof releases', () => {
  const manifest = require('../data/manifest.json');
  assert.deepEqual(Object.keys(manifest.sections).filter(code => manifest.sections[code].kind === 'DATA_RELEASE').sort(),
    ['nexusCorporateSite', 'nexusEditorialSource', 'nexusEngagementOperational', 'nexusCorporateMediaReferences', 'nexusEditorialImageSet', 'nexusMediaIntake'].sort());
  const components = Object.values(require('../data/sample-v001/content/records/wcms/corporate/nexusComponentData'));
  const pages = Object.values(require('../data/sample-v001/content/records/wcms/corporate/nexusPageData'));
  assert.equal(new Set(components.map(row => row.code)).size, components.length);
  assert.equal(new Set(pages.map(row => row.code)).size, pages.length);
  for (const code of ['nexusEcosystemRoles', 'nexusEcosystemContribution', 'nexusEcosystemJourney'])
    assert.equal(components.filter(row => row.code === code && row.active).length, 1, code);
  const banner = components.find(row => row.code === 'nexusMicroservicesBanner');
  assert.equal(banner.properties.subheading, 'Compose focused services through governed APIs, explicit ownership, observable runtime contracts, and public experiences that evolve safely.');
  assert.equal(banner.properties.referenceImageCode, 'nodicsMicroservicesHero');
  assert.equal(banner.properties.buttons.length, 2);
  const home = pages.find(row => row.code === 'nexusHomePage');
  assert.equal(home.name, 'Nodics Nexus Home');
  assert.equal(home.versionId, undefined);
  assert(home.cmsComponents.length > 1);
  assert(!JSON.stringify({ components, pages }).includes('Incremental proof 2026-08-21'));
  for (const section of Object.values(manifest.sections))
    assert(Object.keys(section.files || {}).every(file => !file.includes('/wcmsUpdate/')));
  assert.deepEqual(Object.keys(require('../config/properties').cms.publication.baselines), ['nexus']);
});

test('baseline documentation metadata and source checksums remain coherent', () => {
  const contract = require('../../../../../../nodics.foundation/modules/nTooling/src/service/defaultApplicationDocumentationContractService');
  const components = Object.values(require('../data/docs-v001/records/documentation/nexus_webDocumentationComponentData'));
  const pages = Object.values(require('../data/docs-v001/records/documentation/nexus_webDocumentationPageMetadataData'));
  const searches = Object.values(require('../data/docs-v001/records/documentation/nexus_webDocumentationSearchMetadataData'));
  for (const component of components.filter(row => row.properties?.source && row.properties?.blocks)) {
    const p = component.properties;
    const body = (p.blocks[0]?.kind === 'heading' && p.blocks[0].level === 1 ? '' : '# ' + p.title + '\n\n') + contract.documentationText(p.blocks);
    assert.equal(p.source.checksum, contract.sha256(body));
    assert.equal(p.source.wordCount, contract.countWords(body));
    assert(!p.searchText.includes('wcmsUpdate'));
    const page = pages.find(row => row.articleComponent === component.code);
    assert.equal(page.sourceChecksum, p.source.checksum);
    assert.equal(searches.find(row => row.code === page.searchMetadata).searchText, p.searchText);
  }
  contract.validateDataRelease(fileURLToPath(new URL('../', import.meta.url)), 'documentation');
});

test('English and Arabic homepage variants share governed identities and declare every translated field', () => {
 const files=Object.keys(require('../data/manifest.json').sections.nexusCorporateSite.files).sort();
 assert(files.findIndex(f=>f.endsWith('010_nexusTypeCodeData.js')) < files.findIndex(f=>f.endsWith('nexusComponentLocalizationData.js')));
 assert(files.findIndex(f=>f.endsWith('nexusComponentData.js')) < files.findIndex(f=>f.endsWith('nexusComponentLocalizationData.js')));
 const types=Object.values(require('../data/sample-v001/content/records/wcms/corporate/010_nexusTypeCodeData'));
 const components=Object.values(require('../data/sample-v001/content/records/wcms/corporate/nexusComponentData'));
 const variants=Object.values(require('../data/sample-v001/content/records/wcms/corporate/nexusComponentLocalizationData'));
 const routes=Object.values(require('../data/sample-v001/content/records/wcms/corporate/nexusRouteData'));
 const localeOwner=require('../../../../../../nodics.wcms/modules/cms/src/service/localization/defaultCmsContentLocalizationService');
 for(const v of variants) { const c=components.find(c=>c.code===v.componentCode); assert(c); assert.equal(v.status,'READY'); assert.equal(localeOwner.validateVariant(v,types.find(t=>t.code===c.typeCode),c),true); }
 const home=routes.filter(r=>r.path==='/' && ['en','ar'].includes(r.locale));
 assert.equal(home.length,2); assert.equal(new Set(home.map(r=>r.page)).size,1);
 assert.equal(new Set(variants.map(v=>v.code)).size,variants.length);
 assert(variants.some(v=>v.locale==='ar' && v.componentCode==='nexusCorporateSiteHeader'));
 assert(!JSON.stringify(components).includes('https://docs.nodics.in'));
});

test('Media uses the selected tenant while references and CMS bindings retain their own identity', () => {
  const { media, cms } = require('../data/sample-v001/content/headers/media/nexusMediaReferenceHeader');
  const validator = require('../../../../../../nodics.foundation/modules/nData/nImport/import/src/service/import/defaultImportService');
  const models = require('../data/sample-v001/content/records/media/nexusMediaData');
  assert.equal(Object.keys(models).length, 31);
  assert.ok(Object.values(models).every(row => !Object.hasOwn(row, 'tenant')));
  assert.deepEqual(media.nexusMediaData.query, { code: '$code' });
  assert.deepEqual(media.nexusMediaReferenceData.query, { code: '$code', tenant: '$tenant' });
  assert.deepEqual(cms.nexusComponentMediaData.query, { componentMediaCode: '$componentMediaCode' });
  for (const tenant of ['tenant-a', 'tenant-b']) {
    const validate = header => validator.validateFinalizedFileQueryPlaceholders({ tenant }, 'nexusMedia', { header, models });
    assert.deepEqual(validate(media.nexusMediaData), []);
    const missingField = { ...media.nexusMediaData, query: media.nexusMediaReferenceData.query };
    assert.equal(validate(missingField).length, Object.keys(models).length);
  }
});

test('the corporate template admits every shipped page in Page Designer', async t => {
  const rows = name => Object.values(require('../data/sample-v001/content/records/wcms/corporate/' + name));
  const templates = rows('nexusTemplateData');
  const definitions = rows('nexusSlotData');
  const components = new Map(rows('nexusComponentData').map(row => [row.code, row]));
  const references = {
    DefaultCmsTypeCodeService: rows('010_nexusTypeCodeData'),
    DefaultCmsTypeCode2RendererService: rows('nexusRendererData'),
    DefaultCmsComponentTypeGroupService: rows('nexusComponentTypeGroupData')
  };
  const designer = Object.create(require('../../../../../../nodics.wcms/modules/cms/src/service/designer/defaultCmsDesignerCompositionService'));
  const previous = Object.getOwnPropertyDescriptor(global, 'SERVICE');
  t.after(() => {
    if (previous) Object.defineProperty(global, 'SERVICE', previous);
    else delete global.SERVICE;
  });
  global.SERVICE = { DefaultCmsTypeCode2RendererService: { get() {} } };
  designer.currentReferences = async (service, request, query) => {
    assert.equal(request.tenant, 'default');
    return references[service].filter(row => Object.entries(query).every(([key, expected]) =>
      Array.isArray(expected?.$in) ? expected.$in.includes(row[key]) : row[key] === expected));
  };
  const request = { tenant: 'default' };
  for (const page of rows('nexusPageData')) {
    const template = templates.find(row => row.code === page.template);
    assert(template, page.code);
    const slots = definitions.filter(slot => slot.template === template.code && slot.active);
    assert.deepEqual(slots.map(slot => slot.code).sort(), [...template.slots].sort());
    const sections = page.cmsComponents.filter(link => link.active).map(link => {
      const component = components.get(link.target);
      assert(component, link.target);
      return { slot: link.slot, components: [component] };
    });
    assert.equal(await designer.validateSections(request, { sections }, slots), true, page.code);
  }
  const shell = definitions.find(row => row.name === 'shell');
  const main = definitions.find(row => row.name === 'main');
  const header = components.get('nexusCorporateSiteHeader');
  await assert.rejects(designer.validateComponentForSlot(request, header, main), { code: 'ERR_CMS_00104' });
  const solution = [...components.values()].find(row => row.typeCode === 'nexusSolutionsType');
  await assert.rejects(designer.validateComponentForSlot(request, solution, shell), { code: 'ERR_CMS_00104' });
});

test('Editorial ordering stays outside the eight business articles', () => {
  const articles = Object.values(require('../data/sample-v001/content/records/editorial/nexusEditorialArticleData'));
  const projections = Object.values(require('./expectedOnlineProjections/nexusEditorialOnlineArticleData'));
  assert.equal(articles.length, 8);
  assert.ok(articles.every(article => !Object.hasOwn(article, 'sequence')));
  assert.deepEqual(projections.map(row => row.articleCode), articles.map(row => row.code));
  assert.deepEqual(articles.map(row => row.code), [
    'nexus-news-public-experience', 'nexus-news-axis-business-journey', 'nexus-news-engagement-public-api',
    'nexus-news-editorial-release-flow', 'nexus-blog-engagement-framework', 'nexus-blog-editorial-publication',
    'nexus-blog-runtime-discovery', 'nexus-blog-axis-business-operations',
  ]);
});

test('historical Engagement projections and their original input bytes stay replayable', () => {
  const section = 'nexusEngagementOperational';
  const previous = require('./fixtures/nexusEngagement001/manifest.json').sections[section];
  const current = require('./fixtures/nexusEngagementBeforeConsent/manifest.json').sections[section];
  assert.equal(previous.version, '0.0.1');
  assert.deepEqual({ ...current, version: previous.version, files: previous.files }, previous);
  assert.deepEqual(Object.keys(current.files), Object.keys(previous.files));
  const fields = require('../../../../../../nodics.engagement/modules/engagementApi/config/properties').engagementApi.projections.publicTestimonial;
  const projection = require('../../../../../../nodics.engagement/modules/engagementApi/src/service/defaultEngagementApiProjectionService');
  for (const [file, previousHash] of Object.entries(previous.files)) {
    const prior = new URL('./fixtures/nexusEngagement001/' + file, import.meta.url);
    const archived = new URL('./fixtures/nexusEngagementBeforeConsent/' + file, import.meta.url);
    const source = fs.existsSync(archived) ? archived : new URL('../data/' + file, import.meta.url);
    const receipt = memberDocumentation['nexusEngagement001/' + file];
    assert.ok(recoverFixtureSource(fs.readFileSync(prior), previousHash, receipt), file);
    assert.equal(createHash('sha256').update(fs.readFileSync(source)).digest('hex'), current.files[file]);
    const before = require(fileURLToPath(prior));
    const after = require(fileURLToPath(source));
    if (!file.endsWith('nexusTestimonialProjectionData.js')) {
      assert.deepEqual(after, before);
      continue;
    }
    assert.deepEqual(Object.keys(after), Object.keys(before));
    for (const [key, row] of Object.entries(before)) {
      const permitted = { ...row };
      delete permitted.avatarReferenceImageCode;
      delete permitted.avatarAlt;
      assert.deepEqual(after[key], permitted);
      assert.deepEqual(projection.project(after[key], fields), projection.project(row, fields));
    }
  }
});

test('current Nexus Engagement imports only the Contact definition and version, never testimonial decisions', () => {
  const previous = require('./fixtures/nexusEngagementBeforeConsent/manifest.json').sections.nexusEngagementOperational;
  const current = require('../data/manifest.json').sections.nexusEngagementOperational;
  const folder = 'sample-v001/content/';
  const header = folder + 'headers/engagement/nexusExperienceConfigurationHeader.js';
  const projection = folder + 'records/engagement/nexusTestimonialProjectionData.js';
  assert.deepEqual({ ...current, description: previous.description, files: previous.files }, previous);
  assert.deepEqual(Object.keys(current.files), Object.keys(previous.files).filter(key => key !== projection));
  assert.equal(fs.existsSync(dataRoot + projection), false);
  const definitions = require('../data/' + header);
  assert.deepEqual(Object.keys(definitions), ['engagementCore']);
  assert.deepEqual(Object.values(definitions.engagementCore).map(row => row.options.schemaName),
    ['engagementFormDefinition', 'engagementFormVersion']);
  for (const [file, digest] of Object.entries(current.files)) {
    assert.equal(createHash('sha256').update(fs.readFileSync(dataRoot + file)).digest('hex'), digest);
    if (file !== header) assert.equal(digest, previous.files[file]);
  }
});

test('the public CMS source contains only testimonial section presentation and no portrait bindings', () => {
  const records = suffix => Object.values(require('../data/sample-v001/content/records/' + suffix));
  const blocks = [...records('wcms/corporate/nexusComponentData'), ...records('wcms/corporate/nexusComponentLocalizationData')].filter(row => row.code === 'nexusHomeTestimonials' || row.componentCode === 'nexusHomeTestimonials');
  assert.equal(blocks.length, 3);
  for (const row of blocks) {
    assert.ok(row.properties.heading);
    assert.ok(row.properties.emptyMessage);
    assert.equal(row.properties.items, undefined);
  }
  assert.ok(records('media/nexusComponentMediaData').every(row => row.componentCode !== 'nexusHomeTestimonials'));
});

test('each selected Nexus business release verifies its own source members', () => {
  for (const release of Object.values(require('../data/manifest.json').sections)) {
    if (release.kind !== 'DATA_RELEASE') continue;
    assert.ok(Object.keys(release.files).length);
    for (const [name, digest] of Object.entries(release.files)) {
      const source = new URL('../data/' + name, import.meta.url);
      assert.equal(createHash('sha256').update(fs.readFileSync(source)).digest('hex'), digest, name);
    }
  }
});

test('the optional editorial image set uses the current original Media references without acquiring publication rights', () => {
  const sections = require('../data/manifest.json').sections;
  const release = sections.nexusEditorialImageSet;
  assert.equal(release.selectionPolicy, 'EXPLICIT');
  assert.equal(release.destinationRole, 'WCMS_STAGED');
  assert.equal(release.publicationPolicy, 'NONE');
  const catalog = Object.values(require('../data/sample-v001/content/assets/nexus-cms-media/assetManifest'));
  const articles = Object.values(require('../data/sample-v001/content/records/editorial/nexusEditorialArticleData'));
  const { set, entries } = require('../data/sample-v001/content/records/media/mediaImageSet.json');
  assert.equal(release.installer, 'MEDIA_PUBLIC_IMAGE_SET');
  assert.equal(entries.length, 2);
  const media = sections.nexusCorporateMediaReferences;
  const checksum = createHash('sha256').update(Object.keys(media.files).sort().map(file => file + ':' + media.files[file]).join('|')).digest('hex');
  assert.deepEqual(release.prerequisites, [{moduleName:'nexus.web', sectionCode:'nexusCorporateMediaReferences', version:media.version, checksum}]);
  for (const entry of entries) {
    const asset = catalog.find(asset => asset.mediaCode === entry.mediaCode);
    assert.ok(articles.some(article => article.featuredMediaCode === entry.mediaCode));
    assert.equal(entry.checksum, media.files['sample-v001/content/assets/nexus-cms-media/files/' + asset.fileName]);
    assert.equal(entry.formatCode, asset.formatCode);
    assert.equal(set.businessPurpose, asset.businessPurpose);
  }
});

test('Editorial imports an optional Series and Arabic News and Blog drafts for review', () => {
  const section = require('../data/manifest.json').sections.nexusEditorialSource;
  const folder = 'sample-v001/content/';
  const header = folder + 'headers/editorial/nexusEditorialSupplementDataHeader.js';
  const { editorial } = require('../data/' + header);
  const validation = require('../../../../../../nodics.wcms/modules/editorial/src/service/defaultEditorialValidationService');
  assert.equal(section.selectionPolicy, 'EXPLICIT');
  assert.equal(section.destinationRole, 'WCMS_STAGED');
  assert.ok(section.files[header]);
  function rows(name, schema) {
    const { options, query } = editorial[name];
    assert.equal(options.schemaName, schema);
    assert.equal(options.enabled, true);
    assert.equal(options.operation, 'saveAll');
    assert.deepEqual(options.userGroups, ['adminGroup']);
    assert.deepEqual(query, { code: '$code' });
    const file = folder + 'records/editorial/' + options.dataFilePrefix + '.js';
    assert.ok(section.files[file]);
    return Object.values(require('../data/' + file));
  }
  const series = rows('nexusEditorialSeriesData', 'editorialSeries');
  assert.deepEqual(series.map(row => [row.code, row.active]), [['nexusArchitectureNotes', true]]);
  for (const [name, type] of [['nexusArabicNewsData', 'NEWS'], ['nexusArabicBlogData', 'BLOG']]) {
    const [draft] = rows(name, 'editorialArticleLocalization');
    const articles = Object.values(require('../data/sample-v001/content/records/editorial/nexusEditorialArticleData'));
    const article = articles.find(row => row.code === draft.articleCode);
    assert.equal(article.contentTypeCode, type);
    assert.equal(article.revision, draft.revision);
    assert.equal(article.status, 'DRAFT');
    assert.equal(draft.localeCode, 'ar');
    assert.equal(draft.status, 'DRAFT');
    assert.ok(validation.localizationComplete(draft));
    assert.ok(draft.body.blocks.every(block => /[ء-ي]/u.test(block.text)));
    const translations = Object.values(require('../data/sample-v001/content/records/editorial/nexusEditorialArticleLocalizationData'));
    const english = translations.find(row => row.articleCode === draft.articleCode && row.localeCode === 'en');
    assert.equal(translations.some(row => row.slug === draft.slug || row.code === draft.code), false);
    const result = validation.validate(article, [english, draft], { requiredLocaleCodes: ['en'] });
    assert.equal(result.valid, true);
    assert.equal(result.warnings[0].code, 'DRAFT_LOCALIZATION_EXCLUDED');
    assert.equal(validation.validate(article, [english, draft], { requiredLocaleCodes: ['ar'] }).valid, false);
  }
});

test('the selected Contact release exposes the exact current definition through the Process projection', async t => {
  const base = '../../../../../../nodics.engagement/modules/';
  const query = require(base + 'contactSubmission/src/service/defaultContactFormQueryService');
  const projector = require(base + 'engagementApi/src/service/defaultEngagementApiProjectionService');
  const fields = require(base + 'engagementApi/config/properties').engagementApi.projections.publicForm;
  const section = require('../data/manifest.json').sections.nexusEngagementOperational;
  const member = name => {
    const file = 'sample-v001/content/records/engagement/' + name + '.js';
    assert.ok(section.files[file]);
    return require('../data/' + file).record0;
  };
  const definition = member('nexusContactFormDefinitionData');
  const version = member('nexusContactFormVersionData');
  const original = global.SERVICE;
  t.after(() => { if (original === undefined) delete global.SERVICE; else global.SERVICE = original; });
  const service = row => ({ get: async ({ query }) => {
    for (const [key, value] of Object.entries(query)) assert.equal(row[key], value);
    return { code: 'SUC_FIND_00000', result: [row], total: 1 };
  } });
  global.SERVICE = {
    DefaultContactRequestRepositoryService: { internalAccess: () => ({}) },
    DefaultEngagementFormDefinitionService: service(definition),
    DefaultEngagementFormVersionService: service(version),
  };
  const input = { tenant: definition.tenant, definitionCode: definition.code, channel: 'WEB',
    site: 'nexusCorporateSite', locale: 'en' };
  const current = projector.project(await query.getActiveForm(input), fields);
  assert.equal(current.definitionCode, definition.code);
  assert.equal(current.version, definition.currentVersion);
  assert.deepEqual(current.structure.fields.map(field => field.name),
    ['subject', 'contactEmail', 'contactPhone', 'type', 'message']);
  assert.equal(current.tenant, undefined);
  for (const mismatch of [{ channel: 'SMS' }, { site: 'different' }, { locale: 'ar' }])
    assert.equal(await query.getActiveForm({ ...input, ...mismatch }), undefined);
});

test('the guest form inherits the localized private intake notice', () => {
  const records = Object.values(require('../data/sample-v001/content/records/wcms/corporate/nexusComponentData.js'));
  assert.ok(JSON.stringify(records).includes('testimonialLinkLabel'));
  assert.ok(!JSON.stringify(records).includes('testimonialStatus'));
});

test('pending image uses are complete, inactive and cannot replace an existing decision', () => {
  const { sections } = require('../data/manifest.json');
  const intake = sections.nexusMediaIntake;
  const source = sections.nexusCorporateMediaReferences;
  const checksum = createHash('sha256').update(Object.keys(source.files).sort().map(k => k + ':' + source.files[k]).join('|')).digest('hex');
  assert.deepEqual(intake.prerequisites, [{moduleName:'nexus.web',sectionCode:'nexusCorporateMediaReferences',version:source.version,checksum}]);
  assert.equal(intake.selectionPolicy, 'EXPLICIT');
  assert.equal(intake.destinationRole, 'WCMS_STAGED');
  assert.equal(intake.publicationPolicy, 'NONE');
  assert.equal(intake.version, '0.0.0');
  const {options,query} = require('../data/sample-v001/media-intake/headers/nexusPendingMediaUseHeader').media.nexusPendingMediaUseData;
  assert.deepEqual(options,{enabled:true, schemaName:'mediaReference', operation:'saveAll', insertOnly:true,
    dataFilePrefix:'nexusPendingMediaUseData'});
  assert.deepEqual(query,{code:'$code'});
  const rows = Object.values(require('../data/sample-v001/media-intake/records/nexusPendingMediaUseData'));
  assert.equal(rows.length, 72);
  assert.equal(new Set(rows.map(x => x.code)).size, rows.length);
  const expected = [];

  const prior = Object.values(require('../data/sample-v001/content/records/media/nexusMediaReferenceData'));
  const articles = Object.values(require('../data/sample-v001/content/records/editorial/nexusEditorialArticleData'));
  const placements = Object.values(require('../data/sample-v001/content/records/media/nexusComponentMediaData'));
  const used = reference => reference.ownerSchema === 'editorialArticle'
    ? articles.some(article => article.code === reference.ownerCode && article.featuredMediaCode === reference.mediaCode)
    : placements.some(binding => binding.componentCode === reference.ownerCode && binding.mediaCode === reference.mediaCode);
  assert.ok(prior.every(used));
  assert.equal(prior.length, 20);
  for (const reference of prior) {
    const editorial = reference.ownerSchema === 'editorialArticle';
    assert.equal(reference.ownerModule, editorial ? 'editorial' : 'cms');
    assert.equal(reference.relationType, editorial ? 'EDITORIAL_FEATURED_MEDIA' : 'COMPONENT_MEDIA');
    assert.equal(reference.status, 'INACTIVE');
    assert.equal(reference.evidence.productionUseAllowed, false);
  }
  const pairs = [...prior, ...rows].map(row => [row.ownerSchema, row.ownerCode, row.mediaCode]);
  assert.deepEqual(pairs.sort(), [
    ...articles.map(row => ['editorialArticle', row.code, row.featuredMediaCode]),
    ...placements.map(row => ['cmsComponent', row.componentCode, row.mediaCode]),
  ].sort());
  for (const binding of Object.values(require('../data/sample-v001/content/records/media/nexusComponentMediaData'))) {
    if (prior.some(r => r.ownerSchema === 'cmsComponent' && r.ownerCode === binding.componentCode && r.mediaCode === binding.mediaCode)) continue;
    expected.push(['cms','cmsComponent',binding.componentCode,binding.mediaCode,binding.authoringScope.enterpriseCode,binding.position]);
  }
  assert.ok(rows.every(x => prior.every(old => old.code !== x.code)));

  assert.deepEqual(rows.map(r => [r.ownerModule,r.ownerSchema,r.ownerCode,r.mediaCode,r.enterpriseCode,r.position]),expected);
  for (const row of rows) {
    assert.equal(row.status,'INACTIVE');
    assert.equal(row.evidence.productionUseAllowed,false);
    assert.equal(row.evidence.approvalStatus,'PENDING_ASSET_INTAKE');
    assert.equal(row.evidence.rightsStatus,'REPLACEMENT_REQUIRED');
    assert.equal(row.evidence.reviewer,undefined);
    assert.equal(row.tenant,undefined);
  }
});

test('English News and Blog reuse article identity and preserve every original import value', () => {
  const translations = require('../data/sample-v001/content/records/editorial/nexusEditorialArticleLocalizationData');
  const articles = Object.values(require('../data/sample-v001/content/records/editorial/nexusEditorialArticleData'));
  assert.equal(createHash('sha256').update(JSON.stringify(translations)).digest('hex'),
    'df1bc3e7c900090bf627c88faccea07586b3cb0b8acc5432e399cb7216e0622c');
  for (const translation of Object.values(translations)) {
    const source = articles.find(article => article.code === translation.articleCode);
    assert.equal(source.slug, translation.slug);
    assert.equal(source.description, translation.summary);
    assert.notEqual(source.accessGroups, translation.accessGroups);
    assert.notEqual(source.created, translation.created);
  }
});
