# Card Payment contracts

The Card Payment method requires a tenant and a provider token beginning with `tok_`. It returns an immutable `CARD` request carrying the original amount, currency, idempotency key and correlation ID. Payment Core handles provider execution. [Method preparation](../../src/service/defaultCardPaymentMethodService.js)
