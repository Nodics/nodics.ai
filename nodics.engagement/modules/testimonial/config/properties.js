/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module testimonial/config/properties
 * @description Defines Testimonial intake limits, locale, recovery page size and Framework owner registrations.
 * @layer config
 * @owner testimonial
 * @override Project, environment, server, node, tenant, or customer layers may override these defaults through Nodics configuration layering.
 * @property {Object} dataResetProvider Lists testimonial resources for an explicitly authorized reset. This inventory cannot enable reset.
 * @property {Object} schemaPolicies Supplies named testimonial policy fragments that nDatabase merges before schema inheritance.
 * @property {Object} testimonial Controls candidate intake, consent-sensitive publication and recovery.
 * @property {Object} publish Registers testimonial adapters and version readers with the publication service.
 * @property {Object} data Describes the release sections that other modules can select for testimonial.
 */
module.exports = {
    // Inert inventory; an allowed local server must explicitly select this capability.
    dataResetProvider: {
        "contributions": {
            "testimonial": {
                "serviceNames": {
                    "DefaultTestimonialCandidateService": true,
                    "DefaultTestimonialConsentService": true,
                    "DefaultTestimonialProjectionService": true,
                    "DefaultTestimonialVersionService": true
                }
            }
        }
    },

schemaPolicies: { testimonial: {
    customerOwned: { accessGroups: { adminGroup: 10, serviceAccountUserGroup: 10, employeeUserGroup: 10, customerUserGroup: 10 }, ownership: { enabled: true, ownerProperty: 'ownerId', bypassGroups: { adminGroup: true, serviceAccountUserGroup: true, employeeUserGroup: true }, subjectGroups: { customerUserGroup: true }, principalTypes: { customer: true } } },
    operational: { accessGroups: { adminGroup: 10, serviceAccountUserGroup: 10, employeeUserGroup: 10 } }
} },
testimonial: {
    intake: { publicCandidateMaximumTextLength: 1000 },
    publication: { defaultLocale: 'en' },
    recovery: { batchSize: 100 }
},
publish: { providers: { domainAdapters: { testimonial: 'DefaultTestimonialPublicationAdapterService' }, versionProviders: { testimonial: 'DefaultTestimonialPublicationAdapterService' } } },
  data: {
    dataReleases: {
      contributionDefaults: {
        testimonial: {
          accessDefinitions: {
            "$config": "replace",
            "value": [
              "permissionCatalogue",
              "participantPermissions"
            ]
          },
        },
      },
    },
  },
};
