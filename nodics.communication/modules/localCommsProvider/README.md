# localCommsProvider

Deterministic local-only delivery provider. This module follows the active `nodics.communication` ownership contract. Read `AGENTS.md` and `llm/contracts/README.md`; verify through focused tests and the effective server build.

A deployment can explicitly select `DefaultLocalCommunicationProviderService` in its Communication channel provider. The adapter records deterministic, content-free acceptance for that delivery. The intent code and idempotency key come from the retained Communication intent. Replaying a settled intent uses its stored outcome. Other delivery channels retain their own provider selection and credentials.
