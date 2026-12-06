const assert = require('node:assert/strict');
const fs = require('node:fs');
const { chromium } = require('playwright');
const base = process.env.TEST_BASE_URL || 'http://127.0.0.1:5173';

(async () => {
  const browser = await chromium.launch({ headless: true, ...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE
    ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE } : {}) });
  try {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const gtm = [];
    const errors = [];
    const unexpectedGoogle = [];
    await context.route('**/*', async route => {
      const req = route.request();
      const url = new URL(req.url());
      if (url.origin === base) return route.continue();
      if (url.hostname === 'www.googletagmanager.com' && url.pathname === '/gtm.js') {
        gtm.push({ id: url.searchParams.get('id'), referrer: req.headers().referer });
        return route.fulfill({ contentType: 'application/javascript', body: 'window.ctMockContainerLoaded = true;' });
      }
      if (/google-analytics|googletagmanager/.test(url.hostname)) unexpectedGoogle.push(url.hostname);
      if (url.pathname.endsWith('resolver-referencia-publica')) {
        const { referencia, cod_colab } = req.postDataJSON();
        const ref = cod_colab ?? referencia;
        const partner = ref === 'adesaodigital' || ref === '0002';
        return route.fulfill({ json: {
          encontrado: true,
          cod_colab: partner ? '0002' : ref,
          referencia: ref,
          ...(partner ? { apelido_referencia: 'adesaodigital', parceiro: 'PARCEIRO' } : {}),
        } });
      }
      return route.abort();
    });

    const page = await context.newPage();
    page.setDefaultTimeout(15000);
    page.on('pageerror', error => errors.push(String(error)));
    const consent = page.getByRole('region', { name: 'Preferências de privacidade' });
    const preferences = () => page.getByRole('button', { name: 'Preferências de privacidade', exact: true }).click();
    const events = () => page.evaluate(() => (window.dataLayer ?? []).filter(entry => entry.event?.startsWith('ct_')));
    const waitEvent = (event, fields = {}) => page.waitForFunction(({ event, fields }) =>
      window.dataLayer?.some(entry => entry.event === event && Object.entries(fields).every(([key, value]) => entry[key] === value)),
    { event, fields });
    await page.addInitScript(origin => {
      if (window.top !== window || location.origin !== origin) return;
      if (location.pathname === '/' && !sessionStorage.getItem('marketing_test_initialized')) {
        sessionStorage.setItem('marketing_test_initialized', '1');
        localStorage.setItem('ct_measurement_consent_v1', JSON.stringify({
          version: 1, analytics: true, advertising: true, updatedAt: Date.now(),
        }));
      }
    }, base);

    await page.goto(base + '/?ref=0042&utm_source=youtube&utm_medium=paid_video&utm_campaign=cmp-123&utm_content=vid-45&cpf=12345678909&email=sintetico%40example.invalid&token=segredo-sintetico#sensivel');
    await consent.waitFor();
    assert.equal(gtm.length, 0, 'O aceite local anterior não libera o Google');
    await page.getByRole('button', { name: 'Recusar opcionais' }).click();
    assert.equal(gtm.length, 0);
    await preferences();
    await page.getByRole('button', { name: 'Aceitar análise' }).click();
    await waitEvent('ct_page_view', { page_id: 'home', acquisition_channel: 'pago' });
    await page.waitForFunction(() => window.ctMockContainerLoaded);
    assert.deepEqual(gtm, [{ id: 'GTM-MK38VGLW', referrer: undefined }]);
    // A full reload starts exactly one new public page view.
    await page.reload();
    await waitEvent('ct_page_view', { page_id: 'home', acquisition_channel: 'pago' });
    assert.equal((await events()).filter(entry => entry.event === 'ct_page_view').length, 1);
    const home = (await events()).find(entry => entry.event === 'ct_page_view');
    assert.equal(home.campaign_source, 'youtube');
    assert.equal(home.campaign_medium, 'paid_video');
    assert.equal(home.page_location, 'https://consultoque.com.br/');
    if (process.env.TEST_EXPECT_CAMPAIGNS === '1') {
      assert.equal(home.campaign_name, 'cmp-123');
      assert.equal(home.campaign_content, 'vid-45');
    }
    const signals = await page.evaluate(() => window.dataLayer.filter(entry => entry[0] === 'consent').map(entry => Array.from(entry)));
    assert.deepEqual(signals.map(entry => [entry[1], entry[2].analytics_storage, entry[2].ad_storage, entry[2].ad_user_data, entry[2].ad_personalization]), [
      ['default', 'denied', 'denied', 'denied', 'denied'],
      ['update', 'granted', 'denied', 'denied', 'denied'],
    ]);

    for (const [cta, offer] of [['home_grade_contratar_individual', 'individual'], ['home_grade_contratar_familiar', 'familiar'], ['home_bloco_colaborador', 'seja_colaborador']]) {
      await page.locator(`[data-cta="${cta}"]`).scrollIntoViewIfNeeded();
      await waitEvent('ct_cta_impression', { cta_id: cta });
      await waitEvent('ct_offer_view', { offer });
    }
    await page.evaluate(() => {
      document.addEventListener('click', event => {
        if (event.target.closest('[data-cta$="_whatsapp"]')) event.preventDefault();
      });
    });
    const waHome = page.locator('[data-cta="home_rodape_whatsapp"]');
    const mensagemHome = new URL(await waHome.getAttribute('href')).searchParams.get('text');
    assert.equal(mensagemHome, null);
    await waHome.click();
    await waitEvent('ct_whatsapp_click', { cta_id: 'home_rodape_whatsapp' });
    assert.equal((await events()).filter(e => e.event === 'ct_whatsapp_click').length, 1);
    assert.equal((await events()).filter(e => e.event === 'ct_cta_click' && e.cta_id === 'home_rodape_whatsapp').length, 0);

    const payload = JSON.stringify(await events());
    for (const forbidden of ['0042', '12345678909', 'example.invalid', 'segredo-sintetico', 'wa.me', 'Individual e Familiar', '5521996777555', '#sensivel']) {
      assert.ok(!payload.includes(forbidden), `Conteúdo indevido no payload: ${forbidden}`);
    }
    assert.equal(await page.evaluate(() => localStorage.getItem('indicador_colab')), '0042');

    // Canonical alias, same-document anchor and an actual client-side move into checkout.
    await page.goto(base + '/empresas');
    await waitEvent('ct_page_view', { page_id: 'collective' });
    await page.locator('[data-cta="coletivo_precos_contratar"]').scrollIntoViewIfNeeded();
    await waitEvent('ct_offer_view', { offer: 'coletivo' });
    const waColetivo = page.locator('[data-cta="coletivo_rodape_whatsapp"]');
    assert.equal(new URL(await waColetivo.getAttribute('href')).searchParams.get('text'), null);
    await page.locator('[data-cta="coletivo_rodape_planos"]').click();
    await waitEvent('ct_cta_click', { cta_id: 'coletivo_rodape_planos' });
    assert.equal((await events()).filter(e => e.event === 'ct_page_view').length, 1);
    await page.evaluate(() => { window.__previousDocument = true; });
    const beforeCheckout = gtm.length;
    await page.locator('[data-cta="coletivo_precos_contratar"]').click();
    await page.waitForURL('**/contratar?origem_visual=coletivo');
    await page.getByRole('heading', { name: 'Monte seu plano ConsulToque' }).waitFor();
    assert.equal(await page.evaluate(() => window.__previousDocument), undefined);
    assert.deepEqual(await events(), []);
    assert.equal(gtm.length, beforeCheckout);
    assert.equal(await page.evaluate(() => localStorage.getItem('indicador_colab')), '0042');

    await page.goto(base + '/adesaodigital?utm_source=google&utm_medium=cpc&utm_campaign=cmp-999&utm_content=cr-999');
    await waitEvent('ct_page_view', { page_id: 'partner', page_location: 'https://consultoque.com.br/parceiro' });
    const partner = (await events()).find(event => event.event === 'ct_page_view');
    assert.equal(partner.campaign_name, '', 'Uma campanha neutra fora da lista também fica fora');
    assert.equal(partner.campaign_content, '');
    assert.equal(await page.evaluate(() => localStorage.getItem('indicador_colab')), '0002');
    await page.getByRole('button', { name: 'Abrir menu', exact: true }).click();
    await page.locator('[data-cta="parceiro_menu_planos"]').click();
    assert.equal((await events()).filter(e => e.event === 'ct_page_view').length, 1);
    await page.locator('[data-cta="parceiro_hero_contratar_individual"]').click();
    await page.waitForURL(url => url.pathname === '/contratar' && url.searchParams.get('ref') === '0002' && url.searchParams.get('oferta') === 'adesaodigital');
    await page.getByRole('heading', { name: 'Monte seu plano ConsulToque' }).waitFor();
    assert.deepEqual(await events(), []);

    await page.goto(base + '/videoafiliados');
    await waitEvent('ct_page_view', { page_id: 'videos' });
    await page.evaluate(() => {
      const callbacks = {};
      const player = {
        bind(event, callback) { callbacks[event] = callback; },
        unbind() {},
        play() { callbacks.play?.(); callbacks.play?.(); },
      };
      window._wq.find(video => video.id === 'c7gl82cath').onReady(player);
      callbacks.end?.();
      callbacks.end?.();
    });
    await waitEvent('ct_video_start', { video_id: 'c7gl82cath' });
    await waitEvent('ct_video_complete', { video_id: 'c7gl82cath' });
    assert.equal((await events()).filter(e => e.event === 'ct_video_start' || e.event === 'ct_video_complete').length, 2);

    const other = await context.newPage();
    await other.goto(base + '/privacidade');
    await other.getByRole('button', { name: 'Preferências de privacidade', exact: true }).click();
    await other.getByRole('button', { name: 'Recusar opcionais' }).click();
    await page.waitForFunction(() => !window.dataLayer);
    assert.equal(await page.evaluate(() => sessionStorage.getItem('ct_measurement_session_v2')), null);
    await other.close();
    await page.goto(base + '/admin?token=segredo-sintetico');
    await page.getByPlaceholder('ADM0001').waitFor();
    assert.deepEqual(await events(), []);
    assert.deepEqual(unexpectedGoogle, []);
    assert.deepEqual(errors, []);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);

    const artifacts = process.env.TEST_ARTIFACTS || '/private/tmp/consultoque-marketing-etapa1';
    fs.mkdirSync(artifacts, { recursive: true });
    fs.writeFileSync(artifacts + '/resultado.json', JSON.stringify({ consent: signals, containerRequests: gtm, home, unexpectedGoogle, errors }, null, 2));
    console.log('PASS: consentimento renovado, GA4 simulado, UTMs e privacidade, CTAs/WhatsApp, quatro ofertas, alias/hash, isolamento do checkout, Wistia simulado e revogação entre abas.');
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
