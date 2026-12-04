# Payment Provider Core contracts

The shared callback verifier accepts an event ID, an HMAC signature, a timestamp within five minutes and a replay store. It records the event after checking freshness, prior receipt and signature. Calling this helper produces verification evidence. A payment adapter owns reconciliation of its payment attempt. [Callback verifier](../../src/service/defaultPaymentCallbackSecurityService.js)
