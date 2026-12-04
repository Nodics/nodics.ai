# discoveryQuery Contracts

`discoveryQuery` owns provider-neutral query option construction from governed query profiles. An owner may supply its effective starting size and profile cap. A caller that omits either value inherits the corresponding Discovery default. Each public page stays within the selected cap, including when the requested size is invalid.


## Ownership evidence

The package declares `sourceOnly`: its bounded query/options builders are local
source helpers without callable endpoints or persisted authority. Any future
callable/schema claim contradicts this declaration and must reject admission.
