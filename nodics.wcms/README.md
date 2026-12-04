# nodics.wcms

`nodics.wcms` is the standard Nodics web content management functional module.

It extends `nodics.foundation` and packages the reusable CMS/WCMS capabilities used to
author, publish, and deliver content-driven applications such as Nodics Axis.

The Platform runtime remains responsible for identity, onboarding, and runtime
module governance. WCMS owns content schemas, page/component data, publication,
and delivery contracts.


Release source selectors now live in ordinary `data.dataReleases.contributions`,
merged by source `moduleName` with explicitly replaced section lists. Role-profile
selection is retired. Discovery remains inert; actual destination owners and
explicit publication context govern admission. See
[release composition](llm/contracts/README.md#explicit-release-contribution-composition).

WCMS owns the inert `wcmsFoundation` profile copy and nImport foundation-step reference. Deployments select the profile explicitly.

WCMS supplies [Online route admission](llm/contracts/README.md#online-route-admission).
The Online delivery composition closes generic schema, schema maintenance,
Data Import and Media management HTTP routes by default. Publication and
published delivery retain their existing controls.

Identical standard receiver section lists delegate to their implementing source
modules through existing nConfig references. Keep this group’s actual bounded
composition selections; do not copy a complete owner default or broaden a
receiver to all installed sections. Preserve atomic replacement, EXPLICIT policy
and separate receiver admission. See the nImport receiver contribution contract.
