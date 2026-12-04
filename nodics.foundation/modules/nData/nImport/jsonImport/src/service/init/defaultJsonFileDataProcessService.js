/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

const fs = require("fs");

/**
 * @module nodics.foundation/modules/nData/nImport/jsonImport/src/service/init/defaultJsonFileDataProcessService
 * @description Implements nData default json file data process service business behavior and extension logic.
 * @layer service
 * @owner jsonImport
 * @override Project modules may override this behavior through later active modules while preserving the published capability contract.
 */
const { pipeline } = require('node:stream/promises');
const importRows = require('../../../../import/src/utils/utils');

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
    this.LOG.debug("Validating request to process JS file");
    if (
      !request.files ||
      !(request.files instanceof Array) ||
      request.files.length <= 0
    ) {
      process.error(
        request,
        response,
        new CLASSES.DataImportError(
          "ERR_IMP_00003",
          "Invalid file path to read data",
        ),
      );
    } else if (!request.outputPath || UTILS.isBlank(request.outputPath)) {
      process.error(
        request,
        response,
        new CLASSES.DataImportError(
          "ERR_IMP_00003",
          "Invalid output path to write data",
        ),
      );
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
      catch (error) {
        const failure = error instanceof CLASSES.DataImportError ? error : new CLASSES.DataImportError(error);
        return process.error(request, response, failure);
      }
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
    const { streamArray } = await import("stream-json/streamers/stream-array.js");
    for (const file of files) {
      const fileIndex = index++;
      const input = fs.createReadStream(file);
      const decoder = streamArray.withParserAsStream();
      let decoderError, handlerError;
      // pipeline also destroys the decoder on file or handler failures. Only errors
      // originating in the decoder describe a file the operator can correct.
      decoder.once('error', error => {
        if (error !== input.errored && error !== handlerError) decoderError = error;
      });
      try {
        await pipeline(input, decoder,
          async function* values(entries) {
            for await (const entry of entries.iterator({ destroyOnReturn: false })) yield entry.value;
          },
          async rows => {
            try { await importRows.importParsedRows(request, fileIndex, rows); }
            catch (error) { handlerError = error; throw error; }
          });
      } catch (error) {
        if (error !== decoderError) throw error;
        throw new CLASSES.DataImportError('ERR_IMP_00003',
          'Provide valid JSON with a top-level array of records. For a JSON export, select its records array.');
      }
    }
  }
};
