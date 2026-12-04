/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

const _ = require('lodash');
const fs = require('fs');
const sourceFiles = require('../../../../../../nCommon/src/utils/utils');
const path = require('path');

/**
 * @module nodics.foundation/modules/nData/nImport/import/src/service/import/defaultImportUtilityService
 * @description Implements nData default import utility service business behavior and extension logic.
 * @layer service
 * @owner import
 * @override Project modules may override this behavior through later active modules while preserving the published capability contract.
 */
const importDefaults = require('../../../config/properties').data;

module.exports = {
    /** Resolves governed source metadata through nImport's exact private pin without activating absent runtime modules. Legacy raw owners retain their existing lookup. @param {Object} release Selected release descriptor. @returns {Object} Source owner. */
    releaseSourceOwner: function (release) {
        const service = typeof SERVICE !== 'undefined' && SERVICE.DefaultDataReleaseService;
        const owner = service?.releaseSourceOwner ? service.releaseSourceOwner(release) : NODICS.getRawModule(release.moduleName);
        if (!owner?.path) throw new Error('Qualified import source owner is unavailable');
        return owner;
    },
    /**
     * This function is used to initiate entity loader process. If there is any functionalities, required to be executed on entity loading. 
     * defined it that with Promise way
     * @param {*} options 
     */
    init: function (options) {
        return new Promise((resolve, reject) => {
            resolve(true);
        });
    },

    /**
     * This function is used to finalize entity loader process. If there is any functionalities, required to be executed after entity loading. 
     * defined it that with Promise way
     * @param {*} options 
     */
    postInit: function (options) {
        return new Promise((resolve, reject) => {
            resolve(true);
        });
    },

    /** Resolves active modules for legacy imports and explicitly qualified raw owners for governed destination contributions. */
    modulesForImport: function (moduleList, dataReleasePlan) {
        if (Array.isArray(dataReleasePlan) && dataReleasePlan.length > 0) {
            const owners = new Map();
            for (const release of dataReleasePlan) {
                if (moduleList.includes(release.moduleName)) owners.set(release.moduleName, this.releaseSourceOwner(release));
            }
            return [...owners.values()];
        }
        let modules = [];
        NODICS.getIndexedModules().forEach(moduleObject => {
            if (moduleList.includes(moduleObject.name)) modules.push(moduleObject);
        });
        return modules;
    },

    /**

     * Retrieves system data headers information.

     *

     * @param {*} moduleList Method input.

     * @param {*} dataType Method input.

     * @returns {*} Method result.

     */

    getSystemDataHeaders: function (moduleList, dataType, dataReleasePlan) {
        let _self = this;
        return new Promise((resolve, reject) => {
            try {
                if (!moduleList || moduleList.length == 0) {
                    reject(new CLASSES.DataImportError('ERR_IMP_00003', 'Invalid list of modules to be proccesses'));
                } else {
                    if (Array.isArray(dataReleasePlan) && dataReleasePlan.length > 0) {
                        resolve(_self.declaredReleaseFiles(moduleList, dataReleasePlan, 'headers'));
                        return;
                    }
                    let fileList = {};
                    _self.modulesForImport(moduleList, dataReleasePlan).forEach(moduleObject => {
                        let roots = _self.releaseRoots(moduleObject, dataType, dataReleasePlan);
                        roots.forEach(dataFilesRoot => _self.getHeaderFiles(dataFilesRoot, fileList));
                    });
                    resolve(_self.filterDeclaredReleaseFiles(fileList, dataReleasePlan, 'headers'));
                }
            } catch (error) {
                reject(new CLASSES.DataImportError(error, 'while collecting system data headers'));
            }
        });
    },

    /**

     * Retrieves header files information.

     *

     * @param {*} path Method input.

     * @param {*} fileList Method input.

     * @returns {*} Method result.

     */

    getHeaderFiles: function (path, fileList) {
        if (fs.existsSync(path)) {
            let moduleFiles = {};
            UTILS.getHeaderFiles(path, moduleFiles);
            _.each(moduleFiles, (dataFile, name) => {
                if (fileList[name]) {
                    fileList[name].push(dataFile);
                } else {
                    fileList[name] = [dataFile];
                }
            });
            return fileList;
        }
    },

    /**
     * This function will return list of files from all modules grouped by file name
     * @param {*} moduleList 
     * @param {*} dataType 
     */
    getSystemDataFiles: function (moduleList, dataType, dataReleasePlan) {
        let _self = this;
        return new Promise((resolve, reject) => {
            try {
                if (!moduleList || moduleList.length == 0) {
                    reject(new CLASSES.DataImportError('ERR_IMP_00003', 'Invalid list of modules to be proccesses'));
                } else {
                    if (Array.isArray(dataReleasePlan) && dataReleasePlan.length > 0) {
                        resolve(_self.declaredReleaseFiles(moduleList, dataReleasePlan, 'data'));
                        return;
                    }
                    let fileList = {};
                    _self.modulesForImport(moduleList, dataReleasePlan).forEach(moduleObject => {
                        let roots = _self.releaseRoots(moduleObject, dataType, dataReleasePlan);
                        roots.forEach(dataFilesRoot => _self.getDataFiles(dataFilesRoot, fileList));
                    });
                    resolve(_self.filterDeclaredReleaseFiles(fileList, dataReleasePlan, 'data'));
                }
            } catch (error) {
                reject(new CLASSES.DataImportError(error, 'while collecting system data files'));
            }
        });
    },

    /** Collects qualified manifest paths before basename grouping can discard sibling sections. */
    declaredReleaseFiles: function (moduleList, dataReleasePlan, folderName) {
        const folders = folderName === 'data' ? ['data', 'records'] : [folderName];
        const files = {}, used = new Set();
        for (const release of dataReleasePlan) {
            if (!moduleList.includes(release.moduleName)) continue;
            const moduleObject = this.releaseSourceOwner(release);
            const root = path.resolve(moduleObject.path, 'data');
            for (const file of release.declaredFiles || []) {
                if (!folders.some(folder => file.split('/').includes(folder))) continue;
                const absolute = path.resolve(root, file), relative = path.relative(root, absolute);
                if (!relative || relative.startsWith('..' + path.sep) || path.isAbsolute(relative) ||
                    !fs.existsSync(absolute) || !fs.lstatSync(absolute).isFile() ||
                    fs.realpathSync(absolute) !== path.join(fs.realpathSync(moduleObject.path), 'data', relative))
                    throw new Error('Qualified import source file is unavailable');
                const basename = path.basename(absolute), stem = basename.slice(0, basename.lastIndexOf('.'));
                const header = /Headers?$/.test(stem.replace(/\./g, ''));
                if ((folderName === 'headers') !== header || used.has(absolute)) continue;
                const name = header ? stem.replace(/\./g, '') : basename.split('.').shift() + '_' + basename.split('.').pop();
                if (!files[name]) files[name] = [];
                files[name].push(absolute);
                used.add(absolute);
            }
        }
        return files;
    },

    /**
     * Restricts governed release execution to files covered by the selected immutable manifest sections.
     * Calls outside the data-release lifecycle retain the established unfiltered behavior.
     */
    filterDeclaredReleaseFiles: function (fileList, dataReleasePlan, folderName) {
        if (!Array.isArray(dataReleasePlan) || dataReleasePlan.length === 0) return fileList;
        let folderAliases = folderName === 'data' ? ['data', 'records'] : [folderName];
        let byPath = {};
        _.each(fileList, (paths, name) => {
            [].concat(paths || []).forEach(file => {
                byPath[path.resolve(file)] = { name: name, file: file };
            });
        });
        let filtered = {};
        let used = new Set();
        dataReleasePlan.forEach(release => {
            let moduleObject = this.releaseSourceOwner(release);
            (release.declaredFiles || []).filter(file => {
                let segments = file.split('/');
                return folderAliases.some(alias => segments.includes(alias));
            }).forEach(file => {
                let resolved = path.resolve(moduleObject.path, 'data', file);
                let entry = byPath[resolved];
                if (!entry || used.has(resolved)) return;
                if (!filtered[entry.name]) filtered[entry.name] = [];
                filtered[entry.name].push(entry.file);
                used.add(resolved);
            });
        });
        return filtered;
    },

    /** Resolves physical release roots for manifest-qualified and ordinary system imports. */
    releaseRoots: function (moduleObject, dataType, dataReleasePlan) {
        let selected = Array.isArray(dataReleasePlan) ? dataReleasePlan.filter(release => release.moduleName === moduleObject.name) : [];
        let roots = selected.length ? selected.map(release => release.sourceRoot || release.dataType) : this.defaultReleaseRoots(moduleObject, dataType);
        return Array.from(new Set(roots)).map(root => path.resolve(moduleObject.path, 'data', root));
    },

    /** Discovers legacy and versioned release roots for callers that do not pass an explicit release plan. */
    defaultReleaseRoots: function (moduleObject, dataType) {
        let dataRoot = path.resolve(moduleObject.path, 'data');
        const root = fs.lstatSync(dataRoot, { throwIfNoEntry: false });
        if (root && !root.isDirectory()) throw new Error('Module data must be a regular directory');
        if (typeof dataType !== 'string' || !dataType || dataType === '.' || dataType === '..' ||
            path.basename(dataType) !== dataType || path.win32.basename(dataType) !== dataType)
            throw new Error('Module data type must be one directory name');
        let roots = [];
        const isSourceDirectory = folder => {
            const node = fs.lstatSync(folder, { throwIfNoEntry: false });
            if (node?.isSymbolicLink()) throw new Error('Module data source must be a regular directory');
            return node?.isDirectory() === true;
        };
        let legacyRoot = path.join(dataRoot, dataType);
        if (isSourceDirectory(legacyRoot)) {
            roots.push(dataType);
        }
        if (root) {
            const prefix = dataType + '-v';
            fs.readdirSync(dataRoot).filter(entry => {
                let fullPath = path.join(dataRoot, entry);
                return entry.startsWith(prefix) && /^[0-9]{3}$/.test(entry.slice(prefix.length)) && isSourceDirectory(fullPath);
            }).sort().forEach(entry => roots.push(entry));
        }
        return roots.length > 0 ? roots : [dataType];
    },

    /**

     * Retrieves data files information.

     *

     * @param {*} path Method input.

     * @param {*} fileList Method input.

     * @returns {*} Method result.

     */

    getDataFiles: function (path, fileList) {
        if (fs.existsSync(path)) {
            let moduleFiles = {};
            UTILS.getDataFiles(path, moduleFiles);
            _.each(moduleFiles, (dataFile, name) => {
                if (fileList[name]) {
                    fileList[name].push(dataFile);
                } else {
                    fileList[name] = [dataFile];
                }
            });
            return fileList;
        }
    },

    /**

     * Retrieves local header files information.

     *

     * @param {*} filePath Method input.

     * @returns {*} Method result.

     */

    getLocalHeaderFiles: function (filePath, tenant) {
        let fileList = {};
        return new Promise((resolve, reject) => {
            try {
                const { headerBatchSize: configured = importDefaults.headerBatchSize } = CONFIG.get('data', tenant) || {};
                const headerBatchSize = typeof configured === 'string' && configured.trim() ? Number(configured) : configured;
                if (!Number.isSafeInteger(headerBatchSize) || headerBatchSize < 0)
                    throw new CLASSES.DataImportError('ERR_IMP_00010', 'Invalid input file batch size');
                const files = new Map();
                sourceFiles.visitSourceFiles(filePath, (element, file) => {
                    const [name] = element.split('.');
                    if (!name.endsWith('Header') && !name.endsWith('Headers')) return;
                    const key = name + '_' + element.split('.').pop();
                    if (files.has(key)) throw new Error('Duplicate local header identity');
                    files.set(key, file);
                }, () => headerBatchSize > 0 && files.size >= headerBatchSize, false);
                for (const [key, file] of files) fileList[key] = [SERVICE.DefaultFileHandlerService.moveSyncToProcessing(file)];
                resolve(fileList);
            } catch (error) {
                reject(new CLASSES.DataImportError(error, 'while collecting local data files'));
            }
        });
    },

    /**

     * Retrieves all frefix files information.

     *

     * @param {*} filePath Method input.

     * @param {*} fileList Method input.

     * @param {*} preFix Method input.

     * @returns {*} Method result.

     */

    getAllFrefixFiles: function (filePath, fileList, preFix) {
        const files = new Map();
        sourceFiles.visitSourceFiles(filePath, (element, file) => {
            const parsed = path.parse(element), name = parsed.name.replace(/\./g, '');
            if (!parsed.ext || !name || (preFix && !element.startsWith(preFix)) || name.endsWith('Header') ||
                name.endsWith('Headers') || name.endsWith('processing')) return;
            const key = name + '_' + (parsed.ext.slice(1) || element);
            if (files.has(key) || Object.hasOwn(fileList, key)) throw new Error('Duplicate local data file identity');
            files.set(key, file);
        });
        for (const [key, file] of files) fileList[key] = SERVICE.DefaultFileHandlerService.moveSyncToProcessing(file);
    },

    /**

     * Retrieves import files information.

     *

     * @param {*} filePath Method input.

     * @returns {*} Method result.

     */

    getImportFiles: function (filePath) {
        let fileList = {};
        return new Promise((resolve, reject) => {
            try {
                const files = new Map();
                sourceFiles.visitSourceFiles(filePath, (element, file) => {
                    const parsed = path.parse(element);
                    if (parsed.name.endsWith('_processing')) return;
                    const key = parsed.name + '_' + (parsed.ext.slice(1) || element);
                    if (files.has(key)) throw new Error('Duplicate input file identity');
                    files.set(key, file);
                }, undefined, false);
                for (const [key, file] of files) fileList[key] = SERVICE.DefaultFileHandlerService.moveSyncToProcessing(file);
                resolve(fileList);
            } catch (error) {
                reject(new CLASSES.DataImportError(error, 'while collecting import files'));
            }
        });
    },

    /**

     * Validates import pending rules.

     *

     * @param {*} dataFiles Method input.

     * @returns {*} Method result.

     */

    isImportPending: function (dataFiles) {
        let pending = false;
        _.each(dataFiles, (fileObj, fileName) => {
            if (!fileObj.done || fileObj.done === false) {
                pending = true;
                return false;
            }
        });
        return pending;
    }
};
