/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/* Copyright (c) 2026 Nodics. Governed by the root LICENSE. */
/**
 * @module stripeProvider/test/providerConfiguration
 * @description Verifies explicit method selection and simulation placement through canonical layering.
 * @layer test
 * @owner stripeProvider
 * @override Extend the stripeProvider test fixtures and expectations when this owner contract changes.
 */
"use strict";
const assert = require("node:assert/strict");
const test = require("node:test");
const binding = require("../../../../../../../../nodics.foundation/modules/nConfig/src/service/defaultConfigurationBindingService");
const defaults = require("../config/properties");
const adapter = require("../src/service/defaultStripeSandboxAdapterService");
const payment = require("../../../../paymentCore/src/service/defaultPaymentProviderSelectionService");

function install(t) {
    const before = { CONFIG: global.CONFIG, SERVICE: global.SERVICE };
    t.after(() => Object.assign(global, before));
    global.SERVICE = { DefaultStripeSandboxAdapterService: adapter };
    return overrides => {
        const projected = binding.merge(defaults, overrides);
        global.CONFIG = { get: key => projected[key] };
    };
}

test("a loaded adapter cannot authorize without an explicit method choice", t => {
    const configure = install(t);
    configure({ runtimeRole: { code: "COMMERCE", publication: "OPERATIONAL" }, environment: { class: "LOCAL" } });
    assert.throws(() => payment.newIntent("CARD"), /unavailable/);
});

test("an explicit Card choice admits only the offline simulator in a permitted placement", t => {
    const configure = install(t);
    const selected = { commerce: { payment: { providerSelection: { CARD: "stripe-sandbox", WALLET: "stripe-sandbox" } } } };
    configure({ ...selected, runtimeRole: { code: "RELOCATED_HOST", publication: "OPERATIONAL" }, environment: { class: "LOCAL" } });
    const intent = payment.newIntent("CARD");
    assert.equal(intent.adapter, adapter);
    assert.equal(intent.providerCode, "stripe-sandbox");
    assert.equal(intent.paymentMode, "LOCAL_SANDBOX_DEMO");
    assert.throws(() => payment.newIntent("WALLET"), /unavailable/);
    configure({ ...selected, runtimeRole: { publication: "OPERATIONAL" }, environment: { class: "PRODUCTION" } });
    assert.throws(() => payment.newIntent("CARD"), /not available for new payments/);
    configure({ ...selected, runtimeRole: { publication: "STAGED" }, environment: { class: "LOCAL" } });
    assert.throws(() => payment.newIntent("CARD"), /not available for new payments/);
    assert.equal(payment.resolveOriginal("CARD", "stripe-sandbox", "REFUND"), adapter);
});
