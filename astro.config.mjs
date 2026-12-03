import { defineConfig } from 'astro/config';
import tailwind from '@astrojs/tailwind';

export default defineConfig({
  site: 'https://matelabs.site',
  // CSS dentro del HTML: evita el pedido que frenaba el primer dibujo de la página.
  build: { inlineStylesheets: 'always' },
  integrations: [
    tailwind({ applyBaseStyles: false })
  ]
});
