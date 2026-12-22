import { createProductOverlay } from "./components/product-overlay.js";
import {
  BADGE_DEFINITIONS,
  CATEGORIES,
  PAGE_SECTIONS,
  PRODUCTS,
  SITE_CONFIG
} from "./data.js";
import { createCatalogCarouselSection } from "./sections/catalog-carousel.js";
import { createCtaSection } from "./sections/cta.js";
import { createHeroSection } from "./sections/hero.js";
import { createSpotlightCarouselSection } from "./sections/spotlight-carousel.js";

/**
 * ============================================================================
 * APP ENTRY POINT & SECTION REGISTRY — White-Label Template (Fizweb)
 * ============================================================================
 * Orquesta el renderizado en dos fases y conecta las secciones con el overlay:
 *  0. Limpieza (destroy) de instancias previas.
 *  1. Construcción en memoria (DocumentFragment) -> un solo reflow en #app.
 *  2. Ejecución diferida de onMount() -> el DOM ya tiene medidas reales.
 */

const SECTION_RENDERERS = new Map([
  ["hero", createHeroSection],
  ["spotlight-carousel", createSpotlightCarouselSection],
  ["catalog-carousel", createCatalogCarouselSection],
  ["cta", createCtaSection]
]);

let activeDestroyCallbacks = [];
let activeOverlay = null;

function buildRuntimeConfig() {
  const safeCategories = Array.isArray(CATEGORIES) ? CATEGORIES : [];
  const safeProducts = Array.isArray(PRODUCTS) ? PRODUCTS : [];

  const categoryMap = new Map(
    safeCategories.filter((cat) => cat?.id).map((cat) => [cat.id, cat.label ?? cat.id])
  );

  const productsMap = new Map(
    safeProducts.filter((prod) => prod?.id).map((prod) => [prod.id, prod])
  );

  return {
    ...SITE_CONFIG,
    badges: Array.isArray(BADGE_DEFINITIONS) ? BADGE_DEFINITIONS : [],
    categories: safeCategories,
    categoryMap,
    products: safeProducts,
    productsMap
  };
}

function renderApp(rootEl, overlayRootEl, sections = [], runtimeConfig = {}) {
  if (!rootEl) {
    console.error("[main] No se encontró el contenedor raíz #app en index.html.");
    return;
  }

  // Fase 0: limpieza previa
  for (const destroy of activeDestroyCallbacks) {
    try {
      destroy();
    } catch (error) {
      console.error("[main] Error durante destroy():", error);
    }
  }
  activeDestroyCallbacks = [];

  if (activeOverlay) {
    activeOverlay.destroy();
    activeOverlay = null;
  }

  // Controlador único del Carrusel 3 (overlay de detalle)
  activeOverlay = createProductOverlay(overlayRootEl, rootEl, runtimeConfig);
  const sectionContext = {
    openProductOverlay: (payload) => activeOverlay?.open(payload)
  };

  const fragment = document.createDocumentFragment();
  const mountCallbacks = [];

  for (const section of sections) {
    if (!section || section.enabled === false) {
      continue;
    }

    const renderer = SECTION_RENDERERS.get(section.type);
    if (!renderer) {
      console.warn(
        `[main] Tipo de sección no registrado: "${section.type}" (id: "${section.id ?? "sin-id"}").`
      );
      continue;
    }

    const result = renderer(section, runtimeConfig, sectionContext);
    if (!result?.element) {
      console.warn(
        `[main] El renderer "${section.type}" no devolvió un nodo { element } válido.`
      );
      continue;
    }

    if (section.id && !result.element.id) {
      result.element.id = section.id;
    }

    fragment.appendChild(result.element);

    if (typeof result.onMount === "function") {
      mountCallbacks.push(result.onMount);
    }

    if (typeof result.destroy === "function") {
      activeDestroyCallbacks.push(result.destroy);
    }
  }

  // Fase 1: inserción atómica
  rootEl.replaceChildren(fragment);

  // Fase 2: inicialización diferida de Swipers
  for (const onMount of mountCallbacks) {
    try {
      onMount();
    } catch (error) {
      console.error("[main] Error durante onMount():", error);
    }
  }
}

function init() {
  const appEl = document.getElementById("app");
  const overlayRootEl = document.getElementById("overlay-root");
  const runtimeConfig = buildRuntimeConfig();

  renderApp(appEl, overlayRootEl, PAGE_SECTIONS, runtimeConfig);

  if (appEl) {
    appEl.focus({ preventScroll: true });
  }
}

init();