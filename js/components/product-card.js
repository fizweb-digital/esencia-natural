import { createCarousel, normalizeImages } from "../carousel.js";
import { buildWhatsappUrl, formatPrice, sanitizeUrl } from "../utils.js";

/**
 * ============================================================================
 * PRODUCT CARD FACTORY — White-Label Template (Fizweb)
 * ============================================================================
 * Fuente única de lógica de producto para las 3 vistas de la plantilla:
 *  1. createSpotlightCard()     -> Carta mediana con imagen a fondo (Carrusel 1)
 *  2. createMiniProductCard()   -> Mini carta de catálogo con filtros (Carrusel 2)
 *  3. createDetailProductCard() -> Carta grande con variantes y WA (Carrusel 3)
 */

const ALLOWED_SPOTLIGHT_THEMES = new Set([
  "botanical",
  "sage",
  "terracotta",
  "sand",
  "light"
]);

// Permite solo hex (#rgb/#rrggbb/#rrggbbaa), rgb/rgba o hsl/hsla (bloquea CSS injection)
const SAFE_COLOR_REGEX =
  /^(#[0-9a-fA-F]{3,8}|(?:rgb|hsl)a?\(\s*[0-9.%\s,/+-]+\))$/;

const DEFAULT_BADGES = [
  { key: "featured", label: "Destacado", shortLabel: "Destacado", modifier: "featured" },
  { key: "onSale", label: "Oferta", shortLabel: "Oferta", modifier: "sale" },
  { key: "isNew", label: "Nuevo", shortLabel: "Nuevo", modifier: "new" },
  { key: "bestSeller", label: "Top ventas", shortLabel: "Top ventas", modifier: "bestseller" }
];

function getBadgeDefinitions(config = {}) {
  return Array.isArray(config.badges) && config.badges.length > 0
    ? config.badges
    : DEFAULT_BADGES;
}

function getCategoryLabel(product = {}, config = {}) {
  if (typeof product.category === "string" && product.category.trim()) {
    return product.category.trim();
  }

  const categoryMap = config.categoryMap;
  if (categoryMap instanceof Map && product.categoryId) {
    return categoryMap.get(product.categoryId) ?? "";
  }

  if (Array.isArray(config.categories) && product.categoryId) {
    const match = config.categories.find((cat) => cat?.id === product.categoryId);
    return match?.label ?? "";
  }

  return "";
}

/**
 * Filtra variantes deshabilitadas o sin etiqueta utilizable.
 *
 * @param {Array<object>} [variants]
 * @returns {Array<object>}
 */
export function resolveActiveVariants(variants) {
  if (!Array.isArray(variants)) {
    return [];
  }

  return variants
    .map((variant, index) => {
      if (!variant || variant.enabled === false) {
        return null;
      }

      const label = typeof variant.label === "string" ? variant.label.trim() : "";
      if (!label) {
        return null;
      }

      return {
        ...variant,
        id: variant.id != null ? String(variant.id) : String(index),
        label
      };
    })
    .filter(Boolean);
}

/**
 * Fusiona una variante sobre los campos base del producto usando ??.
 * Respeta price: 0 y flags false explícitos.
 *
 * @param {object} product
 * @param {object | null} variant
 * @param {object} [config={}]
 * @returns {object}
 */
export function resolveProductState(product = {}, variant = null, config = {}) {
  const baseCategory = getCategoryLabel(product, config);
  const badgeDefs = getBadgeDefinitions(config);
  const defaultCta = config.defaultProductCtaLabel ?? "Consultar por WhatsApp";

  const resolvedTags = {};
  for (const badge of badgeDefs) {
    const variantValue = variant ? variant[badge.key] : undefined;
    resolvedTags[badge.key] = (variantValue ?? product[badge.key]) === true;
  }

  if (!variant) {
    return {
      category: baseCategory,
      title: product.title ?? "",
      description: product.description ?? "",
      price: product.price,
      images: product.images,
      tags: resolvedTags,
      ctaLabel: product.ctaLabel ?? defaultCta,
      whatsappMessage: product.whatsappMessage,
      hasCustomVariantMessage: false,
      variantLabel: ""
    };
  }

  const hasCustomVariantMessage =
    typeof variant.whatsappMessage === "string" &&
    variant.whatsappMessage.trim().length > 0;

  return {
    category: variant.category ?? baseCategory,
    title: variant.title ?? product.title ?? "",
    description: variant.description ?? product.description ?? "",
    price: variant.price ?? product.price,
    images: variant.images !== undefined ? variant.images : product.images,
    tags: resolvedTags,
    ctaLabel: variant.ctaLabel ?? product.ctaLabel ?? defaultCta,
    whatsappMessage: hasCustomVariantMessage
      ? variant.whatsappMessage.trim()
      : product.whatsappMessage,
    hasCustomVariantMessage,
    variantLabel: variant.label
  };
}

function getInitialVariant(product = {}) {
  const activeVariants = resolveActiveVariants(product.variants);
  if (activeVariants.length === 0) {
    return { activeVariants, initialVariant: null };
  }

  const initialVariant =
    activeVariants.find((v) => v.id === String(product.defaultVariantId ?? "")) ??
    activeVariants[0];

  return { activeVariants, initialVariant };
}

/**
 * Reúne todas las etiquetas activas en la variante inicial o en cualquiera de
 * sus variantes habilitadas (unión lógica). Respeta flags puestos en false en
 * todas las variantes habilitadas.
 *
 * @param {object} product
 * @param {object} [config={}]
 * @returns {Record<string, boolean>}
 */
function resolveAggregatedTags(product = {}, config = {}) {
  const badgeDefs = getBadgeDefinitions(config);
  const { activeVariants, initialVariant } = getInitialVariant(product);
  const initialState = resolveProductState(product, initialVariant, config);

  const aggregated = {};
  for (const badge of badgeDefs) {
    const key = badge.key;
    aggregated[key] =
      initialState.tags[key] === true ||
      activeVariants.some(
        (variant) => resolveProductState(product, variant, config).tags[key] === true
      );
  }

  return aggregated;
}

/**
 * Devuelve true si la variante inicial O alguna variante habilitada tiene activa la etiqueta.
 * Así, si solo la edición 300 ml está en oferta, el producto aparece al filtrar "Oferta".
 *
 * @param {object} product
 * @param {string} tagKey
 * @param {object} [config={}]
 * @returns {boolean}
 */
export function productMatchesTag(product = {}, tagKey, config = {}) {
  if (!tagKey) {
    return true;
  }

  const { activeVariants, initialVariant } = getInitialVariant(product);
  const initialState = resolveProductState(product, initialVariant, config);
  if (initialState.tags[tagKey] === true) {
    return true;
  }

  return activeVariants.some(
    (variant) => resolveProductState(product, variant, config).tags[tagKey] === true
  );
}

function areImageListsEqual(listA, listB) {
  const normA = normalizeImages(listA);
  const normB = normalizeImages(listB);

  if (normA.length !== normB.length) {
    return false;
  }

  return normA.every(
    (img, index) => img.src === normB[index].src && img.alt === normB[index].alt
  );
}

function buildProductWhatsappMessage(state, formattedPrice, defaultGreeting) {
  const baseMessage =
    typeof state.whatsappMessage === "string" ? state.whatsappMessage.trim() : "";

  if (baseMessage) {
    if (
      state.variantLabel &&
      !state.hasCustomVariantMessage &&
      !baseMessage.toLowerCase().includes(state.variantLabel.toLowerCase())
    ) {
      return `${baseMessage} (Opción: ${state.variantLabel})`;
    }
    return baseMessage;
  }

  const parts = [defaultGreeting, state.title];

  if (
    state.variantLabel &&
    !String(state.title ?? "").toLowerCase().includes(state.variantLabel.toLowerCase())
  ) {
    parts.push(`(${state.variantLabel})`);
  }

  if (formattedPrice) {
    parts.push(`(${formattedPrice})`);
  }

  return parts.filter(Boolean).join(" ");
}

/**
 * Crea la tira de etiquetas de estado superpuestas para una tarjeta.
 *
 * @param {object} tagsMap
 * @param {object} [config={}]
 * @param {object} [options={}]
 * @param {boolean} [options.compact=false]
 * @param {number} [options.max=4]
 * @param {string} [options.className="product-badges"]
 * @returns {HTMLDivElement}
 */
function createBadgesContainer(tagsMap = {}, config = {}, options = {}) {
  const { compact = false, max = 4, className = "product-badges" } = options;
  const badgeDefs = getBadgeDefinitions(config);

  const containerEl = document.createElement("div");
  containerEl.className = className;

  let count = 0;
  for (const badge of badgeDefs) {
    if (tagsMap[badge.key] !== true || count >= max) {
      continue;
    }

    const tagEl = document.createElement("span");
    tagEl.className = compact
      ? `product-tag product-tag--${badge.modifier} product-tag--compact`
      : `product-tag product-tag--${badge.modifier}`;
    tagEl.textContent = compact ? (badge.shortLabel ?? badge.label) : badge.label;
    containerEl.appendChild(tagEl);
    count += 1;
  }

  containerEl.hidden = count === 0;
  return containerEl;
}

/* ==========================================================================
   1. CARRUSEL 1 — SPOTLIGHT CARD (Imagen a fondo completo)
   ========================================================================== */
/**
 * Construye una carta mediana destacada con imagen a fondo completo.
 * Muestra todas las etiquetas presentes en el producto o cualquiera de sus
 * variantes habilitadas.
 *
 * @param {object} spotConfig Configuración del ítem en PAGE_SECTIONS
 * @param {object} product Producto base desde PRODUCTS
 * @param {object} [config={}]
 * @param {object} [options={}]
 * @param {boolean} [options.eager=false]
 * @param {(triggerEl: HTMLElement) => void} [options.onOpen]
 * @returns {HTMLElement}
 */
export function createSpotlightCard(
  spotConfig = {},
  product = {},
  config = {},
  options = {}
) {
  const { eager = false, onOpen } = options;
  const {
    whatsappNumber = "",
    locale = "es-AR",
    currency = "ARS",
    defaultWhatsappGreeting = "Hola! Quiero encargar:"
  } = config;

  const { initialVariant } = getInitialVariant(product);
  const state = resolveProductState(product, initialVariant, config);
  const aggregatedTags = resolveAggregatedTags(product, config);
  const formattedPrice = formatPrice(state.price, locale, currency);

  const isWhatsappMode = spotConfig.ctaMode === "whatsapp";
  const safeWaUrl = isWhatsappMode
    ? sanitizeUrl(
        buildWhatsappUrl(
          whatsappNumber,
          buildProductWhatsappMessage(state, formattedPrice, defaultWhatsappGreeting)
        )
      )
    : "#";

  // Usa <a> si va directo a WhatsApp o <button> si abre el carrusel overlay
  const cardEl = document.createElement(isWhatsappMode && safeWaUrl !== "#" ? "a" : "button");
  const theme = ALLOWED_SPOTLIGHT_THEMES.has(spotConfig.theme)
    ? spotConfig.theme
    : "botanical";
  cardEl.className = `spotlight-card spotlight-card--${theme}`;

  if (cardEl.tagName === "BUTTON") {
    cardEl.type = "button";
    cardEl.addEventListener("click", () => {
      if (typeof onOpen === "function") {
        onOpen(cardEl);
      }
    });
  } else {
    cardEl.href = safeWaUrl;
    cardEl.target = "_blank";
    cardEl.rel = "noopener noreferrer";
  }

  // Color personalizado opcional (validado contra regex estricta)
  if (typeof spotConfig.bgColor === "string" && SAFE_COLOR_REGEX.test(spotConfig.bgColor.trim())) {
    cardEl.style.setProperty("--spotlight-bg", spotConfig.bgColor.trim());
  }

  // Imagen de fondo a pantalla completa de la carta
  const overrideImage = spotConfig.image ? [spotConfig.image] : null;
  const bgImage = normalizeImages(overrideImage ?? state.images)[0];
  if (bgImage) {
    const imgEl = document.createElement("img");
    imgEl.className = "spotlight-card__bg";
    imgEl.src = bgImage.src;
    imgEl.alt = bgImage.alt || state.title;
    imgEl.loading = eager ? "eager" : "lazy";
    imgEl.decoding = "async";
    cardEl.appendChild(imgEl);
  }

  const scrimEl = document.createElement("div");
  scrimEl.className = "spotlight-card__scrim";
  scrimEl.setAttribute("aria-hidden", "true");
  cardEl.appendChild(scrimEl);

  // Fila superior: categoría/eyebrow + todas las etiquetas del producto y sus variantes
  const topEl = document.createElement("div");
  topEl.className = "spotlight-card__top";

  const eyebrowText = spotConfig.eyebrow ?? state.category;
  if (eyebrowText) {
    const eyebrowEl = document.createElement("span");
    eyebrowEl.className = "spotlight-card__eyebrow";
    eyebrowEl.textContent = eyebrowText;
    topEl.appendChild(eyebrowEl);
  }

  const badgesEl = createBadgesContainer(aggregatedTags, config, {
    compact: true,
    max: Infinity,
    className: "spotlight-card__tags"
  });
  if (!badgesEl.hidden) {
    topEl.appendChild(badgesEl);
  }
  cardEl.appendChild(topEl);

  // Cuerpo central: título + bajada
  const bodyEl = document.createElement("div");
  bodyEl.className = "spotlight-card__body";

  const titleEl = document.createElement("h3");
  titleEl.className = "spotlight-card__title";
  titleEl.textContent = spotConfig.headline ?? state.title;
  bodyEl.appendChild(titleEl);

  const descText = spotConfig.description ?? state.description;
  if (descText) {
    const descEl = document.createElement("p");
    descEl.className = "spotlight-card__desc";
    descEl.textContent = descText;
    bodyEl.appendChild(descEl);
  }
  cardEl.appendChild(bodyEl);

  // Pie: pastilla CTA + precio
  const footerEl = document.createElement("div");
  footerEl.className = "spotlight-card__footer";

  const pillEl = document.createElement("span");
  pillEl.className = "spotlight-card__pill";
  pillEl.textContent = spotConfig.pillLabel ?? (isWhatsappMode ? "Encargar ahora" : "Ver producto");
  footerEl.appendChild(pillEl);

  if (formattedPrice) {
    const priceEl = document.createElement("span");
    priceEl.className = "spotlight-card__price";
    priceEl.textContent = formattedPrice;
    footerEl.appendChild(priceEl);
  }

  cardEl.appendChild(footerEl);

  return cardEl;
}

/* ==========================================================================
   2. CARRUSEL 2 — MINI PRODUCT CARD (Categoría, título y precio)
   ========================================================================== */
/**
 * Construye una mini carta compacta que abre el carrusel overlay al hacer clic.
 * Muestra todas las etiquetas presentes en el producto o cualquiera de sus
 * variantes habilitadas para coincidir con el filtrado.
 *
 * @param {object} product
 * @param {object} [config={}]
 * @param {object} [options={}]
 * @param {boolean} [options.eager=false]
 * @param {(triggerEl: HTMLElement) => void} [options.onOpen]
 * @returns {HTMLElement}
 */
export function createMiniProductCard(product = {}, config = {}, options = {}) {
  const { eager = false, onOpen } = options;
  const { locale = "es-AR", currency = "ARS" } = config;

  const { initialVariant } = getInitialVariant(product);
  const state = resolveProductState(product, initialVariant, config);
  const aggregatedTags = resolveAggregatedTags(product, config);
  const formattedPrice = formatPrice(state.price, locale, currency);
  const firstImage = normalizeImages(state.images)[0];

  const cardEl = document.createElement("article");
  cardEl.className = "mini-card";

  const triggerEl = document.createElement("button");
  triggerEl.type = "button";
  triggerEl.className = "mini-card__trigger";
  triggerEl.setAttribute(
    "aria-label",
    formattedPrice
      ? `Ver detalle de ${state.title}, ${formattedPrice}`
      : `Ver detalle de ${state.title}`
  );
  triggerEl.addEventListener("click", () => {
    if (typeof onOpen === "function") {
      onOpen(triggerEl);
    }
  });

  // Mini imagen + todas las etiquetas agregadas arriba a la izquierda
  const mediaEl = document.createElement("div");
  mediaEl.className = "mini-card__media";

  if (firstImage) {
    const imgEl = document.createElement("img");
    imgEl.className = "mini-card__photo";
    imgEl.src = firstImage.src;
    imgEl.alt = firstImage.alt || state.title;
    imgEl.loading = eager ? "eager" : "lazy";
    imgEl.decoding = "async";
    mediaEl.appendChild(imgEl);
  }

  const badgesEl = createBadgesContainer(aggregatedTags, config, {
    compact: true,
    max: Infinity
  });
  mediaEl.appendChild(badgesEl);
  triggerEl.appendChild(mediaEl);

  // Cuerpo compacto: categoría + título + fila precio/icono
  const bodyEl = document.createElement("div");
  bodyEl.className = "mini-card__body";

  if (state.category) {
    const categoryEl = document.createElement("span");
    categoryEl.className = "mini-card__category";
    categoryEl.textContent = state.category;
    bodyEl.appendChild(categoryEl);
  }

  const titleEl = document.createElement("h3");
  titleEl.className = "mini-card__title";
  titleEl.textContent = state.title;
  bodyEl.appendChild(titleEl);

  const footerEl = document.createElement("div");
  footerEl.className = "mini-card__footer";

  const priceEl = document.createElement("span");
  priceEl.className = "mini-card__price";
  priceEl.textContent = formattedPrice;
  footerEl.appendChild(priceEl);

  const plusEl = document.createElement("span");
  plusEl.className = "mini-card__plus";
  plusEl.setAttribute("aria-hidden", "true");
  plusEl.textContent = "+";
  footerEl.appendChild(plusEl);

  bodyEl.appendChild(footerEl);
  triggerEl.appendChild(bodyEl);
  cardEl.appendChild(triggerEl);

  return cardEl;
}

/* ==========================================================================
   3. CARRUSEL 3 — DETAIL PRODUCT CARD (Overlay con variantes y WhatsApp)
   ========================================================================== */
/**
 * Construye una carta grande de detalle con galería interna, variantes con precio
 * opcional, descripción, etiquetas de la variante activa y botón de WhatsApp.
 *
 * @param {object} product
 * @param {object} [config={}]
 * @param {object} [options={}]
 * @param {boolean} [options.eagerFirst=false]
 * @returns {{ element: HTMLElement, onMount: () => void, destroy: () => void }}
 */
export function createDetailProductCard(product = {}, config = {}, options = {}) {
  const { eagerFirst = false } = options;
  const {
    whatsappNumber = "",
    locale = "es-AR",
    currency = "ARS",
    defaultWhatsappGreeting = "Hola! Quiero encargar:"
  } = config;

  const { activeVariants, initialVariant } = getInitialVariant(product);
  const badgeDefs = getBadgeDefinitions(config);

  let currentVariantId = initialVariant?.id ?? null;
  let currentState = resolveProductState(product, initialVariant, config);
  let isMounted = false;

  // Decide si mostrar el precio dentro de cada pastilla de variante (solo si varían entre sí)
  const variantPrices = activeVariants.map((variant) =>
    resolveProductState(product, variant, config).price
  );
  const showPriceInPills = new Set(variantPrices).size > 1;

  const cardEl = document.createElement("article");
  cardEl.className = "detail-card";

  // 1. Mitad superior: galería de fotos + etiquetas fijas arriba a la izquierda
  const mediaEl = document.createElement("div");
  mediaEl.className = "detail-card__media";

  const badgesWrapperEl = document.createElement("div");
  badgesWrapperEl.className = "product-badges";
  badgesWrapperEl.hidden = true;

  const badgeNodes = new Map();
  for (const badge of badgeDefs) {
    const tagEl = document.createElement("span");
    tagEl.className = `product-tag product-tag--${badge.modifier}`;
    tagEl.textContent = badge.label;
    tagEl.hidden = true;
    badgesWrapperEl.appendChild(tagEl);
    badgeNodes.set(badge.key, tagEl);
  }

  let carouselHandle = createCarousel(currentState.images, { eagerFirst });
  mediaEl.appendChild(carouselHandle.element);
  mediaEl.appendChild(badgesWrapperEl);
  cardEl.appendChild(mediaEl);

  // 2. Hoja blanca inferior superpuesta (inspirada en boceto 2)
  const sheetEl = document.createElement("div");
  sheetEl.className = "detail-card__sheet";

  const handleEl = document.createElement("div");
  handleEl.className = "detail-card__handle";
  handleEl.setAttribute("aria-hidden", "true");
  sheetEl.appendChild(handleEl);

  const categoryEl = document.createElement("span");
  categoryEl.className = "detail-card__category";
  sheetEl.appendChild(categoryEl);

  const titleEl = document.createElement("h2");
  titleEl.className = "detail-card__title";
  sheetEl.appendChild(titleEl);

  const descEl = document.createElement("p");
  descEl.className = "detail-card__description";
  sheetEl.appendChild(descEl);

  const priceEl = document.createElement("p");
  priceEl.className = "detail-card__price";
  sheetEl.appendChild(priceEl);

  // 3. Selector de variantes en pastillas (ej: "30 ml  $ 18.500")
  const variantButtons = new Map();
  if (activeVariants.length > 1) {
    const selectorEl = document.createElement("div");
    selectorEl.className = "variant-selector";
    selectorEl.setAttribute("role", "group");
    selectorEl.setAttribute(
      "aria-label",
      product.title ? `Opciones de ${product.title}` : "Opciones del producto"
    );

    for (const variant of activeVariants) {
      const btnEl = document.createElement("button");
      btnEl.type = "button";
      btnEl.className = "variant-btn";
      btnEl.dataset.variantId = variant.id;

      const labelSpan = document.createElement("span");
      labelSpan.textContent = variant.label;
      btnEl.appendChild(labelSpan);

      if (showPriceInPills) {
        const vPrice = formatPrice(
          resolveProductState(product, variant, config).price,
          locale,
          currency
        );
        if (vPrice) {
          const priceSpan = document.createElement("span");
          priceSpan.className = "variant-btn__price";
          priceSpan.textContent = vPrice;
          btnEl.appendChild(priceSpan);
        }
      }

      const isActive = variant.id === currentVariantId;
      btnEl.classList.toggle("is-active", isActive);
      btnEl.setAttribute("aria-pressed", String(isActive));
      btnEl.addEventListener("click", () => selectVariant(variant));

      variantButtons.set(variant.id, btnEl);
      selectorEl.appendChild(btnEl);
    }

    sheetEl.appendChild(selectorEl);
  }

  // 4. Botón principal de conversión (WhatsApp)
  const ctaEl = document.createElement("a");
  ctaEl.className = "btn btn-wa detail-card__cta";
  ctaEl.target = "_blank";
  ctaEl.rel = "noopener noreferrer";
  sheetEl.appendChild(ctaEl);

  cardEl.appendChild(sheetEl);

  function applyState(state) {
    let anyBadgeVisible = false;
    for (const [key, node] of badgeNodes) {
      const visible = state.tags[key] === true;
      node.hidden = !visible;
      if (visible) {
        anyBadgeVisible = true;
      }
    }
    badgesWrapperEl.hidden = !anyBadgeVisible;

    categoryEl.textContent = state.category;
    categoryEl.hidden = !state.category;

    titleEl.textContent = state.title;
    titleEl.hidden = !state.title;

    descEl.textContent = state.description;
    descEl.hidden = !state.description;

    const formattedPrice = formatPrice(state.price, locale, currency);
    priceEl.textContent = formattedPrice;
    priceEl.hidden = !formattedPrice;

    const finalMessage = buildProductWhatsappMessage(
      state,
      formattedPrice,
      defaultWhatsappGreeting
    );
    const safeWaUrl = sanitizeUrl(buildWhatsappUrl(whatsappNumber, finalMessage));

    if (safeWaUrl !== "#") {
      ctaEl.href = safeWaUrl;
      ctaEl.textContent = state.ctaLabel;
      ctaEl.hidden = false;
    } else {
      ctaEl.removeAttribute("href");
      ctaEl.hidden = true;
    }
  }

  function selectVariant(variant) {
    if (!variant || variant.id === currentVariantId) {
      return;
    }

    const nextState = resolveProductState(product, variant, config);
    const imagesChanged = !areImageListsEqual(currentState.images, nextState.images);

    currentVariantId = variant.id;
    currentState = nextState;

    for (const [variantId, btnEl] of variantButtons) {
      const isActive = variantId === currentVariantId;
      btnEl.classList.toggle("is-active", isActive);
      btnEl.setAttribute("aria-pressed", String(isActive));
    }

    if (imagesChanged) {
      const prevCarousel = carouselHandle;
      const nextCarousel = createCarousel(nextState.images, { eagerFirst: true });

      prevCarousel.element.replaceWith(nextCarousel.element);
      prevCarousel.destroy();

      carouselHandle = nextCarousel;
      if (isMounted) {
        carouselHandle.mount();
      }
    }

    applyState(nextState);
  }

  applyState(currentState);

  return {
    element: cardEl,
    onMount() {
      isMounted = true;
      carouselHandle.mount();
    },
    destroy() {
      isMounted = false;
      carouselHandle.destroy();
    }
  };
}