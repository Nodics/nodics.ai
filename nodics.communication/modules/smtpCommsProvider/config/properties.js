/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
/**
 * @module smtpCommsProvider/config/properties
 * @description Declares disabled sandbox/SMTP provider defaults; deployments select only their actual sender, secret references and transport policy.
 * @layer config
 * @owner smtpCommsProvider
 * @override Extend the required settings in the customer module or deployment layer that consumes them. The smtpCommsProvider defaults remain the base.
 * @property {Object} communication Contributes dispatch eligibility, message resources or provider settings for communications.
 * @property {Object} runtimeConfiguration Supplies values to the runtime configuration layer for supported settings.
 * @property {Object} smtpCommsProvider Defines SMTP launch inputs, transport mode and delivery qualification.
 */
module.exports = {
    communication: {
        providerTypes: { SMTP: { code: 'smtp', service: 'DefaultSmtpCommunicationProviderService' } },
        senders: {
            employeeMail: {
                $config: "selected",
                name: "employeeMail",
                field: "domains",
                includes: "employee",
                value: {
                    address: {
                        $config: "env",
                        definition: { $config: "ref", path: "smtpCommsProvider.launchInputs.senderAddress" },
                    },
                    name: "Nodics employee access (test)",
                },
            },
        },
    },
    runtimeConfiguration: {
        credentials: {
            employeeMail: {
                $config: "selected",
                name: "employeeMail",
                field: "domains",
                includes: "employee",
                value: {
                    user: {
                        $config: "env",
                        definition: { $config: "ref", path: "smtpCommsProvider.launchInputs.senderAddress" },
                    },
                    pass: {
                        $config: "env",
                        definition: { $config: "ref", path: "smtpCommsProvider.launchInputs.password" },
                    },
                },
            },
        },
    },
    smtpCommsProvider: {
        launchInputs: {
            senderAddress: { name: "NODICS_EMPLOYEE_EMAIL_SENDER", fallback: null },
            password: { name: "NODICS_EMPLOYEE_SMTP_PASSWORD", fallback: null },
            testRecipients: {
                names: [
                    "NODICS_EMPLOYEE_EMAIL_TEST_RECIPIENT",
                    "NODICS_EMPLOYEE_EMAIL_TEST_RECIPIENT_2",
                    "NODICS_EMPLOYEE_EMAIL_TEST_RECIPIENT_3",
                    "NODICS_EMPLOYEE_EMAIL_TEST_RECIPIENT_4",
                    "NODICS_EMPLOYEE_EMAIL_TEST_RECIPIENT_5",
                    "NODICS_EMPLOYEE_EMAIL_TEST_RECIPIENT_6",
                    "NODICS_EMPLOYEE_EMAIL_TEST_RECIPIENT_7",
                    "NODICS_EMPLOYEE_EMAIL_TEST_RECIPIENT_8",
                ],
            },
        },
        enabled: {
          "$config": "env",
          "name": "NODICS_EMPLOYEE_SMTP_ENABLED",
          "type": "boolean",
          "fallback": false
        }, mode: 'SANDBOX', sandboxOnly: true, liveQualified: false,
        endpoint: '',
        credentialReference: {
            $config: "selected",
            name: "employeeMail",
            field: "domains",
            includes: "employee",
            value: "employeeMail",
            otherwise: "",
        },
        senderReference: {
            $config: "selected",
            name: "employeeMail",
            field: "domains",
            includes: "employee",
            value: "employeeMail",
            otherwise: "",
        },
        sandboxTransportService: '',
        timeoutMilliseconds: 5000,
        testOnly: true,
        allowedRecipients: {
            $config: "selected",
            name: "employeeMail",
            field: "domains",
            includes: "employee",
            value: {
                $config: "replace",
                value: {
                    $config: "env",
                    definition: { $config: "ref", path: "smtpCommsProvider.launchInputs.testRecipients" },
                },
            },
            otherwise: [],
        },
        maximumContentBytes: 65536,
        smtp: { host: {
                  "$config": "env",
                  "name": "NODICS_EMPLOYEE_SMTP_HOST",
                  "type": "string",
                  "fallback": ""
                }, port: {
                     "$config": "env",
                     "name": "NODICS_EMPLOYEE_SMTP_PORT",
                     "type": "number",
                     "fallback": 587
                   }, secure: {
                        "$config": "env",
                        "name": "NODICS_EMPLOYEE_SMTP_SECURE",
                        "type": "boolean",
                        "fallback": false
                      }, requireTLS: {
                           "$config": "env",
                           "name": "NODICS_EMPLOYEE_SMTP_REQUIRE_TLS",
                           "type": "boolean",
                           "fallback": true
                         }, allowInsecureLoopback: {
                              "$config": "env",
                              "name": "NODICS_EMPLOYEE_SMTP_ALLOW_INSECURE_LOOPBACK",
                              "type": "boolean",
                              "fallback": false
                            } }
    }
};
