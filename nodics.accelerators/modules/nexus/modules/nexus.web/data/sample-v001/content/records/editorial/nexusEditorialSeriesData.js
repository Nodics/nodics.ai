/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module modules/nexus.web/data/sample-v001/content/records/editorial/nexusEditorialSeriesData
 * @description Offers an active Nexus Series for editors to select when grouping articles.
 * @layer data
 * @owner nexus.web
 * @override Customer projects may extend or replace this artifact in their own project layer.
 */

/** @lifecycle PUBLISHABLE @destination WCMS_STAGED @owner nexus.web */

module.exports = {
    record0: {
        code: 'nexusArchitectureNotes',
        name: 'Nodics Architecture Notes',
        active: true,
        accessGroups: ['userGroup'],
        created: new Date('2026-12-16T00:00:00.000Z'),
        updated: new Date('2026-12-16T00:00:00.000Z'),
        description: {
            en: 'Articles about how teams design, publish and scale applications with Nodics.',
            ar: 'مقالات عن تصميم التطبيقات ونشرها وتوسيعها باستخدام نوديكس.'
        }
    }
};
