/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module otp/data/documentation/otpDocumentationRelease002SearchMetadataData
 * @description Defines OTP documentation search metadata for this CMS release.
 * @layer data
 * @owner otp
 * @override Author a reviewed successor through the OTP documentation pack.
 */
module.exports = {
  "record0": {
    "code": "nodicsDocsSearchnodenodicsdocsnodepagesecurityotpsecurityflow",
    "product": "nodicsDocumentationProduct",
    "targetType": "NODE",
    "targetCode": "nodicsDocsNodePagesecurityOtpSecurityFlow",
    "title": "OTP and Security Flow",
    "summary": "OTP generation, delivery intent, verification, expiry, retry, throttling, lockout, audit, and secure frontend message behavior.",
    "searchText": "OTP and Security Flow OTP generation, delivery intent, verification, expiry, retry, throttling, lockout, audit, and secure frontend message behavior. otp verification security throttling audit",
    "keywords": [
      "otp",
      "verification",
      "security",
      "throttling",
      "audit"
    ],
    "facets": {
      "nodeLevel": "PAGE_LINK",
      "nodeType": "PAGE",
      "audience": [
        "business",
        "architect",
        "administrator",
        "developer",
        "operator",
        "qa",
        "ai-tool"
      ]
    },
    "managedInAxis": true,
    "axisAuthoringPermissions": [
      "documentation.search.preview"
    ],
    "workflowRequired": true,
    "workflowTriggers": [
      "SEARCH_METADATA_CHANGE"
    ],
    "locale": "en",
    "channel": "web",
    "accessPolicy": "nodicsDocsAccessPublic",
    "accessMode": "PUBLIC",
    "lifecycleState": "STAGED",
    "indexState": "INDEX_READY",
    "active": true
  },
  "record1": {
    "code": "nodicsDocsSearchpagenodicsdocsmetadatasecurityotpsecurityflow",
    "product": "nodicsDocumentationProduct",
    "targetType": "PAGE",
    "targetCode": "nodicsDocsMetadatasecurityOtpSecurityFlow",
    "title": "OTP and Security Flow",
    "summary": "OTP generation, delivery intent, verification, expiry, retry, throttling, lockout, audit, and secure frontend message behavior.",
    "searchText": "OTP and Security Flow OTP generation, delivery intent, verification, expiry, retry, throttling, lockout, audit, and secure frontend message behavior. # OTP and Security Flow\n\nnOtp generates a short-lived numeric challenge. nToken validates the token in the routed tenant and waits for an acknowledged conditional update when consuming a single-use token or recording a failed attempt. Profile and the consuming journey own the subject, session, purpose and permission checks. For beginners, follow how one challenge is issued, delivered and validated. Keep raw values out of logs and qualify the deployment’s persistence adapter, delivery and abuse controls before using a challenge for a sensitive action.\n\n## Source map\n\nDevelopers should bind the challenge to the trusted subject and purpose through the nToken pipelines. The token owner validates the routed tenant against the authenticated tenant when supplied. Its conditional update matches the current row, purpose, active state, expiry and remaining attempts. Exercise expiry, exhausted attempts, concurrent validations and uncertain persistence receipts with the deployment’s selected adapter.\n\n| Owner-relative source | Actual responsibility |\n| --- | --- |\n| src/service/DefaultOtpService.js | Both issue and verification select the OTP token type before delegating to DefaultTokenService. |\n| src/service/handler/defaultOtpHandlerService.js; config/properties.js | crypto.randomInt range and validUpTo expiry seconds. |\n| ../nToken/src/service/DefaultTokenService.js | Token generation/validation pipeline dispatch. |\n| ../nToken/src/service/pipelines/defaultGenerateTokenPipelineService.js | Existing-token reuse. The requesting tenant’s token-type attempt cap applies, with the generic cap inherited when the type omits its own limit. |\n| ../nToken/src/service/pipelines/defaultValidateTokenPipelineService.js | Active scoped lookup, expiry and value check. Single-use consumption, expiry and wrong attempts require an acknowledged conditional owner update. |\n| src/router/routers.js; README.md | Secured route boundary and required application security qualification. |\n\n## Flow\n\n```mermaid\nsequenceDiagram\n  participant App as Trusted consuming journey\n  participant Otp as nOtp\n  participant Token as nToken pipeline / generated persistence\n  App->>Otp: Generate model with trusted key + ops\n  Otp->>Token: type OTP / generateToken\n  Token-->>App: Internal token result (not safe public projection)\n  Note over App: Delivery, cooldown and audit need separate integration\n  App->>Otp: Validate trusted key + ops + submitted value\n  Otp->>Token: validateToken\n  Note over Token: Await conditional write for single use, expiry or wrong attempt\n  Token-->>App: Confirmed result or validation error\n```\n\nBind key to the authorized subject/session/challenge and ops to a fixed allowed purpose in the consuming backend. Both are required, but the generic token pipeline does not prove subject/session ownership merely because a caller supplies them. The issue endpoint accepts the key, purpose and supported single-use or lower attempt controls. Verification accepts the key, purpose and value. It pins the OTP type independently of the request. Generation can reuse a valid active OTP only for the same tenant, key and purpose. This reuse is not resend throttling or proof of delivery. Do not expose the returned persisted token model/raw value through a production response.\n\n## Policy contract\n\n| Behavior | Source-backed result | Limit |\n| --- | --- | --- |\n| Generation | crypto.randomInt(Number(rangeStart),Number(rangeEnd)); upper bound exclusive. | Default range1000..8999, not9000 inclusive; no channel ownership proof. |\n| Expiry | Expiry uses the selected tenant’s positive validUpTo in seconds. Validation rejects an expiry at or before the current time. | The default is 300 seconds. Verify the deployment clock. |\n| Matching value | Validation requires exactly one active OTP row matching the original tenant, key and purpose. A matching reusable value can succeed while valid. A matching single-use value requires confirmation of one state change. | The OTP adapter fixes the type for both operations. An off-type row cannot spend an attempt. The consuming journey still binds the challenge to the authorized subject and purpose. |\n| Expired/missing/wrong | Expired ERR_TKN_00001; missing/ambiguous ERR_TKN_00002; wrong/invalid mandatory input ERR_TKN_00003. | Map to a business-safe response without disclosing account existence. |\n| Attempts/single use | A wrong value consumes one remaining attempt. The last attempt, expiry or a successful single use deactivates the row. A conflicting write can be rechecked only on the same row with fewer remaining attempts. | A rejected, ambiguous or unacknowledged owner update prevents successful validation. The caller must qualify adapter acknowledgements, delivery and broader abuse controls for the actual deployment. |\n\n## Configuration behavior\n\n```js\nmodule.exports = {\n    token: {\n        OTP: { rangeStart: 100000, rangeEnd: 1000000, validUpTo: 180, attemptLimit: 3 }\n    }\n};\n```\n\nThis later-layer example requests a six-digit range, a 180-second expiry and three attempts. OTP generation reads the selected tenant’s token.OTP settings. If the token type omits attemptLimit, nToken inherits token.TOKEN.attemptLimit. The effective cap must be a positive safe integer. A caller can request a smaller positive allowance. A larger or invalid request is refused. Resend windows, delivery, account lockout and audit retention belong to the consuming journey.\n\n## Customization and extension guidance\n\nLayer the existing OTP handler/configuration and consuming backend journey, preserving cryptographic randomness, trusted identity/purpose binding and safe response projection. Delivery providers/templates, cooldown, rate limits, account lockout and challenge audit require explicit application/owning-capability orchestration; no such call path is present in DefaultOtpService. Do not imply that configuring these labels creates enforcement. Do not add a second identity store or hide raw token material in documents, metrics, logs or error responses.\n\n## Implementation handoff\n\nIdentify the issuer, validator, recipient lookup, permission check, subject/session/purpose binding, delivery owner, cooldown, abuse controls and safe audit owner. Record absent integrations as REQUIRED_INTEGRATION_GAP. nToken waits for one acknowledged conditional update for single-use consumption and failed attempts. The application still needs deployment evidence for concurrent use, provider acknowledgement and recovery after an uncertain response.\n\n## Evidence checklist\n\nRecord only sanitized challenge reference, purpose, trusted scope, expiry window, safe result code and owner correlation. Delivery status, throttling decisions and account lockout evidence must come from implemented owners, not invented nOtp events. Do not include raw code, token model, recipient address, authentication credentials or unredacted user details.\n\nA successful single-use validation follows a confirmed state change on the selected token. An uncertain update prevents success. If an outcome is unavailable to the consuming action, use its authorized recovery path and correlation evidence before deciding whether to reissue. Reissue through the journey’s delivery and cooldown policy. Keep challenge values and recipient details out of evidence.\n\n## Common mistakes\n\n- Treating OTP as a replacement for identity and permission checks.\n- Allowing unlimited resend or verification attempts.\n- Exposing whether an account exists through error messages.\n- Logging raw OTP codes.\n- Forgetting communication provider failure handling.\n\n## Verification\n\nRequired qualification separates numeric range/expiry, key/ops binding, wrong/expired/missing values, limit defaults/overrides and existing-token reuse from application delivery/throttling/audit. Test concurrent successful validations, concurrent wrong attempts, zero/exhausted limits and failed updates against the real persistence adapter before claiming single-use or guessing resistance. Separately prove no raw values escape APIs/logs/browser state.\n",
    "keywords": [
      "otp",
      "verification",
      "security",
      "throttling",
      "audit",
      "Security, Governance, and Compliance",
      "Authentication and Verification",
      "OTP and Security Flow"
    ],
    "facets": {
      "section": "security-governance-and-compliance",
      "group": "security-governance-and-compliance",
      "navigationDepth": 2,
      "documentType": "operations",
      "audience": [
        "business",
        "architect",
        "administrator",
        "developer",
        "operator",
        "qa",
        "ai-tool"
      ],
      "maturityState": "operational"
    },
    "managedInAxis": true,
    "axisAuthoringPermissions": [
      "documentation.search.preview"
    ],
    "workflowRequired": true,
    "workflowTriggers": [
      "SEARCH_METADATA_CHANGE"
    ],
    "locale": "en",
    "channel": "web",
    "accessPolicy": "nodicsDocsAccessPublic",
    "accessMode": "PUBLIC",
    "lifecycleState": "STAGED",
    "indexState": "INDEX_READY",
    "active": true
  }
};
