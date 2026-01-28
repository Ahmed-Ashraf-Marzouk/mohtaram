/**
 * Utility functions for tokenization and text analysis
 */

const TextUtils = {
  /**
   * Check if character is Arabic
   */
  isArabic(char) {
    return /[\u0600-\u06FF]/.test(char);
  },

  /**
   * Tokenize text into words (respects Arabic word boundaries)
   */
  tokenize(text) {
    // Match sequences of Arabic/Latin letters, numbers
    return text.match(/[\u0600-\u06FFa-zA-Z0-9]+/g) || [];
  },

  /**
   * Find all word boundaries in text with their positions
   * Returns: [{ word, start, end, before, after }, ...]
   */
  findWords(text) {
    const words = [];
    const regex = /[\u0600-\u06FFa-zA-Z0-9]+/g;
    let match;

    while ((match = regex.exec(text)) !== null) {
      words.push({
        word: match[0],
        start: match.index,
        end: match.index + match[0].length,
        before: text[match.index - 1] || '',
        after: text[match.index + match[0].length] || '',
      });
    }

    return words;
  },

  /**
   * Check if a word is a "whole word" match
   * (not part of a larger word like a suffix)
   */
  isWholeWordMatch(text, start, end) {
    const beforeChar = text[start - 1];
    const afterChar = text[end];

    const isBeforeBoundary = !beforeChar || !/[\u0600-\u06FFa-zA-Z0-9]/.test(beforeChar);
    const isAfterBoundary = !afterChar || !/[\u0600-\u06FFa-zA-Z0-9]/.test(afterChar);

    return isBeforeBoundary && isAfterBoundary;
  },

  /**
   * Extract text from a DOM node safely
   */
  getNodeText(node) {
    if (node.nodeType === Node.TEXT_NODE) {
      return node.textContent;
    }
    return null;
  },

  /**
   * Check if a node should be scanned
   */
  shouldScanNode(node) {
    // Skip certain tags
    const skipTags = ['SCRIPT', 'STYLE', 'CODE', 'PRE', 'INPUT', 'TEXTAREA'];
    if (skipTags.includes(node.parentElement?.tagName)) {
      return false;
    }

    // Skip contenteditable
    if (node.parentElement?.contentEditable === 'true') {
      return false;
    }

    return true;
  },
};

// Export for use
if (typeof module !== 'undefined' && module.exports) {
  module.exports = TextUtils;
}