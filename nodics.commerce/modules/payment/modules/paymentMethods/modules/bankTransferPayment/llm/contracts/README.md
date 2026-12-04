# Bank Transfer Payment contracts

The Bank Transfer Payment method requires a tenant and a bank reference beginning with `bank_`. It returns an immutable `BANK_TRANSFER` request carrying the original amount, currency, idempotency key and correlation ID. Payment Core handles provider execution. [Method preparation](../../src/service/defaultBankTransferPaymentMethodService.js)
