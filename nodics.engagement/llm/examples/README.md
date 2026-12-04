# Customer Engagement Examples

## Supported activation

A runtime that loads `nodics.engagement` resolves its seven declared children. Customer Review checks the routed tenant’s receiver approval for the public or signed operation. A deployment can explicitly disable `engagement.capabilities.customerReview` while keeping the same package graph.

## Supported customization

A customer project adds a later-loaded contact extension module and overrides only its routing policy. It preserves the `nodics.engagement` identity and does not copy the framework group or archived CRES implementation.

## Safe Communication absence

When the bridge is disabled, `engagementComms` returns `DEFERRED` with `BRIDGE_DISABLED`. If the selected Communication port is unavailable, it returns `DEFERRED` with `COMMUNICATION_UNAVAILABLE`. Both outcomes preserve the accepted Engagement record. Communication owns delivery evidence.

## Rejected designs

- Adding domain schemas or routes under the group root.
- Removing a required child to disable a feature.
- Calling residual `DefaultNotify*` or Customer Review generated artifacts as current authority.
- Putting provider credentials, tenant ids, permissions, or retention durations directly in source.
