import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONSENT_KEY, DATA_KEY, createMeasurement, parseCampaign, pageFor, type Store } from '../src/measurement/core';
const memory = (): Store => {
  const values = new Map<string, string>();
  return { getItem: key => values.get(key) ?? null, setItem: (key, value) => { values.set(key, value); }, removeItem: key => { values.delete(key); } };
};
const campaign = '?utm_source=youtube&utm_medium=paid_video&utm_campaign=cmp-123&utm_content=vid-45&utm_term=kw-6';
test('UTM accepts neutral codes only, discards duplicates, personal/medical values and arbitrary keys', () => {
  assert.equal(parseCampaign(campaign)?.utm_content, 'vid-45');
  for (const search of ['?utm_source=joao', campaign + '&utm_campaign=cmp-2', campaign.replace('cmp-123', 'diabetes'), campaign.replace('kw-6', 'teste@example.com')]) assert.equal(parseCampaign(search), undefined);
  assert.deepEqual(parseCampaign(campaign + '&cpf=12345678909&ref=0042&token=secret'), parseCampaign(campaign));
});
test('unknown consent holds campaign in memory only; refusal clears it without touching referrals', () => {
  const local = memory(); const session = memory(); local.setItem('indicador_colab', '0042');
  const m = createMeasurement(local, session); m.capture(campaign); m.page('/', 'one');
  assert.equal(session.getItem(DATA_KEY), null); assert.equal(local.getItem(CONSENT_KEY), null);
  m.choose(false, true); m.page('/', 'two');
  assert.equal(session.getItem(DATA_KEY), null); assert.equal(m.snapshot().events.length, 0);
  assert.equal(local.getItem('indicador_colab'), '0042');
  m.choose(true, false); m.page('/', 'three');
  assert.equal(m.snapshot().attribution, undefined);
});
test('analytics records canonical events only, deduplicates renders and aliases, and survives reload', () => {
  const local = memory(); const session = memory(); const m = createMeasurement(local, session);
  m.capture(campaign); m.choose(true, false); m.page('/', 'home'); m.page('/', 'home'); m.offer('/', 'home'); m.offer('/', 'home');
  for (const route of ['/admin', '/associado/dashboard', '/criar-senha', '/completar-adesao', '/formcoletivo', '/seja-colaborador/42', '/unknown']) m.page(route, route);
  m.page('/contratar', 'checkout'); m.page('/contratar', 'checkout');
  assert.deepEqual(m.snapshot().events.map(x => x.name), ['site_visit', 'public_page_view', 'offer_view', 'checkout_started']);
  const reloaded = createMeasurement(local, session); reloaded.page('/', 'home');
  assert.equal(reloaded.snapshot().events.length, 4);
  assert.equal(pageFor('/play/video/0042'), 'video');
  assert.ok(!JSON.stringify(m.snapshot()).includes('0042'));
});
test('first/last campaign preserved, direct access does not overwrite, revocation clears only measurement', () => {
  const local = memory(); const session = memory(); const m = createMeasurement(local, session);
  session.setItem('consultoque_admin_token', 'synthetic');
  m.choose(true, false); m.capture(campaign); m.capture(''); m.capture(campaign.replace('cmp-123', 'cmp-456'));
  assert.equal(m.snapshot().attribution?.first.utm_campaign, 'cmp-123');
  assert.equal(m.snapshot().attribution?.last.utm_campaign, 'cmp-456');
  m.choose(false, false); assert.equal(session.getItem(DATA_KEY), null);
  assert.equal(session.getItem('consultoque_admin_token'), 'synthetic');
});
test('expired preference, cross-tab revocation, broken JSON and denied storage fail closed without network', () => {
  let now = 100000; const local = memory(); const session = memory(); const m = createMeasurement(local, session, () => now);
  m.choose(true, true); m.page('/', 'one'); now += 181 * 86400000; m.page('/', 'two');
  assert.equal(m.consent(), null); assert.equal(session.getItem(DATA_KEY), null);
  m.choose(true, false); m.page('/', 'three');
  local.setItem(CONSENT_KEY, JSON.stringify({ version: 1, analytics: false, advertising: false, updatedAt: now }));
  m.sync(); assert.equal(session.getItem(DATA_KEY), null);
  local.setItem(CONSENT_KEY, '{broken'); assert.equal(createMeasurement(local, session).consent(), null);
  const denied = { getItem() { throw Error('denied'); }, setItem() { throw Error('denied'); }, removeItem() { throw Error('denied'); } };
  const safe = createMeasurement(denied, denied); safe.choose(true, false); safe.page('/', 'safe');
  assert.equal(safe.snapshot().events.length, 2);
});
test('journal is bounded and tampered event fields are not replayed', () => {
  const local = memory(); const session = memory(); const m = createMeasurement(local, session);
  m.choose(true, false); for (let i = 0; i < 250; i++) m.page('/', String(i));
  assert.equal(m.snapshot().events.length, 200);
  session.setItem(DATA_KEY, JSON.stringify({ seen: [], events: [{ name: 'public_page_view', page: 'home', at: 1, cpf: 'secret', campaign: { utm_source: 'email@example.com' } }] }));
  const clean = createMeasurement(local, session).snapshot(); assert.ok(!JSON.stringify(clean).includes('secret')); assert.ok(!JSON.stringify(clean).includes('@'));
});


test('Hotmart UTMs and safe referral classification preserve explicit campaign precedence', async () => {
  const hotmart = '?utm_source=hotmart&utm_medium=referral&utm_campaign=cmp-123&ref=0023&cpf=12345678909';
  assert.deepEqual(parseCampaign(hotmart), { utm_source: 'hotmart', utm_medium: 'referral', utm_campaign: 'cmp-123' });
  const local = memory(); const session = memory();
  local.setItem('indicador_colab', '0023');
  const m = createMeasurement(local, session); m.choose(true, false); m.capture(hotmart);
  assert.equal(m.currentCampaign()?.utm_source, 'hotmart');
  assert.equal(local.getItem('indicador_colab'), '0023');
  Object.defineProperty(globalThis, 'window', { value: {}, configurable: true });
  Object.defineProperty(globalThis, 'location', { value: { hostname: 'consultoque.com.br' }, configurable: true });
  const { acquisition } = await import('../src/measurement/google');
  for (const host of ['hotmart.com', 'www.hotmart.com', 'go.hotmart.com', 'pay.hotmart.com']) {
    const a = acquisition(undefined, `https://${host}/private?cpf=12345678909&ref=0023`);
    assert.deepEqual(a, { acquisition_channel: 'referencia', campaign_source: 'hotmart', campaign_medium: 'referral', campaign_name: '', campaign_content: '' });
    assert.ok(!JSON.stringify(a).includes('0023'));
  }
  for (const host of ['hotmart.com.evil.invalid', 'fakehotmart.com', 'unknown.hotmart.com'])
    assert.equal(acquisition(undefined, `https://${host}/`).campaign_source, 'externo');
  assert.equal(acquisition({ utm_source: 'instagram', utm_medium: 'paid_social' }, 'https://go.hotmart.com/').campaign_source, 'instagram');
  delete (globalThis as { window?: unknown }).window;
  delete (globalThis as { location?: unknown }).location;
});
