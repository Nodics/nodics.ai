/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

const ExcelJS = require('exceljs');
const defaults = require('../../../config/properties').data.excelTypeParserOptions;

/**
 * @module nodics.foundation/modules/nData/nImport/excelImport/src/service/init/defaultExcelFileDataProcessService
 * @description Implements nData default excel file data process service business behavior and extension logic.
 * @layer service
 * @owner excelImport
 * @override Project modules may override this behavior through later active modules while preserving the published capability contract.
 */
module.exports = {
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

    /**

     * Validates request rules.

     *

     * @param {*} request Method input.

     * @param {*} response Method input.

     * @param {*} process Method input.

     * @returns {*} Method result.

     */

    validateRequest: function (request, response, process) {
        this.LOG.debug('Validating request to process Excel file');
        if (!request.files || request.files.length <= 0) {
            process.error(request, response, new CLASSES.DataImportError('ERR_DATA_00003', 'Invalid xls file path to read data'));
        } else if (!request.outputPath || UTILS.isBlank(request.outputPath)) {
            process.error(request, response, new CLASSES.DataImportError('ERR_DATA_00003', 'Invalid output path to write data'));
        } else {
            process.nextSuccess(request, response);
        }
    },
    /**
     * Processes data chunk behavior.
     *
     * @param {*} request Method input.
     * @param {*} response Method input.
     * @param {*} process Method input.
     * @returns {*} Method result.
     */
    processDataChunk: async function (request, response, process) {
        this.LOG.debug('Starting processing data chunks');
        try { await this.handleFiles(request, response, [].concat(request.files), 0); }
        catch (error) { return process.error(request, response, error); }
        return process.nextSuccess(request, response);
    },

    /**

     * Processes files behavior.

     *

     * @param {*} request Method input.

     * @param {*} response Method input.

     * @param {*} files Method input.

     * @param {*} index Method input.

     * @returns {*} Method result.

     */

    handleFiles: function (request, response, files, index) {
        let _self = this;
        let dataHandler = request.header.options.dataHandler;
        return new Promise((resolve, reject) => {
            if (files.length > 0) {
                let file = files.shift();
                this.convertExcelFile(file, CONFIG.get('data', request.tenant)?.excelTypeParserOptions || {}).then(jsonData => {
                    request.models = jsonData;
                    if (SERVICE.DefaultImportDiagnosticsService) {
                        SERVICE.DefaultImportDiagnosticsService.increment(request, 'recordsRead', request.models.length);
                    }
                    request.outputPath.version = index + '_0';
                    SERVICE.DefaultPipelineService.start(dataHandler, request, {}).then(success => {
                        _self.handleFiles(request, response, files, ++index).then(success => {
                            resolve(true);
                        }).catch(error => {
                            reject(error);
                        });
                    }).catch(error => {
                        reject(error);
                    });
                }).catch(error => {
                    reject(error);
                });
            } else {
                resolve(true);
            }
        });
    },

    /**
     * Converts the first configured worksheet of an Excel file into row objects keyed by the header row.
     *
     * @param {*} file Excel file path to parse.
     * @param {*} parserOptions Excel parser options from layered configuration.
     * @returns {Promise<Array>} Parsed row models.
     */
    convertExcelFile: async function (file, parserOptions = {}) {
        const selected = parserOptions.sheet === undefined ? defaults.sheet : parserOptions.sheet;
        const sheet = typeof selected === 'string' && selected.trim() ? Number(selected) : selected;
        const omitEmpty = parserOptions.omitEmptyFields === undefined ? defaults.omitEmptyFields : parserOptions.omitEmptyFields;
        if (!Number.isSafeInteger(sheet) || sheet < 1 || typeof omitEmpty !== 'boolean')
            throw new Error('Invalid Excel import worksheet settings');
        const workbook = new ExcelJS.Workbook();
        await workbook.xlsx.readFile(file);
        const worksheet = workbook.worksheets[sheet - 1];
        if (!worksheet) throw new Error('The selected Excel import worksheet is unavailable');
        const headers = worksheet.getRow(1).values.slice(1).map(value => value == null ? '' : String(value).trim());
        const records = [];
        worksheet.eachRow((row, number) => {
            if (number === 1) return;
            const record = {};
            row.values.slice(1).forEach((value, i) => {
                const header = headers[i];
                if (!header || (omitEmpty && (value == null || value === ''))) return;
                Object.defineProperty(record, header, { value: value && value.text ? value.text : value, enumerable: true, writable: true, configurable: true });
            });
            if (Object.keys(record).length) records.push(record);
        });
        return records;
    }
};
