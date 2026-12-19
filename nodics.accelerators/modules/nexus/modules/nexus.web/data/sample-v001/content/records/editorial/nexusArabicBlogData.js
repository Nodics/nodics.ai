/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module modules/nexus.web/data/sample-v001/content/records/editorial/nexusArabicBlogData
 * @description Supplies draft Arabic copy for the Nexus Blog article on scalability.
 * @layer data
 * @owner nexus.web
 * @override Customer projects may extend or replace this artifact in their own project layer.
 */

/** @lifecycle PUBLISHABLE @destination WCMS_STAGED @owner nexus.web */

module.exports = {
    record0: {
        code: 'nexus-blog-editorial-publication-ar',
        articleCode: 'nexus-blog-editorial-publication',
        localeCode: 'ar',
        accessGroups: ['userGroup'],
        active: true,
        created: new Date('2026-12-16T00:00:00.000Z'),
        updated: new Date('2026-12-16T00:00:00.000Z'),
        title: 'كيف ينمو التطبيق مع نموّ المؤسسة؟',
        description: 'تحتاج المؤسسة مع نموّها إلى توسيع قدرات فرقها وإدارة صلاحياتها وربط أنظمتها، إلى جانب زيادة سعة الخوادم.',
        summary: 'قد يستوعب التطبيق آلاف الزوّار ويصعب على فريقه إضافة سياسة إرجاع جديدة. كيف يساعد تصميم التطبيق على مواكبة تغيّر العمل؟',
        body: {
            blocks: [
                { type: 'paragraph', text: 'عندما نتحدّث عن قابلية التوسّع نفكّر عادةً في الخوادم وقواعد البيانات وعدد الطلبات التي يمكن معالجتها كلّ ثانية. تساعدنا هذه المؤشّرات على قياس الأداء. لكن كيف نعرف إن كان التطبيق مستعدّاً لدخول سوق جديدة أو للتعامل مع مورّد جديد؟' },
                { type: 'heading', text: 'ما الذي يتغيّر مع نموّ العمل؟' },
                { type: 'paragraph', text: 'يتحوّل حساب المستخدم البسيط إلى أدوار وصلاحيات مختلفة. ويحتاج كتالوج المنتجات إلى لغات وأسعار وضرائب وخيارات توصيل متعدّدة. وبعد إتمام الطلب قد يطلب العميل إلغاءه أو إرجاع بعض السلع واسترداد قيمتها.' },
                { type: 'heading', text: 'كيف نحافظ على سهولة التغيير؟' },
                { type: 'paragraph', text: 'في نوديكس نحدّد مسؤولية كل وحدة والبيانات التي تديرها وكيف تتبادل المعلومات مع الوحدات الأخرى. إذا انقطع الاتصال أثناء ردّ المبلغ، يستطيع الفريق مراجعة سجلّ العملية ومتابعتها من دون دفع المبلغ مرّتين. وتساعد هذه الحدود الفرق على تطوير أجزاء التطبيق باستقلالية.' }
            ]
        },
        takeaways: [
            'تقيس سعة الخوادم جانباً واحداً من قابلية التوسّع.',
            'تزداد الحاجة إلى تنظيم الصلاحيات والتكامل بين الأنظمة مع نموّ المؤسسة.',
            'يسهّل تحديد مسؤوليات الفرق والوحدات تعديل التطبيق بأمان.'
        ],
        seo: {
            title: 'كيف ينمو التطبيق مع نموّ المؤسسة؟',
            description: 'أمثلة على توسّع تطبيقات المؤسسات مع تغيّر الأدوار والمنتجات والطلبات.'
        },
        slug: 'scalability-is-not-only-about-servers-ar',
        status: 'DRAFT',
        revision: 1
    }
};
