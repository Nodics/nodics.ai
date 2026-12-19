/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module testimonial/service/DefaultTestimonialBackofficeCapabilityService
 * @description Publishes the concrete testimonial-owned BackOffice capability projection.
 * @layer service
 * @owner testimonial
 * @override A later active module can extend DefaultTestimonialBackofficeCapabilityService through the service loader using the same artifact name.
 */
const capability = {
    "enabled": true,
    "capabilityId": "customer-engagement-testimonial",
    "displayName": "Testimonial Candidates",
    "category": "organization",
    "icon": "feedback",
    "contractVersion": 0,
    "minimumClientContractVersion": 0,
    "roles": [
        "FUNCTIONAL_CAPABILITY_PROVIDER"
    ],
    "requiredPermissions": [
        "engagement.backoffice.view"
    ],
    "navigation": [
        {
            "id": "testimonial-candidates",
            "parentId": "testimonials-advocacy",
            "label": "Testimonial Candidates",
            "route": "/engagement/testimonial-candidates",
            "icon": "format_quote",
            "order": 530,
            "perspectives": [
                "operations"
            ],
            "contexts": [
                "environment",
                "tenant",
                "enterprise"
            ],
            "featureState": "ACTIVE",
            "requiredPermissions": [
                "engagement.testimonial.read"
            ],
            "workbenchTarget": {
                "moduleName": "testimonial",
                "schemaName": "testimonialCandidate"
            },
            "workbenchPresentation": {
                "defaultColumns": [
                    "code",
                    "sourceType",
                    "status",
                    "materialRelationship",
                    "capturedAt"
                ],
                "hiddenFields": [
                    "originalText",
                    "provenance",
                    "ownerId",
                    "evidenceReferences"
                ]
            },
            "help": {
                "summary": "A submission stays private. Check Consent & Rights for the participant’s verified permission and Editorial Versions for the approved wording before using a quote."
            },
            "parentModuleName": "engagementCore"
        },
        {
            "id": "testimonial-editorial",
            "parentId": "testimonials-advocacy",
            "label": "Editorial Versions",
            "route": "/engagement/testimonial-editorial",
            "icon": "edit_note",
            "order": 540,
            "perspectives": [
                "operations"
            ],
            "contexts": [
                "environment",
                "tenant",
                "enterprise"
            ],
            "featureState": "ACTIVE",
            "requiredPermissions": [
                "engagement.testimonial.read", "engagement.testimonial.edit"
            ],
            "workbenchTarget": {
                "moduleName": "testimonial",
                "schemaName": "testimonialVersion"
            },
            "workbenchPresentation": {
                "defaultColumns": [
                    "candidateCode",
                    "version",
                    "locale",
                    "variant",
                    "status",
                    "approvedAt"
                ],
                "hiddenFields": [
                    "editorialText",
                    "sanitizedText",
                    "mediaCodes",
                    "proposal"
                ]
            },
            "help": {
                "summary": "Check which wording the participant confirmed and which version a reviewer approved. Keep the submission private while either is outstanding."
            },
            "parentModuleName": "engagementCore"
        },
        {
            "id": "testimonial-approval",
            "parentId": "testimonials-advocacy",
            "parentModuleName": "engagementCore",
            "label": "Review confirmed quotes",
            "route": "/engagement/testimonial-approval",
            "icon": "verified_user",
            "order": 545,
            "perspectives": ["operations"],
            "contexts": ["enterprise"],
            "featureState": "ACTIVE",
            "requiredPermissions": ["engagement.testimonial.read", "engagement.testimonial.approve"],
            "help": { "summary": "Review confirmed wording independently and prepare a preview. Publication is a separate decision." }
        },
        {
            "id": "testimonial-consents",
            "parentId": "testimonials-advocacy",
            "label": "Consent & Rights",
            "route": "/engagement/testimonial-consents",
            "icon": "verified_user",
            "order": 550,
            "perspectives": [
                "operations"
            ],
            "contexts": [
                "environment",
                "tenant",
                "enterprise"
            ],
            "featureState": "ACTIVE",
            "requiredPermissions": [
                "engagement.testimonial.read"
            ],
            "workbenchTarget": {
                "moduleName": "testimonial",
                "schemaName": "testimonialConsent"
            },
            "workbenchPresentation": {
                "defaultColumns": [
                    "candidateCode",
                    "status",
                    "channels",
                    "regions",
                    "policyVersion",
                    "validFrom",
                    "expiresAt",
                    "withdrawnAt"
                ],
                "hiddenFields": [
                    "evidence",
                    "ownerId",
                    "attribution"
                ]
            },
            "help": {
                "summary": "Check who confirmed the quote, the approved attribution, where it may appear and when permission expires. A form submission alone does not grant publication permission."
            },
            "parentModuleName": "engagementCore"
        },
        {
            "id": "testimonial-publications",
            "parentId": "testimonials-advocacy",
            "label": "Publication Calendar",
            "route": "/engagement/testimonial-publications",
            "icon": "event_available",
            "order": 560,
            "perspectives": [
                "operations"
            ],
            "contexts": [
                "environment",
                "tenant",
                "enterprise"
            ],
            "featureState": "ACTIVE",
            "requiredPermissions": [
                "engagement.testimonial.publish"
            ],
            "workbenchTarget": {
                "moduleName": "testimonial",
                "schemaName": "testimonialProjection"
            },
            "workbenchPresentation": {
                "defaultColumns": [
                    "candidateCode",
                    "projectionVersion",
                    "channel",
                    "region",
                    "locale",
                    "status",
                    "scheduledAt",
                    "publishedAt",
                    "expiresAt"
                ],
                "hiddenFields": [
                    "publicText",
                    "attribution"
                ]
            },
            "lifecycleActions": [
                {
                    "id": "emergency-hide",
                    "label": "Emergency hide",
                    "intent": "REJECT",
                    "permission": "engagement.testimonial.act",
                    "ownerModule": "engagementApi",
                    "operationRoute": "/operator/testimonials/:candidateCode/actions/EMERGENCY_HIDE",
                    "targetStatuses": [
                        "PREVIEW",
                        "SCHEDULED",
                        "PUBLISHED"
                    ],
                    "order": 10
                },
                {
                    "id": "reconcile",
                    "label": "Reconcile",
                    "intent": "UPDATE",
                    "permission": "engagement.testimonial.act",
                    "ownerModule": "engagementApi",
                    "operationRoute": "/operator/testimonials/:candidateCode/actions/RECONCILE",
                    "targetStatuses": [
                        "PREVIEW",
                        "SCHEDULED",
                        "PUBLISHED",
                        "HIDDEN",
                        "WITHDRAWN",
                        "EXPIRED",
                        "FAILED"
                    ],
                    "order": 20
                }
            ],
            "help": {
                "summary": "Check existing publications against participant permission and the approved version. Use Emergency hide to remove a quote immediately. Reconcile checks existing visibility after a consent change."
            },
            "parentModuleName": "engagementCore"
        }
    ]
};

module.exports = {
    /** Registers this module BackOffice capability provider. */
    init: function () {
        SERVICE.DefaultModuleRegistrationAgentService.registerBackofficeCapabilityProvider('testimonial', this);
        return Promise.resolve(true);
    },
    /** Completes provider lifecycle initialization. */
    postInit: function () { return Promise.resolve(true); },
    /** Returns this module owned BackOffice capability contract. */
    getCapability: function () { return JSON.parse(JSON.stringify(capability)); }
};
