# Private Negotiated Price Contract

`priceQuote` stores an immutable trusted quote. `DefaultNegotiatedPriceService`
issues it only from an authorized server-side Commerce operation; no public
route accepts a customer-selected price override. Canonical `DefaultExactAmountService`
normalizes and calculates amounts without floating point arithmetic.

Quote redemption requires matching enterprise, customer checkout principal,
product and (for new bidding quotes) variant, store, currency, quantity, cart, order and unexpired validity. Normal
catalog price discovery remains unchanged. The checkout preflight validates the
private order binding before any downstream reservation.

The unique command code and immutable terms hash prevent replay with altered
terms. Pricing inserts each original quote once and checks the retained command hash after the write or a conflict. Bidding saves the private quote, cart and order references with the acceptance decision. An older in-flight decision can recover those same references from its existing Pricing quote after Store terms change. The business API exposes them only after acceptance. Generic schema and BackOffice editing remain disabled for both records. Payment
and ownership settlement still belong to their existing owners.
