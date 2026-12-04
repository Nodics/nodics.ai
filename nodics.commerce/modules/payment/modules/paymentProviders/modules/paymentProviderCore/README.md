# Payment Provider Core

Validates payment callback signatures, timestamps and replay evidence against the supplied replay store before returning a verified event ID. Provider-specific transport belongs to the selected adapter. [Callback verifier](src/service/defaultPaymentCallbackSecurityService.js)

Supply the original text or byte buffer and the event ID extracted by the provider adapter from that signed payload. The shared verifier rejects duplicate in-flight IDs for a given store. The store owns atomic replay protection across processes and restarts; an explicit refusal to record the event cannot produce verification evidence.
