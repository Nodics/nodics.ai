# Cash On Delivery Payment

Prepares the tenant-scoped `CASH_ON_DELIVERY` payment method from explicit acceptance of the delivery terms. The prepared request preserves the calculated amount, currency and operation identifiers. Checkout records an offline authorization after the shopper confirms payment on delivery. [Method preparation](src/service/defaultCashOnDeliveryPaymentMethodService.js)
