# discoveryMapping

`discoveryMapping` owns the provider-neutral mapping rules that turn a domain
record into a Discovery document. It describes field mappings, analyzer intent,
display fields, and sensitive-field handling without owning the domain record
itself.

## Ownership

- Owns generic mapping policy for Discovery documents.
- Does not own product, content, profile, order, or other domain source data.
- Keeps customer-sensitive fields explicit so source providers cannot
  accidentally index private data.

The display and sensitive field lists are optional arrays of field names. An omitted or empty display list includes every field permitted by the sensitive list. Sensitive fields take precedence. A malformed list produces an empty display projection.

## Extension

Domain modules contribute their own source-provider mappings through the
supported Discovery contracts. Keep reusable mapping behavior here and put
entity-specific eligibility or transformation decisions in the owning domain.

## Verification

Run the focused contract test from the repository root after changes:

```bash
node nodics.discovery/modules/discoveryMapping/test/discoveryMappingContract.test.js
```

This capability declares an inert model-service inventory for [governed Local reset](../../../nodics.foundation/modules/nSystem/llm/contracts/local-reset.md).
A server must explicitly select it; contributions never enable reset or bypass tenant, environment, confirmation or required-service checks.
