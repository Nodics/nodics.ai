# Nodics Commerce

Nodics Commerce is the functional composition boundary for the
implemented Store, Product, Pricing, Tax, Promotion, Inventory, Cart,
Bidding, Checkout, Order, Payment, Fulfillment, and reverse-lifecycle capabilities.
Concrete child modules own business schemas and behavior; this source-free root
owns only functional identity, composition, declarative configuration,
shared presentation metadata, and stable cross-capability policy.

The Commerce group supplies the default [Application Builder template](../nodics.foundation/modules/nTooling/llm/contracts/application-builder.md#authorities).
A new project can plan a starter without a reference package declaration.
Store and catalog identifiers in that plan create no business records.

The reference runtime is `nodics.kickoff/kickoffLocal/commerceServer`.
Provider simulators are disabled by default in the framework, and local or
offline conformance is never a production-provider qualification claim.

For Platform runtimes that explicitly declare `nodics.commerce` as a discovery
root, Commerce contributes its selected owner access definitions to the Platform
data-release catalogue, including Order and Digital Core `participantReadAccess`
sections for separately assigned Enterprise readers. This source visibility does
not activate Commerce modules, install the
releases, assign roles or grant operational authority.

Read `AGENTS.md`, the contracts and examples, generated context, canonical
Commerce documentation, and the release-readiness evidence before changes.


Release source selectors now live in ordinary `data.dataReleases.contributions`,
merged by source `moduleName` with explicitly replaced section lists. Role-profile
selection is retired. Discovery remains inert; actual destination owners and
explicit publication context govern admission. See
[release composition](llm/contracts/README.md#explicit-release-contribution-composition).

Identical standard receiver section lists delegate to their implementing source
modules through existing nConfig references. Keep this group’s actual bounded
composition selections; do not copy a complete owner default or broaden a
receiver to all installed sections. Preserve atomic replacement, EXPLICIT policy
and separate receiver admission. See the nImport receiver contribution contract.
