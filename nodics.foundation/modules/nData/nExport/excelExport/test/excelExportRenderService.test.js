/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module excelExport/test/excelExportRenderService.test
 * @description Covers the scenarios “xlsx renderer preserves authorized rows and neutralizes formulas” and “xlsx renderer rejects an oversized result before workbook creation”.
 * @layer test
 * @owner excelExport
 * @override Add project-specific cases in the contributing module’s test suite.
 */
'use strict';
const assert = require('node:assert/strict');
const test = require('node:test');
const ExcelJS = require('exceljs');
const service = require('../src/service/defaultExcelExportRenderService');

test('xlsx renderer preserves authorized rows and neutralizes formulas', async () => {
    const buffer = await service.render([{ code: '=unsafe', name: 'Phone' }], { maximumRows: 2, sheetName: 'Modules' });
    const workbook = new ExcelJS.Workbook(); await workbook.xlsx.load(buffer);
    const sheet = workbook.getWorksheet('Modules');
    assert.equal(sheet.getCell('A1').value, 'code');
    assert.equal(sheet.getCell('A2').value, "'=unsafe");
    assert.equal(sheet.getCell('B2').value, 'Phone');
});

test('xlsx renderer rejects an oversized result before workbook creation', async () => {
    await assert.rejects(service.render([{}, {}], { maximumRows: 1 }), /EXPORT_ROW_LIMIT_EXCEEDED/);
    for (const maximumRows of [0, -1, 1.5, Infinity, 'invalid', '', true]) {
        await assert.rejects(service.render([{}], { maximumRows }), /EXPORT_ROW_LIMIT_EXCEEDED/);
    }
    assert.ok(Buffer.isBuffer(await service.render([{}], { maximumRows: '1' })));
});
