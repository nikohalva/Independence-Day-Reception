import test from 'node:test'; import assert from 'node:assert/strict';
import { createGuestFactory } from '../src/logic/guests.js';
import { createRng } from '../src/logic/rng.js';
import { OUTFITS, OUTFITS_BY_GENDER, FEMALE_FIRST_NAMES, MALE_FIRST_NAMES } from '../src/content.js';
const sample = (progress, n = 2000) => {
  const f = createGuestFactory(createRng(1)); return Array.from({length: n}, () => f.next(progress));
};
test('guests have unique increasing ids and a first+last name', () => {
  const g = sample(0, 10);
  g.forEach((x, i) => { assert.equal(x.id, g[0].id + i); assert.match(x.name, /^\S+ \S+$/); });
});
test('fields are within spec ranges', () => {
  for (const g of sample(0.5, 500)) {
    assert.ok(OUTFITS.includes(g.outfit));
    assert.ok(g.pitch >= 0.8 && g.pitch <= 1.4);
    assert.ok(Math.abs(g.base.x) <= 0.35 && g.base.y >= -0.25 && g.base.y <= 0.15);
  }
});
test('yappers become more common later in the evening', () => {
  const rate = p => sample(p).filter(g => g.type === 'yapper').length / 2000;
  assert.ok(Math.abs(rate(0) - 0.08) < 0.03);
  assert.ok(Math.abs(rate(1) - 0.30) < 0.04);
});
test('outfit never "tuxedo"', () => assert.ok(!OUTFITS.includes('tuxedo')));
test('seed is an integer and ids start at 1', () => {
  const g = sample(0.5, 5);
  assert.equal(g[0].id, 1);
  g.forEach(x => assert.ok(Number.isInteger(x.seed)));
});
test('first name and outfit match the guest gender', () => {
  for (const g of sample(0.5, 1000)) {
    assert.ok(g.gender === 'female' || g.gender === 'male');
    const first = g.name.split(' ')[0];
    const names = g.gender === 'female' ? FEMALE_FIRST_NAMES : MALE_FIRST_NAMES;
    assert.ok(names.includes(first), `${first} not a ${g.gender} name`);
    assert.ok(OUTFITS_BY_GENDER[g.gender].includes(g.outfit));
  }
});
test('gender is roughly 50/50', () => {
  const f = sample(0.5).filter(g => g.gender === 'female').length / 2000;
  assert.ok(Math.abs(f - 0.5) < 0.04, `female share ${f}`);
});
test('women never wear tailcoat/dark suit, men never gown/national costume', () => {
  for (const g of sample(0.3)) {
    if (g.gender === 'female') assert.ok(!['tailcoat', 'dark_suit'].includes(g.outfit));
    else assert.ok(!['gown', 'national_costume'].includes(g.outfit));
  }
});
test('outfit weights favour gowns and tailcoats', () => {
  const g = sample(0.5);
  const share = (gender, outfit) => g.filter(x => x.gender === gender && x.outfit === outfit).length
    / g.filter(x => x.gender === gender).length;
  assert.ok(Math.abs(share('female', 'gown') - 0.5) < 0.06);
  assert.ok(Math.abs(share('male', 'tailcoat') - 0.5) < 0.06);
  assert.ok(Math.abs(share('male', 'uniform') - 1 / 6) < 0.05);
});
test('name lists are large enough and disjoint', () => {
  assert.ok(FEMALE_FIRST_NAMES.length >= 20 && MALE_FIRST_NAMES.length >= 20);
  assert.ok(!FEMALE_FIRST_NAMES.some(n => MALE_FIRST_NAMES.includes(n)));
  for (const list of Object.values(OUTFITS_BY_GENDER)) list.forEach(o => assert.ok(OUTFITS.includes(o)));
});
