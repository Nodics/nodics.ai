# Discovery Examples

## Product PLP

Product publication prepares the Product search projection.
`DefaultProductDiscoveryService` resolves the selected index configuration
and uses the available Discovery query builder for page and sort options.
Commerce Search translates eligible published merchandising rules into actions
on Product cards. A project can extend those owners independently.

## WCMS page search

WCMS Experience owns the publication indexing service for page documents.
Its Online publication service calls that owner to build the projection payload. A separate
source provider can be registered if a project needs to expose additional
content through the Discovery Source registry.

## Rejected

- Indexing raw Product, Price, Inventory, or WCMS records directly from arbitrary collections.
- Putting Product ranking rules in the generic Discovery module.
- Reimplementing Elasticsearch client behavior outside `nSearch`.
