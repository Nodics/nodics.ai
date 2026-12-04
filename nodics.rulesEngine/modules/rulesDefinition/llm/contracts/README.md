# rulesDefinition Contracts

Own draft/edit/version persistence and validation-ready definitions. Published versions are immutable and consumers remain domain owners.

Draft changes invalidate simulation and approval with `$unset`, not null object values. Preparing a successor also unsets validation; immutable published versions remain unchanged. Caller-supplied approval and simulation never survive a draft edit.

## Structured authoring and review

Draft edits compare the current draft revision and require an acknowledged single-record update; an explicit expectedDraftRevision rejects stale user observations. Caller-supplied approval/simulation is discarded, and an edit invalidates previous evidence. Operand validation rejects incompatible types, malformed lists/ranges and values outside declared choices. Incomplete drafts remain saveable with validation issues, while validation/publication refuse them. Score-band successors unset object validation rather than storing null. Definition limits remain Framework defaults; project overrides contain only real exceptions.

Immutable score-band reads use the selected tenant, exact band-set code and
published version. A historical evaluation keeps that version after the current
pointer advances. Current-version simulation first resolves the band's own
pointer. Ambiguous, refused or mismatched owner reads stop evaluation and
successor preparation.

Newly published Rules and band versions carry the original draft revision and
are inserted once. The source draft advances only on the original version and
revision. A maker-checker decision and its new current version share that
head update. Effective policy discovery checks the source pointer before
selecting a new candidate. A failed or lost acknowledgement requires inspection
of the original immutable version, source draft, Process decision and audit
before recovery. Published historical pins stay independently readable.
