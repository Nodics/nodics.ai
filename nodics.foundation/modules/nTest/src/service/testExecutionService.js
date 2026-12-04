/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * Initialize a `Runner` for the given `suite`.
 *
 * Events:
 *
 *   - `start`  execution started
 *   - `end`  execution complete
 *   - `suite`  (suite) test suite execution started
 *   - `suite end`  (suite) all tests (and sub-suites) have finished
 *   - `test`  (test) test execution started
 *   - `test end`  (test) test completed
 *   - `hook`  (hook) hook execution started
 *   - `hook end`  (hook) hook complete
 *   - `pass`  (test) test passed
 *   - `fail`  (test, err) test failed
 *   - `pending`  (test) test pending
 */

const _ = require('lodash');
const mochaPackage = require('mocha');
const Mocha = mochaPackage.Mocha ?? mochaPackage;
// Mocha pools share the process-wide active channel and integration-running flag.
let pendingRun = Promise.resolve();
const Test = Mocha.Test;

/**
 * @module nTest/service/TestExecutionService
 * @description Executes Nodics unit-test and n-test pools by translating layered test definitions into Mocha suites.
 * @layer service
 * @owner nTest
 * @override Project modules may override this service to customize test execution, suite construction, or reporting.
 */
module.exports = {
    /**
     * Initializes the test execution service during service loading.
     *
     * @param {Object} options Loader options supplied during startup.
     * @returns {Promise<boolean>} Resolves when initialization is complete.
     */
    init: function (options) {
        return new Promise((resolve, reject) => {
            resolve(true);
        });
    },

    /**
     * Finalizes the test execution service after service loading.
     *
     * @param {Object} options Loader options supplied during startup.
     * @returns {Promise<boolean>} Resolves when post-initialization is complete.
     */
    postInit: function (options) {
        return new Promise((resolve, reject) => {
            resolve(true);
        });
    },

    /**
     * Runs unit tests and optionally reports completion through a callback.
     *
     * @param {Object} input Test execution input; currently reserved for tenant and enterprise context.
     * @param {Function} [callback] Optional Node-style callback.
     * @returns {Promise} Resolves from the owner or its supplied callback.
     */
    runUTest: function (input, callback) {
        let _self = this;
        if (callback) {
            return _self.executeUTest().then(() => {
                _self.LOG.info('U-Test cases Executed successfully');
                return 'U-Test cases Executed successfully';
            }).then(message => callback(null, message), error => {
                _self.LOG.error(error);
                return callback(error);
            });
        } else {
            return _self.executeUTest();
        }
    },

    /**
     * Runs Nodics integration tests and optionally reports completion through a callback.
     *
     * @param {Object} input Test execution input; currently reserved for tenant and enterprise context.
     * @param {Function} [callback] Optional Node-style callback.
     * @returns {Promise} Resolves from the owner or its supplied callback.
     */
    runNTest: function (input, callback) {
        let _self = this;
        if (callback) {
            return _self.executeNTest().then(() => {
                _self.LOG.info('N-Test cases Executed successfully');
                return 'N-Test cases Executed successfully';
            }).then(message => callback(null, message), error => {
                _self.LOG.error(error);
                return callback(error);
            });
        } else {
            return _self.executeNTest();
        }
    },

    /** Runs enabled unit suites on the test channel and returns their actual result. */
    executeUTest: function () {
        return this.executePool('uTest');
    },

    /** Runs enabled integration suites with the runtime's integration flag set. */
    executeNTest: function () {
        return this.executePool('nTest');
    },

    /**
     * Serializes suites which change process-wide state. A failed run does not prevent queued work.
     * @param {string} type Existing uTest or nTest pool.
     * @returns {Promise<boolean>} True on success, rejection on disabled, empty or failed suites.
     */
    executePool: function (type) {
        const next = pendingRun.then(() => this.runConfiguredPool(type));
        pendingRun = next.catch(() => {});
        return next;
    },

    /** Executes one admitted Mocha run and restores the runtime state on every outcome. */
    runConfiguredPool: async function (type) {
        const config = CONFIG.get('test');
        if (!['uTest', 'nTest'].includes(type) || config?.enabled !== true || config[type]?.enabled !== true) {
            throw new CLASSES.NodicsError('ERR_SYS_00000', 'Test execution is disabled for this pool');
        }
        const pool = TEST[type + 'Pool'];
        if (UTILS.isBlank(pool?.suites)) {
            throw new CLASSES.NodicsError('ERR_SYS_00000', 'There are no test cases to execute');
        }
        const unit = type === 'uTest';
        const previous = unit ? NODICS.getActiveChannel() : NODICS.isNTestRunning();
        const update = value => unit ? NODICS.setActiveChannel(value) : NODICS.setNTestRunning(value);
        const mocha = new Mocha(unit ? { timeout: 10 } : {});
        try {
            update(unit ? 'test' : true);
            this.LOG.debug('Starting ' + type + ' on channel ' + NODICS.getActiveChannel());
            const suite = Mocha.Suite.create(mocha.suite, 'Starting master suite execution for ' + (unit ? 'U-Test' : 'N-Test'));
            this.createSuites(suite, pool);
            const failures = await new Promise((resolve, reject) => {
                let runnerError;
                const runner = mocha.run(count => runnerError ? reject(runnerError) : resolve(count));
                runner.once('error', error => {
                    runnerError = error;
                    runner.abort();
                });
            });
            if (failures) {
                throw new CLASSES.NodicsError('ERR_SYS_00000', type + ' failed ' + failures + ' test(s)');
            }
            return true;
        } finally {
            update(previous);
            mocha.dispose();
        }
    },

    /**
     * Creates top-level Mocha suites from a Nodics test suite pool.
     *
     * @param {Object} masterSuite Parent Mocha suite that receives generated child suites.
     * @param {Object} testSuites Nodics test pool containing named suite definitions.
     * @returns {void}
     */
    createSuites: function (masterSuite, testSuites) {
        let _self = this;
        _.each(testSuites.suites, (testSuite, suiteName) => {
            if (!UTILS.isBlank(testSuite) && suiteName !== 'data') {
                let mocha = testSuite.options.params ? new Mocha(testSuite.options.params) : new Mocha();
                let suite = _self.createSuite(mocha, suiteName, testSuite, masterSuite);
                if (!UTILS.isBlank(suite)) {
                    _self.createTestGroup(suiteName, testSuite, suite);
                }
            }
        });
    },

    /**
     * Creates grouped Mocha suites inside a top-level Nodics test suite.
     *
     * @param {string} suiteName Parent suite name.
     * @param {Object} testSuite Nodics suite definition containing groups and options.
     * @param {Object} baseSuite Parent Mocha suite.
     * @returns {void}
     */
    createTestGroup: function (suiteName, testSuite, baseSuite) { //one top suite
        let _self = this;
        _.each(testSuite, (testGroup, groupName) => {
            if (groupName !== 'data' && groupName !== 'options') {
                let mocha = testGroup.options.params ? new Mocha(testGroup.options.params) : new Mocha();
                let suite = _self.createSuite(mocha, groupName, testGroup, baseSuite);
                _self.createTestCase(groupName, testGroup, suite);
            }
        });
    },

    /**
     * Creates Mocha test cases inside a Nodics test group.
     *
     * @param {string} groupName Test group name.
     * @param {Object} testGroup Nodics test group containing test case definitions.
     * @param {Object} testSuite Mocha suite receiving tests.
     * @returns {void}
     */
    createTestCase: function (groupName, testGroup, testSuite) {
        let _self = this;
        _.each(testGroup, (testCase, testName) => {
            if (testName !== 'data' && testName !== 'options') {
                _self.createTest(testName, testCase, testSuite);
            }
        });
    },

    /**
     * Creates a Mocha suite from Nodics suite options and attaches hooks.
     *
     * @param {Object} mocha Mocha instance used to create the suite.
     * @param {string} suiteName Logical suite name.
     * @param {Object} testSuite Nodics suite definition containing options and hooks.
     * @param {Object} [baseSuite] Optional parent suite.
     * @returns {Object} Created Mocha suite.
     */
    createSuite: function (mocha, suiteName, testSuite, baseSuite) {
        let suite = Mocha.Suite.create(mocha.suite, testSuite.options.description);
        if (testSuite.options.timeout) {
            suite.timeout(testSuite.options.timeout);
        }
        if (testSuite.options.beforeEach) {
            suite.beforeEach(testSuite.options.beforeEach);
        }
        if (testSuite.options.beforeAll) {
            suite.beforeAll(testSuite.options.beforeAll);
        }
        if (testSuite.options.afterEach) {
            suite.afterEach(testSuite.options.afterEach);
        }
        if (testSuite.options.afterAll) {
            suite.afterAll(testSuite.options.afterAll);
        }
        if (baseSuite) {
            baseSuite.addSuite(suite);
        }
        return suite;
    },

    /**
     * Adds a Mocha test to a suite from a Nodics test-case definition.
     *
     * @param {string} testName Logical test name.
     * @param {Object} testCase Nodics test case containing description and test function.
     * @param {Object} suite Mocha suite receiving the test.
     * @returns {void}
     */
    createTest: function (testName, testCase, suite) {
        suite.addTest(new Test(testCase.description, testCase.test));
    }
};
