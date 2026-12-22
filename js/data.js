/**
 * ============================================================================
 * DATA CONTRACT & PAGE SCHEMA — White-Label Template (Fizweb)
 * ============================================================================
 * Única fuente de verdad del catálogo (simula el payload JSON de una API/CMS).
 *
 * Secciones registradas en main.js:
 *  - "hero"               -> Portada estándar (único <h1>)
 *  - "spotlight-carousel" -> Carrusel 1: cartas medianas con imagen a fondo
 *  - "catalog-carousel"   -> Carrusel 2: filtros combinables + mini cartas
 *                            (al tocar una mini carta se abre el Carrusel 3 overlay)
 *  - "cta"                -> Pantalla de cierre o llamado a la acción
 *
 * Para vender/adaptar la plantilla a otro cliente:
 *  1. Editá tokens de color en css/styles.css (:root)
 *  2. Editá SITE_CONFIG, CATEGORIES y PRODUCTS aquí
 *  3. Ordená o agregá secciones en PAGE_SECTIONS sin tocar HTML ni lógica
 */

/* ==========================================================================
   1. CONFIGURACIÓN GLOBAL DE LA MARCA
   ========================================================================== */
export const SITE_CONFIG = {
  brandName: "Esencia Natural",

  // Formato E.164 puro (solo dígitos, sin +, espacios ni guiones) para wa.me.
  // Argentina móvil: 54 (país) + 9 (móvil) + código de área sin 0 + número sin 15.
  whatsappNumber: "5491100000000", // REEMPLAZAR por el número real del cliente

  locale: "es-AR",
  currency: "ARS",
  defaultWhatsappGreeting: "Hola! Quiero encargar:",
  defaultProductCtaLabel: "Encargar por WhatsApp"
};

/* ==========================================================================
   2. ETIQUETAS DE ESTADO (Filtros combinables + badges sobre imágenes)
   ========================================================================== */
export const BADGE_DEFINITIONS = [
  { key: "featured", label: "Destacado", shortLabel: "Destacado", modifier: "featured" },
  { key: "onSale", label: "Oferta", shortLabel: "Oferta", modifier: "sale" },
  { key: "isNew", label: "Nuevo", shortLabel: "Nuevo", modifier: "new" },
  { key: "bestSeller", label: "Top ventas", shortLabel: "Top ventas", modifier: "bestseller" }
];

/* ==========================================================================
   3. CATEGORÍAS DEL CATÁLOGO
   ========================================================================== */
export const CATEGORIES = [
  { id: "facial", label: "Cuidado facial" },
  { id: "hidratacion", label: "Hidratación" },
  { id: "labios", label: "Labios" },
  { id: "limpieza", label: "Limpieza" },
  { id: "tratamiento", label: "Tratamiento" }
];

/* ==========================================================================
   4. CATÁLOGO NORMALIZADO (Editar cada producto en un solo lugar)
   ========================================================================== */
export const PRODUCTS = [
  {
    id: "prod-serum-vitamina-c",
    enabled: true,
    categoryId: "facial",
    title: "Sérum Vitamina C",
    description:
      "Aporta luminosidad, ayuda a unificar el tono y protege la piel del estrés oxidativo diario.",
    price: 18500,
    featured: true,
    onSale: false,
    isNew: true,
    bestSeller: true,
    images: [
      { src: "img/serum-vitc-1.webp", alt: "Frasco de Sérum Vitamina C 30 ml de frente" },
      { src: "img/serum-vitc-2.webp", alt: "Aplicación con gotero del Sérum Vitamina C" },
      { src: "img/serum-vitc-3.webp", alt: "Detalle de textura ligera del sérum" }
    ],
    ctaLabel: "Encargar por WhatsApp",
    defaultVariantId: "30ml",
    variants: [
      {
        id: "30ml",
        label: "30 ml",
        title: "Sérum Vitamina C 30 ml"
      },
      {
        id: "150ml",
        label: "150 ml",
        title: "Sérum Vitamina C 150 ml",
        description:
          "Formato rendidor para rutina diaria continua. Misma fórmula antioxidante de rápida absorción.",
        price: 42000,
        bestSeller: false,
        images: [
          { src: "img/serum-vitc-150-1.webp", alt: "Frasco de Sérum Vitamina C 150 ml" },
          { src: "img/serum-vitc-150-2.webp", alt: "Detalle dosificador del envase de 150 ml" }
        ]
      },
      {
        id: "300ml",
        label: "300 ml",
        title: "Sérum Vitamina C 300 ml",
        price: 69900,
        onSale: true, // Solo esta variante entra en oferta (también aparece al filtrar "Oferta")
        images: [
          { src: "img/serum-vitc-300-1.webp", alt: "Presentación profesional de 300 ml" }
        ],
        whatsappMessage:
          "Hola! Quiero encargar la Edición 300 ml del Sérum Vitamina C. ¿Hay disponibilidad este mes?"
      }
    ]
  },

  {
    id: "prod-crema-karite",
    enabled: true,
    categoryId: "hidratacion",
    title: "Crema Nutritiva de Karité",
    description:
      "Fórmula cremosa de rápida absorción ideal para piel seca o sensible durante todo el día.",
    price: 14200,
    featured: true,
    onSale: true,
    isNew: false,
    bestSeller: true,
    images: [
      { src: "img/crema-karite-1.webp", alt: "Envase de Crema Nutritiva de Karité" },
      { src: "img/crema-karite-2.webp", alt: "Textura cremosa de manteca de karité" }
    ],
    ctaLabel: "Encargar por WhatsApp",
    whatsappMessage:
      "Hola! Me interesa encargar la Crema Nutritiva de Karité. ¿Cuándo entra el próximo pedido?",
    variants: [
      { id: "50g", label: "50 g" },
      { id: "150g", label: "150 g", price: 24900 },
      { id: "300g", label: "300 g", price: 38500 }
    ]
  },

  {
    id: "prod-balsamo-labial",
    enabled: true,
    categoryId: "labios",
    title: "Bálsamo Labial Reparador",
    description:
      "Hidratación prolongada con aceites botánicos y acabado natural sin sensación pegajosa.",
    price: 7900,
    featured: false,
    onSale: false,
    isNew: true,
    bestSeller: false,
    images: [
      { src: "img/balsamo-labial-1.webp", alt: "Bálsamo Labial Reparador abierto" },
      { src: "img/balsamo-labial-2.webp", alt: "Presentación compacta del bálsamo labial" }
    ],
    ctaLabel: "Encargar por WhatsApp"
  },

  {
    id: "prod-agua-micelar",
    enabled: true,
    categoryId: "limpieza",
    title: "Agua Micelar Botánica",
    description:
      "Limpia y desmaquilla suavemente sin resecar ni irritar pieles sensibles.",
    price: 11800,
    featured: false,
    onSale: true,
    isNew: false,
    bestSeller: true,
    images: [
      { src: "img/agua-micelar-1.webp", alt: "Botella de Agua Micelar Botánica" }
    ],
    ctaLabel: "Encargar por WhatsApp",
    variants: [
      { id: "200ml", label: "200 ml" },
      { id: "400ml", label: "400 ml", price: 18900 }
    ]
  },

  {
    id: "prod-aceite-rosa-mosqueta",
    enabled: true,
    categoryId: "tratamiento",
    title: "Aceite de Rosa Mosqueta",
    description:
      "Prensado en frío, ideal para hidratación profunda y cuidado nocturno de zonas secas.",
    price: 16400,
    featured: true,
    onSale: false,
    isNew: false,
    bestSeller: false,
    images: [
      { src: "img/rosa-mosqueta-1.webp", alt: "Gotero de Aceite de Rosa Mosqueta" },
      { src: "img/rosa-mosqueta-2.webp", alt: "Textura dorada del aceite botánico" }
    ],
    ctaLabel: "Encargar por WhatsApp",
    variants: [
      { id: "15ml", label: "15 ml" },
      { id: "30ml", label: "30 ml", price: 27900 }
    ]
  },

  {
    id: "prod-labial-botanico-matte",
    enabled: true,
    categoryId: "labios",
    title: "Labial Botánico Matte",
    description:
      "Pigmento aterciopelado enriquecido con manteca de cacao para color duradero sin resecar.",
    price: 12600,
    featured: false,
    onSale: true,
    isNew: true,
    bestSeller: false,
    images: [
      { src: "img/labial-matte-1.webp", alt: "Labial Botánico Matte tono terracota" }
    ],
    ctaLabel: "Encargar por WhatsApp",
    variants: [
      { id: "terracota", label: "Terracota" },
      { id: "nude", label: "Nude Rosado" },
      { id: "vino", label: "Vino Suave" }
    ]
  }
];

/* ==========================================================================
   5. ÁRBOL DECLARATIVO DE SECCIONES (Orden real de renderizado en #app)
   ========================================================================== */
export const PAGE_SECTIONS = [
  // --- PORTADA ---
  {
    id: "hero-main",
    type: "hero",
    enabled: true,
    data: {
      badge: "Venta por encargo",
      title: "Esencia Natural",
      subtitle:
        "Selección exclusiva de cosmética y cuidado facial. Elegí tus favoritos y encargalos directo por WhatsApp.",
      scrollIndicator: "Deslizá hacia arriba para ver ↑"
    }
  },

  // --- CARRUSEL 1: DESTACADOS (Cartas medianas con imagen a fondo) ---
  {
    id: "spotlight-main",
    type: "spotlight-carousel",
    enabled: true,
    data: {
      eyebrow: "Selección de temporada",
      title: "Productos destacados",
      // Cada ítem referencia un producto de PRODUCTS por productId (cero duplicación)
      items: [
        {
          productId: "prod-serum-vitamina-c",
          theme: "botanical", // "botanical" | "sage" | "terracotta" | "sand" | "light"
          // bgColor: "#7a5935", // Opcional: color CSS hex/rgb validado para sobrescribir theme
          headline: "Sérum Vitamina C Luminosidad",
          description:
            "Antioxidante diario en presentaciones de 30 ml, 150 ml y edición 300 ml.",
          pillLabel: "TOP VENTAS | Explorar",
          ctaMode: "overlay" // "overlay" (abre Carrusel 3) | "whatsapp" (link directo)
        },
        {
          productId: "prod-crema-karite",
          theme: "sage",
          headline: "Crema Nutritiva de Karité",
          description:
            "Nutrición prolongada para piel seca o sensible en 50 g, 150 g y 300 g.",
          pillLabel: "OFERTA | Explorar",
          ctaMode: "overlay"
        },
        {
          productId: "prod-aceite-rosa-mosqueta",
          theme: "terracotta",
          headline: "Aceite de Rosa Mosqueta",
          description:
            "Prensado en frío para potenciar tu rutina nocturna de reparación.",
          pillLabel: "DESTACADO | Explorar",
          ctaMode: "overlay"
        }
      ]
    }
  },

  // --- CARRUSEL 2: CATÁLOGO COMPLETO (Filtros combinables + mini cartas) ---
  {
    id: "catalog-main",
    type: "catalog-carousel",
    enabled: true,
    data: {
      eyebrow: "Catálogo completo",
      title: "Explorá por categoría",
      allCategoryLabel: "Todas",
      emptyMessage: "No hay productos que coincidan con esta combinación de filtros.",
      resetLabel: "Limpiar filtros"
      // productIds opcional: si se omite, muestra TODOS los productos habilitados de PRODUCTS
    }
  },

  // --- CIERRE / CTA ---
  {
    id: "cta-catalogo",
    type: "cta",
    enabled: true,
    data: {
      badge: "Catálogo completo",
      title: "¿Buscás algo más?",
      subtitle:
        "Descargá la revista completa en PDF con todas las líneas disponibles para encargar este mes.",
      actions: [
        {
          label: "Descargar Catálogo PDF",
          variant: "pdf",
          type: "external",
          url: "#"
        },
        {
          label: "Hacer una consulta por WhatsApp",
          variant: "wa",
          type: "whatsapp",
          message: "Hola! Estuve viendo el catálogo de Esencia Natural y quiero hacer una consulta."
        }
      ]
    }
  }
];