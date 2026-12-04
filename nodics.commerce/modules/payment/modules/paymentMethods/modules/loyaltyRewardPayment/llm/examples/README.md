# Loyalty Reward Payment examples

Use `paymentMethod: 'LOYALTY_REWARD'` and the participant’s `walletCode`. Checkout supplies the calculated amount and currency. Omit `rewardAmount` and `rewardCurrency` unless the caller needs to confirm those exact values. A mismatch rejects preparation. Omitted `programCode` and `rewardTypeCode` inherit the method owner’s settings. [Payment preparation](../../src/service/defaultLoyaltyRewardPaymentMethodService.js)
