/**
 * Arabic text normalization pipeline
 * Handles diacritics, character variants, and elongation
 */

const ArabicNormalizer = {
  // Diacritical marks (tashkeel)
  DIACRITICS: /[\u064B-\u0652]/g,

  // Character normalization map
  CHAR_MAP: {
    '\u0623': '\u0627', // أ → ا
    '\u0625': '\u0627', // إ → ا
    '\u0622': '\u0627', // آ → ا
    '\u0649': '\u064A', // ى → ي
    '\u0629': '\u0647', // ة → ه (optional; can be toggled)
    '\u0624': '\u0648', // ؤ → و
    '\u0626': '\u064A', // ئ → ي
  },

  /**
   * Remove diacritical marks from text
   */
  removeDiacritics(text) {
    return text.replace(this.DIACRITICS, '');
  },

  /**
   * Normalize character variants
   */
  normalizeCharacters(text, includeTeaMarbuta = false) {
    let normalized = text;
    Object.entries(this.CHAR_MAP).forEach(([from, to]) => {
      // Skip ة → ه if not enabled
      if (from === '\u0629' && !includeTeaMarbuta) return;
      normalized = normalized.split(from).join(to);
    });
    return normalized;
  },

  /**
   * Collapse repeated characters (e.g., "كبيييير" → "كبير")
   */
  collapseElongation(text) {
    // Match any Arabic character repeated 3+ times, replace with 2
    return text.replace(/(\u0600-\u06FF)\1{2,}/g, '$1$1');
  },

  /**
   * Full normalization pipeline
   */
  normalize(text, options = {}) {
    const defaults = {
      removeDiacritics: true,
      normalizeChars: true,
      includeTeaMarbuta: false,
      collapseRepeats: true,
    };
    const config = { ...defaults, ...options };

    let normalized = text;

    if (config.removeDiacritics) {
      normalized = this.removeDiacritics(normalized);
    }

    if (config.normalizeChars) {
      normalized = this.normalizeCharacters(normalized, config.includeTeaMarbuta);
    }

    if (config.collapseRepeats) {
      normalized = this.collapseElongation(normalized);
    }

    return normalized;
  },
};

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
  module.exports = ArabicNormalizer;
}