# Store examples

[Store contracts for deployment placement, outlet reads and Sales Channels](../contracts/README.md)

```js
SERVICE.DefaultStoreContextService.resolveStoreCode({
    storeCode: 'duStore', payload: { storeCode: 'duStore' }
});
// For an already-authorized record:
SERVICE.DefaultStoreContextService.resolveStoreCode({}, ownedCart.storeCode);
```

Contradicting the stored code is rejected. This helper does not look up a Store
or prove selling eligibility; use the existing owning validation when required.
