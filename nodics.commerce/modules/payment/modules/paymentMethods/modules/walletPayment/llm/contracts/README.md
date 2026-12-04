# Wallet Payment contracts

The Wallet Payment method requires a tenant and a provider token beginning with `wallet_`. It returns an immutable `WALLET` request carrying the original amount, currency, idempotency key and correlation ID. Payment Core handles provider execution. [Method preparation](../../src/service/defaultWalletPaymentMethodService.js)
