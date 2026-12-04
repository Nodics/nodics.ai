/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

const fse = require('fs-extra');

const source = require('../../../../../nConfig/src/utils/utils');

/**
 * @module nodics.foundation/modules/nData/dataCore/src/service/writer/defaultDataWriterService
 * @description Implements nData default data writer service business behavior and extension logic.
 * @layer service
 * @owner dataCore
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


     * Executes write to file behavior.


     *


     * @param {*} options Method input.


     * @returns {*} Method result.


     */


    writeToFile: function (options) {
        return new Promise((resolve, reject) => {
            try {
                fse.ensureDir(options.outputPath.dataPath).then(success => {
                    let fileName = options.outputPath.fileName;
                    if (fileName.indexOf('.') > 0) {
                        fileName = fileName.substring(0, fileName.lastIndexOf('.'));
                    }
                    if (options.outputPath.version) {
                        fileName = fileName + '_' + options.outputPath.version;
                    }
                    fileName = options.outputPath.dataPath + '/' + fileName + '.js';
                    if (options.header.local) {
                        delete options.header.local;
                    }
                    let finalObject = {
                        header: options.header,
                        models: options.finalData
                    };
                    this.LOG.debug('Writing data into file: ' + fileName.replace(NODICS.getNodicsHome(), '.'));
                    let header = typeof UTILS !== 'undefined' && UTILS.getCopywriteComment ? UTILS.getCopywriteComment() : source.getCopywriteComment();
                    const documentation = source.generatedSourceDocumentation({
                        moduleName: 'generated/data/finalizedImportRecords', owner: 'dataCore', layer: 'data',
                        description: 'Supplies the finalized header and normalized record batch for the admitted import run.',
                        override: 'Extend the owning import header, format adapter or source records before finalization.'
                    });
                    fse.writeFileSync(fileName, header + '\n' + documentation + 'module.exports = ' + JSON.stringify(finalObject, null, 4) + ';', 'utf8');
                    resolve(true);
                }).catch(error => {
                    reject(new CLASSES.DataError(error, 'failed to write data into file: ' + options.outputPath.fileName));
                });
            } catch (error) {
                reject(new CLASSES.DataError(error, 'failed to write data into file'));
            }
        });
    }
};
