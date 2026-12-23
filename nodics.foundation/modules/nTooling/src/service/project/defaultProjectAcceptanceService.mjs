/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nTooling/service/project/defaultProjectAcceptanceService
 * @description Opt-in acceptance mechanics; importing this module performs no operations.
 * Callers retain endpoint selection, credentials, response projections, expected
 * outcomes and timing policy. Injectable operations allow isolated contract tests.
 * @layer tooling
 * @owner nTooling
 * @override Use the caller-owned deployment, signed credentials and suite options when invoking the shared transport.
 */
import { setTimeout as delay } from "node:timers/promises";
import net from "node:net";
import fs from "node:fs";
import { execFile, spawn, spawnSync } from "node:child_process";
import path from "node:path";
import crypto from "node:crypto";
import { promisify } from "node:util";
import { fileURLToPath } from "node:url";
import toolingProperties from "../../../config/properties.js";

/** Checks the verified TLS listener used by acceptance operations restricted to Native loopback. */
export function isVerifiedNativeAcceptanceEndpoint(url) {
  return url.protocol === 'https:' && ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname) &&
    !url.username && !url.password && url.pathname === '/' && !url.search && !url.hash &&
    process.env.NODE_TLS_REJECT_UNAUTHORIZED !== '0';
}

/** Fetches a route on a selected bare origin. Role-aware callers may supply a secure-listener selector. */
export async function fetchAcceptanceReceiver(baseUrl, route, options = {}, fetchRequest = globalThis.fetch) {
  const { secureTransport, headers, ...fetchOptions } = options;
  const publicHeaders = ['accept', 'content-type', 'origin', 'x-enterprise-code', 'x-correlation-id', 'x-nodics-client-contract-version'];
  const protectedCall = secureTransport !== undefined || options.body != null ||
    !['GET', 'HEAD'].includes((options.method || 'GET').toUpperCase()) ||
    [...new Headers(headers).keys()].some(key => !publicHeaders.includes(key)) ||
    typeof route === 'string' && route.includes('?');
  if (typeof route !== 'string' || !route.startsWith('/') || route.startsWith('//') || /[\\#\u0000-\u001f\u007f]/u.test(route))
    throw new Error('Acceptance requires a path on the selected receiver');
  if (secureTransport !== undefined && (!secureTransport || typeof secureTransport !== 'object' || Array.isArray(secureTransport) ||
      !Object.hasOwn(secureTransport, 'required') || secureTransport.required !== true ||
      Object.keys(secureTransport).some(key => !['required', 'allowInsecureLoopback'].includes(key)) ||
      Object.hasOwn(secureTransport, 'allowInsecureLoopback') && typeof secureTransport.allowInsecureLoopback !== 'boolean'))
    throw new Error('Invalid acceptance transport policy');
  const localException = secureTransport != null && Object.hasOwn(secureTransport, 'allowInsecureLoopback') && secureTransport.allowInsecureLoopback === true;
  const selected = typeof baseUrl === 'function' ? baseUrl(protectedCall && !localException) : baseUrl;
  const origin = new URL(selected);
  if (!['http:', 'https:'].includes(origin.protocol) || origin.username || origin.password || origin.pathname !== '/' ||
      origin.search || origin.hash || ['0.0.0.0', '[::]'].includes(origin.hostname))
    throw new Error('Acceptance requires a selected receiver origin');
  const url = new URL(route, origin);
  if (url.origin !== origin.origin || url.username || url.password || url.hash)
    throw new Error('Acceptance requires a path on the selected receiver');
  if (localException && !['localhost', '127.0.0.1', '[::1]'].includes(url.hostname))
    throw new Error('The selected acceptance receiver requires an exact loopback endpoint');
  if (protectedCall && (!localException && url.protocol !== 'https:' ||
      url.protocol === 'https:' && process.env.NODE_TLS_REJECT_UNAUTHORIZED === '0' ||
      options.dispatcher !== undefined || options.agent !== undefined || options.rejectUnauthorized === false))
    throw new Error('Acceptance requires verified receiver transport');
  const deadline = AbortSignal.timeout(30000);
  const signal = options.signal ? AbortSignal.any([options.signal, deadline]) : deadline;
  return fetchRequest(url, { ...fetchOptions, headers, redirect: 'error', signal });
}

/** Builds an inert-until-called API context for capability-owned suites; runtime lifecycle stays with topology tooling. */
export async function createAcceptanceContext({
  projectRoot = process.env.NODICS_PROJECT_ROOT || process.cwd(), environment = process.env,
  configuration, fetch: fetchRequest = globalThis.fetch,
} = {}) {
  const { readProjectEnvironmentConfiguration, projectEndpointUrl, projectCorsOrigin } = await import('./defaultProjectEnvironmentConfigurationService.mjs');
  const config = configuration || readProjectEnvironmentConfiguration(projectRoot, environment.NODICS_ENVIRONMENT || environment.ENV || '', environment);
  const origin = environment.NODICS_ACCEPTANCE_ORIGIN || environment.AXIS_ORIGIN || projectCorsOrigin(config, 'axis');
  const common = { Origin: origin, 'x-enterprise-code': environment.NODICS_ENTERPRISE_CODE || environment.AXIS_ENTERPRISE || 'default' };
  const raw = (role, route, options = {}) => {
    const {headers} = options;
    const supplied = Array.isArray(headers) || headers instanceof Headers ? Object.fromEntries(new Headers(headers)) : headers;
    return fetchAcceptanceReceiver(secure => projectEndpointUrl(config, typeof role === 'string' ? { role } : role, 'backends', secure ? 'secure' : 'runtime'),
      route, { ...options, headers: { Accept: 'application/json',
        ...(options.body && !(options.body instanceof FormData) ? { 'Content-Type': 'application/json' } : {}), ...common, ...supplied } }, fetchRequest);
  };
  const request = async (role, route, options = {}) => {
    const response = await raw(role, route, options);
    return parseAcceptanceResponse(response, { unwrap: body => body?.data ?? body?.result ?? body });
  };
  const authenticate = () => authenticateAcceptanceEmployee({ request: (_base, route, options) => request('PLATFORM', route, options),
    suppliedToken: environment.AXIS_AUTH_TOKEN || environment.NODICS_AUTH_TOKEN,
    credentials: { loginId: environment.AXIS_LOGIN_ID || 'admin', password: environment.AXIS_PASSWORD || environment.NODICS_BOOTSTRAP_ADMIN_PASSWORD },
    headers: common, routes: ['/nodics/profile/v0/employee/browser/authenticate', '/nodics/profile/v0/employee/authenticate'],
    missingToken: route => route + ' returned no employee token', failureMessage: 'Employee authentication failed',
  });
  return { request, raw, authenticate, configuration: config, projectRoot, environment };
}

/** Completes only the caller-selected, correlated Process task through its secured APIs. No approval is inferred. */
export async function completeAcceptanceWorkflow({
  request, baseUrl, headers, definitionCode, correlation, nodeCode, decision,
  attempts = 1, intervalMs = 0, instanceLimit = 100, taskLimit = 20,
  sleep = delay, instanceUnavailable, taskUnavailable,
}) {
  if (typeof request !== "function" || !definitionCode || !nodeCode ||
      !correlation || typeof correlation.key !== "string" || !correlation.value ||
      !decision || typeof decision !== "object" || Array.isArray(decision) || !Object.keys(decision).length ||
      !Number.isInteger(attempts) || attempts < 1 || attempts > 100 ||
      !Number.isFinite(intervalMs) || intervalMs < 0 || intervalMs > 60000 ||
      ![instanceLimit, taskLimit].every(value => Number.isInteger(value) && value > 0 && value <= 200))
    throw new Error("Explicit bounded workflow selection and decision are required");
  let instance;
  for (let attempt = 0; attempt < attempts && !instance; attempt++) {
    const response = await request(baseUrl, "/nodics/process/v0/instances?limit=" + instanceLimit, { headers });
    instance = [].concat(response?.items || response || []).find(item =>
      item.definitionCode === definitionCode && item.context?.[correlation.key] === correlation.value && item.status === "WAITING");
    if (!instance && attempt + 1 < attempts) await sleep(intervalMs);
  }
  if (!instance?.code) throw new Error(instanceUnavailable || "Correlated waiting workflow instance is unavailable");
  const response = await request(baseUrl, "/nodics/process/v0/tasks?instanceCode=" + encodeURIComponent(instance.code) + "&limit=" + taskLimit, { headers });
  const task = [].concat(response?.items || response || []).find(item =>
    item.instanceCode === instance.code && item.nodeCode === nodeCode && ["OPEN", "CLAIMED"].includes(item.status));
  if (!task?.code) throw new Error(typeof taskUnavailable === "function" ? taskUnavailable(instance) : taskUnavailable || "Correlated decision task is unavailable");
  const taskPath = "/nodics/process/v0/tasks/" + encodeURIComponent(task.code);
  if (task.status === "OPEN") await request(baseUrl, taskPath + "/claim", { headers, method: "POST" });
  return request(baseUrl, taskPath + "/complete", { headers, method: "POST", body: JSON.stringify({ decision }) });
}

/** Probes a local TCP endpoint; strict maintenance accepts only confirmed refusal as offline. */
export function probeAcceptancePort(port, options = {}) {
  return new Promise((resolve, reject) => {
    const socket = (options.createConnection || net.createConnection)({ host: "127.0.0.1", port });
    let settled = false;
    const finish = (value, error) => {
      if (settled) return;
      settled = true;
      socket.destroy();
      if (error) reject(error);
      else resolve(value);
    };
    socket.setTimeout(500);
    socket.once("connect", () => finish(true));
    socket.once("timeout", () => finish(false, options.strict === true ? new Error("Maintenance port probe timed out") : null));
    socket.once("error", error => finish(false,
      options.strict === true && error.code !== "ECONNREFUSED" ? error : null));
  });
}

/** Starts only a caller-selected command when its port is free; records ownership before readiness checks. */
export async function ensureAcceptanceRuntime({
  port, label, command, args, cwd, env, managed, waitReady, baseUrl,
  probe = probeAcceptancePort, spawnProcess = spawn, write = chunk => process.stdout.write(chunk),
}) {
  let launchFailure;
  if (!(await probe(port))) {
    const child = spawnProcess(command, args, {
      cwd, env, detached: true, stdio: ["ignore", "pipe", "pipe"],
    });
    child.exitPromise = new Promise(resolve => child.once("close", resolve));
    launchFailure = new Promise((resolve, reject) => child.once("error", reject));
    child.stdout.on("data", chunk => write(`[${label}] ${chunk}`));
    child.stderr.on("data", chunk => process.stderr.write(`[${label}] ${chunk}`));
    managed.push(child);
  }
  const ready = waitReady(baseUrl, label);
  return launchFailure ? Promise.race([ready, launchFailure]) : ready;
}

/**
 * Resolves a bounded successful owner response while preserving the calling command's public error codes.
 * Domains that accept list results must opt in; an empty list is never an operation receipt by itself.
 */
export function unwrapAcceptanceOwnerData(value, { prefix = 'OWNER_RESPONSE', allowArray = false } = {}) {
  const refuse = suffix => {
    const code = prefix + '_' + suffix;
    throw Object.assign(new Error(code), { code });
  };
  for (let depth = 0; depth < 8; depth++) {
    if (!value || typeof value !== 'object' || (!allowArray && Array.isArray(value)) ||
        value.success === false || value.failed === true || value.acknowledged === false || value.error ||
        (typeof value.code === 'string' && value.code.startsWith('ERR_')) ||
        (value.errors !== undefined && (!Array.isArray(value.errors) || value.errors.length))) refuse('REFUSED');
    const data = Object.hasOwn(value, 'data'), result = Object.hasOwn(value, 'result');
    if (data && result) refuse('AMBIGUOUS');
    if (!data && !result) return value;
    value = data ? value.data : value.result;
  }
  refuse('DEPTH');
}

/**
 * Preserve successful payload projections and expose only the HTTP status and the
 * receiver's matching public error code on failure.
 * @param {Response} response Already fetched response.
 * @param {object} options Optional success projection.
 * @returns {Promise<*>} Projected JSON, including undefined for an empty body.
 */
export async function parseAcceptanceResponse(response, { unwrap = body => body } = {}) {
  const text = await response.text();
  let body;
  try {
    body = text ? JSON.parse(text) : undefined;
  } catch {
    if (response.ok) throw new Error('Acceptance receiver returned invalid JSON');
  }
  if (!response.ok) {
    const reason = typeof body?.code === 'string' && /^ERR_[A-Z0-9_]{1,80}$/.test(body.code) &&
      String(body.responseCode) === String(response.status) ? body.code : undefined;
    const error = new Error('Acceptance request returned HTTP ' + response.status + (reason ? ' (' + reason + ')' : ''));
    if (reason) error.code = reason;
    throw error;
  }
  return unwrap(body);
}

/**
 * Authenticate through caller-selected employee routes in order, or reuse a token.
 * @param {object} options Request callback, baseUrl, routes, credentials, headers,
 * suppliedToken, missingToken message callback and failureMessage.
 * @returns {Promise<object>} Bearer header; throws the last route failure.
 */
export async function authenticateAcceptanceEmployee({
  request, baseUrl, routes, credentials, headers, suppliedToken,
  missingToken, failureMessage,
}) {
  if (suppliedToken) return { Authorization: `Bearer ${suppliedToken}` };
  let lastError;
  for (const route of routes) {
    try {
      const result = await request(baseUrl, route, {
        method: "POST", headers, body: JSON.stringify(credentials),
      });
      const authToken = result?.authToken || result?.result?.authToken || result?.data?.authToken;
      if (authToken) return { Authorization: `Bearer ${authToken}` };
      lastError = new Error(missingToken(route));
    } catch (error) {
      lastError = error;
    }
  }
  throw lastError || new Error(failureMessage);
}

/**
 * Poll a caller-owned readiness probe without changing its success predicate.
 * @param {object} options Probe, isReady predicate, timeoutMs, intervalMs,
 * onReady callback and failureMessage(lastError); clock and sleep are injectable.
 * @returns {Promise<void>} Throws the caller's diagnostic on timeout.
 * The probe owns request cancellation; this loop does not abort in-flight work.
 */
export async function waitForAcceptanceReady({
  probe, isReady, timeoutMs, intervalMs, onReady, failureMessage,
  now = Date.now, sleep = delay,
}) {
  const deadline = now() + timeoutMs;
  let lastError;
  while (now() < deadline) {
    try {
      if (isReady(await probe())) {
        onReady();
        return;
      }
    } catch (error) {
      lastError = error;
    }
    await sleep(intervalMs);
  }
  throw new Error(failureMessage(lastError));
}

/**
 * Stop only caller-recorded detached children, in reverse launch order.
 * @param {Array} children Owned ChildProcess handles with exitPromise.
 * @param {object} options timeoutMs and injectable signal/timer operations.
 * @returns {Promise<void>} Propagates child-signal failures; cancels escalation
 * timers when a child closes. No port discovery or topology state is consulted.
 */
export async function stopAcceptanceChildren(children, {
  timeoutMs, kill = process.kill.bind(process), schedule = setTimeout, cancel = clearTimeout,
}) {
  for (const child of [...children].reverse()) {
    if (!Number.isInteger(child.pid) || child.pid <= 0 || child.exitCode !== null || child.signalCode) continue;
    const signal = value => {
      try {
        kill(-child.pid, value);
      } catch {
        child.kill(value);
      }
    };
    signal("SIGTERM");
    let timer;
    try {
      await Promise.race([
        child.exitPromise,
        new Promise((resolve, reject) => {
          timer = schedule(() => {
            try {
              if (child.exitCode === null && !child.signalCode) signal("SIGKILL");
              resolve();
            } catch (error) {
              reject(error);
            }
          }, timeoutMs);
        }),
      ]);
    } finally {
      cancel(timer);
    }
  }
}


/** Shared source-only planning and single-dispatch acceptance orchestration; callers supply application scenarios and exact owner selections. */
export const ACCEPTANCE_STATUSES = Object.freeze({
  PASS: "PASS",
  FAIL: "FAIL",
  BLOCKED: "BLOCKED",
  NOT_RUN: "NOT RUN",
});


const acceptanceDigest = value => crypto.createHash("sha256").update(String(value)).digest("hex");

export function parseAcceptanceScenarioArguments(argv = [], selection) {
  const parsed = { execute: false, help: false, runId: null, scenarios: [], approvals: [] };
  for (const argument of argv) {
    if (argument === "--help" || argument === "-h") parsed.help = true;
    else if (argument === "--execute") parsed.execute = true;
    else if (argument.startsWith("--run-id=")) parsed.runId = argument.slice(9);
    else if (argument.startsWith("--scenario=")) parsed.scenarios.push(...argument.slice(11).split(",").filter(Boolean));
    else if (argument.startsWith("--approve=")) parsed.approvals.push(argument.slice(10));
    else throw new Error(`Unknown ${selection.label} coordinator option: ${argument}`);
  }
  parsed.scenarios = [...new Set(parsed.scenarios.length ? parsed.scenarios : Object.keys(selection.scenarios))];
  parsed.approvals = [...new Set(parsed.approvals)];
  for (const code of parsed.scenarios) {
    if (!Object.hasOwn(selection.scenarios, code)) throw new Error(`Unknown ${selection.label} scenario: ${code}`);
  }
  for (const code of parsed.approvals) {
    if (!Object.hasOwn(selection.operations, code)) throw new Error(`Unknown ${selection.ownerLabel} owner operation approval: ${code}`);
  }
  if (parsed.execute && !/^[A-Za-z0-9][A-Za-z0-9._:-]{0,95}$/u.test(parsed.runId || "")) {
    throw new Error("--execute requires a stable --run-id using 1-96 letters, digits, dot, underscore, colon or hyphen");
  }
  return parsed;
}

export function redactAcceptanceText(value, limit = 4000) {
  const redacted = String(value || "")
    .replace(/(["']?(?:authorization|auth[_-]?token|access[_-]?token|token|api[_-]?key|password|secret|cookie|credential)["']?\s*[:=]\s*)(["'])(.*?)\2/giu,
      "$1$2[REDACTED]$2")
    .replace(/(authorization\s*[:=]\s*)(bearer\s+)?[^\s,;]+/giu, "$1[REDACTED]")
    .replace(/((?:auth[_-]?token|access[_-]?token|token|api[_-]?key|password|secret|cookie|credential)\s*[:=]\s*)[^\s,;]+/giu,
      "$1[REDACTED]")
    .replace(/\bBearer\s+[A-Za-z0-9._~+/=-]+/gu, "Bearer [REDACTED]")
    .replace(/([a-z][a-z0-9+.-]*:\/\/)[^\s/@]+@/giu, "$1[REDACTED]@");
  return redacted.length > limit ? `${redacted.slice(0, limit)}\n[TRUNCATED]` : redacted;
}


export function executeAcceptanceOwnerOperation(operation, context, spawn = spawnSync) {
  const bridge = path.join(
    context.frameworkRoot,
    "nodics.foundation/modules/nTooling/bin/nodics-project.js",
  );
  const argumentsList = operation.arguments.map(argument =>
    argument.replaceAll("{runId}", context.runId).replaceAll("{operationKey}", context.operationKey));
  if (operation.appendRunId === true) argumentsList.push(`--run-id=${context.runId}`);
  for (const code of operation.approvedOperations || []) argumentsList.push(`--approve-operation=${code}`);
  const result = spawn(process.execPath, [bridge, "project:run", operation.command, ...argumentsList], {
    cwd: context.projectRoot,
    env: {
      ...process.env,
      NODICS_PROJECT_ROOT: context.projectRoot,
      NODICS_FRAMEWORK_ROOT: context.frameworkRoot,
      NODICS_ENVIRONMENT: context.environmentCode,
      ENV: context.environmentCode,
      NODICS_ACCEPTANCE_COORDINATOR_RUN_ID: context.runId,
      NODICS_ACCEPTANCE_COORDINATOR_OPERATION_KEY: context.operationKey,
    },
    encoding: "utf8",
    maxBuffer: 1024 * 1024,
  });
  if (result.error) throw result.error;
  return { exitCode: result.status === null ? 1 : result.status, stdout: result.stdout, stderr: result.stderr };
}


export function classifyAcceptanceScenario({ execute, operationResults, scenarioDefinition }) {
  if (!execute) return ACCEPTANCE_STATUSES.NOT_RUN;
  if (operationResults.some(result => result.status === ACCEPTANCE_STATUSES.FAIL)) return ACCEPTANCE_STATUSES.FAIL;
  if (operationResults.some(result => result.status !== ACCEPTANCE_STATUSES.PASS)) return ACCEPTANCE_STATUSES.BLOCKED;
  if (!operationResults.length || scenarioDefinition.gap || scenarioDefinition.externalBoundary) return ACCEPTANCE_STATUSES.BLOCKED;
  return ACCEPTANCE_STATUSES.PASS;
}

/** Classifies an owner command by its exact process result. */
export function classifyAcceptanceOwnerOperation(operation, result) {
  const exitCode = Number.isInteger(result?.exitCode) ? result.exitCode : 1;
  if (exitCode === 0) return { status: ACCEPTANCE_STATUSES.PASS };
  return { status: ACCEPTANCE_STATUSES.FAIL };
}


/** Resolves only real, project-contained acceptance fixtures and executable adapters. */
export function acceptanceProjectFile(root, candidate, label) {
  if (typeof candidate !== 'string' || !candidate.trim()) throw new Error(`${label} must remain inside the selected project`);
  const resolved = path.resolve(root, candidate);
  const relative = path.relative(root, resolved);
  if (!candidate || relative.startsWith('..') || path.isAbsolute(relative)) throw new Error(`${label} must remain inside the selected project`);
  const realRoot = fs.realpathSync(root);
  const realFile = fs.realpathSync(resolved);
  const realRelative = path.relative(realRoot, realFile);
  if (realRelative !== relative) throw new Error(`${label} must not redirect through a symlink`);
  if (!fs.statSync(realFile).isFile()) throw new Error(`${label} must be a regular project file`);
  return realFile;
}

/** Loads only the caller-selected project contract; framework source contains no project operations. */
export function readAcceptanceSelection(projectRoot, selectionPath, maxBytes = toolingProperties.tooling.acceptance.writeRecoveryResilience.maxEvidenceBytes) {
  const file = acceptanceProjectFile(projectRoot, selectionPath, 'Selection');
  const stat = fs.statSync(file);
  if (!Number.isSafeInteger(maxBytes) || stat.size < 2 || stat.size > maxBytes) throw new Error('Selection must be a bounded JSON file');
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

/** Checks only the selected receiver input. The owner command must still validate its contents and current authority. */
export async function inspectAcceptanceProfile({ projectRoot, configuration }, operation, environmentCode, role) {
  const selections = operation.arguments.filter(argument => argument.startsWith("--acceptance="));
  if (selections.length !== 1 || !environmentCode || !role) {
    throw new Error("Acceptance requires an exact environment, receiver role and named profile");
  }
  const profile = selections[0].slice("--acceptance=".length);
  if (!/^[A-Za-z][A-Za-z0-9_]{0,127}$/.test(profile)) throw new Error("Invalid acceptance profile name");
  const { projectRuntimeAcceptance, readProjectEnvironmentConfiguration } = await import("./defaultProjectEnvironmentConfigurationService.mjs");
  const deployment = configuration ?? readProjectEnvironmentConfiguration(projectRoot, environmentCode);
  if (deployment.environment !== environmentCode) throw new Error("Acceptance environment differs from the selected deployment");
  const inputs = projectRuntimeAcceptance(projectRoot, deployment, { role }, process.env, [profile]);
  const selected = Object.hasOwn(inputs, profile) && inputs[profile];
  const ready = Boolean(selected && typeof selected === "object" && !Array.isArray(selected) && Object.keys(selected).length);
  return { ready, reasonCode: ready ? undefined : "ACCEPTANCE_PROFILE_REQUIRED", evidence: { profile } };
}

export async function runAcceptanceScenarios(parsed, selection, dependencies = {}) {
  const roots = dependencies.roots;
  if (!roots?.projectRoot || !roots?.frameworkRoot || !selection.environment) throw new Error("Explicit acceptance roots and environment required");
  const runReference = parsed.runId ? acceptanceDigest(parsed.runId).slice(0, 16) : null;
  const selectedDefinitions = parsed.scenarios.map(code => [code, selection.scenarios[code]]);
  const selectedOperations = [...new Set(selectedDefinitions.flatMap(([, definition]) => definition.operations))];
  const approved = new Set(parsed.approvals);
  const operationResults = {};
  const runOwner = dependencies.executeOperation || executeAcceptanceOwnerOperation;
  const executionPreflight = {};

  if (parsed.execute) {
    for (const code of selectedOperations) {
      const operation = selection.operations[code];
      if (!approved.has(code)) {
        executionPreflight[code] = { reason: `Missing explicit --approve=${code}.` };
      } else if (Object.hasOwn(operation, "sourcePrerequisite")) {
        throw new Error("Use an owner prerequisite instead of a fixed source assertion: " + code);
      } else if (operation.prerequisite) {
        const inspect = (dependencies.prerequisites || {})[operation.prerequisite];
        if (!inspect) throw new Error(`Unknown acceptance prerequisite: ${operation.prerequisite}`);
        const prerequisite = await inspect(roots, operation, parsed);
        if (prerequisite.ready !== true) executionPreflight[code] = {
          reason: prerequisite.reasonCode,
          prerequisiteEvidence: prerequisite.evidence,
        };
      }
    }
    // A shared command runs only once. Propagate a denial through all overlapping
    // scenarios before dispatch, regardless of their order on the command line.
    const blocked = Object.keys(executionPreflight);
    for (const blocker of blocked) {
      for (const [, definition] of selectedDefinitions) {
        if (!definition.operations.includes(blocker)) continue;
        for (const code of definition.operations) {
          if (executionPreflight[code]) continue;
          executionPreflight[code] = { reason: `Scenario preflight blocked before owner mutation: ${blocker}.` };
          blocked.push(code);
        }
      }
    }
  }

  for (const code of selectedOperations) {
    const operation = selection.operations[code];
    const operationKey = acceptanceDigest(`${selection.operationNamespace}|${selection.environment}|${parsed.runId || "dry-run"}|${code}`);
    if (!parsed.execute) {
      operationResults[code] = { code, owner: operation.owner, command: operation.command || null,
        adapter: operation.adapter || null,
        mutation: operation.mutation, operationKey, status: ACCEPTANCE_STATUSES.NOT_RUN,
        reason: "Dry run; no owner command executed." };
      continue;
    }
    if (executionPreflight[code]) {
      operationResults[code] = { code, owner: operation.owner, command: operation.command || null,
        adapter: operation.adapter || null,
        mutation: operation.mutation, operationKey, status: ACCEPTANCE_STATUSES.BLOCKED,
        ...executionPreflight[code] };
      continue;
    }
    const dependency = (operation.dependsOn || []).find(dependencyCode =>
      operationResults[dependencyCode]?.status !== ACCEPTANCE_STATUSES.PASS);
    if (dependency) {
      operationResults[code] = { code, owner: operation.owner, command: operation.command || null,
        adapter: operation.adapter || null,
        mutation: operation.mutation, operationKey, status: ACCEPTANCE_STATUSES.BLOCKED,
        reason: `Required prior operation did not pass: ${dependency}.` };
      continue;
    }
    try {
      const result = await runOwner(operation, { ...roots, runId: parsed.runId, operationKey, environmentCode: selection.environment });
      const exitCode = Number.isInteger(result?.exitCode) ? result.exitCode : 1;
      const classification = classifyAcceptanceOwnerOperation(operation, result);
      operationResults[code] = {
        code, owner: operation.owner, command: operation.command || null,
        adapter: operation.adapter || null, mutation: operation.mutation,
        operationKey, ...classification,
        exitCode,
        stdoutSha256: acceptanceDigest(result?.stdout || ""),
        stderrSha256: acceptanceDigest(result?.stderr || ""),
        stdout: redactAcceptanceText(result?.stdout),
        stderr: redactAcceptanceText(result?.stderr),
      };
    } catch (error) {
      operationResults[code] = {
        code, owner: operation.owner, command: operation.command || null,
        adapter: operation.adapter || null, mutation: operation.mutation,
        operationKey, status: ACCEPTANCE_STATUSES.FAIL, reason: redactAcceptanceText(error?.message || error),
      };
    }
  }

  const scenarios = selectedDefinitions.map(([code, definition]) => {
    const evidence = definition.operations.map(operationCode => operationResults[operationCode]);
    return {
      code,
      packets: definition.packets,
      status: classifyAcceptanceScenario({ execute: parsed.execute, operationResults: evidence, scenarioDefinition: definition }),
      ownerOperations: definition.operations,
      gap: definition.gap,
      externalBoundary: definition.externalBoundary,
    };
  });
  const summary = Object.values(ACCEPTANCE_STATUSES).reduce((counts, status) => {
    counts[status] = scenarios.filter(item => item.status === status).length;
    return counts;
  }, {});
  return {
    schemaVersion: "1.0.0",
    acceptance: selection.reportLabel,
    environment: selection.environment,
    mode: parsed.execute ? "EXECUTE" : "DRY_RUN",
    runReference,
    idempotency: "Owner suites retain operation semantics; this coordinator executes each approved command once and never retries.",
    externalProviderQualification: "REFUSED_BY_COORDINATOR",
    operations: selectedOperations.map(code => operationResults[code]),
    scenarios,
    summary,
  };
}


/** Restarts the selected topology once and waits for owner readiness, preserving failed-start evidence. */
export async function restartAcceptanceTopology(runtimeCodes, context, dependencies = {}) {
  if (!Array.isArray(runtimeCodes) || !runtimeCodes.length || runtimeCodes.some(code => typeof code !== 'string' || !code))
    throw new Error('Explicit acceptance runtime codes required');
  const limits = context.limits || toolingProperties.tooling.acceptance.writeRecoveryResilience;
  const topologyUrl = new URL('./defaultProjectTopologyService.mjs', import.meta.url);
  const topology = dependencies.topology || await import(topologyUrl.href);
  const assertReady = dependencies.assertReady || (() => topology.assertTopologyReadiness(runtimeCodes));
  const environment = { ...context.environment, NODICS_PROJECT_ROOT: context.projectRoot };
  const stop = dependencies.stop || (() => promisify(execFile)(process.execPath, [fileURLToPath(topologyUrl), 'stop'], {
    cwd: context.projectRoot, env: environment, timeout: limits.restartTimeoutMs, maxBuffer: limits.maxEvidenceBytes,
  }));
  const start = dependencies.start || (() => {
    const child = spawn(process.execPath, [fileURLToPath(topologyUrl), 'start'], {
      cwd: context.projectRoot, env: environment, detached: true, stdio: 'ignore',
    });
    child.unref();
    return { pid: child.pid, failure: new Promise((_resolve, reject) => {
      child.once('error', () => reject(new Error('Topology start failed during acceptance restart')));
      child.once('exit', () => reject(new Error('Topology supervisor exited during acceptance restart')));
    }) };
  });
  if (context.requireReadyBeforeStop !== false) await assertReady();
  await stop();
  const started = await start();
  const readiness = waitForAcceptanceReady({ probe: assertReady,
    isReady: result => Array.isArray(result) && result.length === runtimeCodes.length,
    timeoutMs: limits.restartTimeoutMs, intervalMs: limits.readinessIntervalMs, onReady: () => undefined,
    failureMessage: error => `Topology restart did not become ready: ${error?.message || 'unavailable'}` });
  if (started?.failure) await Promise.race([readiness, started.failure]); else await readiness;
  return { supervisorPid: typeof started === 'number' ? started : started?.pid };
}
