import { createSlideCarousel } from "../carousel.js";
import { createSpotlightCard } from "../components/product-card.js";

/**
 * ============================================================================
 * SPOTLIGHT CAROUSEL SECTION (Carrusel 1) — White-Label Template (Fizweb)
 * ============================================================================
 * Cartas medianas con imagen a fondo completo para destacar productos clave.
 * Resuelve cada productId desde PRODUCTS para mantener única fuente de verdad.
 */

export function createSpotlightCarouselSection(section = {}, config = {}, context = {}) {
  const { id, data = {} } = section;
  const { eyebrow, title, items = [] } = data;
  const { productsMap = new Map() } = config;
  const { openProductOverlay } = context;

  const resolvedEntries = (Array.isArray(items) ? items : [])
    .filter((entry) => entry && entry.enabled !== false && entry.productId)
    .map((entry) => {
      const product = productsMap.get(entry.productId);
      return product && product.enabled !== false ? { entry, product } : null;
    })
    .filter(Boolean);

  if (resolvedEntries.length === 0) {
    return null;
  }

  const sectionEl = document.createElement("section");
  sectionEl.className = "screen screen--flush";

  if (eyebrow || title) {
    const headerEl = document.createElement("div");
    headerEl.className = "section-header";

    const textWrapEl = document.createElement("div");
    textWrapEl.className = "section-header__text";

    if (eyebrow) {
      const eyebrowEl = document.createElement("span");
      eyebrowEl.className = "section-eyebrow";
      eyebrowEl.textContent = eyebrow;
      textWrapEl.appendChild(eyebrowEl);
    }

    if (title) {
      const titleEl = document.createElement("h2");
      titleEl.className = "section-heading";
      titleEl.textContent = title;
      if (id) {
        titleEl.id = `${id}-title`;
        sectionEl.setAttribute("aria-labelledby", titleEl.id);
      }
      textWrapEl.appendChild(titleEl);
    }

    headerEl.appendChild(textWrapEl);
    sectionEl.appendChild(headerEl);
  }

  const overlayProducts = resolvedEntries.map((item) => item.product);

  const cardElements = resolvedEntries.map(({ entry, product }, index) =>
    createSpotlightCard(entry, product, config, {
      eager: index === 0,
      onOpen(triggerEl) {
        if (typeof openProductOverlay === "function") {
          openProductOverlay({
            items: overlayProducts,
            startIndex: index,
            triggerEl
          });
        }
      }
    })
  );

  const shellEl = document.createElement("div");
  shellEl.className = "carousel-shell";

  const carousel = createSlideCarousel(cardElements, {
    containerClass: "spotlight-carousel",
    paginationClass: "external-pagination",
    externalPagination: true,
    swiperOptions: {
      slidesPerView: 1.12,
      spaceBetween: 12,
      slidesOffsetBefore: 16,
      slidesOffsetAfter: 16,
      breakpoints: {
        540: { slidesPerView: 1.35, spaceBetween: 16 },
        820: { slidesPerView: 2.15, spaceBetween: 20 }
      }
    }
  });

  shellEl.appendChild(carousel.element);
  if (carousel.paginationElement) {
    shellEl.appendChild(carousel.paginationElement);
  }

  sectionEl.appendChild(shellEl);

  return {
    element: sectionEl,
    onMount: () => carousel.mount(),
    destroy: () => carousel.destroy()
  };
}