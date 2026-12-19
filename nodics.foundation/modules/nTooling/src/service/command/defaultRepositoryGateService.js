/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { spawnSync } = require('node:child_process');
const { load } = require('js-yaml');

/**
 * @module nTooling/service/command/DefaultRepositoryGateService
 * @description Checks outgoing Git objects against their owning verification workflow.
 * @owner nTooling
 * @layer service
 * @override Extend supported verification steps here. No runtime or customer overrides.
 */
module.exports = {
    /** Run a command without a shell or inherited Git worktree selectors. @param {string} cwd Directory. @param {string[]} argv Command. @param {Object} extra Public settings. @returns {string} Captured Git output. */
    run: function (cwd, argv, extra = {}) {
        const env = Object.fromEntries(Object.entries(process.env).filter(([key]) =>
            !/^(GIT_|NODICS_|NODE_OPTIONS|NODE_PATH|GH_|GITHUB_|NPM_TOKEN|NODE_AUTH_TOKEN|npm_)/i.test(key)));
        const git = argv[0] === 'git';
        const result = spawnSync(argv[0], argv.slice(1), {
            cwd, env: { ...env, ...extra }, encoding: 'utf8',
            stdio: ['ignore', git ? 'pipe' : 'inherit', 'inherit']
        });
        if (result.error) throw result.error;
        if (result.status !== 0) throw new Error('Verification failed: ' + argv.slice(0, 2).join(' '));
        return git ? result.stdout.trim() : '';
    },

    /** Install one checkout-local Git hook without replacing custom hooks. @param {string[]} args CLI options. @returns {boolean} Installed. */
    install: function (args) {
        const target = args.find(arg => arg.startsWith('--repository='))?.slice('--repository='.length);
        if (!target) throw new Error('Pass --repository=/absolute/path/to/checkout');
        const root = this.run(target, ['git', 'rev-parse', '--show-toplevel']);
        if (fs.realpathSync(target) !== fs.realpathSync(root)) throw new Error('Select the Git checkout root');
        const common = this.run(root, ['git', 'rev-parse', '--path-format=absolute', '--git-common-dir']);
        const hook = this.run(root, ['git', 'rev-parse', '--path-format=absolute', '--git-path', 'hooks/pre-push']);
        if (hook !== path.join(common, 'hooks/pre-push')) throw new Error('Custom hooks path requires manual integration');
        const source = '#!/usr/bin/env node\n// Nodics nTooling pre-push\nPromise.all([import(' +
            JSON.stringify(require('node:url').pathToFileURL(__filename).href) + '), import("node:fs")])' +
            '.then(([gate, fs]) => gate.default.prePush(process.argv[3], fs.readFileSync(0, "utf8"))).catch(error => { console.error(error.message); process.exitCode = 1; });\n';
        fs.mkdirSync(path.dirname(hook), { recursive: true });
        if (fs.existsSync(hook)) {
            if (!fs.lstatSync(hook).isFile() || fs.readFileSync(hook, 'utf8') !== source) {
                throw new Error('Existing pre-push hook preserved. Chain the nTooling check explicitly.');
            }
        } else fs.writeFileSync(hook, source, { flag: 'wx', mode: 0o755 });
        fs.accessSync(hook, fs.constants.X_OK);
        console.log('Verified Nodics pre-push hook in ' + root);
        return true;
    },

    /** Parse the Git pre-push protocol. @param {string} input Ref changes. @returns {Array} Unique candidates and destinations. */
    updates: function (input) {
        if (!input.trim()) return [];
        const rows = input.trim().split(/\r?\n/).map(line => {
            const match = /^(\S+) ([a-f0-9]{40}) (\S+) ([a-f0-9]{40})$/.exec(line);
            if (!match) throw new Error('Invalid Git pre-push input');
            const [, , sha, ref, base] = match;
            const deletion = /^0+$/.test(sha);
            const protectedRef = ['refs/heads/master', 'refs/heads/development'].includes(ref);
            if (protectedRef && deletion) throw new Error('Protected branch deletion refused');
            return { sha, ref, base, deletion, protectedRef };
        });
        if (rows.length > 1 && rows.some(row => row.ref === 'refs/heads/master')) {
            throw new Error('Promote master separately after development succeeds');
        }
        return rows.filter(row => !row.deletion);
    },

    /** Select the checkout's one push workflow and its verification job. @param {string} root Checkout. @returns {Object} Plan metadata. */
    workflow: function (root) {
        const dir = path.join(root, '.github/workflows');
        const items = fs.readdirSync(dir).filter(name => /\.ya?ml$/.test(name)).map(name =>
            ({ name, spec: load(fs.readFileSync(path.join(dir, name), 'utf8')) }))
            .filter(item => item.spec?.on?.push?.branches?.includes('development') && item.spec.jobs?.promotion);
        if (items.length !== 1) throw new Error('Expected one development verification workflow');
        const { name, spec } = items[0];
        const job = spec.jobs[spec.jobs.promotion.needs];
        if (!job?.steps?.length || !spec.on.push.branches.includes('master') ||
            !spec.jobs.promotion.name.includes('Nodics development verified')) throw new Error('Incomplete verification workflow');
        return { name, job };
    },

    /** Check the newest exact workflow, including reruns. @param {Array} runs GitHub runs. @param {string} sha Development head. @param {string} file Workflow. @returns {boolean} Verified. */
    approved: function (runs, sha, file) {
        const latest = runs.filter(run => run.head_sha === sha && run.head_branch === 'development' &&
            run.event === 'push' && run.path === '.github/workflows/' + file)
            .sort((a, b) => b.id - a.id || b.run_attempt - a.run_attempt)[0];
        return latest?.status === 'completed' && latest.conclusion === 'success';
    },

    /** Require a successful development run on the actual push destination. @param {string} url Push URL. @param {string} sha Candidate. @param {string} file Workflow. @returns {Promise<void>} Verified. */
    promote: async function (url, sha, file) {
        const repo = /^(?:https:\/\/github\.com\/|git@github\.com:)([\w.-]+\/[\w.-]+?)(?:\.git)?$/.exec(url)?.[1];
        if (!repo) throw new Error('Cannot verify GitHub promotion destination');
        const query = new URLSearchParams({ branch: 'development', event: 'push', head_sha: sha });
        const response = await fetch('https://api.github.com/repos/' + repo + '/actions/workflows/' + encodeURIComponent(file) +
            '/runs?' + query, { redirect: 'error', signal: AbortSignal.timeout(20000) });
        if (!response.ok || !this.approved((await response.json()).workflow_runs, sha, file)) {
            throw new Error('Missing successful development workflow for ' + sha);
        }
        const remote = this.run(process.cwd(), ['git', 'ls-remote', '--exit-code', url, 'refs/heads/development']);
        if (remote !== sha + '\trefs/heads/development') throw new Error('Candidate differs from remote development');
    },

    /** Materialize tracked bytes without modifying active dependencies. @param {string} root Source. @param {string} dest Private target. @param {string} sha Commit. */
    checkout: function (root, dest, sha) {
        this.run(root, ['git', 'clone', '--quiet', '--no-checkout', '--no-hardlinks', '--local', root, dest]);
        this.run(dest, ['git', 'checkout', '--quiet', '--detach', sha]);
        if (this.run(dest, ['git', 'rev-parse', 'HEAD']) !== sha) throw new Error('Checkout mismatch');
    },

    /** Read the CI job with constrained commands, never execute workflow shell text. @param {string} root Checkout. @param {Object} job Workflow job. @returns {Array} Ordered checks. */
    commands: function (root, job) {
        const plan = [];
        const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json')));
        const locked = fs.existsSync(path.join(root, 'package-lock.json'));
        if (!locked && ['dependencies', 'devDependencies', 'optionalDependencies', 'peerDependencies'].some(key =>
            Object.keys(pkg[key] || {}).length)) throw new Error('Dependencies require a lockfile and production audit');
        for (const step of job.steps) {
            if (!step.run || (step.id && job.steps.some(item => item.with?.ref?.includes('steps.' + step.id + '.outputs.sha'))) || step.run.startsWith('cat .env.example') ||
                step.name === 'Keep dependency-free tooling reproducible') continue;
            if (step.if) {
                const condition = /^env\.([A-Z_]+) ([!=]=) 'true'$/.exec(step.if);
                if (!condition || !job.env?.[condition[1]]?.includes('startsWith(github.ref,')) throw new Error('Unsupported CI condition');
                if (condition[2] === '!=') continue;
            }
            const args = step.run.split(' > ')[0].trim().split(/\s+/);
            if (!['npm', 'node'].includes(args[0]) || args.some(arg => !/^[\w./:=-]+$/.test(arg))) {
                throw new Error('Unrecognized verification step: ' + step.name);
            }
            plan.push({ args, directory: step['working-directory'] });
        }
        const labels = plan.map(step => step.args.join(' '));
        if (locked && (!labels.includes('npm ci') || !(labels.includes('npm audit --omit=dev') ||
            labels.includes('npm run release:check -- --execute --full')))) throw new Error('Missing clean install or dependency audit');
        if (!labels.some(label => /^npm (?:test|run (?:verify$|test:native-local|release:check -- --execute --full))/.test(label))) {
            throw new Error('Missing repository tests');
        }
        return plan;
    },

    /** Resolve CI sibling checkouts by repository identity, with exact reviewed pins where declared. @param {Object} job Job. @param {string} source Repository. @param {string} root Verified copy. @param {string} temp Private directory. @returns {Map} Allowed checkouts. */
    siblings: function (job, source, root, temp) {
        const folders = new Map();
        for (const step of job.steps.filter(entry => entry.uses?.startsWith('actions/checkout@') && entry.with?.path)) {
            const { path: folder, repository, ref } = step.with;
            if (!/^[\w.-]+$/.test(folder) || folder.startsWith('.')) throw new Error('Invalid checkout directory');
            if (!repository) { folders.set(folder, root); continue; }
            if (!/^Nodics\/[\w.-]+$/.test(repository)) throw new Error('Unrecognized reference checkout');
            const name = path.basename(repository);
            const sibling = [path.dirname(source), path.dirname(path.dirname(source))].map(dir => path.join(dir, name))
                .find(dir => fs.existsSync(path.join(dir, '.git')));
            if (!sibling) throw new Error('Missing sibling checkout ' + name);
            const selector = job.steps.find(entry => entry.id && ref?.includes('steps.' + entry.id + '.outputs.sha'));
            const pin = selector?.run?.match(/<[\w.-]+\/(\.github\/[\w.-]+\.sha)/)?.[1];
            if (!pin && !ref?.includes('github.ref_name')) throw new Error('Unsupported reference checkout');
            const sha = pin ? fs.readFileSync(path.join(root, pin), 'utf8').trim() :
                this.run(source, ['git', 'ls-remote', '--exit-code', 'https://github.com/' + repository + '.git', 'refs/heads/development']).split(/\s/)[0];
            if (!ref || !/^[0-9a-f]{40}$/.test(sha)) throw new Error('Missing reference commit');
            this.checkout(sibling, path.join(temp, folder), sha);
            folders.set(folder, path.join(temp, folder));
        }
        return folders;
    },

    /** Execute local CI steps on the outgoing object using only CI defaults. @param {string} sha Git object. @param {boolean} promotion Require remote evidence instead of replaying validation. @param {string} url Destination. */
    check: async function (sha, promotion, url) {
        const source = process.cwd();
        const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'nodics-push-'));
        try {
            const root = path.join(temp, path.basename(source));
            this.checkout(source, root, sha);
            const { job, name } = this.workflow(root);
            if (promotion) return await this.promote(url, sha, name);
            const versions = job.strategy?.matrix?.['node-version'] || [];
            if (!versions.some(version => parseInt(version, 10) === parseInt(process.versions.node, 10))) throw new Error('Select a Node version from the CI matrix');
            const plan = this.commands(root, job);
            const folders = this.siblings(job, source, root, temp);
            const env = {};
            for (const [key, value] of Object.entries(job.env || {})) {
                if (job.steps.some(step => step.if?.startsWith('env.' + key + ' '))) continue;
                if (!/^[A-Z][A-Z0-9_]*$/.test(key) || !key.includes('_') || /^(NODE|GIT|LD|DYLD|NPM)_/.test(key)) throw new Error('Unsafe CI variable');
                env[key] = String(value).replace('$' + '{{ github.workspace }}', temp);
            }
            if (job.steps.some(step => step.run?.startsWith('cat .env.example'))) {
                fs.copyFileSync(path.join(root, '.env.example'), path.join(root, '.env'));
            }
            for (const { directory, args } of plan) {
                const cwd = directory ? folders.get(directory) : root;
                if (!cwd) throw new Error('Unresolved workflow directory');
                this.run(cwd, args.map(arg => arg.replace('=/tmp/', '=' + temp + '/')), env);
            }
        } finally { fs.rmSync(temp, { recursive: true, force: true }); }
    },

    /** Fail closed for protected pushes, processing each outgoing object once. @param {string} url Git remote. @param {string} input Git ref protocol. */
    prePush: async function (url, input) {
        const checked = new Set();
        for (const { ref, base, sha, protectedRef } of this.updates(input)) {
            if (protectedRef && !/^0+$/.test(base)) this.run(process.cwd(), ['git', 'merge-base', '--is-ancestor', base, sha]);
            const commit = this.run(process.cwd(), ['git', 'rev-parse', '--verify', sha + '^{commit}']);
            if (checked.has(commit)) continue;
            await this.check(commit, ref === 'refs/heads/master', url);
            checked.add(commit);
        }
    }
};
