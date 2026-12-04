import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath, URL } from 'node:url';
import { videosPromocionais } from './src/coletivo/dados/videosPromocionais';

function previasDosVideos(): Plugin {
  return {
    name: 'previas-dos-videos',
    apply: 'build',
    async writeBundle({ dir }) {
      if (!dir) return;

      const index = await readFile(join(dir, 'index.html'), 'utf8');
      const modelo = index
        .replace(/<title>[^<]*<\/title>/, '<title>Assista ao vídeo</title>')
        .replace(/\s*<meta\s+(?:property="og:[^"]+"|name="(?:twitter:[^"]+|description)")[^>]*>/g, '')
        .replace(/\s*<link\s+rel="canonical"[^>]*>/, '');
      const pasta = join(dir, 'previas-videos');
      const regras: string[] = [];

      await mkdir(pasta, { recursive: true });

      for (const [slug, { miniatura }] of Object.entries(videosPromocionais)) {
        const imagem = 'url' in miniatura
          ? miniatura.url
          : `https://embed-ssl.wistia.com/deliveries/${miniatura.arquivo}.jpg`;
        const detalhesImagem = 'arquivo' in miniatura
          ? `    <meta property="og:image:type" content="image/jpeg" />\n    <meta property="og:image:width" content="${miniatura.largura}" />\n    <meta property="og:image:height" content="${miniatura.altura}" />\n`
          : '';
        const html = modelo.replace('</head>', `  <meta property="og:type" content="website" />
    <meta property="og:title" content="Assista ao vídeo" />
    <meta property="og:image" content="${imagem}" />
${detalhesImagem}    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="Assista ao vídeo" />
    <meta name="twitter:image" content="${imagem}" />
  </head>`);

        await writeFile(join(pasta, `${slug}.html`), html);
        regras.push(
          `/play/${slug} /previas-videos/${slug}.html 200`,
          `/play/${slug}/:ref /previas-videos/${slug}.html 200`,
        );
      }

      const redirects = join(dir, '_redirects');
      const regrasExistentes = await readFile(redirects, 'utf8');
      await writeFile(redirects, `${regras.join('\n')}\n${regrasExistentes}`);
    },
  };
}

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react(), previasDosVideos()],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  optimizeDeps: {
    exclude: ['lucide-react'],
  },
});
