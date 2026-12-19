/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { randomBytes } = require('node:crypto');
const bcrypt = require('bcryptjs');
const projection = require('../../../../../nodics.foundation/modules/nConfig/src/service/defaultDeploymentConfigurationProjectionService');
const actors = require('../service/identity/defaultProfileSampleActorService');

/**
 * @module profile/utils/prepareSampleActors
 * @description Prepares private launch verifiers from exact, destination-compatible Sample releases before the operator selects them in Axis.
 * @owner profile
 * @layer module
 * @override Preserve private local file ownership, per-actor secrets and create-only output. Business data remains under its source manifest.
 */
module.exports = {
  /** Reads precisely the checksum-pinned actor declarations whose manifest and header select this receiver. */
  selections: function (requested) {
    const releases = SERVICE.DefaultDataReleaseService;
    if (!requested.length || requested.length > 32 || new Set(requested).size !== requested.length)
      throw new Error('Select each release once');
    const available = releases.discoverReleases('sample');
    const selected = [], logins = new Set(), codes = new Set();
    for (const code of requested) {
      const matches = available.filter(r => r.releaseCode === code);
      const [release] = matches;
      if (matches.length !== 1 || release.invalidManifest || release.dataType !== 'sample' || release.selectionPolicy !== 'EXPLICIT' ||
          release.lifecycle !== 'REFERENCE' || release.destinationRole !== CONFIG.get('runtimeRole')?.code ||
          !releases.isDestinationCompatible(release)) throw new Error('Unqualified actor Sample');
      const before = selected.length;
      for (const target of releases.releaseDestinationTargets(release, true)) {
        if (target.moduleName !== 'profile' || target.operation !== 'ensurePrivateSampleActors' ||
            !['employee', 'customer'].includes(target.schemaName)) continue;
        if (!releases.ownerSampleOperation(release, target)) throw new Error('Unregistered Profile Sample operation');
        for (const actor of releases.declaredReleaseRows(release, target.dataFilePrefix)) {
          if (codes.has(actor.code) || logins.has(actor.loginId)) throw new Error('Ambiguous Sample actor');
          codes.add(actor.code); logins.add(actor.loginId);
          selected.push({ schema: target.schemaName, actor });
        }
      }
      const after = releases.discoverManifestRelease({ moduleName: release.moduleName, sectionCode: release.sectionCode }, 'sample');
      if (before === selected.length || after.invalidManifest || after.checksum !== release.checksum || after.version !== release.version)
        throw new Error('No stable actor section');
    }
    return selected;
  },

  /** Creates a new owner-private bundle outside source. Every verifier is salted separately at the Profile runtime cost. */
  prepare: async function ({ selected, receiver, tenant, output, roots, supplied, cost }) {
    const dir = path.resolve(output), parent = path.dirname(dir);
    if (!path.isAbsolute(output) || fs.realpathSync(parent) !== parent || fs.existsSync(dir) ||
        roots.some(root => dir === root || dir.startsWith(root + path.sep))) throw new Error('Private destination required');
    const stat = fs.statSync(parent);
    if (!stat.isDirectory() || (stat.mode & 0o077) || stat.uid !== process.getuid()) throw new Error('Use a private owned directory');
    for (let cursor = parent; ; cursor = path.dirname(cursor)) {
      if (fs.existsSync(path.join(cursor, '.git'))) throw new Error('Keep first-use inputs outside source control');
      if (cursor === path.dirname(cursor)) break;
    }
    if (!Number.isSafeInteger(cost) || cost < 4 || cost > 31 || !selected.length) throw new Error('Invalid first-use options');
    if (supplied !== undefined && (!supplied || Object.getPrototypeOf(supplied) !== Object.prototype ||
        Object.keys(supplied).length !== selected.length)) throw new Error('Expected exactly the selected Sample actors');
    const lines = [], passwords = new Map(), used = new Set();
    for (const { schema, actor } of selected) {
      const value = supplied === undefined ? randomBytes(32).toString('base64url') :
        Object.hasOwn(supplied, actor.loginId) ? supplied[actor.loginId] : undefined;
      if (typeof value !== 'string' || value.length < 16 || Buffer.byteLength(value) > 72 || used.has(value))
        throw new Error('Expected distinct private first-use credentials');
      used.add(value);
      const key = actors.credentialSlot(receiver, tenant, schema, actor);
      passwords.set(actor.loginId, value);
      lines.push(key + "='" + await bcrypt.hash(value, cost) + "'");
    }
    fs.mkdirSync(dir, { mode: 0o700 });
    const created = [];
    const writePrivate = (file, content) => {
      const descriptor = fs.openSync(file, 'wx', 0o600);
      created.push(file);
      try { fs.writeFileSync(descriptor, content); }
      finally { fs.closeSync(descriptor); }
    };
    try {
      if (supplied === undefined) {
        const handoff = path.join(dir, 'handoff.json');
        writePrivate(handoff, JSON.stringify(Object.fromEntries(passwords)) + '\n');
      }
      const launch = path.join(dir, 'launch.env');
      writePrivate(launch, lines.join('\n') + '\n');
      return { actors: lines.length };
    } catch {
      for (const file of created) fs.unlinkSync(file);
      try { fs.rmdirSync(dir); } catch {}
      throw new Error('Private output could not be completed');
    }
  },

  /** Reuses the canonical loader and writes no private values to the console. */
  run: async function (args) {
    const [environment, server, tenant, output, mode, ...requested] = args;
    if (!['--generate', '--stdin'].includes(mode) || !/^[A-Za-z0-9][A-Za-z0-9_.:-]{0,127}$/.test(tenant || '') ||
        (mode === '--stdin' && process.stdin.isTTY)) throw new Error('Invalid private credential preparation request');
    const projectRoot = fs.realpathSync(process.cwd());
    await projection.resolve({ projectRoot, environment, server });
    const receiver = { project: NODICS.getEnvironmentName(), environment: NODICS.getSelectedEnvironmentName(), server: NODICS.getServerName() };
    // Read private input only after source and destination qualification.
    const selected = this.selections(requested);
    let supplied;
    if (mode === '--stdin') {
      const data = [];
      let length = 0;
      for await (const chunk of process.stdin) {
        length += chunk.length;
        if (length > 262144) throw new Error('Private input exceeds permitted size');
        data.push(chunk);
      }
      supplied = JSON.parse(Buffer.concat(data).toString('utf8'));
    }
    return this.prepare({ selected, receiver, tenant, output, supplied, cost: CONFIG.get('encryptSaltLength'),
      roots: [projectRoot, fs.realpathSync(path.resolve(__dirname, '../../../../..'))] });
  },
};

if (require.main === module) module.exports.run(process.argv.slice(2)).then(({ actors: count }) => {
  process.stdout.write('Prepared private first-use credentials for ' + count + ' actors.\n');
}).catch(() => { process.stderr.write('Private Sample credential preparation was refused.\n'); process.exitCode = 1; });
