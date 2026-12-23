/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

const fs = require('fs');
const path = require('path');
const _ = require('lodash');

/**
 * @module nRouter/service/tooling/defaultOpenapiContractGeneratorService
 * @description Generates an OpenAPI contract from the effective layered router and schema definitions for a selected Nodics server or node.
 * @layer service
 * @owner router
 * @override Projects may explicitly replace the `docs:openapi` tooling command or extend effective router/schema definitions through normal module hierarchy.
 */

const frameworkRootDir = path.resolve(__dirname, '../../../..');
const config = require(path.join(frameworkRootDir, 'nConfig'));
const env = require(path.join(frameworkRootDir, '..', 'env'));

/**
 * Resolves module roots for OpenAPI generation from the same repository/customer topology used by lifecycle builds.
 *
 * @returns {Object} Nodics home and module-root options for `config.prepareBuild`.
 */

let exportedService;
module.exports = exportedService = {
    /**
     * Read a named CLI argument with its fallback.
     * @param {Array} args Command-line arguments.
     * @param {string} name Selection name.
     * @param {*} defaultValue Value when the option is absent.
     * @returns {*} Explicit option value or the supplied default.
     */
    readOption: function (args, name, defaultValue) {
        const prefix = name + '=';
        const match = args.find(arg => arg.indexOf(prefix) === 0);
        if (!match) {
            return defaultValue;
        }
        return match.slice(prefix.length);
    },

    /**
     * Resolve a boolean CLI option without treating the string false as enabled.
     * @param {Array} args Command-line arguments.
     * @param {string} name Selection name.
     * @param {*} defaultValue Value when the option is absent.
     * @returns {boolean}
     */
    readBooleanOption: function (args, name, defaultValue) {
        if (args.includes(name)) {
            return true;
        }
        if (args.includes(name.replace('--', '--no-'))) {
            return false;
        }
        return defaultValue;
    },

    /**
     * Identify the project and Framework roots for schema generation.
     * @param {Array} [args] Command-line arguments.
     * @returns {Object}
     * @throws {Error} Select --server for project OpenAPI generation.
     */
    resolveRuntimeRoots: function (args = []) {
        const commandHome = path.resolve(process.env.NODICS_HOME || process.cwd());
        const customHome = process.env.CUSTOM_HOME ? path.resolve(process.env.CUSTOM_HOME) : commandHome;
        const packagePath = path.join(commandHome, 'package.json');
        if (fs.existsSync(packagePath)) {
            const packageJson = require(packagePath);
            if (packageJson.nodics && packageJson.nodics.kind === 'application') {
                const runtime = require(
                    path.join(frameworkRootDir, 'nTooling/src/service/project/defaultProjectRuntimeStartService')
                );
                const environment = Object.assign({}, process.env);
                const selectedEnvironment = this.readOption(
                    args,
                    '--environment',
                    this.readOption(args, '--env', environment.ENV || environment.E)
                );
                if (selectedEnvironment) {
                    environment.ENV = selectedEnvironment;
                    environment.E = selectedEnvironment;
                }
                const serverCode = this.readOption(args, '--server', environment.S || environment.SERVER);
                if (!serverCode) throw new Error('Select --server for project OpenAPI generation');
                runtime.readManifest(commandHome);
                const server = runtime.resolveServer(commandHome, serverCode, environment);
                const framework = runtime.resolveFrameworkRoot(commandHome, environment);
                return {
                    NODICS_HOME: runtime.packageRoot(framework, 'nodics.foundation'),
                    CUSTOM_HOME: commandHome,
                    MODULE_ROOTS: runtime.resolveModuleRoots(commandHome, framework, server),
                    defaultEnvironment: server.environment,
                    defaultServer: server.server,
                };
            }

            if (packageJson.name === 'nodics.ai' && Array.isArray(packageJson.workspaces)) {
                const workspaceRoots = packageJson.workspaces.map(workspaceName =>
                    path.resolve(commandHome, workspaceName)
                );
                return {
                    NODICS_HOME: path.resolve(commandHome, 'nodics.foundation'),
                    CUSTOM_HOME: customHome,
                    MODULE_ROOTS: workspaceRoots.includes(customHome)
                        ? workspaceRoots
                        : workspaceRoots.concat([customHome]),
                };
            }
        }
        return {
            NODICS_HOME: commandHome,
            CUSTOM_HOME: customHome,
            MODULE_ROOTS: commandHome === customHome ? [commandHome] : [commandHome, customHome],
        };
    },

    /**
     * Supply a missing runtime argument without replacing an explicit selection.
     * @param {string} prefix Argument prefix.
     * @param {*} value Input value.
     * @returns {void}
     * @sideEffects Appends the selection to process.argv only when absent.
     */
    ensureRuntimeArgument: function (prefix, value) {
        if (!value) {
            return;
        }
        const hasArg = process.argv.some(arg => arg.indexOf(prefix + '=') === 0);
        if (!hasArg) {
            process.argv.push(prefix + '=' + value);
        }
    },

    /**
     * Copy the supplied definition before applying OpenAPI changes.
     * @param {*} value Input value.
     * @returns {Object}
     */
    clone: function (value) {
        return _.merge({}, value || {});
    },

    /**
     * Capitalize words for generated operation labels.
     * @param {*} value Input value.
     * @returns {string}
     */
    upperCaseEachWord: function (value) {
        return String(value || '')
            .split(/[-_\s]+/)
            .filter(Boolean)
            .map(part => {
                return part.charAt(0).toUpperCase() + part.slice(1);
            })
            .join('');
    },

    /**
     * Replace every occurrence of a literal token.
     * @param {*} value Input value.
     * @param {string} search Literal text to find.
     * @param {string} replacement Substitution text.
     * @returns {string}
     */
    replaceAll: function (value, search, replacement) {
        return String(value || '')
            .split(search)
            .join(replacement);
    },

    /**
     * Convert route parameter markers to OpenAPI path placeholders.
     * @param {string} url Endpoint path.
     * @returns {string}
     */
    toOpenApiPath: function (url) {
        return String(url || '').replace(/:([A-Za-z0-9_]+)/g, '{$1}');
    },

    /**
     * Describe required path variables in template order.
     * @param {string} openApiPath Templated route path.
     * @returns {Array}
     */
    getPathParameters: function (openApiPath) {
        const parameters = [];
        const pattern = /\{([^}]+)\}/g;
        let match;
        while ((match = pattern.exec(openApiPath)) !== null) {
            parameters.push({
                name: match[1],
                in: 'path',
                required: true,
                schema: {
                    type: 'string',
                },
            });
        }
        return parameters;
    },

    /**
     * Describe request credentials required by the route.
     * @param {Object} route Route definition.
     * @returns {Array}
     */
    getSecurityParameters: function (route) {
        if (!route.secured) {
            return [];
        }
        return [
            {
                name: 'x-enterprise-code',
                in: 'header',
                required: false,
                description:
                    'Enterprise code used for tenant resolution where API-key or login based flows require it. Legacy entCode header is deprecated.',
                schema: {
                    type: 'string',
                },
            },
        ];
    },

    /**
     * Map the owner’s declared request parameters to OpenAPI fields.
     * @param {Object} route Route definition.
     * @returns {Array}
     */
    getDeclaredParameters: function (route) {
        const declared = route.parameters || (route.help && route.help.parameters) || [];
        if (Array.isArray(declared))
            return declared.map(parameter => (this.clone || exportedService.clone).call(this, parameter));
        return Object.keys(declared).map(name => {
            const definition = declared[name];
            if (definition && typeof definition === 'object') {
                return Object.assign(
                    { name: name, in: definition.in || 'query', required: !!definition.required },
                    definition
                );
            }
            return {
                name: name,
                in: 'query',
                required: false,
                description: String(definition),
                schema: { type: 'string' },
            };
        });
    },

    /**
     * Deduplicate operation parameters by location and name.
     * @param {*} parameters Declared and derived fields.
     * @returns {Array}
     */
    mergeParameters: function (parameters) {
        const merged = new Map();
        parameters.forEach(parameter => {
            if (!parameter || !parameter.name || !parameter.in) return;
            if (parameter.in === 'path') parameter.required = true;
            merged.set(parameter.in + ':' + parameter.name, parameter);
        });
        return Array.from(merged.values());
    },

    /**
     * Check whether the HTTP verb accepts a body.
     * @param {string} method HTTP verb.
     * @returns {boolean}
     */
    hasBody: function (method) {
        return ['post', 'put', 'patch', 'delete'].includes(String(method || '').toLowerCase());
    },

    /**
     * Translate a Nodics field type to the matching JSON schema type.
     * @param {string} type Nodics property type.
     * @returns {string}
     */
    toJsonSchemaType: function (type) {
        const normalized = String(type || 'object').toLowerCase();
        if (['string', 'object', 'array', 'number', 'integer', 'boolean'].includes(normalized)) {
            return normalized;
        }
        if (['int', 'long'].includes(normalized)) {
            return 'integer';
        }
        if (['bool'].includes(normalized)) {
            return 'boolean';
        }
        if (['date', 'datetime', 'objectid'].includes(normalized)) {
            return 'string';
        }
        return 'object';
    },

    /**
     * Resolve the optional OpenAPI format for a field type.
     * @param {string} type Nodics property type.
     * @returns {string|undefined}
     */
    toJsonSchemaFormat: function (type) {
        const normalized = String(type || '').toLowerCase();
        if (normalized === 'date' || normalized === 'datetime') {
            return 'date-time';
        }
        return undefined;
    },

    /**
     * Project an attribute and its reference metadata into a schema field.
     * @param {Object} propertyDefinition Attribute metadata.
     * @param {Object} referenceDefinition Linked model metadata.
     * @returns {Object}
     */
    createSchemaProperty: function (propertyDefinition, referenceDefinition) {
        const property = {};
        // Nodics and MongoDB represent the optional null alternative as a type array.
        if (Array.isArray(propertyDefinition.type)) {
            const types = [...new Set(propertyDefinition.type)];
            const values = types.filter(type => type !== 'null');
            if (types.includes('null') && values.length === 1) {
                propertyDefinition = { ...propertyDefinition, type: values[0], nullable: true };
            }
        }
        if (propertyDefinition.enum && Array.isArray(propertyDefinition.enum)) {
            property.type = (this.toJsonSchemaType || exportedService.toJsonSchemaType).call(
                this,
                propertyDefinition.type || typeof propertyDefinition.enum[0]
            );
            property.enum = propertyDefinition.enum;
        } else {
            property.type = (this.toJsonSchemaType || exportedService.toJsonSchemaType).call(
                this,
                propertyDefinition.type
            );
        }
        const format = (this.toJsonSchemaFormat || exportedService.toJsonSchemaFormat).call(
            this,
            propertyDefinition.type
        );
        if (format) {
            property.format = format;
        }
        if (property.type === 'array') {
            property.items = propertyDefinition.items
                ? (this.createSchemaProperty || exportedService.createSchemaProperty).call(
                      this,
                      propertyDefinition.items
                  )
                : {};
        }
        if (property.type === 'object' && propertyDefinition.properties) {
            property.properties = {};
            Object.keys(propertyDefinition.properties).forEach(name => {
                property.properties[name] = (this.createSchemaProperty || exportedService.createSchemaProperty).call(
                    this,
                    propertyDefinition.properties[name]
                );
            });
        }
        if (propertyDefinition.description) {
            property.description = propertyDefinition.description;
        }
        if (propertyDefinition.default !== undefined && typeof propertyDefinition.default !== 'function') {
            property.default = propertyDefinition.default;
        }
        [
            'example',
            'minimum',
            'maximum',
            'minLength',
            'maxLength',
            'pattern',
            'readOnly',
            'writeOnly',
            'nullable',
        ].forEach(name => {
            if (propertyDefinition[name] !== undefined) {
                property[name] = propertyDefinition[name];
            }
        });
        if (referenceDefinition && referenceDefinition.enabled) {
            property['x-nodics-reference'] = (this.clone || exportedService.clone).call(this, referenceDefinition);
        }
        return property;
    },

    /**
     * Infer a schema recursively from an example value.
     * @param {*} value Input value.
     * @returns {Object}
     */
    inferExampleSchema: function (value) {
        if (Array.isArray(value)) {
            return {
                type: 'array',
                items:
                    value.length > 0
                        ? (this.inferExampleSchema || exportedService.inferExampleSchema).call(this, value[0])
                        : {},
            };
        }
        if (value && typeof value === 'object') {
            const properties = {};
            Object.keys(value).forEach(name => {
                properties[name] = (this.inferExampleSchema || exportedService.inferExampleSchema).call(
                    this,
                    value[name]
                );
            });
            return { type: 'object', properties: properties };
        }
        if (typeof value === 'boolean') return { type: 'boolean', example: value };
        if (typeof value === 'number') return { type: Number.isInteger(value) ? 'integer' : 'number', example: value };
        return { type: 'string', description: typeof value === 'string' ? value : undefined };
    },

    /**
     * Choose the request model for the selected CRUD operation.
     * @param {Object} route Route definition.
     * @returns {Object|undefined}
     */
    createCrudRequestSchema: function (route) {
        const componentName = route['x-nodics'] && route['x-nodics'].schemaComponentName;
        if (!componentName) return undefined;
        const model = { $ref: '#/components/schemas/' + componentName };
        if (route.operation === 'saveAll') return { type: 'array', items: model };
        if (route.operation === 'update') return { oneOf: [model, { type: 'array', items: model }] };
        if (route.operation === 'save') return model;
        return undefined;
    },

    /**
     * Build an owner-qualified schema component from effective attributes.
     * @param {string} moduleName Module identifier.
     * @param {string} schemaName Registered model name.
     * @param {Object} schemaObject Model definition.
     * @returns {Object}
     */
    createSchemaComponent: function (moduleName, schemaName, schemaObject) {
        const required = [];
        const properties = {};
        Object.keys(schemaObject.definition || {}).forEach(propertyName => {
            const propertyDefinition = schemaObject.definition[propertyName] || {};
            properties[propertyName] = (this.createSchemaProperty || exportedService.createSchemaProperty).call(
                this,
                propertyDefinition,
                schemaObject.refSchema && schemaObject.refSchema[propertyName]
            );
            if (propertyDefinition.required) {
                required.push(propertyName);
            }
        });
        const schema = {
            type: 'object',
            description:
                schemaObject.description || 'Nodics schema `' + schemaName + '` owned by module `' + moduleName + '`.',
            properties: properties,
            'x-nodics': {
                moduleName: moduleName,
                schemaName: schemaName,
                model: !!schemaObject.model,
                routerEnabled: !!(schemaObject.router && schemaObject.router.enabled),
                serviceEnabled: !!(schemaObject.service && schemaObject.service.enabled),
                tenants: schemaObject.tenants || [],
            },
        };
        if (required.length > 0) {
            schema.required = required;
        }
        return schema;
    },

    /**
     * Construct the operation body when its route accepts one.
     * @param {Object} route Route definition.
     * @returns {Object|undefined}
     */
    createRequestBody: function (route) {
        if (!(this.hasBody || exportedService.hasBody).call(this, route.method)) {
            return undefined;
        }
        if (route.requestBody) return (this.clone || exportedService.clone).call(this, route.requestBody);
        const helpBody = route.help && route.help.body;
        const schema =
            (this.createCrudRequestSchema || exportedService.createCrudRequestSchema).call(this, route) ||
            (helpBody ? this.inferExampleSchema(helpBody) : undefined);
        if (!schema) return undefined;
        return {
            required: false,
            content: {
                'application/json': {
                    schema: schema,
                },
            },
        };
    },

    /**
     * Describe the route’s response variants.
     * @param {Object} route Route definition.
     * @returns {Object}
     */
    createResponses: function (route) {
        if (route.responses) return (this.clone || exportedService.clone).call(this, route.responses);
        if (route.responseHandler === 'fileDownloadResponseHandler') {
            return {
                200: {
                    description: 'Downloadable file.',
                    content: { 'application/octet-stream': { schema: { type: 'string', format: 'binary' } } },
                },
                default: { $ref: '#/components/responses/NodicsError' },
            };
        }
        return {
            200: { $ref: '#/components/responses/NodicsSuccess' },
            default: { $ref: '#/components/responses/NodicsError' },
        };
    },

    /**
     * Combine parameters, responses and body into one OpenAPI operation.
     * @param {Object} route Route definition.
     * @returns {Object}
     */
    createOperation: function (route) {
        const openApiPath = (this.toOpenApiPath || exportedService.toOpenApiPath).call(this, route.url);
        const parameters = (this.mergeParameters || exportedService.mergeParameters).call(
            this,
            this.getPathParameters(openApiPath).concat(
                this.getDeclaredParameters(route),
                this.getSecurityParameters(route)
            )
        );
        const operation = {
            operationId: route.routerName,
            summary:
                route.summary ||
                (route.operation ? route.operation + ' via ' + (route.controller || route.handler) : route.routerName),
            description:
                route.description ||
                (route.help && route.help.message
                    ? route.help.message
                    : 'Nodics route generated from the active module hierarchy.'),
            tags: route.tags || [route.moduleName],
            parameters: parameters,
            responses: (this.createResponses || exportedService.createResponses).call(this, route),
            'x-nodics': route['x-nodics'],
        };
        const requestBody = (this.createRequestBody || exportedService.createRequestBody).call(this, route);
        if (requestBody) {
            operation.requestBody = requestBody;
        }
        if (route.secured) {
            operation.security = [
                {
                    bearerAuth: [],
                },
                {
                    apiKeyAuth: [],
                },
            ];
        } else {
            // Override any document-wide authentication. Owner permission labels remain descriptive.
            operation.security = [];
        }
        return operation;
    },

    /**
     * Insert the operation under its normalized path and HTTP verb.
     * @param {Object} paths Destination path map.
     * @param {Object} route Route definition.
     * @returns {void}
     */
    addRoute: function (paths, route) {
        if (!route || !route.url || !route.method || route.active === false) {
            return;
        }
        const openApiPath = (this.toOpenApiPath || exportedService.toOpenApiPath).call(this, route.url);
        const method = String(route.method).toLowerCase();
        if (!paths[openApiPath]) {
            paths[openApiPath] = {};
        }
        const incoming = (this.createOperation || exportedService.createOperation).call(this, route);
        if (paths[openApiPath][method]) {
            const existing = paths[openApiPath][method];
            const existingMetadata = existing['x-nodics'] || {};
            const incomingMetadata = route['x-nodics'] || {};
            const comparable = operation =>
                JSON.stringify({
                    summary: operation.summary,
                    description: operation.description,
                    parameters: operation.parameters,
                    requestBody: operation.requestBody,
                    responses: operation.responses,
                    security: operation.security,
                });
            const runtimeContract = metadata => ({
                controller: metadata.controller,
                handler: metadata.controller ? undefined : metadata.handler,
                operation: metadata.operation,
                runtimeCallerModule: metadata.runtimeCallerModule,
                publicAccess: metadata.publicAccess === true,
                publicProbe: metadata.publicProbe === true,
                accessGroups: metadata.accessGroups || [],
                permission: metadata.permission,
                permissions: metadata.permissions || [],
                permissionConfig: metadata.permissionConfig || [],
                apiExposure: metadata.apiExposure,
                requestPrivacy: metadata.requestPrivacy,
                authTokenTypes: metadata.authTokenTypes || [],
                schemaGoverned: Boolean(metadata.schemaGoverned),
                bodyParserHandler: metadata.bodyParserHandler || 'jsonBodyParserHandler',
                jsonBodyLimit: metadata.jsonBodyLimit,
                responseHandler: metadata.responseHandler || 'jsonResponseHandler',
                cache: metadata.cache || {},
            });
            const equivalent =
                comparable(existing) === comparable(incoming) &&
                _.isEqual(runtimeContract(existingMetadata), runtimeContract(incomingMetadata));
            if (equivalent) {
                existingMetadata.duplicateDeclarations = existingMetadata.duplicateDeclarations || [];
                existingMetadata.duplicateDeclarations.push({
                    moduleName: incomingMetadata.moduleName,
                    routerName: incomingMetadata.routerName,
                    source: incomingMetadata.source,
                });
                return;
            }
            throw new Error(
                'Duplicate effective route for ' +
                    method.toUpperCase() +
                    ' ' +
                    openApiPath +
                    ': ' +
                    existing.operationId +
                    ' and ' +
                    route.routerName
            );
        }
        paths[openApiPath][method] = incoming;
    },

    /**
     * Prepare a generated schema route for publication in the contract.
     * @param {Object} options Operation options.
     * @returns {Object}
     */
    prepareDefaultRoute: function (options) {
        const definition = (this.clone || exportedService.clone).call(this, options.routerDef);
        require('../router/defaultRouterOperationService').isPrivateRoute(definition);
        const schemaName = options.schemaName;
        const schemaObject = options.schemaObject;
        definition.method = String(definition.method || '').toLowerCase();
        definition.key = (this.replaceAll || exportedService.replaceAll).call(
            this,
            definition.key,
            'schemaName',
            String(options.alias || schemaName).toLowerCase()
        );
        definition.controller = (this.replaceAll || exportedService.replaceAll).call(
            this,
            definition.controller,
            'ctrlName',
            this.upperCaseEachWord(schemaName) + 'Controller'
        );
        definition.apiVersion = definition.apiVersion || 'v0';
        definition.url =
            '/' + options.contextRoot + '/' + options.urlPrefix + '/' + definition.apiVersion + definition.key;
        definition.active = definition.active === undefined ? true : definition.active;
        definition.moduleName = options.moduleName;
        definition.schemaGoverned =
            options.groupName === 'schemaOperations' && Boolean(schemaObject.router && schemaObject.router.groups);
        definition.prefix = schemaName + '_' + options.routerName;
        definition.routerName = (options.moduleName + '_' + schemaName + '_' + options.routerName).toLowerCase();
        definition.cache = _.merge({}, definition.cache || {});
        if (options.routerLevelCache && options.routerLevelCache[definition.method]) {
            definition.cache = _.merge(definition.cache, options.routerLevelCache[definition.method]);
        }
        definition['x-nodics'] = {
            source: 'schema-generated',
            schemaGoverned: definition.schemaGoverned,
            moduleName: options.moduleName,
            schemaOwner: options.schemaOwner,
            schemaName: schemaName,
            schemaComponentName: options.schemaComponentName,
            routerName: options.routerName,
            controller: definition.controller,
            operation: definition.operation,
            accessGroups: definition.accessGroups || [],
            cache: definition.cache,
            active: definition.active,
            permission: definition.permission,
            permissions: definition.permissions || [],
            permissionConfig: definition.permissionConfig || [],
            runtimeCallerModule: definition.runtimeCallerModule,
            bodyParserHandler: definition.bodyParserHandler,
            jsonBodyLimit: definition.jsonBodyLimit,
            apiExposure: definition.apiExposure,
            requestPrivacy: definition.requestPrivacy,
            authTokenTypes: definition.authTokenTypes || [],
            responseHandler: definition.responseHandler,
            publicAccess: definition.publicAccess === true || undefined,
            publicProbe: definition.publicProbe === true || undefined,
            routerAlias: schemaObject.router && schemaObject.router.alias,
        };
        return definition;
    },

    /**
     * Check router eligibility before exposing a configured operation.
     * @param {string} routerName Registered route group.
     * @param {Object} routerDef Resolved route metadata.
     * @returns {boolean}
     */
    isValidRoute: function (routerName, routerDef) {
        if (routerDef && routerDef.accessGroups && routerDef.accessGroups.length > 0) {
            return true;
        }
        throw new CLASSES.NodicsError('Invalid router definition: accessGroups is not valid for: ' + routerName);
    },

    /**
     * Map a configured router entry into an operation definition.
     * @param {Object} options Operation options.
     * @returns {Object}
     */
    prepareConfiguredRoute: function (options) {
        const definition = (this.clone || exportedService.clone).call(this, options.routerDef);
        require('../router/defaultRouterOperationService').isPrivateRoute(definition);
        definition.method = String(definition.method || '').toLowerCase();
        definition.apiVersion = definition.apiVersion || 'v0';
        definition.url =
            '/' + options.contextRoot + '/' + options.urlPrefix + '/' + definition.apiVersion + definition.key;
        definition.active = definition.active === undefined ? true : definition.active;
        definition.moduleName = options.moduleName;
        definition.prefix = options.routerName;
        // A configured router name is only unique inside its route group. Include
        // the group identity so sibling business journeys may consistently expose
        // operations such as `create`, `status`, or `cancelDraft` without producing
        // an invalid OpenAPI document.
        definition.routerName = (options.moduleName + '_' + options.groupName + '_' + options.routerName).toLowerCase();
        definition['x-nodics'] = {
            source: options.source,
            moduleName: options.moduleName,
            routerGroup: options.groupName,
            routerName: options.routerName,
            controller: definition.controller,
            handler: definition.handler,
            operation: definition.operation,
            accessGroups: definition.accessGroups || [],
            cache: definition.cache || {},
            active: definition.active,
            permission: definition.permission,
            permissions: definition.permissions || [],
            permissionConfig: definition.permissionConfig || [],
            runtimeCallerModule: definition.runtimeCallerModule,
            bodyParserHandler: definition.bodyParserHandler,
            jsonBodyLimit: definition.jsonBodyLimit,
            apiExposure: definition.apiExposure,
            requestPrivacy: definition.requestPrivacy,
            authTokenTypes: definition.authTokenTypes || [],
            responseHandler: definition.responseHandler,
            publicProbe: definition.publicProbe === true,
            publicAccess: definition.publicAccess === true,
        };
        return definition;
    },

    /**
     * Append generated CRUD paths for the effective model.
     * @param {Object} paths Destination path map.
     * @param {Object} options Operation options.
     * @returns {void}
     */
    addDefaultRoutes: function (paths, options) {
        const routerOwner =
            (typeof SERVICE !== 'undefined' && SERVICE.DefaultRouterService) ||
            require('../router/defaultRouterService');
        routerOwner.selectDefaultRouterGroups(options.schemaObject, options.routers).forEach(groupName => {
            if (groupName === 'options') {
                return;
            }
            Object.keys(options.routers.default[groupName] || {}).forEach(routerName => {
                if (routerName === 'options') {
                    return;
                }
                (this.isValidRoute || exportedService.isValidRoute).call(
                    this,
                    routerName,
                    options.routers.default[groupName][routerName]
                );
                (this.addRoute || exportedService.addRoute).call(
                    this,
                    paths,
                    this.prepareDefaultRoute(
                        Object.assign({}, options, {
                            routerDef: options.routers.default[groupName][routerName],
                            routerName: routerName,
                            groupName: groupName,
                        })
                    )
                );
            });
        });
    },

    /**
     * Append eligible explicitly registered paths.
     * @param {Object} paths Destination path map.
     * @param {Object} options Operation options.
     * @returns {void}
     */
    addConfiguredRoutes: function (paths, options) {
        Object.keys(options.routeGroup || {}).forEach(groupName => {
            if (groupName === 'options') {
                return;
            }
            Object.keys(options.routeGroup[groupName] || {}).forEach(routerName => {
                if (routerName === 'options') {
                    return;
                }
                (this.isValidRoute || exportedService.isValidRoute).call(
                    this,
                    routerName,
                    options.routeGroup[groupName][routerName]
                );
                (this.addRoute || exportedService.addRoute).call(
                    this,
                    paths,
                    this.prepareConfiguredRoute(
                        Object.assign({}, options, {
                            routerDef: options.routeGroup[groupName][routerName],
                            groupName: groupName,
                            routerName: routerName,
                        })
                    )
                );
            });
        });
    },

    /**
     * Check route group activation against the included module set.
     * @param {*} routeGroup Route activation definition.
     * @param {string} moduleName Module identifier.
     * @returns {boolean}
     */
    isConfiguredRouteGroupEnabled: function (routeGroup, moduleName) {
        if (!routeGroup) return false;
        return Object.keys(routeGroup).some(groupName => {
            if (groupName === 'options') return false;
            const group = routeGroup[groupName];
            const groupOptions = (group && group.options) || {};
            return !Array.isArray(groupOptions.targetModules) || groupOptions.targetModules.includes(moduleName);
        });
    },

    /**
     * Combine default and configured operations into the document path map.
     * @param {Object} rawRouters Effective route map.
     * @param {Object} rawSchema Effective schema map.
     * @param {*} components Reusable OpenAPI components.
     * @returns {Object}
     */
    collectRoutes: function (rawRouters, rawSchema, components) {
        const paths = {};
        const modules = NODICS.getModules();
        const contextRoot = CONFIG.get('servers').options.contextRoot;
        const routerLevelCacheConfig = CONFIG.get('cache').routerLevelCache || {};

        Object.keys(modules || {}).forEach(moduleName => {
            const moduleObject = modules[moduleName];
            if (!UTILS.isRouterEnabled(moduleName)) {
                return;
            }
            const urlPrefix = moduleObject.metaData.prefix || moduleName;
            Object.keys(moduleObject.rawSchema || {}).forEach(schemaName => {
                const schemaObject = moduleObject.rawSchema[schemaName];
                if (
                    schemaObject.service &&
                    schemaObject.service.enabled &&
                    schemaObject.router &&
                    schemaObject.router.enabled &&
                    (!schemaObject.router.target || schemaObject.router.target === moduleName)
                ) {
                    (this.addDefaultRoutes || exportedService.addDefaultRoutes).call(this, paths, {
                        routers: rawRouters,
                        contextRoot: contextRoot,
                        urlPrefix: urlPrefix,
                        moduleName: moduleName,
                        schemaOwner: moduleName,
                        schemaName: schemaName,
                        schemaObject: schemaObject,
                        alias: schemaObject.router.alias || schemaName,
                        schemaComponentName: moduleName + '_' + schemaName,
                        routerLevelCache: routerLevelCacheConfig[schemaName],
                    });
                }
            });
            Object.keys(modules || {}).forEach(sourceModuleName => {
                const sourceModuleObject = modules[sourceModuleName];
                Object.keys(sourceModuleObject.rawSchema || {}).forEach(schemaName => {
                    const schemaObject = sourceModuleObject.rawSchema[schemaName];
                    if (
                        schemaObject.service &&
                        schemaObject.service.enabled &&
                        schemaObject.router &&
                        schemaObject.router.enabled &&
                        schemaObject.router.target &&
                        schemaObject.router.target === moduleName &&
                        schemaObject.router.target !== sourceModuleName
                    ) {
                        (this.addDefaultRoutes || exportedService.addDefaultRoutes).call(this, paths, {
                            routers: rawRouters,
                            contextRoot: contextRoot,
                            urlPrefix: urlPrefix,
                            moduleName: moduleName,
                            schemaOwner: sourceModuleName,
                            schemaName: schemaName,
                            schemaObject: schemaObject,
                            alias: schemaObject.router.alias || schemaName,
                            schemaComponentName: sourceModuleName + '_' + schemaName,
                            routerLevelCache: routerLevelCacheConfig[schemaName],
                        });
                    }
                });
            });
            if (
                (this.isConfiguredRouteGroupEnabled || exportedService.isConfiguredRouteGroupEnabled).call(
                    this,
                    rawRouters.common,
                    moduleName
                )
            ) {
                const scopedCommon = {};
                Object.keys(rawRouters.common || {}).forEach(groupName => {
                    if (groupName === 'options') return;
                    const group = rawRouters.common[groupName];
                    const groupOptions = (group && group.options) || {};
                    if (!Array.isArray(groupOptions.targetModules) || groupOptions.targetModules.includes(moduleName))
                        scopedCommon[groupName] = group;
                });
                (this.addConfiguredRoutes || exportedService.addConfiguredRoutes).call(this, paths, {
                    routeGroup: scopedCommon,
                    contextRoot: contextRoot,
                    urlPrefix: urlPrefix,
                    moduleName: moduleName,
                    source: 'common-router',
                });
            }
            (this.addConfiguredRoutes || exportedService.addConfiguredRoutes).call(this, paths, {
                routeGroup: rawRouters[moduleName],
                contextRoot: contextRoot,
                urlPrefix: urlPrefix,
                moduleName: moduleName,
                source: 'module-router',
            });
        });
        return paths;
    },

    /**
     * Check the assembled document before writing output.
     * @param {Object} document Candidate API contract.
     * @returns {boolean}
     */
    validateDocument: function (document) {
        const errors = [];
        const operationIds = new Set();
        const methods = ['get', 'post', 'put', 'patch', 'delete', 'options', 'head', 'trace'];
        if (!document || document.openapi !== '3.0.3') errors.push('openapi must be 3.0.3');
        if (!document.info || !document.info.title || !document.info.version)
            errors.push('info.title and info.version are required');
        Object.keys(document.paths || {}).forEach(pathName => {
            const declaredPathParameters = new Set(
                (pathName.match(/\{[^}]+\}/g) || []).map(value => value.slice(1, -1))
            );
            Object.keys(document.paths[pathName] || {}).forEach(method => {
                if (!methods.includes(method)) return;
                const operation = document.paths[pathName][method];
                if (!operation.operationId) errors.push(method.toUpperCase() + ' ' + pathName + ' has no operationId');
                if (operationIds.has(operation.operationId))
                    errors.push('Duplicate operationId: ' + operation.operationId);
                operationIds.add(operation.operationId);
                if (!operation.responses || Object.keys(operation.responses).length === 0)
                    errors.push(operation.operationId + ' has no responses');
                const parameterKeys = new Set();
                (operation.parameters || []).forEach(parameter => {
                    const key = parameter.in + ':' + parameter.name;
                    if (parameterKeys.has(key)) errors.push(operation.operationId + ' has duplicate parameter ' + key);
                    parameterKeys.add(key);
                });
                const operationPathParameters = new Set(
                    (operation.parameters || [])
                        .filter(parameter => parameter.in === 'path')
                        .map(parameter => parameter.name)
                );
                declaredPathParameters.forEach(name => {
                    if (!operationPathParameters.has(name))
                        errors.push(operation.operationId + ' is missing path parameter ' + name);
                });
            });
        });
        const localReferences = [];
        const collectReferences = value => {
            if (!value || typeof value !== 'object') return;
            if (typeof value.$ref === 'string' && value.$ref.indexOf('#/') === 0) localReferences.push(value.$ref);
            Object.keys(value).forEach(name => collectReferences(value[name]));
        };
        const resolveReference = reference =>
            reference
                .slice(2)
                .split('/')
                .reduce((value, name) => value && value[name], document);
        collectReferences(document);
        localReferences.forEach(reference => {
            if (!resolveReference(reference)) errors.push('Unresolved local reference: ' + reference);
        });
        if (errors.length > 0) throw new Error('Invalid generated OpenAPI contract:\n- ' + errors.join('\n- '));
        return true;
    },

    /**
     * Read effective schemas through the database owner and collect generation warnings.
     * @param {Object} options Operation options.
     * @param {Array} warnings Collector for nonfatal generation issues.
     * @returns {Promise<Object>}
     */
    loadEffectiveSchemas: async function (options, warnings) {
        SERVICE.DefaultDatabaseConfigurationService.setRawSchema(
            SERVICE.DefaultFilesLoaderService.loadSchemaFiles('/src/schemas/schemas.js', null)
        );
        if (options.includeRuntimeSchemas && SERVICE.DefaultDatabaseConnectionHandlerService) {
            try {
                const runtimeSchema =
                    await SERVICE.DefaultDatabaseConnectionHandlerService.readRuntimeSchemasForBuild();
                SERVICE.DefaultDatabaseConfigurationService.setRawSchema(
                    SERVICE.DefaultFilesLoaderService.mergeRuntimeSchemaFiles(
                        SERVICE.DefaultDatabaseConfigurationService.getRawSchema(),
                        runtimeSchema
                    )
                );
            } catch (error) {
                warnings.push('Runtime persisted schemas could not be included. The contract uses file schemas.');
            }
        }
        await SERVICE.DefaultDatabaseSchemaHandlerService.buildDatabaseSchema(
            SERVICE.DefaultDatabaseConfigurationService.getRawSchema()
        );
        return SERVICE.DefaultDatabaseConfigurationService.getRawSchema();
    },

    /**
     * Build the schema component map keyed by model.
     * @param {Object} rawSchema Effective schema map.
     * @returns {Object}
     */
    collectSchemas: function (rawSchema) {
        const schemas = {};
        Object.keys(rawSchema || {}).forEach(moduleName => {
            Object.keys(rawSchema[moduleName] || {}).forEach(schemaName => {
                schemas[moduleName + '_' + schemaName] = (
                    this.createSchemaComponent || exportedService.createSchemaComponent
                ).call(this, moduleName, schemaName, rawSchema[moduleName][schemaName]);
            });
        });
        return schemas;
    },

    /**
     * Initialize runtime metadata and gather effective generation inputs.
     * @param {Object} options Operation options.
     * @param {Array} warnings Collector for nonfatal generation issues.
     * @returns {Promise<Object>}
     */
    initialize: async function (options, warnings) {
        await config.prepareBuild(options);
        await config.initUtilities(options);
        await config.loadModules();
        if (SERVICE.DefaultStatusService && SERVICE.DefaultStatusService.loadStatusDefinitions) {
            SERVICE.DefaultStatusService.loadStatusDefinitions();
        }
        const rawSchema = await (this.loadEffectiveSchemas || exportedService.loadEffectiveSchemas).call(
            this,
            options,
            warnings
        );
        await SERVICE.DefaultRouterService.prepareModulesConfiguration();
        const rawRouters = SERVICE.DefaultFilesLoaderService.loadRouterFiles('/src/router/routers.js');
        SERVICE.DefaultRouterConfigurationService.setRawRouters(rawRouters);
        return {
            rawRouters: rawRouters,
            rawSchema: rawSchema,
        };
    },

    /**
     * Assemble the OpenAPI document from resolved route and schema inputs.
     * @param {*} input Resolved generation inputs.
     * @returns {Object} Validated contract for the selected modules.
     */
    createDocument: function (input) {
        const components = (this.collectSchemas || exportedService.collectSchemas).call(this, input.rawSchema);
        const paths = (this.collectRoutes || exportedService.collectRoutes).call(
            this,
            input.rawRouters,
            input.rawSchema,
            components
        );
        const document = {
            openapi: '3.0.3',
            info: {
                title: 'Nodics API Contract',
                version: '0.0.0',
                description:
                    'Generated from the active Nodics module hierarchy, declared API schema properties, and effective router definitions.',
            },
            servers: [
                {
                    url: '/',
                    description: 'Host root; generated paths already include the effective Nodics context root.',
                },
            ],
            paths: paths,
            components: {
                securitySchemes: {
                    bearerAuth: {
                        type: 'http',
                        scheme: 'bearer',
                        bearerFormat: 'JWT',
                    },
                    apiKeyAuth: {
                        type: 'apiKey',
                        in: 'header',
                        name: 'x-api-key',
                    },
                },
                schemas: Object.assign(
                    {
                        NodicsSuccessEnvelope: {
                            type: 'object',
                            required: ['code'],
                            properties: {
                                code: { type: 'string' },
                                responseCode: { type: 'integer' },
                                message: { type: 'string' },
                                data: {},
                                metadata: { type: 'object' },
                            },
                        },
                        NodicsErrorEnvelope: {
                            type: 'object',
                            required: ['code', 'message'],
                            properties: {
                                code: { type: 'string' },
                                responseCode: { type: 'integer' },
                                message: { type: 'string' },
                                traceId: { type: 'string' },
                                contexts: { type: 'array', items: { type: 'object' } },
                                causes: { type: 'array', items: { type: 'object' } },
                                errors: { type: 'array', items: { type: 'object' } },
                            },
                        },
                    },
                    components
                ),
                responses: {
                    NodicsSuccess: {
                        description: 'Successful Nodics response envelope.',
                        content: {
                            'application/json': { schema: { $ref: '#/components/schemas/NodicsSuccessEnvelope' } },
                        },
                    },
                    NodicsError: {
                        description: 'Nodics error response envelope.',
                        content: {
                            'application/json': { schema: { $ref: '#/components/schemas/NodicsErrorEnvelope' } },
                        },
                    },
                },
            },
            'x-nodics': {
                generatedAt: new Date().toISOString(),
                serverName: NODICS.getServerName(),
                serverRootName: NODICS.getServerRootName(),
                environmentName: NODICS.getSelectedEnvironmentName
                    ? NODICS.getSelectedEnvironmentName()
                    : NODICS.getEnvironmentName(),
                nodeName: NODICS.getNodeName(),
                activeModules: NODICS.getActiveModules(),
                includeRuntimeSchemas: input.options.includeRuntimeSchemas,
                warnings: input.warnings,
            },
        };
        (this.validateDocument || exportedService.validateDocument).call(this, document);
        return document;
    },

    /**
     * Resolve command arguments into generation options.
     * @param {Array} args Command-line arguments.
     * @returns {Object}
     */
    createOptions: function (args) {
        const environmentName = (this.readOption || exportedService.readOption).call(
            this,
            args,
            '--environment',
            (this.readOption || exportedService.readOption).call(this, args, '--env', null)
        );
        const serverName = (this.readOption || exportedService.readOption).call(this, args, '--server', null);
        const nodeName = (this.readOption || exportedService.readOption).call(this, args, '--node', null);
        const roots = (this.resolveRuntimeRoots || exportedService.resolveRuntimeRoots).call(this, args);
        const selectedEnvironment =
            roots.defaultEnvironment || environmentName || env.defaultOptions.defaultEnvironment;
        const selectedServer = roots.defaultServer || serverName || env.defaultOptions.defaultServer;
        (this.ensureRuntimeArgument || exportedService.ensureRuntimeArgument).call(this, 'E', selectedEnvironment);
        (this.ensureRuntimeArgument || exportedService.ensureRuntimeArgument).call(this, 'S', selectedServer);
        (this.ensureRuntimeArgument || exportedService.ensureRuntimeArgument).call(this, 'NODE', nodeName);
        return Object.assign(roots, {
            defaultEnvironment: selectedEnvironment,
            defaultServer: selectedServer,
            includeRuntimeSchemas: (this.readBooleanOption || exportedService.readBooleanOption).call(
                this,
                args,
                '--runtime-schemas',
                false
            ),
            outputDir: (this.readOption || exportedService.readOption).call(this, args, '--output-dir', null),
        });
    },

    /**
     * Locate the runtime-owned OpenAPI output directory.
     * @returns {string}
     * @throws {NodicsError} Unable to resolve active server path for generated OpenAPI contract output.
     */
    getDefaultOutputDir: function () {
        const modulePath = NODICS.getServerPath();
        if (!modulePath) {
            throw new CLASSES.NodicsError('Unable to resolve active server path for generated OpenAPI contract output');
        }
        return NODICS.getGeneratedArtifactPath
            ? NODICS.getGeneratedArtifactPath('openapi')
            : path.join(
                  modulePath,
                  ...require('../../../../nConfig/src/utils/utils').getGeneratedArtifactLocations().openapi
              );
    },

    /**
     * Reject an output path outside the permitted generation root.
     * @param {string} outputDir Requested destination.
     * @returns {void}
     * @throws {NodicsError} Generated API contracts must be written under the active server module.
     */
    assertOutputDirAllowed: function (outputDir) {
        const resolvedOutputDir = path.resolve(outputDir);
        const serverPath = path.resolve(NODICS.getServerPath());
        if (resolvedOutputDir.indexOf(serverPath + path.sep) !== 0) {
            throw new CLASSES.NodicsError('Generated API contracts must be written under the active server module');
        }
    },

    /**
     * Build and validate the OpenAPI contract for the selected output location.
     * @param {Array} args Command-line arguments.
     * @returns {Promise<void>} Completion is reported by the command runner.
     */
    runCli: async function (args) {
        const options = (this.createOptions || exportedService.createOptions).call(this, args || []);
        const warnings = [];
        const initialized = await (this.initialize || exportedService.initialize).call(this, options, warnings);
        const document = (this.createDocument || exportedService.createDocument).call(this, {
            rawRouters: initialized.rawRouters,
            rawSchema: initialized.rawSchema,
            options: options,
            warnings: warnings,
        });
        (this.validateDocument || exportedService.validateDocument).call(this, document);
        const outputDir =
            options.outputDir || (this.getDefaultOutputDir || exportedService.getDefaultOutputDir).call(this);
        (this.assertOutputDirAllowed || exportedService.assertOutputDirAllowed).call(this, outputDir);
        fs.mkdirSync(outputDir, { recursive: true });
        const fileName = (NODICS.getNodeName() || NODICS.getServerName() || options.defaultServer) + '.openapi.json';
        const outputPath = path.join(outputDir, fileName);
        fs.writeFileSync(outputPath, JSON.stringify(document, null, 4), 'utf8');
        console.log(
            'Generated OpenAPI contract: ' +
                path.relative(path.resolve(process.env.NODICS_HOME || process.cwd()), outputPath)
        );
        console.log('Paths: ' + Object.keys(document.paths).length);
        console.log('Schemas: ' + Object.keys(document.components.schemas).length);
        if (warnings.length > 0) {
            warnings.forEach(warning => console.warn('Warning: ' + warning));
        }
    },
};

if (require.main === module) {
    exportedService.runCli(process.argv.slice(2)).catch(error => {
        console.error(error);
        process.exit(1);
    });
}
