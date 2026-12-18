import { test } from 'node:test';
import assert from 'node:assert/strict';
import { foundersIn, careerEntries, orgOf, halfWidth } from '../scripts/edinet/officers.mjs';

const block = `<table>
<tr><td><p>役職名</p></td><td><p>氏名</p></td><td><p>生年月日</p></td><td><p>略歴</p></td><td><p>任期</p></td></tr>
<tr><td><p>代表取締役社長</p></td><td><p>山田　太郎</p></td><td><p>１９７５年４月１日生</p></td>
<td><p>１９９８年４月　株式会社リクルート入社</p><p>２００３年１０月　グーグル株式会社入社</p><p>２００６年１月　当社設立　代表取締役社長（現任）</p></td><td><p>(注)３</p></td></tr>
<tr><td><p>取締役</p></td><td><p>佐藤　花子</p></td><td><p>１９８０年５月２日生</p></td>
<td><p>２００３年４月　株式会社サイバーエージェント入社</p><p>２０１０年６月　当社入社</p></td><td><p>(注)３</p></td></tr>
<tr><td><p>取締役会長</p></td><td><p>鈴木　一郎</p></td><td><p>1960年1月2日生</p></td>
<td><p>1983年4月 野村證券株式会社入社<br/>1990年3月 株式会社エグザンプル(現当社)設立 代表取締役</p></td><td><p>(注)3</p></td></tr>
</table>`;

test('finds the officers whose career says they founded the company', () => {
  const f = foundersIn(block);
  assert.deepEqual(f.map((x) => x.name), ['山田 太郎', '鈴木 一郎']);
});

test('lists employers joined before the founding, oldest first', () => {
  const [yamada, suzuki] = foundersIn(block);
  assert.deepEqual(yamada.before.map((b) => b.org), ['リクルート', 'グーグル']);
  assert.equal(yamada.founded.year, 2006);
  assert.deepEqual(suzuki.before.map((b) => b.org), ['野村證券']);
  assert.equal(suzuki.founded.year, 1990);
});

test('keeps the career lines as the quote', () => {
  const [yamada] = foundersIn(block);
  assert.equal(yamada.lines.at(-1), '2006年1月 当社設立 代表取締役社長(現任)'.replace('(現任)', '（現任）'));
});

test('helpers', () => {
  assert.equal(halfWidth('２０２４年１２月'), '2024年12月');
  assert.equal(careerEntries('2001年4月 A入社 2005年1月 当社設立').length, 2);
  assert.equal(orgOf('株式会社ディー・エヌ・エー入社'), 'ディー・エヌ・エー');
  assert.equal(orgOf('マッキンゼー・アンド・カンパニー入社'), 'マッキンゼー・アンド・カンパニー');
  assert.equal(orgOf('当社取締役就任'), null);
});
