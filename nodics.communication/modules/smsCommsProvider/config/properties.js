/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module smsCommsProvider/config/properties
 * @description Defines secret-reference-only SMS sandbox defaults.
 * @layer config
 * @owner smsCommsProvider
 * @override Extend the required settings in the customer module or deployment layer that consumes them. The smsCommsProvider defaults remain the base.
 * @property {Object} communication Contributes dispatch eligibility, message resources or provider settings for communications.
 * @property {Object} smsCommsProvider Controls SMS transport selection, credential references and sandbox or live admission.
 */
module.exports = {
  communication: {
    providerTypes: {
      SMS_SANDBOX: {
        code: "sms-sandbox",
        service: "DefaultSmsCommunicationProviderService",
      },
    },
  },
  smsCommsProvider: {
    enabled: false,
    sandboxOnly: true,
    liveQualified: false,
    endpoint: "",
    credentialReference: "",
    senderReference: "",
    sandboxTransportService: "",
    maximumContentBytes: 1600,
    timeoutMilliseconds: 5000,
  },
};
