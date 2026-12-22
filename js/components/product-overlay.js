import { createSlideCarousel } from "../carousel.js";
import { createDetailProductCard } from "./product-card.js";

/**
 * ============================================================================
 * PRODUCT DETAIL OVERLAY (Carrusel 3) — White-Label Template (Fizweb)
 * ============================================================================
 * Muestra un carrusel horizontal de cartas grandes sobrepuesto a la landing.
 * No altera el scroll vertical ni la posición horizontal del carrusel origen.
 */

/**
 * Crea el controlador del overlay.
 *
 * @param {HTMLElement | null} mountRoot Nodo contenedor (#overlay-root)
 * @param {HTMLElement | null} backgroundRoot Lienzo que se marca inert al abrir (#app)
 * @param {object} [config={}]
 * @returns {{ open: (payload: object) => void, close: (opts?: object) => void, destroy: () => void }}
 */
export function createProductOverlay(mountRoot, backgroundRoot, config = {}) {
  const hostEl = mountRoot ?? document.body;

  const overlayEl = document.createElement("div");
  overlayEl.className = "product-overlay";
  overlayEl.setAttribute("role", "dialog");
  overlayEl.setAttribute("aria-modal", "true");
  overlayEl.setAttribute("aria-label", "Detalle de productos");
  overlayEl.hidden = true;

  // Cabecera discreta: contador de posición (ej. "2 / 6")
  const headerEl = document.createElement("div");
  headerEl.className = "product-overlay__header";

  const counterEl = document.createElement("span");
  counterEl.className = "product-overlay__counter";
  counterEl.setAttribute("aria-live", "polite");
  headerEl.appendChild(counterEl);
  overlayEl.appendChild(headerEl);

  // Escenario central del carrusel grande
  const stageEl = document.createElement("div");
  stageEl.className = "product-overlay__stage";
  overlayEl.appendChild(stageEl);

  // Pie cómodo para el pulgar con botón de cierre
  const footerEl = document.createElement("div");
  footerEl.className = "product-overlay__footer";

  const closeBtn = document.createElement("button");
  closeBtn.type = "button";
  closeBtn.className = "product-overlay__close";
  closeBtn.setAttribute("aria-label", "Cerrar vista de detalle");
  closeBtn.textContent = "Cerrar  ✕";
  footerEl.appendChild(closeBtn);
  overlayEl.appendChild(footerEl);

  hostEl.appendChild(overlayEl);

  let activeOuterCarousel = null;
  let activeCardHandles = [];
  let lastTriggerEl = null;
  let isOpen = false;
  let closeTimer = null;
  let isDraggingSlide = false;

  function prefersReducedMotion() {
    return window.matchMedia?.("(prefers-reduced-motion: reduce)").matches === true;
  }

  function updateCounter(activeIndex, total) {
    counterEl.textContent = `${activeIndex + 1} / ${total}`;
    counterEl.hidden = total <= 1;
  }

  function teardownInstances() {
    for (const handle of activeCardHandles) {
      handle.destroy();
    }
    activeCardHandles = [];

    if (activeOuterCarousel) {
      activeOuterCarousel.destroy();
      activeOuterCarousel = null;
    }

    stageEl.replaceChildren();
  }

  function handleKeyDown(event) {
    if (!isOpen) {
      return;
    }

    if (event.key === "Escape") {
      event.preventDefault();
      close();
      return;
    }

    const swiper = activeOuterCarousel?.getInstance();
    if (!swiper) {
      return;
    }

    if (event.key === "ArrowRight") {
      swiper.slideNext();
    } else if (event.key === "ArrowLeft") {
      swiper.slidePrev();
    }
  }

  function handleBackdropClick(event) {
    if (!isOpen || isDraggingSlide) {
      return;
    }

    const target = event.target;
    const isEmptyArea =
      target === overlayEl ||
      target === headerEl ||
      target === stageEl ||
      target === footerEl ||
      (target instanceof HTMLElement &&
        target.classList.contains("detail-carousel__slide"));

    if (isEmptyArea) {
      close();
    }
  }

  closeBtn.addEventListener("click", () => close());
  overlayEl.addEventListener("click", handleBackdropClick);

  /**
   * Abre el overlay en el producto seleccionado sin perder la posición detrás.
   *
   * @param {object} payload
   * @param {Array<object>} payload.items Lista de productos que forman el carrusel
   * @param {number} [payload.startIndex=0] Índice inicial a mostrar
   * @param {HTMLElement | null} [payload.triggerEl=null] Elemento al que volver el foco al cerrar
   */
  function open({ items = [], startIndex = 0, triggerEl = null } = {}) {
    const validItems = (Array.isArray(items) ? items : []).filter(Boolean);
    if (validItems.length === 0) {
      return;
    }

    if (closeTimer) {
      window.clearTimeout(closeTimer);
      closeTimer = null;
    }

    teardownInstances();

    const clampedIndex = Math.max(0, Math.min(startIndex, validItems.length - 1));
    lastTriggerEl = triggerEl instanceof HTMLElement ? triggerEl : null;

    activeCardHandles = validItems.map((product, index) =>
      createDetailProductCard(product, config, { eagerFirst: index === clampedIndex })
    );
    const cardElements = activeCardHandles.map((handle) => handle.element);

    activeOuterCarousel = createSlideCarousel(cardElements, {
      containerClass: "detail-carousel",
      slideClass: "detail-carousel__slide",
      usePagination: false,
      swiperOptions: {
        initialSlide: clampedIndex,
        spaceBetween: 16,
        speed: 280,
        on: {
          slideChange(swiper) {
            updateCounter(swiper.activeIndex, validItems.length);
          },
          sliderMove() {
            isDraggingSlide = true;
          },
          touchEnd() {
            // Diferido un tick para no disparar cierre al soltar el arrastre
            window.setTimeout(() => {
              isDraggingSlide = false;
            }, 60);
          }
        }
      }
    });

    stageEl.appendChild(activeOuterCarousel.element);
    updateCounter(clampedIndex, validItems.length);

    // Hacemos visible ANTES de montar Swiper para que clientWidth sea real
    overlayEl.hidden = false;
    isOpen = true;
    isDraggingSlide = false;

    if (backgroundRoot) {
      backgroundRoot.inert = true;
      backgroundRoot.setAttribute("aria-hidden", "true");
    }

    // Orden obligatorio: primero carrusel externo, luego galerías internas
    activeOuterCarousel.mount();
    for (const handle of activeCardHandles) {
      handle.onMount();
    }

    document.addEventListener("keydown", handleKeyDown);
    closeBtn.focus({ preventScroll: true });

    if (prefersReducedMotion()) {
      overlayEl.classList.add("is-open");
    } else {
      window.requestAnimationFrame(() => {
        if (isOpen) {
          overlayEl.classList.add("is-open");
        }
      });
    }
  }

  function close({ restoreFocus = true } = {}) {
    if (!isOpen) {
      return;
    }

    isOpen = false;
    overlayEl.classList.remove("is-open");
    document.removeEventListener("keydown", handleKeyDown);

    if (backgroundRoot) {
      backgroundRoot.inert = false;
      backgroundRoot.removeAttribute("aria-hidden");
    }

    const finalize = () => {
      teardownInstances();
      overlayEl.hidden = true;
      closeTimer = null;

      if (restoreFocus && lastTriggerEl?.isConnected) {
        lastTriggerEl.focus({ preventScroll: true });
      }
      lastTriggerEl = null;
    };

    if (prefersReducedMotion()) {
      finalize();
    } else {
      closeTimer = window.setTimeout(finalize, 190);
    }
  }

  function destroy() {
    if (closeTimer) {
      window.clearTimeout(closeTimer);
      closeTimer = null;
    }
    document.removeEventListener("keydown", handleKeyDown);
    if (backgroundRoot) {
      backgroundRoot.inert = false;
      backgroundRoot.removeAttribute("aria-hidden");
    }
    teardownInstances();
    overlayEl.remove();
  }

  return { open, close, destroy };
}