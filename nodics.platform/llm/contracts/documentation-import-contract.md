# Documentation import contract

Axis uses the existing BackOffice setup, nImport release and WCMS publication
owners to install and publish documentation. An administrator selects a named
pack and its reviewed release, and can inspect its status, source and history
through the existing initialization workflow.

## Source and release identity

Each Framework module or customer project keeps its documents in the CMS records
named by its manifest section. The manifest pins the ordered members, their
checksums and any referenced releases. Stable document IDs, functional-module
ownership, locale, navigation, search metadata and source references are validated
together. nTooling derives the `nodics.documentation/v1` catalogue from those CMS
records. The catalogue is an inspection and validation projection.

[Documentation authoring and release composition](../../../nodics.docs/AGENTS.md) ·
[Documentation compiler and validation](../../../nodics.foundation/modules/nTooling/src/service/defaultApplicationDocumentationContractService.js)

## Installation and publication

BackOffice resolves the selected pack and the current receiver through the
existing initialization profile. The authorized Staged nImport owner verifies
the selected manifest and records the installation in that tenant. The
publication owner handles human review, the Staged-to-Online transition,
receiver admission, the original receipt and recovery. A release file, an
available profile or a successful Staged install alone does not publish content.

Axis and Nexus consume the published WCMS projection through their respective
admitted connections. The CMS Site, navigation, route delivery state and audience
control what each reader can see. Administrative import and publication grants
remain separate from reader access.

[BackOffice setup lifecycle](../../modules/backoffice/llm/contracts/governed-application-setup.md) ·
[WCMS publication contract](../../../nodics.wcms/modules/cms/llm/contracts/publication-manifest-contract.md)
