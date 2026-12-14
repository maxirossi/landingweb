// Fuente única del portfolio: la usan la sección #portfolio, el footer y el header.
// Productos propios con sitio público, más los servicios internos que los conectan.
// Aparte, los sitios que hicimos para clientes (clients). Persianas Rosario va como caso en home.ts.
// La app Android de MateTurnos va como enlace aparte dentro de MateTurnos.
// Capturas reales de las home públicas (sin datos privados).

type L = { es: string; en: string };
const t = (es: string, en: string): L => ({ es, en });

export interface PortfolioItem {
  id: string;
  name: string;
  href: string;
  host: string;
  img: string;
  imgW: number;
  imgH: number;
  tone: 'sage' | 'mint' | 'sand' | 'night' | 'violet' | 'teal' | 'blue' | 'green';
  cat: L;
  desc: L;
  cta: L;
  alt: L;
  app?: { href: string; cta: L };
}

export const portfolio: PortfolioItem[] = [
  {
    id: 'eymate', name: 'eyMate', href: 'https://eymate.site/', host: 'eymate.site', img: '/images/portfolio/eymate.webp', imgW: 1600, imgH: 1000, tone: 'sage',
    cat: t('Creación web', 'Website builder'),
    desc: t('Creá el sitio de tu negocio con un editor visual y herramientas de inteligencia artificial, y publicalo con tu dominio.', 'Build your business website with a visual editor and AI tools, and publish it on your own domain.'),
    cta: t('Conocer eyMate', 'Explore eyMate'),
    alt: t('Página de inicio de eyMate con ejemplos de sitios creados', 'eyMate home page with example websites'),
  },
  {
    id: 'mateturnos', name: 'MateTurnos', href: 'https://mateturnos.site/', host: 'mateturnos.site', img: '/images/portfolio/mateturnos-web.webp', imgW: 1600, imgH: 1000, tone: 'mint',
    cat: t('Reservas · Web y Android', 'Bookings · Web and Android'),
    desc: t('Organizá agenda, servicios y disponibilidad, y compartí un enlace para que tus clientes reserven solos.', 'Manage your calendar, services and availability, and share a link so customers book on their own.'),
    cta: t('Conocer MateTurnos', 'Explore MateTurnos'),
    alt: t('Página de inicio de MateTurnos: «Tu agenda online, para que tus clientes reserven solos»', 'MateTurnos home page: «Tu agenda online, para que tus clientes reserven solos»'),
    app: { href: 'https://play.google.com/store/apps/details?id=site.mateturnos.app', cta: t('App para Android en Google Play', 'Android app on Google Play') },
  },
  {
    id: 'octomatelabs', name: 'OctoMateLabs', href: 'https://octomatelabs.site/', host: 'octomatelabs.site', img: '/images/portfolio/octomatelabs.webp', imgW: 1600, imgH: 1000, tone: 'night',
    cat: t('Plataforma de inteligencia artificial', 'AI platform'),
    desc: t('Distintos modelos de IA, conversaciones y agentes especializados desde una misma cuenta, con pago en pesos.', 'Multiple AI models, conversations and specialized agents from one account, payable in Argentine pesos.'),
    cta: t('Conocer OctoMateLabs', 'Explore OctoMateLabs'),
    alt: t('Página de inicio de OctoMateLabs con una conversación de ejemplo y selector de modelos', 'OctoMateLabs home page with a sample conversation and model selector'),
  },
  {
    id: 'matepay', name: 'MatePay', href: 'https://pay.matelabs.site/', host: 'pay.matelabs.site', img: '/images/portfolio/matepay.webp', imgW: 1600, imgH: 1000, tone: 'violet',
    cat: t('Cobros y suscripciones', 'Payments and subscriptions'),
    desc: t('Configurá planes y cobros recurrentes: MatePay genera cada pago, manda el link y los recordatorios por vos.', 'Set up plans and recurring payments: MatePay creates each charge and sends the payment link and reminders for you.'),
    cta: t('Conocer MatePay', 'Explore MatePay'),
    alt: t('Página de inicio de MatePay: «Gestioná tus cobros recurrentes sin perseguir pagos todos los meses»', 'MatePay home page: «Gestioná tus cobros recurrentes sin perseguir pagos todos los meses»'),
  },
  {
    id: 'matehelp', name: 'MateHelp', href: 'https://help.matelabs.site/', host: 'help.matelabs.site', img: '/images/portfolio/matehelp.webp', imgW: 1600, imgH: 1000, tone: 'teal',
    cat: t('Soporte integrado', 'In-product support'),
    desc: t('Tus usuarios piden ayuda desde tu propio producto y tu equipo recibe cada consulta con el contexto, en una bandeja compartida.', 'Your users ask for help from inside your product and your team gets every request with its context, in a shared inbox.'),
    cta: t('Conocer MateHelp', 'Explore MateHelp'),
    alt: t('Página de inicio de MateHelp: «Soporte dentro de tu producto, sin perder el contexto»', 'MateHelp home page: «Soporte dentro de tu producto, sin perder el contexto»'),
  },
  {
    id: 'matepresupuestos', name: 'MatePresupuestos', href: 'https://presupuestos.matelabs.site/', host: 'presupuestos.matelabs.site', img: '/images/portfolio/matepresupuestos.webp', imgW: 1600, imgH: 1000, tone: 'blue',
    cat: t('Presupuestos', 'Quotes'),
    desc: t('Armá presupuestos con tu marca, mandalos por email, WhatsApp o enlace y enterate cuando el cliente los acepta.', 'Build branded quotes, send them by email, WhatsApp or link, and know when the client accepts.'),
    cta: t('Conocer MatePresupuestos', 'Explore MatePresupuestos'),
    alt: t('Página de inicio de MatePresupuestos: «Presupuestos claros, enviados y seguidos sin perder el control»', 'MatePresupuestos home page: «Presupuestos claros, enviados y seguidos sin perder el control»'),
  },
  {
    id: 'matesbot', name: 'MatesBot', href: 'https://matesbot.site/', host: 'matesbot.site', img: '/images/portfolio/matesbot.webp', imgW: 1600, imgH: 1000, tone: 'green',
    cat: t('Chatbots para tu sitio', 'Website chatbots'),
    desc: t('Creá un chatbot en minutos, sin programar, que guía a tus visitas con flujos simples y las convierte en contactos.', 'Create a chatbot in minutes, no code needed, that guides visitors with simple flows and turns them into leads.'),
    cta: t('Conocer MatesBot', 'Explore MatesBot'),
    alt: t('Página de inicio de MatesBot: «Automatiza conversaciones y convertí visitas en leads»', 'MatesBot home page: «Automatiza conversaciones y convertí visitas en leads»'),
  },
];

// Sitios hechos para clientes.
export const clients: PortfolioItem[] = [
  {
    id: 'quericorosario', name: 'QuericoRosario', href: 'https://quericorosario.com/', host: 'quericorosario.com', img: '/images/portfolio/quericorosario.webp', imgW: 1600, imgH: 1000, tone: 'sand',
    cat: t('Guía gastronómica · Mapa', 'Dining guide · Map'),
    desc: t('Descubrí bares, cafés y restaurantes de Rosario en un mapa interactivo, con fotos, cartas y contacto directo.', 'Discover bars, cafés and restaurants in Rosario on an interactive map, with photos, menus and direct contact.'),
    cta: t('Explorar QuericoRosario', 'Explore QuericoRosario'),
    alt: t('Página de inicio de QuericoRosario: «¿Dónde comemos hoy?», con buscador y mapa de Rosario', 'QuericoRosario home page: «¿Dónde comemos hoy?», with search and a map of Rosario'),
  },
  {
    id: 'dayzerohub', name: 'DayZeroHub', href: 'https://dayzerohub.site/es/', host: 'dayzerohub.site', img: '/images/portfolio/dayzerohub.webp', imgW: 1600, imgH: 1000, tone: 'night',
    cat: t('Avisos de seguridad', 'Security advisories'),
    desc: t('Reúne los avisos de vulnerabilidades de fuentes oficiales, los resume en español e inglés y avisa por email, Telegram o Slack cuando afectan lo que usás.', 'Collects vulnerability advisories from official sources, summarizes them in Spanish and English, and alerts you by email, Telegram or Slack when they affect what you use.'),
    cta: t('Conocer DayZeroHub', 'Explore DayZeroHub'),
    alt: t('Página de inicio de DayZeroHub: «Vulnerabilidades publicadas. Contexto para decidir.»', 'DayZeroHub home page: «Published vulnerabilities. Context to act.»'),
  },
];

// Servicios internos: no tienen sitio público, los usan los productos por dentro.
export const internals: { name: string; desc: L }[] = [
  { name: 'MateMessaging', desc: t('Envía los emails y mensajes de todos los productos desde un solo lugar.', 'Sends the emails and messages of every product from one place.') },
  { name: 'MatePay Gateway', desc: t('Por acá cobran MateTurnos y los demás productos, con Mercado Pago.', 'MateTurnos and the other products take payments through it, with Mercado Pago.') },
];

// Claves de traducción para el sistema i18n existente (data-i18n).
export function portfolioTranslations(lang: 'es' | 'en'): Record<string, string> {
  const out: Record<string, string> = {};
  portfolio.forEach((p, i) => {
    const n = i + 1;
    out[`pf${n}Cat`] = p.cat[lang]; out[`pf${n}Desc`] = p.desc[lang]; out[`pf${n}Cta`] = p.cta[lang];
    if (p.app) out[`pf${n}App`] = p.app.cta[lang];
  });
  clients.forEach((p, i) => {
    const n = i + 1;
    out[`cl${n}Cat`] = p.cat[lang]; out[`cl${n}Desc`] = p.desc[lang]; out[`cl${n}Cta`] = p.cta[lang];
  });
  internals.forEach((x, i) => { out[`pfIn${i}Desc`] = x.desc[lang]; });
  return out;
}
