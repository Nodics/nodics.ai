# Example: Creating A Scheduled Job

Use this example when a developer asks for recurring work, periodic cleanup, scheduled imports, retries, notifications, synchronization, or batch processing.

## Scenario

Run a scheduled import that checks a governed import location for pending product catalog files.

## Correct Ownership

The job definition belongs to the module that owns the business process.

- A framework-wide scheduling capability belongs to the scheduled-job capability module.
- A product catalog import job belongs to the project or catalog module that owns that catalog process.
- The persisted CronJob definition owns its schedule, active state and normal placement (`runOnNode`). The scheduler uses `tempNode` for temporary failover.
- Deployed nodes come from the runtime topology. CronJob validates admission before it applies a reviewed schedule draft.

## Correct Layering

Use this order:

1. Supply a reusable job through its owner’s data manifest or let an authorized operator create a tenant-scoped schedule draft and activate it through CronJob.
2. Reuse CronJob’s technical defaults for scheduler startup, retry timing and node monitoring. A deployment overrides these only when its requirements differ. Keep each job’s trigger, desired state and node placement on its record.
3. Put job behavior in a loader-visible service under `src/service`.
4. Use pipelines, interceptors, or events when the job participates in a larger process.
5. Use import/export/search/cache/event services instead of direct provider calls.
6. Add tests for schedule configuration, service behavior, tenant behavior, and failure handling.
7. Update module README, public docs when user-facing, and generated LLM context.

## Service Style

A local job binds its reviewed `jobDetail.startNode` to a loader-visible service method. The scheduler invokes it with the original tenant and CronJob definition. Return the owner operation’s outcome after the work completes so failure reaches the job lifecycle. The [CronJob trigger handler](../../../../../nodics.process/modules/cronjob/src/service/trigger/defaultCronJobTriggerHandlerService.js) also supports its separate Process and transport paths.

## Tests

Add tests for:

- job definition and schedule metadata;
- disabled job behavior;
- responsible node or server behavior when topology matters;
- service success behavior;
- failure and retry behavior;
- tenant-specific execution;
- event or pipeline behavior when the job triggers downstream processing;
- project override behavior.

## Verification

```bash
npm run test:suite -- --suite=cronjob
npm run test:basic
npm run llm:generate
npm run llm:validate
npm run quality:docs
```

Run topology tests when the job is responsible for cross-node behavior.

## What To Avoid

Avoid:

- copying persisted schedules or node assignments into runtime properties;
- running the same job on every node without a responsibility rule;
- bypassing import/export or provider services;
- writing files to root `temp` or unmanaged folders;
- adding jobs without audit or diagnostics;
- using sample data as production initialization.
