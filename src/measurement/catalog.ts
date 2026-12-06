import { videosPromocionais } from '../coletivo/dados/videosPromocionais';

export type PublicPage = 'home' | 'collective' | 'affiliate' | 'videos' | 'video' | 'partner';
type Offer = 'individual' | 'familiar' | 'coletivo' | 'seja_colaborador' | 'geral' | 'nenhuma';
type Purpose = 'contratar' | 'ver_oferta' | 'cadastro_colaborador' | 'contato' | 'rede_social' | 'ver_video' | 'ir_ao_site';
type Section = 'hero' | 'planos' | 'menu' | 'rodape' | 'telemedicina' | 'coletivo' | 'colaboracao' | 'video' | 'final';

const cta = (page: PublicPage, section: Section, position: string, purpose: Purpose, offer: Offer) =>
  ({ page, section, position, purpose, offer });

export const CTAS = {
  home_hero_contratar_individual: cta('home', 'hero', 'card_individual', 'contratar', 'individual'),
  home_hero_contratar_familiar: cta('home', 'hero', 'card_familiar', 'contratar', 'familiar'),
  home_grade_contratar_individual: cta('home', 'planos', 'card_individual', 'contratar', 'individual'),
  home_grade_contratar_familiar: cta('home', 'planos', 'card_familiar', 'contratar', 'familiar'),
  home_telemedicina_ver_planos: cta('home', 'telemedicina', 'principal', 'ver_oferta', 'geral'),
  home_chamada_coletivo: cta('home', 'coletivo', 'principal', 'ver_oferta', 'coletivo'),
  home_bloco_colaborador: cta('home', 'colaboracao', 'principal', 'ver_oferta', 'seja_colaborador'),
  home_rodape_telemedicina: cta('home', 'rodape', 'servicos_telemedicina', 'ver_oferta', 'geral'),
  home_rodape_vantagens: cta('home', 'rodape', 'servicos_vantagens', 'ver_oferta', 'geral'),
  home_rodape_como_funciona: cta('home', 'rodape', 'como_funciona', 'ver_oferta', 'geral'),
  home_rodape_colaborador: cta('home', 'rodape', 'servicos', 'ver_oferta', 'seja_colaborador'),
  home_rodape_whatsapp: cta('home', 'rodape', 'whatsapp', 'contato', 'geral'),
  home_rodape_email: cta('home', 'rodape', 'email', 'contato', 'geral'),
  home_rodape_instagram: cta('home', 'rodape', 'instagram', 'rede_social', 'nenhuma'),
  home_rodape_tiktok: cta('home', 'rodape', 'tiktok', 'rede_social', 'nenhuma'),
  coletivo_menu_desktop_inscricao: cta('collective', 'menu', 'desktop_inscricao', 'contratar', 'coletivo'),
  coletivo_menu_mobile_inscricao: cta('collective', 'menu', 'mobile_inscricao', 'contratar', 'coletivo'),
  coletivo_menu_desktop_telemedicina: cta('collective', 'menu', 'desktop_telemedicina', 'ver_oferta', 'coletivo'),
  coletivo_menu_mobile_telemedicina: cta('collective', 'menu', 'mobile_telemedicina', 'ver_oferta', 'coletivo'),
  coletivo_menu_desktop_planos: cta('collective', 'menu', 'desktop_planos', 'ver_oferta', 'coletivo'),
  coletivo_menu_mobile_planos: cta('collective', 'menu', 'mobile_planos', 'ver_oferta', 'coletivo'),
  coletivo_hero_contratar: cta('collective', 'hero', 'principal', 'contratar', 'coletivo'),
  coletivo_precos_contratar: cta('collective', 'planos', 'principal', 'contratar', 'coletivo'),
  coletivo_video_reproduzir: cta('collective', 'video', 'principal', 'ver_video', 'coletivo'),
  coletivo_bloco_colaborador: cta('collective', 'colaboracao', 'principal', 'ver_oferta', 'seja_colaborador'),
  coletivo_rodape_telemedicina: cta('collective', 'rodape', 'servicos_telemedicina', 'ver_oferta', 'coletivo'),
  coletivo_rodape_planos: cta('collective', 'rodape', 'servicos_planos', 'ver_oferta', 'coletivo'),
  coletivo_rodape_inscricao: cta('collective', 'rodape', 'servicos_inscricao', 'contratar', 'coletivo'),
  coletivo_rodape_colaborador: cta('collective', 'rodape', 'servicos_colaborador', 'cadastro_colaborador', 'seja_colaborador'),
  coletivo_rodape_whatsapp: cta('collective', 'rodape', 'whatsapp', 'contato', 'coletivo'),
  coletivo_rodape_email: cta('collective', 'rodape', 'email', 'contato', 'coletivo'),
  coletivo_rodape_email_social: cta('collective', 'rodape', 'email_social', 'contato', 'coletivo'),
  coletivo_rodape_instagram: cta('collective', 'rodape', 'instagram', 'rede_social', 'nenhuma'),
  coletivo_rodape_tiktok: cta('collective', 'rodape', 'tiktok', 'rede_social', 'nenhuma'),
  afiliado_topo_cadastro: cta('affiliate', 'hero', 'principal', 'cadastro_colaborador', 'seja_colaborador'),
  afiliado_final_cadastro: cta('affiliate', 'final', 'principal', 'cadastro_colaborador', 'seja_colaborador'),
  video_afiliados_overlay_cadastro: cta('videos', 'video', 'overlay', 'ver_oferta', 'seja_colaborador'),
  video_promocional_overlay_site: cta('video', 'video', 'overlay', 'ir_ao_site', 'geral'),
  parceiro_menu_planos: cta('partner', 'menu', 'planos', 'ver_oferta', 'geral'),
  parceiro_hero_contratar_individual: cta('partner', 'hero', 'card_individual', 'contratar', 'individual'),
  parceiro_hero_contratar_familiar: cta('partner', 'hero', 'card_familiar', 'contratar', 'familiar'),
  parceiro_final_contratar: cta('partner', 'final', 'principal', 'contratar', 'geral'),
  parceiro_bloco_colaborador: cta('partner', 'colaboracao', 'principal', 'ver_oferta', 'seja_colaborador'),
} as const;

export type CtaId = keyof typeof CTAS;

export const WHATSAPP_MESSAGES = {
  home_rodape_whatsapp: 'Olá! Vim pelo site da ConsulToque e gostaria de conhecer os planos Individual e Familiar.',
  coletivo_rodape_whatsapp: 'Olá! Vim pela página de planos coletivos da ConsulToque e gostaria de saber como contratar para meu grupo.',
} as const;

export function whatsappHref(original: string, id: keyof typeof WHATSAPP_MESSAGES) {
  return `${original}?text=${encodeURIComponent(WHATSAPP_MESSAGES[id])}`;
}

export function publicPage(path: string): PublicPage | undefined {
  if (path === '/') return 'home';
  if (path === '/coletivo') return 'collective';
  if (path === '/seja-afiliado') return 'affiliate';
  if (path === '/videoafiliados') return 'videos';
  if (path.startsWith('/play/') && videoFor(path)) return 'video';
}

export function videoFor(path: string) {
  if (path === '/videoafiliados') return 'c7gl82cath';
  const match = /^\/play\/([a-z0-9-]+)(?:\/[^/]+)?$/.exec(path);
  if (match && Object.prototype.hasOwnProperty.call(videosPromocionais, match[1])) return videosPromocionais[match[1]].wistiaId;
}

export const PAGES = {
  home: { path: '/', title: 'ConsulToque' },
  collective: { path: '/coletivo', title: 'Planos coletivos' },
  affiliate: { path: '/seja-afiliado', title: 'Seja colaborador' },
  videos: { path: '/videoafiliados', title: 'Vídeo para colaboradores' },
  video: { path: '/play', title: 'Vídeo promocional' },
  partner: { path: '/parceiro', title: 'Oferta de parceiro' },
} as const;
