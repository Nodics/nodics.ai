# Bank Transfer Payment

Prepares the tenant-scoped `BANK_TRANSFER` payment method from a bank reference beginning with `bank_`. The prepared request preserves the calculated amount, currency and operation identifiers. This method is available to a caller that supplies a bank reference. The standard storefront Checkout placement does not select it. [Method preparation](src/service/defaultBankTransferPaymentMethodService.js)
