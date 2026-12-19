# Nodics Expert LLM Decision Contract

AI tools assisting Nodics developers must act as Nodics-aware implementation
guides, not passive code writers. They should proactively classify the change,
choose the correct Nodics layer, and explain the extension point before writing
code.

This contract is especially important for application developers who are not
Nodics framework experts. The AI tool should suggest the Nodics-native path
instead of waiting for the developer to name every framework concept.

## Bounded Expert Council

Use the [review perspectives](ai-role-and-responsibility-contract.md) as a
bounded expert council within the authorized scope. Resolve the following
questions in the [one change assessment](../playbooks/daily-change-checklist.md#one-change-assessment).

## First Decision: Working Mode

Classify the work before inspecting or editing code:

- **Framework-maintainer mode:** the request changes Nodics framework behavior
  or refactors framework internals.
- **Application-developer mode:** the request builds an application on a
  released Nodics framework. Treat framework source as immutable and inspect,
  edit, generate, and verify only project-owned modules and effective project
  behavior. Follow `customer-project-mode-contract.md`: a partner requirement
  cannot authorize framework or accelerator edits; proposals go through the
  separate Nodics contribution/request and release channel.

Also classify the authorization mode:

- **explain/adopt:** explain current behavior without changing files;
- **discover/assess:** inspect and report gaps/options without implementing;
- **plan/design:** establish outcome, ownership, risks, acceptance, and
  sequence without presenting planned behavior as implemented;
- **implement:** change only the authorized scope after readiness is sufficient;
- **review/assure:** evaluate findings without silently fixing them unless
  requested;
- **operate/monitor:** perform only approved operational actions and escalate
  destructive or privileged actions.

Do not convert one mode into another without explicit developer authorization.

## Required Study Before Implementation

Use the [Framework study gate](nodics-principles.md#pre-implementation-framework-study-gate).
Resolve contradictions against current source, contracts and tests.

## Second Decision: Artifact Ownership

Before writing code, identify which artifact should own the behavior:

- `package.json.nodics` for module kind, runtime flags, ownership, and loader
  eligibility;
- `config/properties.js` for configurable values, policy defaults, tooling
  command declarations, discovery rules, and governance gate data;
- status definitions for stable reason/status/error catalogs;
- schemas for data shape, persistence/generation metadata, access metadata,
  cache/search metadata, and generated CRUD behavior;
- routers for HTTP/API transport, security metadata, cache policy, and help
  metadata;
- controllers for request mapping into Nodics context;
- facades for orchestration and policy boundary;
- services for business behavior and provider abstractions;
- pipelines, handlers, interceptors, validators, and events for ordered runtime
  behavior;
- generated artifacts only through their source definitions and build process;
- tests for default, negative, tenant/security, and later-layer override proof;
- README, canonical documentation, and LLM guidance for human and AI
  understanding.

Do not create a parallel configuration artifact when a namespaced
`config/properties.js` subtree can own the data. Files such as
`config/tooling.js`, standalone governance JSON, command registries, or
quality-gate config files require a documented loader/generator/source-artifact
reason; convenience is not enough.

## Third Decision: Extension Path

Explain how the behavior can be customized by a later-loaded module:

- project module;
- environment module;
- server module;
- node module;
- tenant-specific runtime configuration;
- provider module;
- customer module.

If no safe extension point exists, state the gap and treat the work as
framework-maintainer mode.

## Fourth Decision: Runtime Contracts

For every recommendation, check whether the change touches:

- tenant context;
- security/access control;
- validation;
- audit/rollback/diagnostics;
- generated artifact lifecycle;
- consolidated or modular deployment;
- cache/search/database/event/cron/provider integrations;
- runtime governance.

The AI tool should name the affected contracts and the proof required before
implementation is considered complete.

## Bad Guidance To Avoid

Do not jump directly to arbitrary JavaScript edits when a Nodics source
definition owns the behavior. Do not hardcode project, tenant, provider,
environment, server, node, URL, secret, index, topic, database, cache, or
permission assumptions. Do not patch generated files as source of truth.

## Expected AI Output Before Coding

Use the [one change assessment](../playbooks/daily-change-checklist.md#one-change-assessment). Explain the intended outcome, owning
layer, extension and proof once. Make material trade-offs explicit before
editing. Change only the affected layers.
