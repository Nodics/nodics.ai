#!/usr/bin/env node
/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nTooling/service/project/defaultProjectContainerResilienceService
 * @description Backs up, verifies, and restores environment-owned container state from framework tooling.
 * @layer tooling
 * @owner nTooling
 * @override Use the selected environment and its backup and recovery inputs when invoking the command.
 */

import { spawnSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { readContainerEnvironmentConfiguration, resolveTemplate } from './defaultProjectContainerConfigurationService.mjs';

const projectRoot = process.cwd();
const workspaceRoot = path.resolve(projectRoot, '..');

function readProfile(profileCode) {
  const profile = readContainerEnvironmentConfiguration(projectRoot, profileCode);
  const resilience = profile.resilience || {};
  return {
    code: profile.code,
    environment: profile.environment,
    composePath: profile.composePath,
    generatedRoot: profile.generatedRoot,
    environmentPath: profile.environmentPath,
    backupRoot: path.resolve(projectRoot, resolveTemplate(projectRoot, resilience.backupDirectory || `${path.relative(projectRoot, profile.generatedRoot)}/backups`)),
    confirmationToken: resilience.restoreConfirmationToken || '--confirm-replace-container-environment-data',
    containers: resilience.containers || {},
    volumes: resilience.volumes || {}
  };
}

const docker = fs.existsSync('/Applications/Docker.app/Contents/Resources/bin/docker')
  ? '/Applications/Docker.app/Contents/Resources/bin/docker' : 'docker';
const compose = fs.existsSync('/Applications/Docker.app/Contents/Resources/cli-plugins/docker-compose')
  ? '/Applications/Docker.app/Contents/Resources/cli-plugins/docker-compose' : docker;

function dockerEnvironment(profile) {
  return { ...process.env, DOCKER_CONFIG: path.join(profile.generatedRoot, 'docker-cli'),
    DOCKER_HOST: process.env.DOCKER_HOST || `unix://${path.join(process.env.HOME || '', '.docker/run/docker.sock')}` };
}

function run(command, args, profile, options = {}) {
  const result = spawnSync(command, args, { cwd: options.cwd || workspaceRoot, env: options.env || dockerEnvironment(profile),
    encoding: options.binary ? null : 'utf8', input: options.input, maxBuffer: 1024 * 1024 * 1024 });
  if (result.status !== 0) {
    throw new Error(`${path.basename(command)} failed during the selected resilience operation (status ${result.status ?? 'unavailable'})`);
  }
  return result.stdout;
}

function dockerRun(profile, args, options) { return run(docker, args, profile, options); }

function composeRun(profile, args) {
  const prefix = compose === docker ? ['compose'] : [];
  return run(compose, [...prefix, '--env-file', profile.environmentPath, '--file', profile.composePath, ...args],
    profile, { env: { ...dockerEnvironment(profile), NODICS_WORKSPACE_ROOT: workspaceRoot } });
}

function readEnvironment(profile) {
  if (!fs.existsSync(profile.environmentPath)) throw new Error('Run the container environment preflight before resilience operations.');
  return Object.fromEntries(fs.readFileSync(profile.environmentPath, 'utf8').trim().split(/\n/).map(line => {
    const index = line.indexOf('='); return [line.slice(0, index), line.slice(index + 1)];
  }));
}

function sha256(file) { return crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex'); }

const backupFiles = ['mongodb.archive.gz', 'redis.tar.gz', 'media-staged.tar.gz', 'media-online.tar.gz'];
const consistency = 'MONGODB_LOGICAL_REDIS_SAVE_MEDIA_VOLUME_SNAPSHOT';

function backupDirectory(profile, id) {
  if (typeof id !== 'string' || !/^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/.test(id))
    throw new Error('Select one backup ID in this environment');
  return path.join(fs.realpathSync(profile.backupRoot), id);
}

function ensureBackupDirectory(profile, id) {
  fs.mkdirSync(profile.backupRoot, { recursive: true, mode: 0o700 });
  const directory = backupDirectory(profile, id);
  fs.mkdirSync(directory, { mode: 0o700 });
  return directory;
}

function mongoTools(profile, values, program, args, input) {
  if (!values.MONGO_ROOT_USERNAME || !values.MONGO_ROOT_PASSWORD) throw new Error('The selected MongoDB credentials are unavailable');
  const script = `umask 077; cfg=$(mktemp); trap 'rm -f "$cfg"' EXIT; printf "%s" "$NODICS_MONGO_TOOLS_CONFIG" > "$cfg"; unset NODICS_MONGO_TOOLS_CONFIG; "$@" --username "$MONGO_ROOT_USERNAME" --config "$cfg"`;
  return dockerRun(profile, ['exec', ...(input === undefined ? [] : ['-i']),
    '--env', 'NODICS_MONGO_TOOLS_CONFIG', '--env', 'MONGO_ROOT_USERNAME',
    profile.containers.mongodb, 'sh', '-ec', script, 'nodics-mongo-tools', program, ...args], {
      binary: true, input, env: { ...dockerEnvironment(profile), MONGO_ROOT_USERNAME: values.MONGO_ROOT_USERNAME,
        NODICS_MONGO_TOOLS_CONFIG: JSON.stringify({ password: values.MONGO_ROOT_PASSWORD }) }
    });
}

function checkRestoreTargets(profile) {
  const volumes = ['redis', 'mediaStaged', 'mediaOnline'].map(name => profile.volumes[name]);
  if (!profile.containers.mongodb || !profile.containers.redisPrimary ||
      volumes.some(volume => typeof volume !== 'string' || !volume.trim()) || new Set(volumes).size !== volumes.length)
    throw new Error('Container resilience requires its MongoDB and Redis containers and three distinct backup volumes');
}

function archiveVolume(profile, volume, target) {
  run(docker, ['run', '--rm', '--read-only', '--security-opt', 'no-new-privileges:true',
    '-v', `${volume}:/source:ro`, '-v', `${path.dirname(target)}:/backup`, 'alpine:3.22',
    'tar', '-C', '/source', '-czf', `/backup/${path.basename(target)}`, '.'], profile);
}

function restoreVolume(profile, volume, source) {
  run(docker, ['run', '--rm', '--security-opt', 'no-new-privileges:true',
    '-v', `${volume}:/target`, '-v', `${path.dirname(source)}:/backup:ro`, 'alpine:3.22', 'sh', '-c',
    `find /target -mindepth 1 -maxdepth 1 -exec rm -rf -- {} + && tar -C /target -xzf /backup/${path.basename(source)}`], profile);
}

function backup(profile) {
  const values = readEnvironment(profile);
  const id = new Date().toISOString().replaceAll(':', '-').replaceAll('.', '-');
  checkRestoreTargets(profile);
  const directory = ensureBackupDirectory(profile, id);
  const mongoArchive = path.join(directory, 'mongodb.archive.gz');
  const mongo = mongoTools(profile, values, 'mongodump', ['--quiet', '--gzip', '--archive', '--authenticationDatabase', 'admin']);
  fs.writeFileSync(mongoArchive, mongo, { mode: 0o600 });
  if (!values.REDIS_PASSWORD) throw new Error('The selected Redis credential is unavailable');
  dockerRun(profile, ['exec', '--env', 'REDISCLI_AUTH', profile.containers.redisPrimary, 'redis-cli', 'SAVE'],
    { env: { ...dockerEnvironment(profile), REDISCLI_AUTH: values.REDIS_PASSWORD } });
  archiveVolume(profile, profile.volumes.redis, path.join(directory, 'redis.tar.gz'));
  archiveVolume(profile, profile.volumes.mediaStaged, path.join(directory, 'media-staged.tar.gz'));
  archiveVolume(profile, profile.volumes.mediaOnline, path.join(directory, 'media-online.tar.gz'));
  const files = backupFiles;
  const manifest = { contractVersion: 0, environment: profile.environment, backupId: id,
    createdAt: new Date().toISOString(), consistency,
    files: files.map(name => ({ name, bytes: fs.statSync(path.join(directory, name)).size, sha256: sha256(path.join(directory, name)) })) };
  fs.writeFileSync(path.join(directory, 'manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`, { mode: 0o600 });
  console.log(JSON.stringify(manifest, null, 2));
  return id;
}

function validateBackup(profile, id) {
  const directory = backupDirectory(profile, id);
  const failed = () => new Error('Backup integrity check failed for the selected environment');
  if (!fs.lstatSync(directory, { throwIfNoEntry: false })?.isDirectory()) throw failed();
  const filename = path.join(directory, 'manifest.json');
  if (!fs.lstatSync(filename, { throwIfNoEntry: false })?.isFile()) throw failed();
  let manifest;
  try { manifest = JSON.parse(fs.readFileSync(filename, 'utf8')); } catch { throw failed(); }
  if (manifest?.contractVersion !== 0 || manifest.environment !== profile.environment || manifest.backupId !== id ||
      manifest.consistency !== consistency || !Array.isArray(manifest.files) || manifest.files.length !== backupFiles.length)
    throw failed();
  const pending = new Set(backupFiles);
  for (const item of manifest.files) {
    if (!item || !pending.delete(item.name) || !Number.isSafeInteger(item.bytes) || item.bytes < 1 ||
        !/^[a-f0-9]{64}$/.test(item.sha256)) throw failed();
    const file = path.join(directory, item.name);
    const stats = fs.lstatSync(file, { throwIfNoEntry: false });
    if (!stats?.isFile() || stats.size !== item.bytes || sha256(file) !== item.sha256) throw failed();
  }
  return manifest;
}

function restore(profile, id) {
  if (!process.argv.includes(profile.confirmationToken)) {
    throw new Error(`Restore requires ${profile.confirmationToken}.`);
  }
  const values = readEnvironment(profile);
  checkRestoreTargets(profile);
  const manifest = validateBackup(profile, id);
  if (!values.MONGO_ROOT_USERNAME || !values.MONGO_ROOT_PASSWORD) throw new Error('The selected MongoDB credentials are unavailable');
  const original = backupDirectory(profile, id);
  const directory = fs.mkdtempSync(path.join(fs.realpathSync(profile.backupRoot), '.restore-'));
  try {
    for (const member of manifest.files) {
      const staged = path.join(directory, member.name);
      fs.copyFileSync(path.join(original, member.name), staged, fs.constants.COPYFILE_EXCL);
      if (fs.statSync(staged).size !== member.bytes || sha256(staged) !== member.sha256)
        throw new Error('Backup source changed while preparing the restore');
    }
    composeRun(profile, ['stop']);
    restoreVolume(profile, profile.volumes.redis, path.join(directory, 'redis.tar.gz'));
    restoreVolume(profile, profile.volumes.mediaStaged, path.join(directory, 'media-staged.tar.gz'));
    restoreVolume(profile, profile.volumes.mediaOnline, path.join(directory, 'media-online.tar.gz'));
    composeRun(profile, ['up', '--detach', 'mongodb']);
    composeRun(profile, ['up', '--detach', '--wait', 'mongodb']);
    mongoTools(profile, values, 'mongorestore', ['--quiet', '--drop', '--gzip', '--archive', '--authenticationDatabase', 'admin',
      '--nsExclude', 'admin.*', '--nsExclude', 'config.*', '--nsExclude', 'local.*'], fs.readFileSync(path.join(directory, 'mongodb.archive.gz')));
    composeRun(profile, ['up', '--detach', '--wait']);
  } finally {
    fs.rmSync(directory, { recursive: true, force: true });
  }
  console.log(JSON.stringify({ contractVersion: 0, environment: profile.environment, restoredBackupId: manifest.backupId }, null, 2));
}

const profile = readProfile(process.argv[2] || 'default');
const command = process.argv[3];
if (command === 'backup') backup(profile);
else if (command === 'verify') console.log(JSON.stringify(validateBackup(profile, process.argv[4]), null, 2));
else if (command === 'restore') restore(profile, process.argv[4]);
else throw new Error('Usage: project container resilience <profile> backup | verify <id> | restore <id> <confirmation-token>');
