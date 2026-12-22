import { sanitizeUrl } from "./utils.js";

/**
 * ============================================================================
 * CAROUSEL ADAPTER (Swiper v11) — White-Label Template (Fizweb)
 * ============================================================================
 * Aísla por completo la librería externa del resto de la aplicación.
 * Ni los componentes ni las secciones conocen clases internas ni la API de Swiper.
 */

/**
 * Normaliza y filtra entradas de imagen inválidas antes de crear nodos <img>.
 *
 * @param {Array<{ src: string, alt?: string }>} [images=[]]
 * @returns {Array<{ src: string, alt: string }>}
 */
export function normalizeImages(images = []) {
  return (Array.isArray(images) ? images : [])
    .map((image) => ({
      src: sanitizeUrl(image?.src),
      alt: typeof image?.alt === "string" ? image.alt : ""
    }))
    .filter((image) => image.src !== "#");
}

/**
 * Construye un carrusel horizontal genérico para cualquier lista de elementos DOM
 * (imágenes, cartas spotlight, mini cartas o cartas de detalle) con montaje diferido.
 *
 * @param {Array<HTMLElement>} [slideElements=[]]
 * @param {object} [options={}]
 * @param {string} [options.containerClass=""] Clase modificadora en .swiper
 * @param {string} [options.slideClass=""] Clase modificadora en .swiper-slide
 * @param {string} [options.paginationClass=""] Clase modificadora en .swiper-pagination
 * @param {boolean} [options.externalPagination=false] Si true, devuelve la paginación fuera de .swiper
 * @param {boolean} [options.usePagination=true] Si false, no crea nodos de paginación
 * @param {object} [options.swiperOptions={}] Overrides opcionales para Swiper v11
 * @returns {{ element: HTMLDivElement, paginationElement: HTMLDivElement | null, mount: () => object | null, destroy: () => void, getInstance: () => object | null }}
 */
export function createSlideCarousel(slideElements = [], options = {}) {
  const {
    containerClass = "",
    slideClass = "",
    paginationClass = "",
    externalPagination = false,
    usePagination = true,
    swiperOptions = {}
  } = options;

  const validSlides = (Array.isArray(slideElements) ? slideElements : []).filter(
    (el) => el instanceof HTMLElement
  );
  const hasMultiple = validSlides.length > 1;

  const containerEl = document.createElement("div");
  containerEl.className = containerClass ? `swiper ${containerClass}` : "swiper";

  const wrapperEl = document.createElement("div");
  wrapperEl.className = "swiper-wrapper";

  for (const contentEl of validSlides) {
    const slideEl = document.createElement("div");
    slideEl.className = slideClass ? `swiper-slide ${slideClass}` : "swiper-slide";
    slideEl.appendChild(contentEl);
    wrapperEl.appendChild(slideEl);
  }

  containerEl.appendChild(wrapperEl);

  let paginationEl = null;
  if (usePagination && hasMultiple) {
    paginationEl = document.createElement("div");
    paginationEl.className = paginationClass
      ? `swiper-pagination ${paginationClass}`
      : "swiper-pagination";

    if (!externalPagination) {
      containerEl.appendChild(paginationEl);
    }
  }

  let swiperInstance = null;

  /**
   * Inicializa Swiper recién cuando containerEl es visible en el DOM real.
   * Es idempotente: llamarla más de una vez devuelve la instancia activa.
   */
  function mount() {
    if (!hasMultiple) {
      return null;
    }

    if (swiperInstance && !swiperInstance.destroyed) {
      return swiperInstance;
    }

    if (typeof window.Swiper !== "function") {
      console.warn("[carousel] Swiper no está disponible; se muestra el contenido estático.");
      return null;
    }

    const { pagination: paginationOverrides, ...restSwiperOptions } = swiperOptions;

    const config = {
      direction: "horizontal",
      slidesPerView: 1,
      spaceBetween: 0,
      grabCursor: true,
      threshold: 6,
      touchAngle: 30,
      watchOverflow: true,
      ...restSwiperOptions
    };

    if (paginationEl) {
      config.pagination = {
        el: paginationEl,
        clickable: true,
        ...paginationOverrides
      };
    }

    swiperInstance = new window.Swiper(containerEl, config);
    return swiperInstance;
  }

  /**
   * Libera listeners, observers y estilos inline generados por Swiper.
   */
  function destroy() {
    if (swiperInstance && !swiperInstance.destroyed) {
      swiperInstance.destroy(true, true);
    }
    swiperInstance = null;
  }

  return {
    element: containerEl,
    paginationElement: paginationEl,
    mount,
    destroy,
    getInstance: () => swiperInstance
  };
}

/**
 * Especialización para galería de fotos dentro de una carta de detalle.
 * Activa nested: true por defecto para convivir dentro del carrusel del overlay.
 *
 * @param {Array<{ src: string, alt?: string }>} [images=[]]
 * @param {object} [options={}]
 * @param {string} [options.imageClass="product-photo"]
 * @param {boolean} [options.eagerFirst=false]
 * @param {object} [options.swiperOptions={}]
 * @returns {{ element: HTMLDivElement, mount: () => object | null, destroy: () => void }}
 */
export function createCarousel(images = [], options = {}) {
  const {
    imageClass = "product-photo",
    eagerFirst = false,
    swiperOptions = {}
  } = options;

  const normalizedImages = normalizeImages(images);

  const imgElements = normalizedImages.map((image, index) => {
    const imgEl = document.createElement("img");
    imgEl.className = imageClass;
    imgEl.src = image.src;
    imgEl.alt = image.alt;
    imgEl.loading = eagerFirst && index === 0 ? "eager" : "lazy";
    imgEl.decoding = "async";
    return imgEl;
  });

  const { element, mount, destroy } = createSlideCarousel(imgElements, {
    containerClass: "media-carousel",
    swiperOptions: {
      nested: true,
      ...swiperOptions
    }
  });

  return { element, mount, destroy };
}