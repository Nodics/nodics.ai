# Cash On Delivery Payment examples

Submit `paymentMethod: "CASH_ON_DELIVERY"` and `acceptTerms: true` when the shopper confirms payment on delivery. Checkout passes that decision to the method. An absent tenant or unconfirmed terms reject preparation before Checkout records offline authorization. [Method input and result](../../src/service/defaultCashOnDeliveryPaymentMethodService.js)
