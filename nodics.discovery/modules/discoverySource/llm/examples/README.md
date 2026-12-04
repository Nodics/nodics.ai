# discoverySource Examples

During post-initialization, Copilot Knowledge registers its repository and
published-documentation providers under `COPILOT_KNOWLEDGE`. Its ingestion
service resolves the source type and calls the selected provider’s `read`
operation. Knowledge retains ownership of ingestion and source approval.

For an example using `PRODUCT`, the Discovery Source contract test registers
an in-memory provider and resolves the same object by owner type and source
code. A customer extension can use that registry when it supplies its own
provider.
