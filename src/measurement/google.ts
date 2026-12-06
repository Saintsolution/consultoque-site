import { PAGES, type PublicPage } from './catalog';
import type { Campaign } from './core';

const CONTAINER = 'GTM-MK38VGLW';
const DISABLE = 'ga-disable-G-ZLSJFYGTEY';
const denied = {
  analytics_storage: 'denied',
  ad_storage: 'denied',
  ad_user_data: 'denied',
  ad_personalization: 'denied',
} as const;

const codes = (value: string | undefined) => new Set((value ?? '').split(',').map(item => item.trim()));
const campaigns = codes(import.meta.env.VITE_CT_MARKETING_CAMPAIGNS);
const creatives = codes(import.meta.env.VITE_CT_MARKETING_CREATIVES);

export function acquisition(campaign: Campaign | undefined, referrer: string) {
  if (campaign?.utm_source && campaign.utm_medium) {
    const medium = campaign.utm_medium;
    const channel = ['cpc', 'paid_social', 'paid_video'].includes(medium) ? 'pago'
      : medium === 'organic' ? 'organico' : medium === 'email' ? 'email'
      : medium === 'social' ? 'social' : 'referencia';
    return {
      acquisition_channel: channel,
      campaign_source: campaign.utm_source,
      campaign_medium: medium,
      campaign_name: campaign.utm_campaign && campaigns.has(campaign.utm_campaign) ? campaign.utm_campaign : '',
      campaign_content: campaign.utm_content && creatives.has(campaign.utm_content) ? campaign.utm_content : '',
    };
  }

  let host = '';
  try { host = new URL(referrer).hostname; } catch { /* No external referrer. */ }
  const internal = !host || host === location.hostname || /(^|\.)consultoque\.com\.br$/.test(host);
  const hotmart = new Set(['hotmart.com', 'www.hotmart.com', 'go.hotmart.com', 'pay.hotmart.com']).has(host);
  const search = /(^|\.)google\.(com|com\.br)$/.test(host) ? 'google'
    : /(^|\.)bing\.com$/.test(host) ? 'bing'
    : /(^|\.)duckduckgo\.com$/.test(host) ? 'duckduckgo' : '';
  return {
    acquisition_channel: internal ? 'direto_ou_desconhecido' : search ? 'organico' : 'referencia',
    campaign_source: internal ? '(direct)' : search || (hotmart ? 'hotmart' : 'externo'),
    campaign_medium: internal ? '(none)' : search ? 'organic' : 'referral',
    campaign_name: '',
    campaign_content: '',
  };
}

type EventName = 'ct_page_view' | 'ct_offer_view' | 'ct_cta_impression' | 'ct_cta_click' |
  'ct_whatsapp_click' | 'ct_video_start' | 'ct_video_complete';
type Fields = Partial<Record<'cta_id' | 'section' | 'position' | 'purpose' | 'offer' | 'video_id', string>>;
const google = window as Window & {
  dataLayer?: unknown[];
  [DISABLE]?: boolean;
};
let loaded = false;
let partnerPath: string | undefined;

export function allowPartnerPath(pathname: string) { partnerPath = pathname; }
export function isPartnerPath(pathname: string) { return pathname === partnerPath; }

export function googleLoaded() { return loaded; }

export function stopGoogle() {
  google[DISABLE] = true;
}

export function clearGoogleCookies() {
  for (const cookie of ['_ga', '_ga_ZLSJFYGTEY']) {
    document.cookie = `${cookie}=; Max-Age=0; Path=/`;
    if (/(^|\.)consultoque\.com\.br$/.test(location.hostname)) {
      document.cookie = `${cookie}=; Max-Age=0; Path=/; Domain=consultoque.com.br; Secure`;
    }
  }
}

export function googleEvent(event: EventName, page: PublicPage, campaign: Campaign | undefined, fields: Fields = {}) {
  // Every entry uses canonical values. Never pass browser URLs, referrers, titles or DOM values through.
  const entry = {
    event,
    page_id: page,
    page_location: `https://consultoque.com.br${PAGES[page].path}`,
    page_title: PAGES[page].title,
    page_referrer: 'https://consultoque.com.br/',
    ...acquisition(campaign, document.referrer),
    ...fields,
  };

  if (!loaded) {
    loaded = true;
    google[DISABLE] = false;
    const layer = google.dataLayer ??= [];
    function gtag(...args: unknown[]): void;
    // eslint-disable-next-line prefer-rest-params -- Google commands use an Arguments object.
    function gtag() { layer.push(arguments); }
    gtag('consent', 'default', denied);
    gtag('consent', 'update', { ...denied, analytics_storage: 'granted' });
    layer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });
    layer.push({ ...entry, event: 'ct_measurement_ready' });
    layer.push(entry);

    const script = document.createElement('script');
    script.async = true;
    script.referrerPolicy = 'no-referrer';
    script.src = `https://www.googletagmanager.com/gtm.js?id=${CONTAINER}`;
    document.head.append(script);
    return;
  }

  if (!google[DISABLE]) google.dataLayer?.push(entry);
}
