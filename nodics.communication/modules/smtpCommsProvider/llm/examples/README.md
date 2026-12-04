# Email provider examples

The Email provider supports two delivery modes. The sandbox adapter sends through an injected transport. Controlled SMTP resolves the approved sender and credential references for each send and enforces the configured recipient scope. Communication owns provider selection and retry decisions.

Use the existing owner bindings to supply the deployment’s SMTP inputs. Copying Framework defaults into the project is unnecessary. The owner contract describes mode selection, qualification and credential rotation. [SMTP provider contract](../contracts/README.md)

The adapter suite exercises both modes, including disabled delivery, missing credentials, recipient admission and uncertain outcomes. [SMTP adapter examples](../../test/smtpRuntimeAdapter.test.js)
