// First-party only. No SDK, network transport, financial payload or referral access.
export const CONSENT_KEY = 'ct_measurement_consent_v2';
export const DATA_KEY = 'ct_measurement_session_v2';
const CONSENT_TTL = 180 * 86400000;
const ATTRIBUTION_TTL = 30 * 86400000;
export interface Store { getItem(key: string): string | null; setItem(key: string, value: string): void; removeItem(key: string): void }
export interface Consent { version: 1; analytics: boolean; advertising: boolean; updatedAt: number }
export interface Campaign { utm_source?: string; utm_medium?: string; utm_campaign?: string; utm_content?: string; utm_term?: string }
type EventName = 'site_visit' | 'public_page_view' | 'offer_view' | 'checkout_started';
export type Page = 'home' | 'collective' | 'affiliate' | 'videos' | 'video' | 'checkout' | 'partner';
export interface InternalEvent { name: EventName; at: number; page: Page; campaign?: Campaign }
interface Attribution { first: Campaign; last: Campaign; at: number }
interface Session { attribution?: Attribution; events: InternalEvent[]; seen: string[]; visited: boolean }
const blank = (): Session => ({ events: [], seen: [], visited: false });
const sources = new Set(['google', 'youtube', 'tiktok', 'instagram', 'facebook', 'hotmart', 'newsletter', 'direct']);
const media = new Set(['cpc', 'paid_social', 'paid_video', 'organic', 'email', 'referral', 'social']);
export function parseCampaign(search: string): Campaign | undefined {
  const params = new URLSearchParams(search);
  const result: Campaign = {};
  for (const key of ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'] as const) {
    const values = params.getAll(key);
    if (!values.length) continue;
    if (values.length !== 1) return undefined;
    const value = values[0];
    const valid = key === 'utm_source' ? sources.has(value) : key === 'utm_medium' ? media.has(value) :
      key === 'utm_campaign' ? /^cmp-[0-9]{1,10}$/.test(value) :
      key === 'utm_content' ? /^(vid|cr)-[0-9]{1,10}$/.test(value) : /^kw-[0-9]{1,10}$/.test(value);
    if (!valid) return undefined;
    result[key] = value;
  }
  return result.utm_source && result.utm_medium ? result : undefined;
}
export function pageFor(path: string): Page | undefined {
  if (path === '/') return 'home';
  if (path === '/coletivo') return 'collective';
  if (path === '/seja-afiliado') return 'affiliate';
  if (path === '/videoafiliados') return 'videos';
  if (/^\/play(?:\/[^/]+){0,2}$/.test(path)) return 'video';
  if (path === '/contratar') return 'checkout';
  return undefined;
}
function read(store: Store, key: string): unknown {
  try { return JSON.parse(store.getItem(key) || 'null'); } catch { return null; }
}
export function createMeasurement(local: Store, session: Store, now = Date.now) {
  let consent: Consent | null = null;
  const stored = read(local, CONSENT_KEY) as Partial<Consent> | null;
  if (stored?.version === 1 && typeof stored.analytics === 'boolean' && typeof stored.advertising === 'boolean' &&
      typeof stored.updatedAt === 'number' && stored.updatedAt <= now() && now() - stored.updatedAt < CONSENT_TTL) {
    consent = stored as Consent;
  }
  let data = blank();
  if (!consent?.analytics) {
    try { session.removeItem(DATA_KEY); } catch { /* Optional storage. */ }
  }
  // Revalidate stored data; never forward arbitrary persisted fields into events.
  const cached = read(session, DATA_KEY) as Partial<Session> | null;
  if (consent?.analytics && cached && Array.isArray(cached.seen)) {
    data.seen = cached.seen.filter((x): x is string => typeof x === 'string').slice(-500);
    data.visited = cached.visited === true;
    const a = cached.attribution;
    if (a && typeof a.at === 'number' && a.at <= now() && now() - a.at < ATTRIBUTION_TTL) {
      const clean = (c: Campaign) => parseCampaign(new URLSearchParams(c as Record<string, string>).toString());
      const first = clean(a.first); const last = clean(a.last);
      if (first && last) data.attribution = { first, last, at: a.at };
    }
    if (Array.isArray(cached.events)) {
      for (const event of cached.events.slice(-200)) {
        if (!event || !['site_visit', 'public_page_view', 'offer_view', 'checkout_started'].includes(event.name) ||
            !['home', 'collective', 'affiliate', 'videos', 'video', 'checkout', 'partner'].includes(event.page) ||
            typeof event.at !== 'number' || !Number.isFinite(event.at)) continue;
        const campaign = event.campaign && parseCampaign(new URLSearchParams(event.campaign as Record<string, string>).toString());
        data.events.push({ name: event.name, page: event.page, at: event.at, ...(campaign ? { campaign } : {}) });
      }
    }
  }
  let pending: Campaign | undefined;
  let lastSearch: string | undefined;
  function currentConsent() {
    if (consent && now() - consent.updatedAt >= CONSENT_TTL) {
      consent = null; data = blank(); pending = undefined;
      try { session.removeItem(DATA_KEY); local.removeItem(CONSENT_KEY); } catch { /* Optional storage. */ }
    }
    return consent;
  }
  function persist() {
    try {
      if (consent?.analytics) session.setItem(DATA_KEY, JSON.stringify(data));
      else session.removeItem(DATA_KEY);
    } catch { /* Measurement must never interrupt the site. */ }
  }
  function capture(search: string) {
    currentConsent();
    if (search === lastSearch) return;
    lastSearch = search;
    const candidate = parseCampaign(search);
    if (!candidate) return;
    if (!consent) { pending = candidate; return; }
    if (!consent.analytics) return;
    if (data.attribution && now() - data.attribution.at >= ATTRIBUTION_TTL) data.attribution = undefined;
    data.attribution = { first: data.attribution?.first || candidate, last: candidate, at: now() };
    persist();
  }
  function choose(analytics: boolean, advertising: boolean) {
    consent = { version: 1, analytics, advertising, updatedAt: now() };
    try { local.setItem(CONSENT_KEY, JSON.stringify(consent)); } catch { /* In-memory preference still works. */ }
    if (!analytics) data = blank();
    else if (pending) data.attribution = { first: pending, last: pending, at: now() };
    pending = undefined;
    lastSearch = undefined;
    persist();
  }
  function emit(name: EventName, page: Page, key: string) {
    if (!currentConsent()?.analytics || data.seen.includes(key)) return;
    data.seen = [...data.seen, key].slice(-500);
    if (data.attribution && now() - data.attribution.at >= ATTRIBUTION_TTL) data.attribution = undefined;
    data.events.push({ name, page, at: now(), ...(data.attribution ? { campaign: { ...data.attribution.last } } : {}) });
    data.events = data.events.slice(-200);
    persist();
  }
  return {
    consent: currentConsent,
    capture,
    choose,
    sync() { // Re-evaluate another tab's choice without persisting optional data.
      const fresh = createMeasurement(local, session, now).consent();
      consent = fresh;
      pending = undefined;
      if (!fresh?.analytics) data = blank();
      persist();
    },
    page(path: string, navigationKey: string, partner = false) {
      const page = partner ? 'partner' : pageFor(path);
      if (!page || !currentConsent()?.analytics) return;
      if (!data.visited && page !== 'checkout') {
        emit('site_visit', page, 'visit'); data.visited = true;
      }
      if (page === 'checkout') emit('checkout_started', page, `checkout:${navigationKey}`);
      else emit('public_page_view', page, `page:${navigationKey}:${page}`);
      persist();
    },
    offer(path: string, navigationKey: string) {
      const page = pageFor(path);
      if (page === 'home' || page === 'collective') emit('offer_view', page, `offer:${navigationKey}:${page}`);
    },
    currentCampaign() {
      if (currentConsent()?.analytics && data.attribution && now() - data.attribution.at < ATTRIBUTION_TTL) {
        return { ...data.attribution.last };
      }
    },
    snapshot: () => JSON.parse(JSON.stringify(data)) as Session,
  };
}
