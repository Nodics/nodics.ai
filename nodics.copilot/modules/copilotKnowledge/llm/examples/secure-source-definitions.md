# Secure Source Definition Examples

These are Knowledge source definitions. Keep the reviewed definition with its owner.
A source can be visible to the listed audiences only when its tenant, permissions and
other restrictions also match the caller.

For published guidance, obtain `contentDigest` from the CMS Online publication proof
for the exact tenant, site, route, locale and delivery channel. Use that digest as
the value of `contentDigest` in the example. Copilot rechecks the public Online page
and its digest when it reads the source. The route under `paths` has no leading slash.
The CMS delivery channel (`web`) and the Copilot audiences serve different purposes.

```js
{
    code: 'nodics-public-docs',
    repository: 'cms-online',
    project: 'nodics',
    module: 'cms',
    owner: 'cms',
    version: contentDigest,
    sourceType: 'PUBLISHED_DOCUMENTATION',
    classification: 'PUBLIC',
    paths: ['guides/getting-started'],
    tenantScopes: ['exampleTenant'],
    publishedContent: {
        site: 'guide-site', locale: 'en', channel: 'web',
        digests: { 'guides/getting-started': contentDigest }
    },
    public: true,
    lifecycle: 'ONLINE',
    allowedChannels: ['PUBLIC', 'CUSTOMER', 'EMPLOYEE'],
    secretScanPolicy: 'REQUIRED',
    enabled: true
}
```

Engineering contracts require an employee with the restricted Knowledge read permission.

```js
{
    code: 'nodics-agent-contracts',
    repository: 'nodics.ai',
    project: 'nodics',
    module: 'nodics.copilot',
    owner: 'nodics.copilot',
    version: 'reviewed-commit-or-release',
    sourceType: 'AGENTS_CONTRACT',
    classification: 'RESTRICTED',
    paths: ['AGENTS.md', '**/AGENTS.md'],
    excludedPaths: ['**/llm/generated'],
    allowedExtensions: ['.md'],
    limits: {
        maximumFiles: 500,
        maximumFileBytes: 524288,
        maximumSourceBytes: 8388608
    },
    allowedChannels: ['EMPLOYEE'],
    requiredPermissions: ['copilot.knowledge.restricted.read'],
    secretScanPolicy: 'REQUIRED',
    enabled: true
}
```

Customer project sources require both the original tenant and the named customer project.

```js
{
    code: 'acme-project-docs',
    repository: 'acme.backend',
    project: 'acme',
    module: 'acme.platform',
    owner: 'acme.platform',
    version: 'reviewed-commit-or-release',
    sourceType: 'CUSTOMER_PROJECT',
    classification: 'CUSTOMER',
    paths: ['README.md', 'docs'],
    allowedChannels: ['CUSTOMER', 'EMPLOYEE'],
    tenantScopes: ['acmeTenant'],
    customerProjectScopes: ['acme'],
    secretScanPolicy: 'REQUIRED',
    enabled: true
}
```

Model and attribute selections for a database-driven Knowledge Base are managed in
Axis. The model owner verifies each selection and the administrator approves the
build. [Knowledge Base contract](../contracts/README.md) · [Knowledge Studio](knowledge-studio.md)
