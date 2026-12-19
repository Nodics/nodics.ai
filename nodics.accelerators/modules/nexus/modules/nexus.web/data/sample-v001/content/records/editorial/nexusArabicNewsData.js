/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module modules/nexus.web/data/sample-v001/content/records/editorial/nexusArabicNewsData
 * @description Supplies draft Arabic copy for the Nexus News article on editorial publishing.
 * @layer data
 * @owner nexus.web
 * @override Customer projects may extend or replace this artifact in their own project layer.
 */

/** @lifecycle PUBLISHABLE @destination WCMS_STAGED @owner nexus.web */

module.exports = {
    record0: {
        code: 'nexus-news-editorial-release-flow-ar',
        articleCode: 'nexus-news-editorial-release-flow',
        localeCode: 'ar',
        accessGroups: ['userGroup'],
        active: true,
        created: new Date('2026-12-16T00:00:00.000Z'),
        updated: new Date('2026-12-16T00:00:00.000Z'),
        title: 'أخبار نيكسس ومدوّنته تشرحان كيف نبني التطبيقات في نوديكس',
        description: 'تستبدل نيكسس النصوص التجريبية بأخبار ومقالات تشرح مبادئ تصميم التطبيقات في نوديكس.',
        summary: 'يتناول المحتوى الجديد دور الذكاء الاصطناعي في تسريع التطوير، وكيف تستعد الفرق لنمو التطبيق بعد إطلاقه.',
        body: {
            blocks: [
                { type: 'paragraph', text: 'بدأت نيكسس بنشر أخبار ومقالات عن القرارات التي يتخذها فريق نوديكس عند تصميم التطبيقات. يستطيع الزائر الآن أن يتعرّف إلى هذه القرارات من خلال أمثلة عملية كانت تشغل مكانها نصوص تجريبية.' },
                { type: 'heading', text: 'ما الذي تغيّر؟' },
                { type: 'paragraph', text: 'تشرح المقالات كيف يختصر الذكاء الاصطناعي الوقت اللازم لبناء نموذج أولي. ثم تتناول ما يحتاجه الفريق عندما يزداد عدد المستخدمين وتتنوّع مجالات العمل، مثل تحديد مسؤولية كل فريق ومراقبة الأداء والتعافي من الأعطال.' },
                { type: 'heading', text: 'لماذا يهمّ ذلك؟' },
                { type: 'paragraph', text: 'يستطيع المؤسسون والمهندسون والشركاء متابعة الخطوات التي تنقل التطبيق من تجربة أولية إلى خدمة يعتمد عليها العملاء. وتشمل هذه الخطوات مراجعة المحتوى قبل عرضه للجمهور.' },
                { type: 'heading', text: 'كيف يصل المقال إلى القارئ؟' },
                { type: 'paragraph', text: 'يحرّر الفريق النصوص والترجمات في أكسيس ويراجع الصور والروابط المرتبطة بها. بعد الموافقة والنشر، تعرض نيكسس النسخة المنشورة. وبذلك يستطيع المحرّر تحديث المقال من دون تعديل شيفرة الموقع.' }
            ]
        },
        takeaways: [
            'تعرض الأخبار والمدوّنة أمثلة من تجربة نوديكس.',
            'ترافق الترجمة والصور المقال في مسار المراجعة والنشر.',
            'يستطيع المحرّر تحديث النص من دون تغيير واجهة الموقع.'
        ],
        seo: {
            title: 'كيف نبني التطبيقات في نوديكس؟',
            description: 'تعرّف إلى المقالات الجديدة عن تصميم التطبيقات ونموّها ونشر محتواها عبر نيكسس.'
        },
        slug: 'nexus-news-blogs-carry-nodics-framework-thinking-ar',
        status: 'DRAFT',
        revision: 1
    }
};
