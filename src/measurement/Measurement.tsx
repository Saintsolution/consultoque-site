import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { CONSENT_KEY, createMeasurement, type Store } from './core';
import { CTAS, WHATSAPP_MESSAGES, publicPage, videoFor, type CtaId } from './catalog';
import { allowPartnerPath, clearGoogleCookies, googleEvent, googleLoaded, stopGoogle } from './google';

const safeStore = (kind: 'localStorage' | 'sessionStorage'): Store => ({
  getItem(key) { try { return window[kind].getItem(key); } catch { return null; } },
  setItem(key, value) { try { window[kind].setItem(key, value); } catch { /* Optional storage. */ } },
  removeItem(key) { try { window[kind].removeItem(key); } catch { /* Optional storage. */ } },
});
const measurement = createMeasurement(safeStore('localStorage'), safeStore('sessionStorage'));

let previousPage = '';
const impressions = new Set<string>();
const offers = new Set<string>();
const videoEvents = new Set<string>();

function checkRevocation() {
  if (googleLoaded() && !measurement.consent()?.analytics) {
    stopGoogle();
    clearGoogleCookies();
    window.location.reload();
  }
}

export function Measurement({ partner }: { partner: boolean }) {
  const location = useLocation();
  const pathname = location.pathname;
  const page = partner ? 'partner' : publicPage(pathname);
  return page || pathname === '/privacidade' ? <PublicMeasurement partner={partner} location={location} page={page} /> : null;
}

function PublicMeasurement({ partner, location, page }: {
  partner: boolean;
  location: ReturnType<typeof useLocation>;
  page: ReturnType<typeof publicPage>;
}) {
  const pathname = location.pathname;
  const videoId = videoFor(pathname);
  const pageKey = page ? `${page}:${videoId ?? ''}` : '';
  const [consent, setConsent] = useState(measurement.consent);
  const [open, setOpen] = useState(false);
  const [analytics, setAnalytics] = useState(consent?.analytics ?? false);

  useEffect(() => {
    if (!page) return;
    measurement.capture(location.search);
    if (!consent?.analytics || !measurement.consent()?.analytics || pageKey === previousPage) return;
    previousPage = pageKey;
    impressions.clear();
    offers.clear();
    videoEvents.clear();
    if (partner) allowPartnerPath(pathname);
    measurement.page(pathname, location.key, partner);
    googleEvent('ct_page_view', page, measurement.currentCampaign(), { video_id: videoId });
  }, [page, pageKey, pathname, partner, videoId, location.key, location.search, consent]);

  useEffect(() => {
    const sync = () => {
      measurement.sync();
      const current = measurement.consent();
      setConsent(current);
      setAnalytics(current?.analytics ?? false);
      checkRevocation();
    };
    const storage = (event: StorageEvent) => {
      if (event.key === CONSENT_KEY || event.key === null) sync();
    };
    const timer = window.setInterval(() => {
      setConsent(measurement.consent());
      checkRevocation();
    }, 1000);
    window.addEventListener('storage', storage);
    const restored = (event: PageTransitionEvent) => { if (event.persisted) sync(); };
    window.addEventListener('pageshow', restored);
    return () => {
      window.removeEventListener('storage', storage);
      window.removeEventListener('pageshow', restored);
      window.clearInterval(timer);
    };
  }, []);

  useEffect(() => {
    if (!page || !consent?.analytics) return;
    const campaign = measurement.currentCampaign;
    const current = () => Boolean(measurement.consent()?.analytics) &&
      previousPage === pageKey && window.location.pathname === pathname;
    function descriptor(element: Element) {
      const id = element.getAttribute('data-cta');
      if (!id || !Object.prototype.hasOwnProperty.call(CTAS, id)) return;
      const { page: owner, ...fields } = CTAS[id as CtaId];
      if (owner === page) return { cta_id: id, ...fields };
    }
    const click = (event: MouseEvent) => {
      if (!current() || !(event.target instanceof Element)) return;
      const element = event.target.closest('[data-cta]');
      const fields = element && descriptor(element);
      if (fields) googleEvent(Object.prototype.hasOwnProperty.call(WHATSAPP_MESSAGES, fields.cta_id) ? 'ct_whatsapp_click' : 'ct_cta_click', page, campaign(), fields);
    };

    const timers = new Map<Element, number>();
    const observer = new IntersectionObserver(entries => {
      for (const { target, intersectionRatio, isIntersecting } of entries) {
        const fields = descriptor(target);
        if (!fields || impressions.has(fields.cta_id)) continue;
        if (!isIntersecting || intersectionRatio < 0.25) {
          window.clearTimeout(timers.get(target));
          timers.delete(target);
        } else if (!timers.has(target)) {
          timers.set(target, window.setTimeout(() => {
            timers.delete(target);
            if (!current() || document.hidden || !target.isConnected || !target.getClientRects().length ||
              impressions.has(fields.cta_id)) return;
            impressions.add(fields.cta_id);
            googleEvent('ct_cta_impression', page, campaign(), fields);
            const offer = fields.offer;
            if (['individual', 'familiar', 'coletivo', 'seja_colaborador'].includes(offer) &&
              fields.section !== 'menu' && fields.section !== 'rodape' && !offers.has(offer)) {
              offers.add(offer);
              measurement.offer(pathname, location.key);
              googleEvent('ct_offer_view', page, campaign(), { offer });
            }
          }, 1000));
        }
      }
    }, { threshold: 0.25 });
    const observe = () => document.querySelectorAll('[data-cta]').forEach(element => observer.observe(element));
    const visibility = () => {
      timers.forEach(timer => window.clearTimeout(timer));
      timers.clear();
      observer.disconnect();
      if (!document.hidden) observe();
    };
    if (!document.hidden) observe();
    document.addEventListener('visibilitychange', visibility);
    const mutations = new MutationObserver(() => { if (!document.hidden) observe(); });
    const root = document.getElementById('root');
    if (root) mutations.observe(root, { childList: true, subtree: true });

    // The existing Wistia Vulcan players report playback through their own callbacks.
    const video = (event: Event) => {
      const stage = (event as CustomEvent<{ stage?: unknown; id?: unknown }>).detail;
      if (!current() || !videoId || stage?.id !== videoId || (stage.stage !== 'start' && stage.stage !== 'complete') ||
        videoEvents.has(stage.stage)) return;
      videoEvents.add(stage.stage);
      googleEvent(stage.stage === 'start' ? 'ct_video_start' : 'ct_video_complete', page, campaign(), { video_id: videoId });
    };
    document.addEventListener('click', click, true);
    document.addEventListener('ct-wistia', video);
    return () => {
      document.removeEventListener('click', click, true);
      document.removeEventListener('visibilitychange', visibility);
      document.removeEventListener('ct-wistia', video);
      observer.disconnect();
      mutations.disconnect();
      timers.forEach(timer => window.clearTimeout(timer));
    };
  }, [page, pageKey, pathname, videoId, consent, location.key]);

  function save(allowed: boolean) {
    measurement.choose(allowed, false);
    if (!allowed) clearGoogleCookies();
    setConsent(measurement.consent());
    setAnalytics(allowed);
    setOpen(false);
    checkRevocation();
  }

  if (consent && !open) return <button type="button" onClick={() => setOpen(true)} className="fixed bottom-3 left-3 z-50 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 shadow">Preferências de privacidade</button>;
  return <section role="region" aria-label="Preferências de privacidade" className="fixed inset-x-3 bottom-3 z-50 mx-auto max-h-[85vh] max-w-xl overflow-auto rounded-xl border border-slate-300 bg-white p-5 text-slate-900 shadow-xl">
    <h2 className="text-lg font-bold">Sua privacidade</h2>
    <p className="mt-2 text-sm">Com sua autorização, usamos Google Analytics para medir a navegação e interações nas páginas comerciais públicas. Você pode recusar ou retirar a autorização a qualquer momento.</p>
    <label className="mt-4 flex items-start gap-3"><input type="checkbox" checked={analytics} onChange={e => setAnalytics(e.target.checked)} className="mt-1" /><span><strong>Análise de navegação</strong><span className="block text-sm">Campanhas e interações comerciais, sem dados dos formulários.</span></span></label>
    <Link to="/privacidade" className="mt-3 inline-block text-sm text-blue-700 underline">Política de Privacidade</Link>
    <div className="mt-4 flex flex-wrap gap-2">
      <button type="button" onClick={() => save(false)} className="rounded-lg border border-slate-500 px-4 py-2 font-semibold">Recusar opcionais</button>
      <button type="button" onClick={() => save(analytics)} className="rounded-lg border border-blue-700 px-4 py-2 font-semibold text-blue-800">Salvar escolhas</button>
      <button type="button" onClick={() => save(true)} className="rounded-lg border border-slate-500 px-4 py-2 font-semibold">Aceitar análise</button>
      {consent && <button type="button" onClick={() => { setAnalytics(consent.analytics); setOpen(false); }} className="rounded-lg px-3 py-2 underline">Fechar</button>}
    </div>
  </section>;
}
