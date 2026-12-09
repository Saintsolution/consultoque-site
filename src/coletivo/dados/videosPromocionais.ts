type FormatoVideo =
  | 'vertical'
  | 'horizontal'
  | 'quadrado';

type VideoConfig = {
  titulo: string;
  wistiaId: string;
  formato: FormatoVideo;
  aspectRatio: string;
  miniatura: { arquivo: string; largura: number; altura: number } | { url: string };
};

export const videosPromocionais: Record<string, VideoConfig> = {
  'kaike-show-leme': {
    titulo: 'Kaike Show Leme',
    wistiaId: 'wofkfzdgu3',
    formato: 'vertical',
    aspectRatio: '0.5642633228840125',
    miniatura: { arquivo: '3e20ba51c2bd302fe9c918ecfa7e5fe7d62b53ee', largura: 1080, altura: 1914 },
  },
  'kaike-samba-gurilandia': {
    titulo: 'Kaike Samba Gurilândia',
    wistiaId: '5u0jcv3ysl',
    formato: 'vertical',
    aspectRatio: '0.5642633228840125',
    miniatura: { arquivo: '66f70eb88922624df966bc0089a29171aa7d51ac', largura: 1080, altura: 1914 },
  },
  'crianca-noite': {
    titulo: 'Criança durante a noite',
    wistiaId: 'bc1abxofrt',
    formato: 'vertical',
    aspectRatio: '9/16',
    miniatura: { arquivo: '2e0cab534e0a57c3319da002d1a5528218d005b3', largura: 1080, altura: 1920 },
  },
  'morena-tiktok': {
    titulo: 'Morena TikTok',
    wistiaId: 'waaunlm911',
    formato: 'vertical',
    aspectRatio: '9/16',
    miniatura: { arquivo: 'e24567116b6ed888ea6a15a9e75307e69716ce6e', largura: 1080, altura: 1920 },
  },
  'crianca-noite-sem-preco': {
    titulo: 'Criança Noite sem Preço',
    wistiaId: 'rxuqw4g4k8',
    formato: 'vertical',
    aspectRatio: '9/16',
    miniatura: { arquivo: '2ec792d3405396b42d6d1217b56dc31f4b3e317c', largura: 1080, altura: 1920 },
  },
  'japones-doente': {
    titulo: 'Japonês doente',
    wistiaId: 'efxptifhnp',
    formato: 'vertical',
    aspectRatio: '9/16',
    miniatura: { arquivo: '6d6183e8f53be474c460becb3619f9ef62c3fbad', largura: 1080, altura: 1920 },
  },
  'medico-explica': {
    titulo: 'Médico explica',
    wistiaId: '6a7aa410u4',
    formato: 'horizontal',
    aspectRatio: '16/9',
    miniatura: { arquivo: '20c7a8574de34812bb05ca19ff22516f8d9eb4b5', largura: 2560, altura: 1440 },
  },
  'menina-dodoi': {
    titulo: 'Menina dodói',
    wistiaId: 'ha36zoi2eh',
    formato: 'vertical',
    aspectRatio: '9/16',
    miniatura: { arquivo: '2d62e8451296da9504a4e741cee32fe3fc3517d9', largura: 1080, altura: 1920 },
  },
  'medico-mit': {
    titulo: 'Médico MIT',
    wistiaId: '5u84jmbq6l',
    formato: 'vertical',
    aspectRatio: '9/16',
    miniatura: { arquivo: '9a0048775b906436ebeb556f2dc4aea6a0ec5ca5', largura: 576, altura: 1024 },
  },
  'senhor-centro': {
    titulo: 'Senhor no centro',
    wistiaId: 'uf8gz8gk83',
    formato: 'vertical',
    aspectRatio: '9/16',
    miniatura: { arquivo: '30ccbbb86e3d84cdf03fe0f16c35c2ae2b917756', largura: 576, altura: 1024 },
  },
  'ruiva': {
    titulo: 'Ruiva',
    wistiaId: 'jrwvzo1guy',
    formato: 'vertical',
    aspectRatio: '9/16',
    miniatura: { arquivo: '96b203634788506722315978e5ec77368c9acc00', largura: 1080, altura: 1920 },
  },
};
