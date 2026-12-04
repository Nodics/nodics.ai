# Wallet Payment

Prepares the tenant-scoped `WALLET` payment method from a wallet token beginning with `wallet_`. The prepared request preserves the calculated amount, currency and operation identifiers. Payment Core resolves the provider for the operation. Loyalty reward balances use their own payment method. [Method preparation](src/service/defaultWalletPaymentMethodService.js)
