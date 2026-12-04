# Loyalty Reward Provider Examples

- `AUTHORIZE` reserves points in Loyalty.
- `CAPTURE` captures a reservation.
- `VOID` releases a reservation.
- `REFUND` reverses the captured reward ledger entry.

## Customer-selected acceptance fixture

In `test/fixtures/acceptance.json` or its environment overlay, place the
reviewed inputs directly under the profile name.

```json
{
  "loyaltyRewardCheckout": {
    "customerCode": "partner-test-customer",
    "walletCode": "existing-partner-wallet",
    "productCode": "partner-digital-pass",
    "variantCode": "partner-digital-pass-single",
    "programCode": "partner-program",
    "rewardTypeCode": "points",
    "rewardCurrency": "POINTS",
    "providerCode": "loyalty-reward-points",
    "rewardScale": 2,
    "maximumRewardAmount": "5.00",
    "cart": {
      "storeCode": "partner-store",
      "channelCode": "web",
      "locale": "en",
      "jurisdiction": "GB",
      "currency": "GBP"
    },
    "customer": {
      "email": "customer@example.test",
      "firstName": "Test",
      "lastName": "Customer"
    },
    "shippingAddress": {
      "line1": "1 Test Street",
      "city": "London",
      "region": "London",
      "postalCode": "TEST",
      "country": "GB"
    }
  }
}
```

These are example identifiers, not installed data or framework defaults. Supply
legitimate customer/service credentials separately as described in the contract.
An unfunded wallet or HTTP 403 is a prerequisite/authorization failure, not an
invitation to seed rows or grant permissions. A calculation above `5.00` rejects
before placement. The command exits 0 when Checkout, Order, Payment, Loyalty and Digital confirm
the same purchase. An unmet prerequisite or inconsistent receipt exits 1. Inspect
the correlated Order and ledger through their owners before another explicit run.
