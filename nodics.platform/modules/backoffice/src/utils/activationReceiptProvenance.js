/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module backoffice/utils/activationReceiptProvenance
 * @description Projects a stored activation receipt against the exact nImport run in its original receiver and tenant.
 * @layer module
 * @owner backoffice
 * @override Preserve immutable history, original actor read admission and the cutoff at the recorded activation.
 */

module.exports = {
  /** Converts a receipt or owner timestamp to comparable milliseconds. Missing dates remain unverified. */
  timestamp: function (value) {
    if (value == null) return NaN;
    return new Date(value).getTime();
  },
  /** Reuses reads only within the current signed request and exact target. Owner failures leave the link unconfirmed. */
  readOnce: function (cache, pack, runId, read) {
    const key = JSON.stringify([pack.targetServer, pack.targetModule, pack.targetDatabase, pack.dataType, runId]);
    if (!cache.has(key)) cache.set(key, Promise.resolve().then(() => read(pack, runId)).catch(() => undefined));
    return cache.get(key);
  },
  /** Checks receiver-owned completion and exact release membership. A fallback also requires a matching installed version and checksum. */
  matchesRun: function (run, id, pack, tenant, installed) {
    if (!run || run.runId !== id || run.tenant !== tenant || run.status !== "COMPLETED" ||
        run.validationOnly !== false || run.failureCount !== 0 || run.dataType !== pack.dataType ||
        !Array.isArray(run.dataReleases)) return false;
    const members = run.dataReleases.filter(member => member.releaseCode === pack.packageCode);
    if (members.length !== 1 || (Number.isFinite(this.timestamp(pack.lastAttemptAt)) &&
        !(this.timestamp(run.finishedAt) <= this.timestamp(pack.lastAttemptAt)))) return false;
    return !installed || (members[0].version === installed.installedVersion &&
      members[0].checksum === installed.installedChecksum && this.timestamp(run.finishedAt) <= this.timestamp(pack.lastAttemptAt));
  },

  /** Returns a read-only projection. The original receipt can reference the last run of an older multi-release activation. */
  project: async function (receiptMap, tenant, cache, read) {
    const rows = await Promise.all(Object.entries(receiptMap).map(async ([key, pack]) => {
      const withoutLink = { ...pack, importRunId: undefined };
      if (pack.status !== "IMPORTED" || pack.releaseStatus !== "CURRENT" || !pack.targetServer) return [key, withoutLink];
      const original = pack.importRunId;
      if (typeof original === "string" && original &&
          this.matchesRun(await this.readOnce(cache, pack, original, read), original, pack, tenant)) return [key, pack];
      const catalogue = await this.readOnce(cache, pack, undefined, read);
      if (!Array.isArray(catalogue)) return [key, withoutLink];
      const candidates = catalogue.filter(item => item.releaseCode === pack.packageCode && item.dataType === pack.dataType);
      const installed = candidates[0];
      if (candidates.length !== 1 || installed.status !== "CURRENT" || typeof installed.lastRunId !== "string" || !installed.lastRunId ||
          !installed.installedVersion || !installed.installedChecksum ||
          !(this.timestamp(installed.installedAt) <= this.timestamp(pack.lastAttemptAt))) return [key, withoutLink];
      const run = await this.readOnce(cache, pack, installed.lastRunId, read);
      return [key, this.matchesRun(run, installed.lastRunId, pack, tenant, installed)
        ? { ...pack, importRunId: installed.lastRunId } : withoutLink];
    }));
    return Object.fromEntries(rows);
  },
};
