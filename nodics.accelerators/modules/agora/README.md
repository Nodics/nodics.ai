# Agora

Agora composes reusable commerce capabilities over Commerce. The group loads
`agoraCore` for the browser sales channel, `agoraCatalog` for Apparel catalog
models and Product projections, and `agoraWeb` for the storefront's HTTP origin
and receiver bindings.

The [runtime composition](config/properties.js) declares the supported
`apparel` domain. Selecting `none` or `commerce` in `NODICS_AGORA_DOMAINS`
leaves the accelerator out of that deployment. Builder reads the supported
domain independently of this selection. It does not activate the group or
install a Sample.

Kickoff owns the `agora.apparel` reference sample records and selects the
application. The storefront executable belongs to the experience workspace.
See [the group contract](AGENTS.md) for extension and ownership rules.
