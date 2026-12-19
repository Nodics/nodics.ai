# Axis Experience Studio Guide

Experience Studio is the business and developer control surface for targeted CMS experiences.

It can later be integrated with Page Designer, but it must keep the same backend model:

```text
CMS component/container + cmsExperiencePlacement + publish/index status
```

## 1. Navigation

Recommended Axis navigation:

```text
Content and Experience
  Experience Studio
    Placements
    Preview
    Index Status
```

Required permissions:

| Axis section | Permission |
| --- | --- |
| Experience Studio | `WCMS_EXPERIENCE_VIEW` |
| Placements | `WCMS_EXPERIENCE_VIEW`, `WCMS_EXPERIENCE_EDIT` |
| Preview | `WCMS_EXPERIENCE_PREVIEW` |
| Index Status | `WCMS_EXPERIENCE_PUBLISH_STATUS` |
| Override/Rollback actions | `WCMS_EXPERIENCE_OVERRIDE` |

## 2. Placements screen

Purpose:

```text
Let business users decide where and when CMS components appear.
```

Recommended list columns:

| Column | Example |
| --- | --- |
| Code | `agoraApparelShopNewArrivalsHeroPlacement` |
| Site | `agoraApparelSite` |
| Page type | `PRODUCT_LISTING` |
| Slot | `hero` |
| Target type | `COLLECTION` |
| Target code | `agoraNewArrivals` |
| Component | `agoraApparelProductListingExperience` |
| Priority | `90` |
| Status | `ACTIVE` |
| Publication | `STAGED` |
| Locale | `en-US` |
| Channel | `web` |

Recommended filters:

- site;
- page type;
- slot;
- target type;
- target code;
- status;
- locale;
- channel;
- date window.

## 3. Placement editor

Recommended sections:

```text
Identity
  Code
  Name/description if available

Scope
  Site
  Page type
  Slot
  Locale
  Channel
  Region
  Device

Targeting
  Target type
  Target code
  Customer segments
  Priority
  Specificity
  Date window

Content
  Component/container selector
  Renderer key preview
  Contract version
  Media preview
  Property preview

Governance
  Delivery status
  Publication status
  Revision
```

## 4. Visual layout suggestion

Wireframe:

```text
┌──────────────────────────────────────────────────────────────┐
│ Experience Studio                                             │
│ Configure targeted CMS experiences for published journeys.    │
├───────────────────────┬──────────────────────────────────────┤
│ Filters               │ Placements                            │
│ Site                  │ ┌──────────────────────────────────┐ │
│ Page type             │ │ New Arrivals Hero                │ │
│ Target type           │ │ PRODUCT_LISTING / hero           │ │
│ Status                │ │ COLLECTION: agoraNewArrivals     │ │
│                       │ │ Component: ProductListingExp.    │ │
│                       │ └──────────────────────────────────┘ │
└───────────────────────┴──────────────────────────────────────┘
```

## 5. Preview screen

Purpose:

```text
Resolve a Staged experience before publishing.
```

Preview form fields:

```text
Site
Page type
Target type
Target code
Locale
Channel
Device
Region
```

The preview API must force:

```text
previewMode=true
```

Recommended preview result panels:

1. Resolved slots.
2. Matched placements.
3. Fallback slots used.
4. Renderer key and contract version.
5. Missing/unsupported renderers.
6. Scheduling conflicts.
7. Storefront-safe JSON payload.

## 6. Index Status screen

Purpose:

```text
Let business and support users verify whether published experiences are indexed and active.
```

Recommended status cards:

```text
Current Online index
  Alias: cms_experience_agoraApparelSite_online_current
  Version: manifest-v12
  Documents: 42
  Last indexed: 2026-08-31 10:15
  Status: Current

Staged preview index
  Alias: cms_experience_agoraApparelSite_staged_current
  Version: manifest-v13-preview
  Documents: 45
  Status: Ready for approval

Failures
  Last failed event
  Retry count
  Failure code
  Suggested recovery action
```

## 7. Page Designer integration later

Later, Page Designer may expose an action:

```text
Attach experience rule
```

But it must create/update the same backend entity:

```text
cmsExperiencePlacement
```

Do not create a second Page Designer-only rule model.

## 8. Axis user journey

```mermaid
flowchart LR
  A[Open Experience Studio] --> B[Select site and page type]
  B --> C[Create placement]
  C --> D[Attach component/container]
  D --> E[Preview targeted journey]
  E --> F{Looks correct?}
  F -->|No| C
  F -->|Yes| G[Submit/publish]
  G --> H[Check index status]
  H --> I[Verify storefront]
```

## Explicit private preparation before publication

Select the Site, page and journey dimensions, then choose **Prepare private preview**. This explicit employee action requires PREVIEW permission plus persisted CMS Site/Catalog access. It prepares only the private Staged generation; it does not approve or publish Online. After a complete receipt, choose **Run preview** to inspect the resolved slots. Changed context retires old results. A failed or uncertain preparation stays held: inspect current status, then explicitly retire only the exact pending generation when needed. There is no automatic command retry. A user with review, approve and publish rights may perform every authorized stage. Online publication remains an independent governed action.

Fixed owner operations are `GET /authoring/preparation`, `POST /authoring/preparation`, and `POST /authoring/preparation/abandon`. The latter requires the inspected revision and pending token. Browsers submit journey selectors only; they never submit projections, identity, provider commands or clock overrides. Frame defaults live under `wcmsExperience.stagedPreview`; project config may contain only intentional overrides.

### Compare placements before saving

For the same collection and slot, specificity 7 appears before specificity 3,
even if the second placement has a higher priority. A placement for all
languages can also appear with an English placement. Choose distinct priorities
when Studio reports a conflict, save and inspect the private preview. A change
to another placement requires a fresh inspection. Publishing is separate.
