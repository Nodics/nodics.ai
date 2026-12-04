/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

const _ = require('lodash');

/**
 * @module nodics.foundation/modules/nbpm/src/service/handler/defaultSourceItemDataBuilderService
 * @description Implements nbpm default source item data builder service business behavior and extension logic.
 * @layer service
 * @owner bpm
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

     * Builds items data.

     *

     * @param {*} schemaModel Method input.

     * @param {*} models Method input.

     * @param {*} workflow Method input.

     * @returns {*} Method result.

     */

    buildItems: function (schemaModel, models, workflow) {
        let items = [];
        models.forEach(model => {
            let itemData = {
                code: model.code,
                refId: model.workflow.refId,
                active: true
            };
            if (workflow.includeProperties && workflow.includeProperties.length > 0) {
                const selected = this.fatchData(model, workflow.includeProperties);
                itemData = { ...itemData, ...selected, code: model.code, refId: model.workflow.refId };
            }
            items.push(itemData);
        });

        return items;
    },

    /**

     * Executes fatch data behavior.

     *

     * @param {*} model Method input.

     * @param {*} properties Method input.

     * @param {*} itemData Method input.

     * @returns {*} Method result.

     */

    fatchData: function (model, properties = [], itemData = {}) {
        for (const property of properties) {
            if (typeof property !== 'string') throw new Error('Invalid workflow source property');
            const path = property.split('.');
            if (path.some(key => !key || key === 'prototype' || Object.hasOwn(Object.prototype, key)))
                throw new Error('Invalid workflow source property');
            if (_.has(model, path)) _.set(itemData, path, _.get(model, path));
        }
        return itemData;
    }
};