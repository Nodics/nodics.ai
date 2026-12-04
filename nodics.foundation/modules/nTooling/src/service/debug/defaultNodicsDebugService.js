/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

const { spawn } = require('child_process');
const { constants } = require('node:os');
const lifecycle = require('../command/defaultNodicsLifecycleCommandService');
const runtime = require('../project/defaultProjectRuntimeStartService');

/**
 * @module nTooling/service/debug/defaultNodicsDebugService
 * @description Launches Nodics start, build, or clean lifecycle methods under the Node inspector while preserving project arguments and exit status.
 * @layer service
 * @owner nTooling
 * @override Projects may explicitly replace registered debug commands without modifying this launcher.
 */

const commands = {
    start: 'start',
    build: 'buildAll',
    clean: 'cleanAll'
};

module.exports = {
    /**
     * Prints debugger command usage.
     * @returns {void}
     */
    printUsage: function () {
        console.error('Usage: npm run <start|build|clean>:debug -- [--port=9229] [--no-brk] [SERVER=serverName] [NODE=nodeName]');
    },

    /**
     * Parses debug launcher command-line arguments.
     * @param {string[]} argv Process argument array.
     * @returns {Object} Parsed debug options.
     */
    parseArgs: function (argv) {
        let command = argv[2];
        let port = process.env.NODICS_DEBUG_PORT || '9229';
        let breakOnStart = process.env.NODICS_DEBUG_BREAK !== 'false';
        let passthrough = [];

        argv.slice(3).forEach((arg, index, args) => {
            if (arg === '--no-brk') {
                breakOnStart = false;
            } else if (arg === '--brk') {
                breakOnStart = true;
            } else if (arg.startsWith('--port=')) {
                port = arg.replace('--port=', '');
            } else if (arg === '--port') {
                port = args[index + 1] || port;
            } else if (args[index - 1] !== '--port') {
                passthrough.push(arg);
            }
        });

        return {
            command,
            port,
            breakOnStart,
            passthrough
        };
    },

    /** Selects the same runtime owner as start/build/clean, preserving the documented coordinate aliases. */
    invocation: function (options, home, environment) {
        if (!Object.hasOwn(commands, options.command)) throw new Error('Unsupported Nodics debug command');
        const translated = { SERVER: 'server', NODE: 'node', ENV: 'environment' };
        const args = options.passthrough.map(value => {
            const separator = value.indexOf('=');
            const key = value.slice(0, separator);
            return separator > 0 && Object.hasOwn(translated, key) ? '--' + translated[key] + value.slice(separator) : value;
        });
        const context = { home, args, frameworkHome: runtime.resolveFrameworkRoot(home, environment) };
        if (options.command === 'start') {
            return {
                args: [require.resolve('../project/defaultProjectRuntimeStartService')].concat(args),
                environment: { NODICS_PROJECT_ROOT: home, NODICS_FRAMEWORK_ROOT: context.frameworkHome },
            };
        }
        return lifecycle.lifecycleInvocation(context, commands[options.command]);
    },

    /**
     * Launches the selected Nodics lifecycle command under Node inspector.
     * @param {string[]} argv Process argument array.
     * @returns {void}
     */
    runCli: function (argv) {
        const options = this.parseArgs(argv);
        if (!Object.hasOwn(commands, options.command)) {
            this.printUsage();
            process.exitCode = 1;
            return;
        }
        const home = process.env.NODICS_PROJECT_ROOT || process.cwd();
        const launch = this.invocation(options, home, process.env);
        const inspectFlag = '--inspect' + (options.breakOnStart ? '-brk' : '') + '=' + options.port;
        const child = spawn(process.execPath, [inspectFlag].concat(launch.args), {
            cwd: home,
            env: { ...process.env, ...launch.environment },
            stdio: 'inherit',
        });
        child.on('exit', (code, signal) => {
            process.exitCode = code ?? (constants.signals[signal] ? 128 + constants.signals[signal] : 1);
        });

        child.on('error', error => {
            console.error(error);
            process.exit(1);
        });
    }
};

if (require.main === module) {
    module.exports.runCli(process.argv);
}
