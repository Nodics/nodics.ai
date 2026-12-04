/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nexus.web/test/nexusReleaseClassification.test
 * @description Covers the scenarios “Nexus reference releases retain immutable destination classification” and “copyright-only byte changes advance the installed corporate release and its CMS selection together”.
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
const documentedSuccessors = require('./fixtures/nexusDocumentedSuccessors.json');
const dataRoot = fileURLToPath(new URL('../data/', import.meta.url));
const fixtureRoot = fileURLToPath(new URL('./fixtures/', import.meta.url));

/** Reads the exact predecessor bytes from this owner’s archival fixture before comparing its original manifest. */
function historicalBytes(source) {
  const file = source instanceof URL ? fileURLToPath(source) : source;
  const bytes = fs.readFileSync(file);
  const entry = file.startsWith(dataRoot) ? documentedSuccessors.members[file.slice(dataRoot.length)] : memberDocumentation[file.slice(fixtureRoot.length)];
  if (!entry) return bytes;
  const original = recoverFixtureSource(bytes, entry.originalSha256, entry);
  assert.ok(original, 'Nexus archival source no longer matches its original evidence');
  return original;
}

const portfolio006 = require('./fixtures/nexusPortfolio006/manifest.json').sections;

const portfolio007 = require('./fixtures/nexusPortfolio007/manifest.json').sections;

function portfolio007Member(file) {
  const frozen = new URL('./fixtures/nexusPortfolio007/' + file, import.meta.url);
  return fs.existsSync(frozen) ? frozen : new URL('../data/' + file, import.meta.url);
}

// Unchanged members share the exact bytes of the next retained release.
function portfolio006Member(file) {
  const frozen = new URL('./fixtures/nexusPortfolio006/' + file, import.meta.url);
  return fs.existsSync(frozen) ? frozen : portfolio007Member(file);
}


test('Nexus reference releases retain immutable destination classification', () => {
  const manifest = JSON.parse(fs.readFileSync(new URL('../data/manifest.json', import.meta.url), 'utf8'));
  assert.equal(manifest.contractVersion, 2);
  assert(manifest.sections.nexusCorporateSite);
  const releases = Object.values(manifest.sections).filter(section => section.kind === 'DATA_RELEASE');
  assert(releases.length);
  for (const release of releases) assert(release.version && release.lifecycle && release.destinationRole);
});

test('copyright-only byte changes advance the installed corporate release and its CMS selection together', () => {
  const release = require('../data/manifest.json').sections.nexusCorporateSite;
  const checksum = createHash('sha256').update(Object.entries(release.files).sort()
    .map(([file, hash]) => file + ':' + hash).join('|')).digest('hex');
  const installed = { version: '0.0.4', checksum: '234ff770871da8eba09592471ad4307c65735a7a17c33e876b91e582ab7091d6' };
  const owner = require('../../../../../../nodics.foundation/modules/nData/nImport/import/src/service/release/defaultDataReleaseService');
  assert(checksum === installed.checksum || owner.compareVersions(release.version, installed.version) > 0);
  assert.equal(require('../config/properties').cms.publication.baselines.nexus.releaseVersion, release.version);
});

test('one corporate baseline retains final copy and graph without shipping repair or proof releases', () => {
  const manifest = require('../data/manifest.json');
  assert.deepEqual(Object.keys(manifest.sections).filter(code => manifest.sections[code].kind === 'DATA_RELEASE').sort(),
    ['nexusCorporateSite', 'nexusEditorialSource', 'nexusEngagementOperational', 'nexusCorporateMediaReferences', 'nexusEditorialImageSet'].sort());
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

test('Editorial and Media import the exact reviewed rows independently of the Corporate Site release', () => {
  const root = fileURLToPath(new URL('../', import.meta.url));
  const previous = 'test/fixtures/nexusDerivedDataRelease002/';
  const history = require('../' + previous + 'manifest.json');
  const documented = require('./fixtures/nexusRecordDocumentation/manifest.json');
  const targets = {
    nexusEditorialSource: 'sample-v001/content/records/editorial/nexusEditorialArticleLocalizationData.js',
    nexusCorporateMediaReferences: 'sample-v001/content/records/media/nexusComponentMediaData.js'
  };
  for (const [file, expected] of Object.entries(history.inputs)) {
    assert.equal(createHash('sha256').update(historicalBytes(root + previous + file)).digest('hex'), expected, file);
  }
  for (const [code, file] of Object.entries(targets)) {
    const before = history.sections[code];
    const after = code === 'nexusCorporateMediaReferences'
      ? require('./fixtures/nexusMediaRelease003/manifest.json').sections[code] : documented.sections[code];
    assert.equal(before.version, '0.0.2');
    assert.equal(after.version, '0.0.3');
    assert.deepEqual(Object.keys(before.files), Object.keys(after.files));
    assert.deepEqual({ ...after, files: before.files, version: before.version }, before);
    for (const [member, expected] of Object.entries(before.files)) {
      const retainedMedia = 'test/fixtures/nexusMediaRelease003/';
      let origin = Object.hasOwn(history.inputs, member) ? previous : 'data/';
      const retainedEditorial = 'test/fixtures/nexusEditorial004/';
      if (origin === 'data/' && fs.existsSync(root + retainedMedia + member)) origin = retainedMedia;
      if (origin === 'data/' && fs.existsSync(root + retainedEditorial + member)) origin = retainedEditorial;
      const retainedReference = 'test/fixtures/nexusMedia005/';
      if (origin === 'data/' && fs.existsSync(root + retainedReference + member)) origin = retainedReference;
      const source = origin === 'data/' ? portfolio006Member(member) : root + origin + member;
      assert.equal(createHash('sha256').update(historicalBytes(source)).digest('hex'), expected, member);
    }
    const bytes = fs.readFileSync(root + 'test/fixtures/nexusRecordDocumentation/' + file.split('/').pop().replace(/\.js$/, '.source'));
    assert.equal(createHash('sha256').update(bytes).digest('hex'), after.files[file]);
    const isolated = { exports: {} };
    // Any source dependency, including a future dependency outside this lane, requires explicit requalification.
    require('node:vm').runInNewContext(bytes.toString(), {
      module: isolated, require() { assert.fail('Unexpected record input'); }
    }, { timeout: 1000 });
    assert.deepEqual(structuredClone(isolated.exports), require(root + previous + file));
  }
});

test('Nexus media records resolve in the selected tenant while original MediaReference identity and installed release evidence remain exact', () => {
  const prefix = 'sample-v001/content/';
  const header = prefix + 'headers/media/nexusMediaReferenceHeader.js';
  const history = require('./fixtures/nexusMediaRelease003/manifest.json').sections.nexusCorporateMediaReferences;
  const active = require('./fixtures/nexusRecordDocumentation/manifest.json').sections.nexusCorporateMediaReferences;
  const original = require('./fixtures/nexusMediaRelease003/' + header);
  const current = require('../data/' + header);
  const validator = require('../../../../../../nodics.foundation/modules/nData/nImport/import/src/service/import/defaultImportService');
  const assets = require('../data/' + prefix + 'records/media/nexusMediaData');
  assert.equal(Object.keys(assets).length, 31);
  assert.equal(Object.keys(history.files).length, 42);
  assert.equal(active.version, '0.0.4');
  assert.deepEqual({ ...active, version: history.version, files: history.files }, history);
  assert.deepEqual(Object.keys(history.files), Object.keys(active.files));
  for (const [file, digest] of Object.entries(history.files)) {
    const referenceArchive = './fixtures/nexusMedia005/';
    let directory = file === header ? './fixtures/nexusMediaRelease003/' : '../data/';
    if (fs.existsSync(new URL(referenceArchive + file, import.meta.url))) directory = referenceArchive;
    const historicalFile = file.endsWith('/nexusComponentMediaData.js')
      ? './fixtures/nexusRecordDocumentation/nexusComponentMediaData.source' : directory + file;
    assert.equal(createHash('sha256').update(historicalBytes((historicalFile.startsWith('../data/') ? portfolio006Member(file) : new URL(historicalFile, import.meta.url)))).digest('hex'), digest);
    if (file !== header) assert.equal(active.files[file], digest);
  }
  assert.notEqual(active.files[header], history.files[header]);
  assert.deepEqual(current.media.nexusMediaReferenceData, original.media.nexusMediaReferenceData);
  assert.deepEqual(current.cms, original.cms);
  for (const tenant of ['tenant-a', 'tenant-b']) {
    const request = { tenant };
    const validate = h => validator.validateFinalizedFileQueryPlaceholders(request, 'nexusMedia', { header: h, models: assets });
    assert.equal(validate(original.media.nexusMediaData).length, Object.keys(assets).length);
    assert.deepEqual(validate(current.media.nexusMediaData), []);
    assert(Object.values(assets).every(row => !Object.hasOwn(row, 'tenant')));
  }
});

test('documentation successors retain every business row and predecessor checksum', () => {
  const history = require('./fixtures/nexusRecordDocumentation/manifest.json');
  for (const [code, original] of Object.entries(history.sections)) {
    const editorial = code === 'nexusEditorialSource';
    const archive = editorial ? './fixtures/nexusEditorial004/' : './fixtures/nexusMedia005/';
    const successor = require(archive + 'manifest.json').sections[code];
    assert.deepEqual({ ...successor, version: original.version, files: original.files }, original);
    assert.deepEqual(Object.keys(successor.files), Object.keys(original.files));
    assert.equal(successor.version, code === 'nexusEditorialSource' ? '0.0.4' : '0.0.5');
    const changed = Object.keys(original.files).filter(file => original.files[file] !== successor.files[file]);
    assert.equal(changed.length, 1);
    for (const [file, hash] of Object.entries(original.files)) {
      const retained = new URL(archive + file, import.meta.url);
      const source = historicalBytes(fs.existsSync(retained) ? retained : portfolio006Member(file));
      assert.equal(createHash('sha256').update(source).digest('hex'), successor.files[file], file);
      if (file === changed[0]) {
        const fixture = './fixtures/nexusRecordDocumentation/' + file.split('/').pop().replace(/\.js$/, '.source');
        const old = fs.readFileSync(new URL(fixture, import.meta.url));
        assert.equal(createHash('sha256').update(old).digest('hex'), hash);
        const evaluate = bytes => {
          const scope = { exports: {} };
          require('node:vm').runInNewContext(bytes.toString(), { module: scope }, { timeout: 1000 });
          return structuredClone(scope.exports);
        };
        assert.deepEqual(evaluate(old), evaluate(source));
      }
    }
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

test('Page Designer template repair preserves the previous corporate release for replay', () => {
  const history = require('./fixtures/nexusCorporateSite005/manifest.json').sections.nexusCorporateSite;
  const release = portfolio006.nexusCorporateSite;
  assert.deepEqual({ ...release, version: history.version, files: history.files }, history);
  assert.equal(history.version, '0.0.5');
  assert.equal(release.version, '0.0.6');
  assert.deepEqual(Object.keys(history.files), Object.keys(release.files));
  const changed = Object.keys(history.files).filter(file => history.files[file] !== release.files[file]);
  assert.deepEqual(changed.map(file => file.split('/').pop()).sort(),
    [
      'nexusCatalogData.js',
      'nexusComponentTypeGroupData.js',
      'nexusCorporateContentHeader.js',
      'nexusNavigationData.js',
      'nexusPageData.js',
      'nexusRouteData.js',
      'nexusSiteData.js',
      'nexusSlotData.js',
      'nexusTemplateData.js',
    ]);
  for (const file of Object.keys(history.files)) {
    const source = portfolio006Member(file);
    const predecessor = changed.includes(file)
      ? new URL('./fixtures/nexusCorporateSite005/' + file, import.meta.url) : source;
    assert.equal(createHash('sha256').update(historicalBytes(predecessor)).digest('hex'), history.files[file], file);
    assert.equal(createHash('sha256').update(historicalBytes(source)).digest('hex'), release.files[file], file);
  }
});

test('Editorial keeps fixture ordering outside its eight business articles', () => {
  const data = 'sample-v001/content/records/editorial/nexusEditorialArticleData.js';
  const current = require('../data/' + data);
  const prior = require('./fixtures/nexusEditorial004/' + data);
  const expected = Object.values(prior).sort((a, b) => a.sequence - b.sequence);
  const projections = require('./expectedOnlineProjections/nexusEditorialOnlineArticleData');
  assert.deepEqual(Object.values(projections).map(row => row.articleCode), expected.map(row => row.code));
  assert.deepEqual(Object.keys(current), Object.keys(prior));
  for (const [key, old] of Object.entries(prior)) {
    const { sequence, ...article } = old;
    assert(Number.isInteger(sequence));
    assert.deepEqual(current[key], article);
  }
  const previous = require('./fixtures/nexusEditorial004/manifest.json').sections.nexusEditorialSource;
  const active = documentedSuccessors.sections.nexusEditorialSource;
  assert.equal(previous.version, '0.0.4');
  assert.equal(active.version, '0.0.5');
  assert.deepEqual({ ...active, files: previous.files, version: previous.version }, previous);
  assert.deepEqual(Object.keys(active.files), Object.keys(previous.files));
  for (const [file, hash] of Object.entries(previous.files)) {
    const fixed = new URL('../data/' + file, import.meta.url);
    const original = hash === active.files[file] ? fixed : new URL('./fixtures/nexusEditorial004/' + file, import.meta.url);
    assert.equal(createHash('sha256').update(historicalBytes(fixed)).digest('hex'), active.files[file], file);
    assert.equal(createHash('sha256').update(historicalBytes(original)).digest('hex'), hash, file);
  }
});

test('Engagement retains its exact public projections and prior release bytes', () => {
  const section = 'nexusEngagementOperational';
  const previous = require('./fixtures/nexusEngagement001/manifest.json').sections[section];
  const current = require('../data/manifest.json').sections[section];
  assert.equal(previous.version, '0.0.1');
  assert.deepEqual({ ...current, version: previous.version, files: previous.files }, previous);
  assert.deepEqual(Object.keys(current.files), Object.keys(previous.files));
  const fields = require('../../../../../../nodics.engagement/modules/engagementApi/config/properties').engagementApi.projections.publicTestimonial;
  const projection = require('../../../../../../nodics.engagement/modules/engagementApi/src/service/defaultEngagementApiProjectionService');
  for (const [file, previousHash] of Object.entries(previous.files)) {
    const prior = new URL('./fixtures/nexusEngagement001/' + file, import.meta.url);
    const source = new URL('../data/' + file, import.meta.url);
    assert.equal(createHash('sha256').update(historicalBytes(prior)).digest('hex'), previousHash);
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

test('Media reference corrections preserve identities and only bind evidenced business uses', () => {
  const section = 'nexusCorporateMediaReferences';
  const previous = require('./fixtures/nexusMedia005/manifest.json').sections[section];
  const current = portfolio006[section];
  assert.deepEqual({ ...current, files: previous.files, version: previous.version }, previous);
  const changed = Object.keys(previous.files).filter(file => previous.files[file] !== current.files[file]);
  assert.deepEqual(changed, ['sample-v001/content/records/media/nexusMediaReferenceData.js']);
  for (const [file, hash] of Object.entries(previous.files)) {
    const source = changed.includes(file) ? new URL('./fixtures/nexusMedia005/' + file, import.meta.url) : portfolio006Member(file);
    assert.equal(createHash('sha256').update(historicalBytes(source)).digest('hex'), hash);
  }
  const before = require('./fixtures/nexusMedia005/' + changed[0]);
  const after = require(fileURLToPath(portfolio006Member(changed[0])));
  const members = suffix => Object.values(require(fileURLToPath(portfolio006Member('sample-v001/content/records/' + suffix + '.js'))));
  const articles = members('editorial/nexusEditorialArticleData');
  const bindings = members('media/nexusComponentMediaData');
  assert.deepEqual(Object.keys(after), Object.keys(before));
  let repaired = 0;
  for (const [key, old] of Object.entries(before)) {
    const current = after[key];
    const expected = { ...old };
    if (old.ownerSchema === 'editorialArticle') {
      const matching = articles.filter(row => row.featuredMediaCode === old.mediaCode);
      assert.equal(matching.length, 1);
      expected.ownerCode = matching[0].code;
    } else {
      const components = [...new Set(bindings.filter(row => row.mediaCode === old.mediaCode).map(row => row.componentCode))];
      if (components.length === 1 && components[0] !== old.ownerCode) {
        Object.assign(expected, { ownerCode: components[0], ownerModule: 'cms', ownerSchema: 'cmsComponent', relationType: 'COMPONENT_MEDIA' });
      }
    }
    assert.deepEqual(current, expected);
    if (current.ownerCode !== old.ownerCode) repaired++;
    assert.equal(current.status, 'INACTIVE');
    assert.equal(current.evidence.productionUseAllowed, false);
  }
  assert.equal(repaired, 16);
});

test('the corporate and Media releases retain the exact versions before testimonial source cleanup', () => {
  const current = documentedSuccessors.sections;
  for (const [version, sections, reader] of [['0.0.6', portfolio006, portfolio006Member], ['0.0.7', portfolio007, portfolio007Member], ['0.0.8', current, file => new URL('../data/' + file, import.meta.url)]]) {
    for (const code of Object.keys(portfolio006)) {
      const section = sections[code], previous = portfolio006[code];
      assert.equal(section.version, version);
      assert.deepEqual({ ...section, version: previous.version, files: previous.files }, previous);
      for (const [file, digest] of Object.entries(section.files)) {
        assert.equal(createHash('sha256').update(historicalBytes(reader(file))).digest('hex'), digest, file);
      }
    }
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

test('documented releases preserve their predecessor inputs and verify every current source hash', () => {
  const current = require('../data/manifest.json').sections;
  for (const [code, predecessor] of Object.entries(documentedSuccessors.sections)) {
    const release = current[code];
    assert.deepEqual({ ...release, version: predecessor.version, files: predecessor.files }, predecessor);
    assert.deepEqual(Object.keys(release.files), Object.keys(predecessor.files));
    for (const [name, digest] of Object.entries(release.files)) {
      const source = new URL('../data/' + name, import.meta.url);
      assert.equal(createHash('sha256').update(fs.readFileSync(source)).digest('hex'), digest, name);
      assert.equal(createHash('sha256').update(historicalBytes(source)).digest('hex'), predecessor.files[name], name);
    }
  }
});

test('all documented Nexus fixture members reproduce their independently recorded original bytes', () => {
  for (const [name, receipt] of Object.entries(memberDocumentation)) {
    assert.equal(createHash('sha256').update(historicalBytes(fixtureRoot + name)).digest('hex'), receipt.originalSha256);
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
