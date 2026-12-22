/**
 * ============================================================================
 * HERO SECTION — White-Label Template (Fizweb)
 * ============================================================================
 * Pantalla de portada estándar (<section class="screen hero">).
 * Contrato de salida: { element: HTMLElement } (onMount no requerido).
 */

/**
 * Construye el nodo DOM de la portada.
 *
 * @param {{ id?: string, data?: object }} section
 * @returns {{ element: HTMLElement }}
 */
export function createHeroSection(section = {}) {
  const { id, data = {} } = section;
  const { badge, title, subtitle, scrollIndicator } = data;

  const sectionEl = document.createElement("section");
  sectionEl.className = "screen hero";

  if (badge) {
    const badgeEl = document.createElement("span");
    badgeEl.className = "badge";
    badgeEl.textContent = badge;
    sectionEl.appendChild(badgeEl);
  }

  if (title) {
    const titleEl = document.createElement("h1");
    titleEl.textContent = title;
    if (id) {
      titleEl.id = `${id}-title`;
      sectionEl.setAttribute("aria-labelledby", titleEl.id);
    }
    sectionEl.appendChild(titleEl);
  }

  if (subtitle) {
    const subtitleEl = document.createElement("p");
    subtitleEl.className = "subtitle";
    subtitleEl.textContent = subtitle;
    sectionEl.appendChild(subtitleEl);
  }

  if (scrollIndicator) {
    const indicatorEl = document.createElement("div");
    indicatorEl.className = "scroll-indicator";
    indicatorEl.setAttribute("aria-hidden", "true");
    indicatorEl.textContent = scrollIndicator;
    sectionEl.appendChild(indicatorEl);
  }

  return { element: sectionEl };
}