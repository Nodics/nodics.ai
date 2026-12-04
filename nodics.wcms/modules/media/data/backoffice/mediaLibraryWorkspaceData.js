/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module media/data/backoffice/mediaLibraryWorkspaceData
 * @description Defines Media-owned library and publication workspace presentation.
 * @layer data
 * @owner media
 * @override Override supported review labels through the Media review presentation overlay. The Media capability owns the workspace contract.
 */
const libraryWorkspace = {
    contractVersion: 1,
    ownerSelector: {
      runtimeRoleCode: "WCMS_STAGED",
      publicationRole: "STAGED",
    },
    renderer: "axis.workspace.backend-operations",
    title: "Media Library",
    description: "Current governed media metadata and exact source versions.",
    defaultTab: "library",
    tabs: [
      {
        id: "library",
        label: "Library",
        sections: [
          {
            id: "media-library-records",
            type: "listing",
            title: "Media Records",
            endpoint: {
              method: "GET",
              path: "/nodics/media/v0/library",
              resultPath: "items",
            },
            rowNavigation: {
              label: "Inspect publication",
              route: "/media/publication",
              parameters: { mediaCode: "code" },
            },
            columns: [
              { field: "code", label: "Media code" },
              { field: "name", label: "Name" },
              { field: "folderCode", label: "Folder" },
              { field: "status", label: "Status" },
              { field: "versionId", label: "Exact version" },
              { field: "access", label: "Access" },
              {
                field: "publicationRequestAvailable",
                label: "Publication eligible",
              },
            ],
            filters: [
              {
                name: "code",
                label: "Media code",
                type: "TEXT",
                maximumLength: 192,
              },
              {
                name: "folderCode",
                label: "Folder code",
                type: "TEXT",
                maximumLength: 192,
              },
              {
                name: "pageNumber",
                label: "Page",
                type: "TEXT",
                defaultValue: "1",
                maximumLength: 5,
              },
              {
                name: "pageSize",
                label: "Page size",
                type: "TEXT",
                defaultValue: "50",
                maximumLength: 3,
              },
            ],
          },
        ],
      },
    ],
  };

module.exports = {
  workspace: libraryWorkspace,
  review: {
    presentation: {
      en: {
        title: 'Captured asset for review', captured: 'These details belong to the exact source retained for this publication. They may differ from the current working asset.',
        version: 'Captured version', fileType: 'File type', size: 'File size', preview: 'View reviewed image', hide: 'Hide image',
        loading: 'Loading captured image…', unavailable: 'The captured evidence could not be confirmed. Refresh it or ask the Media administrator to inspect this original publication.',
        unsupported: 'Inline preview is unavailable for this file type, size or your current access. Review the original publication with the Media administrator.',
        historical: 'This is retained review evidence. It does not confirm the current website or grant an approval.',
        refresh: 'Refresh captured evidence', publication: 'Inspect publication request', openAsset: 'Open working asset',
      },
      ar: {
        title: 'الأصل المحفوظ للمراجعة', captured: 'تخص هذه التفاصيل المصدر المحدد المحفوظ لطلب النشر. وقد تختلف عن الأصل الجاري العمل عليه.',
        version: 'النسخة المحفوظة', fileType: 'نوع الملف', size: 'حجم الملف', preview: 'عرض الصورة قيد المراجعة', hide: 'إخفاء الصورة',
        loading: 'جارٍ تحميل الصورة المحفوظة…', unavailable: 'تعذر تأكيد أدلة المراجعة. حدّثها أو اطلب من مسؤول الوسائط فحص طلب النشر الأصلي.',
        unsupported: 'المعاينة غير متاحة لهذا النوع أو الحجم أو لصلاحياتك الحالية. راجع الطلب الأصلي مع مسؤول الوسائط.',
        historical: 'هذه أدلة مراجعة محفوظة. لا تؤكد حالة الموقع الحالية ولا تمنح صلاحية الموافقة.',
        refresh: 'تحديث أدلة المراجعة', publication: 'فحص طلب النشر', openAsset: 'فتح الأصل الجاري',
      },
    },
  },
  publicationWorkspace: {
    contractVersion: 1,
    renderer: "axis.workspace.backend-operations",
    ownerSelector: {
      runtimeRoleCode: "WCMS_STAGED",
      publicationRole: "STAGED",
    },
    title: "Media Publication",
    description: "Choose an asset, inspect its current version, and request publication approval.",
    defaultTab: "library",
    tabs: [
      { id: "library", label: "Choose an asset", sections: libraryWorkspace.tabs[0].sections },
      {
        id: "request",
        label: "Request Approval",
        sections: [
          {
            id: "media-publication-request",
            type: "form",
            title: "Exact-Version Publication Request",
            submitLabel: "Request Approval",
            successMessage:
              "Publication request recorded. Approval and Online activation remain governed.",
            resultSummary: [
              { field: "state", label: "Publication status" },
              { field: "publicationCode", label: "Publication reference" },
              { field: "mediaCode", label: "Asset" },
              { field: "versionId", label: "Source version" }
            ],
            resultNavigation: { label: "Review this approval", route: "/process/tasks", parameters: { instanceCode: "workflowRef" } },
            endpoint: {
              method: "POST",
              path: "/nodics/media/v0/library/publications",
              bodyShape: "FIELDS",
            },
            readSource: {
              endpoint: {
                method: "GET",
                path: "/nodics/media/v0/library/{mediaCode}",
              },
              parameter: "mediaCode",
              fields: { mediaCode: "code", versionId: "versionId" },
              commandId: "requestPublication",
              unavailableMessagePath: "publicationReadiness.message",
              unavailableMessage:
                "Current Media source is not eligible for publication. Review its prerequisites and refresh inspection.",
            },
            fields: [
              {
                name: "mediaCode",
                label: "Media code",
                type: "TEXT",
                required: true,
                maximumLength: 192,
                defaultFromParameter: "mediaCode",
              },
              {
                name: "versionId",
                label: "Exact version",
                type: "TEXT",
                required: true,
                maximumLength: 16,
                defaultFromParameter: "versionId",
              },
              {
                name: "publicationCode",
                label: "Publication request reference",
                type: "IDEMPOTENCY",
                required: true,
                maximumLength: 128,
              },
            ],
          },
        ],
      },
    ],
  },
};
