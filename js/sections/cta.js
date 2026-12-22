import { buildWhatsappUrl, sanitizeUrl } from "../utils.js";

/**
 * ============================================================================
 * CTA SECTION — White-Label Template (Fizweb)
 * ============================================================================
 * Sección de cierre o conversión polimórfica.
 * Contrato de salida: { element: HTMLElement }.
 */

const VARIANT_CLASS_MAP = new Map([
  ["pdf", "btn-pdf"],
  ["wa", "btn-wa"]
]);

function shouldOpenInNewTab(url) {
  return (
    url !== "#" &&
    !url.startsWith("#") &&
    !url.startsWith("mailto:") &&
    !url.startsWith("tel:")
  );
}

export function createCtaSection(section = {}, config = {}) {
  const { id, data = {} } = section;
  const { badge, title, subtitle, actions = [] } = data;
  const { whatsappNumber = "" } = config;

  const sectionEl = document.createElement("section");
  sectionEl.className = "screen hero";

  if (badge) {
    const badgeEl = document.createElement("span");
    badgeEl.className = "badge";
    badgeEl.textContent = badge;
    sectionEl.appendChild(badgeEl);
  }

  if (title) {
    // <h2> con estilo compartido .screen-title para conservar un único <h1> en el Hero
    const titleEl = document.createElement("h2");
    titleEl.className = "screen-title";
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

  const safeActions = Array.isArray(actions) ? actions : [];
  if (safeActions.length > 0) {
    const actionsEl = document.createElement("div");
    actionsEl.className = "cta-actions";

    for (const action of safeActions) {
      if (!action || !action.label) {
        continue;
      }

      const rawUrl =
        action.type === "whatsapp"
          ? buildWhatsappUrl(whatsappNumber, action.message)
          : action.url;

      const safeUrl = sanitizeUrl(rawUrl);

      const linkEl = document.createElement("a");
      const variantClass = VARIANT_CLASS_MAP.get(action.variant) ?? "btn-pdf";
      linkEl.className = `btn ${variantClass} btn-limit`;
      linkEl.href = safeUrl;
      linkEl.textContent = action.label;

      if (shouldOpenInNewTab(safeUrl)) {
        linkEl.target = "_blank";
        linkEl.rel = "noopener noreferrer";
      }

      actionsEl.appendChild(linkEl);
    }

    sectionEl.appendChild(actionsEl);
  }

  return { element: sectionEl };
}