/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/** @module tooling/test/helpers/runtimeAcceptance/loopbackTls
 * @description Creates a private short-lived Native fixture identity and a verified client bound to that trust root.
 * @layer test @owner tooling
 * @override Supply a project test fixture for separately owned environments.
 */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const https = require('node:https');
const { Readable } = require('node:stream');
const { execFileSync } = require('node:child_process');

/** Creates a short-lived loopback identity in the disposable build root. Trust is scoped to fixture children. */
function createFixtureTls(directory) {
  const keyFile = path.join(directory, "fixture-loopback.key");
  const certificateFile = path.join(directory, "fixture-loopback.crt");
  execFileSync("openssl", ["req", "-x509", "-newkey", "rsa:2048", "-nodes",
    "-days", "1", "-subj", "/CN=localhost", "-addext", "subjectAltName=DNS:localhost,IP:127.0.0.1",
    "-addext", "extendedKeyUsage=serverAuth", "-keyout", keyFile, "-out", certificateFile],
    { stdio: "ignore" });
  fs.chmodSync(keyFile, 0o600);
  return { keyFile, certificateFile };
}

/** Creates a one-origin fetch transport for the private fixture; no redirects or process-wide trust changes. */
function createFixtureRequest(origin, certificateFile) {
    const selected = new URL(origin);
    if (selected.protocol !== 'https:' || selected.hostname !== '127.0.0.1' ||
        selected.pathname !== '/' || selected.username || selected.password || selected.search || selected.hash)
        throw new Error('Expected the disposable HTTPS listener');
    const ca = fs.readFileSync(certificateFile);
    return (url, options) => new Promise((resolve, reject) => {
        if (new URL(url).origin !== selected.origin || options.redirect !== 'error')
            return reject(new Error('Expected the original disposable receiver'));
        const request = https.request(url, {
            method: options.method, headers: options.headers, signal: options.signal,
            ca, rejectUnauthorized: true, agent: false
        }, incoming => {
            const empty = options.method === 'HEAD' || [204, 205, 304].includes(incoming.statusCode);
            if (empty) incoming.resume();
            resolve(new Response(empty ? null : Readable.toWeb(incoming), {
                status: incoming.statusCode, headers: incoming.headers
            }));
        });
        request.once('error', reject);
        request.end(options.body);
    });
}
module.exports = { createFixtureTls, createFixtureRequest };
