/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
"use strict";

const settings = require('./defaultCopilotKnowledgeSettingsService');

/** @module copilotKnowledge/service/DefaultCopilotKnowledgeModelService
 * @description Resolves explicitly eligible model fields against the active schema owner.
 * @layer service @owner copilotKnowledge
 * @override Preserve owner-advertised eligibility, employee authorization, scope and bounded reads.
 */
module.exports = {
  /** Returns one selection key per declared module and publication in this deployment. */
  modules: function (scope) {
    const topology = SERVICE.DefaultDeploymentModuleOwnershipService;
    const declarations = topology.runtimeTopology().filter(row =>
      row.projectCode === scope.projectCode && row.environmentCode === scope.environmentCode);
    const names = new Set(declarations.flatMap(row => row.modules));
    return [...names].sort().flatMap(moduleName =>
      topology.functionalModulePlacements(moduleName).filter(row =>
        row.projectCode === scope.projectCode && row.environment === scope.environmentCode)
        .flatMap(row => {
          const owner = NODICS.getRawModule?.(moduleName);
          const metadata = owner?.metaData?.nodics;
          if (Array.isArray(metadata?.owns) && !metadata.owns.includes("schema")) return [];
          const local = row.server === NODICS.getServerName();
          if (!local && metadata?.runtime?.router === false) return [];
          const schemas = local && NODICS.getModule?.(moduleName)?.rawSchema;
          if (schemas && !Object.values(schemas).some(schema => schema?.backoffice?.knowledgeFields?.length))
            return [];
          const label = metadata?.displayName || SERVICE.DefaultSchemaUtilityService.humanize(moduleName);
          return [{ moduleName, publication: row.publication, label }];
        }));
  },

  /** Resolves a single authority in the selected publication without browser-supplied routing. */
  owner: function (scope, selection) {
    const target = SERVICE.DefaultDeploymentModuleOwnershipService
      .functionalModuleReceiver(selection.moduleName, selection.publication);
    if (!target || target.projectCode !== scope.projectCode ||
        target.environment !== scope.environmentCode)
      throw new CLASSES.NodicsError("ERR_CPK_00027");
    return target;
  },

  /** Calls the canonical module owner with the original employee credential. */
  invoke: async function (request, target, operation, local, body = {}) {
    const transport = SERVICE.DefaultModuleService;
    const { moduleName, connectionName, publication, server, environment } = target;
    if (transport.isLocalModuleActive(moduleName, connectionName) &&
        server === NODICS.getServerName() && environment === NODICS.getSelectedEnvironmentName())
      return local({ ...request, moduleName });
    const targetAuthority = { publication, server, environment };
    const header = SERVICE.DefaultCopilotOrchestrationService.employeeExecutionHeaders(request);
    if (!/^Bearer \S+$/iu.test(header.Authorization || header.authorization || ""))
      throw new CLASSES.NodicsError("ERR_CPK_00027");
    const options = {
      moduleName, connectionName, targetAuthority,
      tenant: request.tenant,
      apiName: operation.path, apiVersion: operation.apiVersion,
      methodName: operation.method, secureTransport: { required: true },
      followRedirects: false, maxResponseBytes: 4 * 1024 * 1024,
      header, requestBody: body, maxAttempts: 1,
    };
    const owner = await transport.resolveRuntimeOwner(options);
    if (!owner?.endpoint)
      throw new CLASSES.NodicsError("ERR_CPK_00027");
    return transport.fetch(transport.buildRuntimeRegistryRequest(options, owner, header));
  },

  /** Returns only owner-admitted models and scalar fields present in the current descriptor. */
  descriptors: async function (request, scope, selection) {
    const target = this.owner(scope, selection);
    const response = await this.invoke(
      request, target, { path: "/schemas", method: "GET", apiVersion: "v0" },
      local => SERVICE.DefaultSchemaUtilityService.listSchemas(local),
    );
    const database = SERVICE.DefaultCopilotDatabaseSourceService;
    const { moduleName, schemas } = database.responseData(response);
    if (moduleName !== target.moduleName || !Array.isArray(schemas) ||
        schemas.length > 1000 || new Set(schemas.map(row => row.schemaName)).size !== schemas.length)
      throw new CLASSES.NodicsError("ERR_CPK_00027");
    return schemas.filter(row =>
      row.moduleName === moduleName &&
      /^[A-Za-z][A-Za-z0-9_]{0,127}$/.test(row.schemaName) &&
      Array.isArray(row.knowledgeFields) && row.knowledgeFields.length > 0 &&
      row.operations?.includes("search") && database.searchOperation(row),
    );
  },

  /** Returns only identifiers and display metadata for authorized fields. */
  candidates: async function (request, scope, selection) {
    const descriptors = await this.descriptors(request, scope, selection);
    return descriptors.map(model => ({
      schemaName: model.schemaName,
      label: model.label,
      fields: SERVICE.DefaultCopilotDatabaseSourceService.inspectionFields(model)
        .filter(field => model.knowledgeFields.includes(field.name))
        .map(({ name, label, type }) => ({ name, label, type })),
    })).filter(model => model.fields.length > 0);
  },

  /** Revalidates exact selected fields and stable record paging from the effective owner schema. */
  readDescriptor: async function (request, scope, selection) {
    const model = (await this.descriptors(request, scope, selection))
      .find(item => item.schemaName === selection.schemaName);
    if (!model) throw new CLASSES.NodicsError("ERR_CPK_00027");
    const visible = new Set(SERVICE.DefaultCopilotDatabaseSourceService
      .inspectionFields(model).map(field => field.name));
    if (selection.fields.some(field => !model.knowledgeFields.includes(field) || !visible.has(field)))
      throw new CLASSES.NodicsError("ERR_CPK_00027");
    return model;
  },

  /** Reads bounded approved fields through the existing safe-query policy. Records never leave their scope. */
  read: async function (request, scope, selection, configuration) {
    const maximumRows = Math.min(settings.current().bound('ingestion', 'maximumFilesPerSource', configuration), 5000);
    const maximumBytes = settings.current().bound('ingestion', 'maximumSourceBytes', configuration);
    const maximumFileBytes = settings.current().bound('ingestion', 'maximumFileBytes', configuration);
    const model = await this.readDescriptor(request, scope, selection);
    const target = this.owner(scope, selection);
    const database = SERVICE.DefaultCopilotDatabaseSourceService;
    const operation = database.searchOperation(model);
    const fields = database.inspectionFields(model);
    const primary = fields.find(field => field.primary) ||
      fields.find(field => field.name === "code" && model.displayProperty === "code");
    const query = model.queryCapabilities;
    const pageSize = Math.max(0, ...((query?.allowedPageSizes || [])
      .filter(size => Number.isSafeInteger(size) && size > 0 && size <= 100)));
    if (!primary || !query?.sortableFields?.includes(primary.name) || !pageSize)
      throw new CLASSES.NodicsError("ERR_CPK_00027");

    const documents = [];
    const seen = new Set();
    let totalCount;
    let bytes = 0;
    for (let pageNumber = 1; totalCount === undefined || seen.size < totalCount; pageNumber += 1) {
      const body = { pageNumber, pageSize, sort: { field: primary.name, direction: "ASC" } };
      const response = await this.invoke(request, target, operation, local =>
        SERVICE.DefaultSchemaSafeQueryService.searchGenerated({
          ...local, schemaName: model.schemaName, browserQuery: body,
          generatedServiceName: "Default" + model.schemaName[0].toUpperCase() +
            model.schemaName.slice(1) + "Service",
        }), body);
      const page = database.responseData(response);
      totalCount ??= page.totalCount;
      if (!Number.isSafeInteger(totalCount) || totalCount < 0 || totalCount > maximumRows ||
          page.totalCount !== totalCount || page.pageNumber !== pageNumber ||
          page.pageSize !== pageSize || !Array.isArray(page.records) ||
          page.records.length !== Math.min(pageSize, totalCount - seen.size))
        throw new CLASSES.NodicsError("ERR_CPK_00027");
      for (const record of page.records) {
        const identity = record?.[primary.name];
        if (typeof identity !== "string" || !/^[A-Za-z0-9][A-Za-z0-9._-]{0,191}$/.test(identity) ||
            seen.has(identity))
          throw new CLASSES.NodicsError("ERR_CPK_00027");
        seen.add(identity);
        const values = selection.fields.flatMap(name => {
          const value = Object.hasOwn(record, name) ? record[name] : undefined;
          if (value == null) return [];
          if (!(typeof value === "string" || typeof value === "boolean" || Number.isFinite(value)))
            throw new CLASSES.NodicsError("ERR_CPK_00027");
          return [name + ": " + value];
        });
        if (!values.length) continue;
        const content = values.join("\n");
        const size = Buffer.byteLength(content);
        bytes += size;
        if (size > maximumFileBytes || bytes > maximumBytes)
          throw new CLASSES.NodicsError("ERR_CPK_00027");
        documents.push({ relativePath: model.schemaName + "/" + identity, content });
      }
    }
    return documents;
  },
};
