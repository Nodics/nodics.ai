# Card Payment

Prepares the tenant-scoped `CARD` payment method from an opaque card token beginning with `tok_`. The prepared request preserves the calculated amount, currency and operation identifiers. Payment Core resolves the selected provider when Checkout requests an authorization. [Method preparation](src/service/defaultCardPaymentMethodService.js)
