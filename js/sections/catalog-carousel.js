import { createSlideCarousel } from "../carousel.js";
import {
  createMiniProductCard,
  productMatchesTag
} from "../components/product-card.js";

/**
 * ============================================================================
 * CATALOG CAROUSEL SECTION (Carrusel 2) — White-Label Template (Fizweb)
 * ============================================================================
 * Combina filtros por categoría + filtros por etiqueta de estado (AND)
 * y renderiza las mini cartas en Swiper con slidesPerView: "auto".
 * El ancho se define en un solo lugar (css/styles.css), así las cartas miden
 * lo mismo con 1 o con 20 resultados y se mantienen los puntitos inferiores.
 */

export function createCatalogCarouselSection(section = {}, config = {}, context = {}) {
  const { id, data = {} } = section;
  const {
    eyebrow,
    title,
    productIds,
    allCategoryLabel = "Todas",
    emptyMessage = "No hay productos que coincidan con este filtro.",
    resetLabel = "Limpiar filtros"
  } = data;

  const {
    products = [],
    productsMap = new Map(),
    categories = [],
    badges = []
  } = config;
  const { openProductOverlay } = context;

  // Base de productos de esta sección (todos los habilitados o subconjunto por ID)
  const baseProducts = Array.isArray(productIds)
    ? productIds
        .map((pid) => productsMap.get(pid))
        .filter((item) => item && item.enabled !== false)
    : products.filter((item) => item && item.enabled !== false);

  if (baseProducts.length === 0) {
    return null;
  }

  // Mostramos solo categorías que realmente tienen al menos 1 producto en esta sección
  const presentCategoryIds = new Set(baseProducts.map((p) => p.categoryId).filter(Boolean));
  const availableCategories = categories.filter((cat) => presentCategoryIds.has(cat.id));

  let activeCategory = "all";
  let activeTag = null;
  let isMounted = false;
  let currentCarousel = null;

  const sectionEl = document.createElement("section");
  sectionEl.className = "screen screen--flush";

  // 1. Cabecera: solo eyebrow y título (ancho completo sin recorte)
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

  // 2. Filtros combinables + fila inferior (contador a la izquierda de "Limpiar filtros")
  const filtersEl = document.createElement("div");
  filtersEl.className = "catalog-filters";

  const categoryButtons = new Map();
  if (availableCategories.length > 0) {
    const catRowEl = document.createElement("div");
    catRowEl.className = "filter-row";
    catRowEl.setAttribute("role", "group");
    catRowEl.setAttribute("aria-label", "Filtrar por categoría");

    const allBtn = createFilterChip(allCategoryLabel, "all", false);
    allBtn.addEventListener("click", () => {
      if (activeCategory !== "all") {
        activeCategory = "all";
        updateUI();
      }
    });
    categoryButtons.set("all", allBtn);
    catRowEl.appendChild(allBtn);

    for (const cat of availableCategories) {
      const btn = createFilterChip(cat.label, cat.id, false);
      btn.addEventListener("click", () => {
        activeCategory = activeCategory === cat.id ? "all" : cat.id;
        updateUI();
      });
      categoryButtons.set(cat.id, btn);
      catRowEl.appendChild(btn);
    }

    filtersEl.appendChild(catRowEl);
  }

  const tagButtons = new Map();
  if (badges.length > 0) {
    const tagRowEl = document.createElement("div");
    tagRowEl.className = "filter-row";
    tagRowEl.setAttribute("role", "group");
    tagRowEl.setAttribute("aria-label", "Filtrar por estado o promoción");

    for (const badge of badges) {
      const btn = createFilterChip(badge.label, badge.key, true);
      btn.dataset.tag = badge.key;
      btn.addEventListener("click", () => {
        activeTag = activeTag === badge.key ? null : badge.key;
        updateUI();
      });
      tagButtons.set(badge.key, btn);
      tagRowEl.appendChild(btn);
    }

    filtersEl.appendChild(tagRowEl);
  }

  const filterMetaEl = document.createElement("div");
  filterMetaEl.className = "filter-meta";

  const countEl = document.createElement("span");
  countEl.className = "section-count";
  countEl.setAttribute("aria-live", "polite");
  filterMetaEl.appendChild(countEl);

  const resetBtn = document.createElement("button");
  resetBtn.type = "button";
  resetBtn.className = "filter-reset";
  resetBtn.textContent = resetLabel;
  resetBtn.hidden = true;
  resetBtn.addEventListener("click", resetFilters);
  filterMetaEl.appendChild(resetBtn);

  filtersEl.appendChild(filterMetaEl);
  sectionEl.appendChild(filtersEl);

  // 3. Contenedor dinámico del carrusel de mini cartas
  const shellEl = document.createElement("div");
  shellEl.className = "carousel-shell";
  sectionEl.appendChild(shellEl);

  function createFilterChip(label, value, isTag) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = isTag ? "filter-chip filter-chip--tag" : "filter-chip";
    btn.textContent = label;
    btn.dataset.filterValue = value;
    btn.setAttribute("aria-pressed", "false");
    return btn;
  }

  function getFilteredProducts() {
    return baseProducts.filter((product) => {
      const matchesCat = activeCategory === "all" || product.categoryId === activeCategory;
      const matchesTag = !activeTag || productMatchesTag(product, activeTag, config);
      return matchesCat && matchesTag;
    });
  }

  function resetFilters() {
    activeCategory = "all";
    activeTag = null;
    updateUI();
  }

  function destroyCarousel() {
    if (currentCarousel) {
      currentCarousel.destroy();
      currentCarousel = null;
    }
  }

  function renderEmptyState() {
    const emptyEl = document.createElement("div");
    emptyEl.className = "catalog-empty";

    const msgEl = document.createElement("p");
    msgEl.className = "catalog-empty__text";
    msgEl.textContent = emptyMessage;
    emptyEl.appendChild(msgEl);

    const btnEl = document.createElement("button");
    btnEl.type = "button";
    btnEl.className = "btn catalog-empty__btn";
    btnEl.textContent = resetLabel;
    btnEl.addEventListener("click", resetFilters);
    emptyEl.appendChild(btnEl);

    shellEl.replaceChildren(emptyEl);
  }

  function updateUI() {
    // Sincronizar estado visual + accesible de todos los chips
    for (const [catId, btn] of categoryButtons) {
      const active = catId === activeCategory;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", String(active));
    }
    for (const [tagKey, btn] of tagButtons) {
      const active = tagKey === activeTag;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", String(active));
    }

    const filtered = getFilteredProducts();
    const hasActiveFilter = activeCategory !== "all" || activeTag !== null;

    countEl.textContent =
      filtered.length === 1 ? "1 producto" : `${filtered.length} productos`;
    resetBtn.hidden = !hasActiveFilter;

    destroyCarousel();

    if (filtered.length === 0) {
      renderEmptyState();
      return;
    }

    const snapshot = [...filtered];
    const miniCardElements = snapshot.map((product, index) =>
      createMiniProductCard(product, config, {
        eager: index < 3,
        onOpen(triggerEl) {
          if (typeof openProductOverlay === "function") {
            openProductOverlay({
              items: snapshot,
              startIndex: index,
              triggerEl
            });
          }
        }
      })
    );

    currentCarousel = createSlideCarousel(miniCardElements, {
      containerClass: "mini-carousel",
      paginationClass: "external-pagination",
      externalPagination: true,
      swiperOptions: {
        slidesPerView: "auto",
        spaceBetween: 12,
        slidesOffsetBefore: 16,
        slidesOffsetAfter: 16,
        pagination: {
          dynamicBullets: true,
          dynamicMainBullets: 2
        }
      }
    });

    const nodes = [currentCarousel.element];
    if (currentCarousel.paginationElement) {
      nodes.push(currentCarousel.paginationElement);
    }
    shellEl.replaceChildren(...nodes);

    if (isMounted) {
      currentCarousel.mount();
    }
  }

  // Pintado inicial de chips y mini cartas (Swiper se monta recién en onMount)
  updateUI();

  return {
    element: sectionEl,
    onMount() {
      isMounted = true;
      currentCarousel?.mount();
    },
    destroy() {
      isMounted = false;
      destroyCarousel();
    }
  };
}