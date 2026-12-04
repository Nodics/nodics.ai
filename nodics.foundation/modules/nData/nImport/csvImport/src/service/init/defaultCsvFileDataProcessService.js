/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

const csv = require('csvtojson');
const fs = require('fs');
const { pipeline } = require('node:stream/promises');
const importRows = require('../../../../import/src/utils/utils');
const csvDefaults = require('../../../config/properties').data;


/**
 * @module nodics.foundation/modules/nData/nImport/csvImport/src/service/init/defaultCsvFileDataProcessService
 * @description Implements nData default csv file data process service business behavior and extension logic.
 * @layer service
 * @owner csvImport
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
        this.LOG.debug('Validating request to process CSV file');
        if (!request.files || request.files.length <= 0) {
            process.error(request, response, new CLASSES.DataImportError('ERR_DATA_00003', 'Invalid CSV file path to read data'));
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

    handleFiles: async function (request, response, files, index) {
        const data = CONFIG.get('data', request.tenant) || {};
        const options = { ...csvDefaults.csvTypeParserOptions, ...data.csvTypeParserOptions };
        const encoding = data.importDataConvertEncoding === undefined ? csvDefaults.importDataConvertEncoding : data.importDataConvertEncoding;
        if (typeof encoding !== 'string' || !Buffer.isEncoding(encoding)) throw new TypeError('Invalid CSV input encoding');
        for (const file of files) {
            const parser = csv(options, { objectMode: true });
            const fileIndex = index++;
            // Let pipeline tear down the parser after it receives the owner’s error.
            await pipeline(fs.createReadStream(file, { encoding }), parser,
                rows => importRows.importParsedRows(request, fileIndex, rows.iterator({ destroyOnReturn: false })));
        }
    }
};
