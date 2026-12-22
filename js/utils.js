/**
 * ============================================================================
 * PURE UTILITIES — White-Label Template (Fizweb)
 * ============================================================================
 * Funciones puras, sin acceso al DOM ni efectos secundarios.
 * Reutilizables en cualquier proyecto y listas para unit testing (Node / Vitest).
 */

const ALLOWED_PROTOCOLS = new Set(["https:", "http:", "mailto:", "tel:"]);
const priceFormatterCache = new Map();

/**
 * Formatea un número como moneda según configuración regional (BCP 47 / ISO 4217).
 * Memoiza Intl.NumberFormat para evitar reinstanciar tablas ICU en cada tarjeta.
 *
 * @param {number} amount
 * @param {string} [locale="es-AR"]
 * @param {string} [currency="ARS"]
 * @returns {string}
 */
export function formatPrice(amount, locale = "es-AR", currency = "ARS") {
  if (typeof amount !== "number" || !Number.isFinite(amount)) {
    return "";
  }

  const fractionDigits = Number.isInteger(amount) ? 0 : 2;
  const cacheKey = `${locale}|${currency}|${fractionDigits}`;

  if (!priceFormatterCache.has(cacheKey)) {
    priceFormatterCache.set(
      cacheKey,
      new Intl.NumberFormat(locale, {
        style: "currency",
        currency,
        minimumFractionDigits: fractionDigits,
        maximumFractionDigits: fractionDigits
      })
    );
  }

  return priceFormatterCache.get(cacheKey).format(amount);
}

/**
 * Construye un enlace universal wa.me limpio a partir de teléfono y mensaje opcional.
 * Depura cualquier símbolo no numérico para respetar formato E.164 puro.
 *
 * @param {string|number} phoneNumber
 * @param {string} [message=""]
 * @returns {string} URL lista para href o "" si el número no tiene dígitos válidos.
 */
export function buildWhatsappUrl(phoneNumber, message = "") {
  const cleanPhone = String(phoneNumber ?? "").replace(/\D/g, "");
  if (!cleanPhone) {
    return "";
  }

  const baseUrl = `https://wa.me/${cleanPhone}`;
  const trimmedMessage = typeof message === "string" ? message.trim() : "";

  if (!trimmedMessage) {
    return baseUrl;
  }

  return `${baseUrl}?text=${encodeURIComponent(trimmedMessage)}`;
}

/**
 * Valida el protocolo de una URL antes de asignarla a href o src.
 * Bloquea esquemas ejecutables (javascript:, data:) sin acoplarse a window.
 *
 * @param {string} rawUrl
 * @returns {string} URL original limpia o "#" si no es segura/válida.
 */
export function sanitizeUrl(rawUrl) {
  if (typeof rawUrl !== "string") {
    return "#";
  }

  const trimmed = rawUrl.trim();
  if (!trimmed || trimmed === "#") {
    return "#";
  }

  if (trimmed.startsWith("#")) {
    return trimmed;
  }

  try {
    // Base HTTPS ficticia: permite validar rutas relativas sin depender del DOM/window
    const parsed = new URL(trimmed, "https://placeholder.local");
    return ALLOWED_PROTOCOLS.has(parsed.protocol) ? trimmed : "#";
  } catch {
    return "#";
  }
}