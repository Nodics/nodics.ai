/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

const { ruleNumber } = require('../utils/utils');

/**
 * @module rulesCore/src/service/defaultRuleOperatorService
 * @description Evaluates the generic type-safe operator catalogue used by Rules Engine conditions.
 * @layer service
 * @owner rulesCore
 * @override A later active module can extend DefaultRuleOperatorService through the service loader using the same artifact name.
 */
module.exports = {
    /** Implements definitions as an overrideable service operation. */
    definitions: function () {
        return Object.freeze({
            EQUALS: { dataTypes: ['STRING','NUMBER','BOOLEAN','DATE'], valueShape: 'ONE' },
            NOT_EQUALS: { dataTypes: ['STRING','NUMBER','BOOLEAN','DATE'], valueShape: 'ONE' },
            IN: { dataTypes: ['STRING','NUMBER','BOOLEAN','DATE'], valueShape: 'LIST' },
            NOT_IN: { dataTypes: ['STRING','NUMBER','BOOLEAN','DATE'], valueShape: 'LIST' },
            GREATER_THAN: { dataTypes: ['NUMBER','DATE'], valueShape: 'ONE' },
            GREATER_THAN_OR_EQUAL: { dataTypes: ['NUMBER','DATE'], valueShape: 'ONE' },
            LESS_THAN: { dataTypes: ['NUMBER','DATE'], valueShape: 'ONE' },
            LESS_THAN_OR_EQUAL: { dataTypes: ['NUMBER','DATE'], valueShape: 'ONE' },
            BETWEEN: { dataTypes: ['NUMBER','DATE'], valueShape: 'RANGE' },
            IS_AVAILABLE: { dataTypes: ['STRING','NUMBER','BOOLEAN','DATE','COLLECTION','OBJECT'], valueShape: 'NONE' },
            IS_NOT_AVAILABLE: { dataTypes: ['STRING','NUMBER','BOOLEAN','DATE','COLLECTION','OBJECT'], valueShape: 'NONE' },
            IS_TRUE: { dataTypes: ['BOOLEAN'], valueShape: 'NONE' },
            IS_FALSE: { dataTypes: ['BOOLEAN'], valueShape: 'NONE' },
            CONTAINS: { dataTypes: ['COLLECTION'], valueShape: 'ONE' },
            DOES_NOT_CONTAIN: { dataTypes: ['COLLECTION'], valueShape: 'ONE' },
            CONTAINS_ANY: { dataTypes: ['COLLECTION'], valueShape: 'LIST' },
            CONTAINS_ALL: { dataTypes: ['COLLECTION'], valueShape: 'LIST' }
        });
    },

    /** Implements operators as an overrideable service operation. */
    operators: function () {
        return Object.freeze(Object.keys(this.definitions()));
    },

    /** Implements supports as an overrideable service operation. */
    supports: function (operator, dataType) {
        const definitions = this.definitions();
        if (!Object.hasOwn(definitions, operator)) return false;
        const definition = definitions[operator];
        return Boolean(definition && definition.dataTypes.includes(String(dataType || '').toUpperCase()));
    },

    /** Implements isAvailable as an overrideable service operation. */
    isAvailable: function (value) {
        return value !== undefined && value !== null && value !== '';
    },

    /** Implements number as an overrideable service operation. */
    number: function (value) {
        let parsed = value instanceof Date ? value.getTime() : ruleNumber(value);
        if (!Number.isFinite(parsed)) throw new Error('Numeric rule operator requires a finite number');
        return parsed;
    },

    /** Implements list as an overrideable service operation. */
    list: function (value) {
        return Array.isArray(value) ? value : [value];
    },

    /** Implements evaluate as an overrideable service operation. */
    evaluate: function (operator, actual, expected, expectedTo) {
        if (!this.operators().includes(operator)) throw new Error('Unsupported rule operator: ' + operator);
        if (operator === 'IS_AVAILABLE') return this.isAvailable(actual);
        if (operator === 'IS_NOT_AVAILABLE') return !this.isAvailable(actual);
        if (operator === 'IS_TRUE') return actual === true;
        if (operator === 'IS_FALSE') return actual === false;
        if (operator === 'EQUALS') return actual === expected;
        if (operator === 'NOT_EQUALS') return actual !== expected;
        if (operator === 'IN') return this.list(expected).includes(actual);
        if (operator === 'NOT_IN') return !this.list(expected).includes(actual);
        if (operator === 'GREATER_THAN') return this.number(actual) > this.number(expected);
        if (operator === 'GREATER_THAN_OR_EQUAL') return this.number(actual) >= this.number(expected);
        if (operator === 'LESS_THAN') return this.number(actual) < this.number(expected);
        if (operator === 'LESS_THAN_OR_EQUAL') return this.number(actual) <= this.number(expected);
        if (operator === 'BETWEEN') {
            let value = this.number(actual);
            return value >= this.number(expected) && value <= this.number(expectedTo);
        }
        let actualList = this.list(actual);
        let expectedList = this.list(expected);
        if (operator === 'CONTAINS') return actualList.includes(expected);
        if (operator === 'DOES_NOT_CONTAIN') return !actualList.includes(expected);
        if (operator === 'CONTAINS_ANY') return expectedList.some(item => actualList.includes(item));
        if (operator === 'CONTAINS_ALL') return expectedList.every(item => actualList.includes(item));
        return false;
    }
};
