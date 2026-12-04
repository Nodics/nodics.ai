# Cash On Delivery Payment contracts

The cash-on-delivery method requires a tenant and explicit acceptance of the delivery terms (`acceptTerms: true`). It returns an immutable `CASH_ON_DELIVERY` request carrying the original amount, currency, idempotency key and correlation ID. Checkout records the offline authorization without contacting a payment provider. [Method preparation](../../src/service/defaultCashOnDeliveryPaymentMethodService.js)
