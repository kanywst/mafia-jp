import { test } from 'node:test';
import assert from 'node:assert/strict';

import { coName } from '../src/i18n';

test('coName strips legal forms in both languages', () => {
  assert.equal(coName('ja', { name_en: 'x', name_ja: '株式会社モバイルファクトリー' }), 'モバイルファクトリー');
  assert.equal(coName('ja', { name_en: 'x', name_ja: 'アカツキ株式会社' }), 'アカツキ');
  assert.equal(coName('ja', { name_en: 'x', name_ja: 'ジグザグ株式会社（旧ほげ）' }), 'ジグザグ（旧ほげ）');
  assert.equal(coName('en', { name_en: 'Mobile Factory, Inc.', name_ja: 'x' }), 'Mobile Factory');
  assert.equal(coName('en', { name_en: 'Career Design Center Co., Ltd.', name_ja: 'x' }), 'Career Design Center');
  assert.equal(coName('en', { name_en: 'Septeni Holdings Co., Ltd. (founded as Sub and Liminal)', name_ja: 'x' }), 'Septeni Holdings (founded as Sub and Liminal)');
});
