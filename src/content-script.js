/**
 * Content script: runs on every page and hides offensive words
 */

class WordFilterContentScript {
  constructor() {
    this.wordlists = {};
    this.settings = {
      enabled: false,
      country: 'EG',
      severity: 'strong',
      partialMatches: false,
      enabledSites: [],
    };
    this.isInitialized = false;
    this.scanQueue = [];
    this.mutationObserver = null;

    this.init();
  }

  /**
   * Initialize: load settings and wordlists
   */
  async init() {
    try {
      // Load settings from storage
      const result = await chrome.storage.sync.get([
        'enabled',
        'country',
        'severity',
        'partialMatches',
        'enabledSites',
      ]);

      this.settings = {
        enabled: result.enabled ?? false,
        country: result.country ?? 'EG',
        severity: result.severity ?? 'strong',
        partialMatches: result.partialMatches ?? false,
        blockedSites: result.blockedSites ?? [],
      };

      // Check if this site is enabled
      if (!this.isSiteEnabled()) {
        return;
      }

      // Load wordlists from background
      chrome.runtime.sendMessage({ action: 'getWordlists', country: this.settings.country }, (response) => {
        if (response && response.wordlists) {
          this.wordlists = response.wordlists;
          this.isInitialized = true;
          this.startScanning();
        }
      });
    } catch (error) {
      console.error('[WordFilter] Init error:', error);
    }
  }

  /**
   * Check if current site is enabled for filtering
   */
  isSiteEnabled() {
    const currentUrl = window.location.hostname;
    // Block all sites by default, unless they're in the blockedSites list
    return !this.settings.blockedSites.some(site => currentUrl.includes(site));
  }

  /**
   * Start scanning and watching for changes
   */
  startScanning() {
    // Initial scan
    this.scanPage();

    // Watch for dynamic content (Twitter, YouTube, etc.)
    this.setupMutationObserver();

    // Listen for settings changes from popup
    chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
      if (message.action === 'settingsChanged') {
        this.settings = { ...this.settings, ...message.settings };
        this.scanPage();
        sendResponse({ success: true });
      } else if (message.action === 'wordlistsUpdated') {
        this.wordlists = message.wordlists;
        this.scanPage();
        sendResponse({ success: true });
      }
    });
  }

  /**
   * Setup MutationObserver to catch dynamically loaded content
   */
  setupMutationObserver() {
    this.mutationObserver = new MutationObserver((mutations) => {
      let shouldRescan = false;

      for (const mutation of mutations) {
        if (mutation.type === 'childList') {
          shouldRescan = true;
          break;
        }
      }

      if (shouldRescan) {
        this.scanPage();
      }
    });

    this.mutationObserver.observe(document.body, {
      childList: true,
      subtree: true,
    });
  }

  /**
   * Scan entire page for offensive words
   */
  scanPage() {
    if (!this.isInitialized) return;

    const walker = document.createTreeWalker(
      document.body,
      NodeFilter.SHOW_TEXT,
      null,
      false
    );

    const nodesToProcess = [];
    let node;

    while ((node = walker.nextNode())) {
      if (TextUtils.shouldScanNode(node) && node.textContent.trim()) {
        nodesToProcess.push(node);
      }
    }

    nodesToProcess.forEach(node => this.processTextNode(node));
  }

  /**
   * Process a single text node and replace offensive words
   */
  processTextNode(node) {
    const originalText = node.textContent;
    const words = TextUtils.findWords(originalText);

    if (words.length === 0) return;

    const fragment = document.createDocumentFragment();
    let lastIndex = 0;
    let hasMatches = false;

    for (const { word, start, end } of words) {
      const normalizedWord = ArabicNormalizer.normalize(word);
      const isOffensive = this.isOffensiveWord(normalizedWord);

      if (isOffensive && TextUtils.isWholeWordMatch(originalText, start, end)) {
        // Add text before match
        if (start > lastIndex) {
          fragment.appendChild(
            document.createTextNode(originalText.substring(lastIndex, start))
          );
        }

        // Create censor span
        const censorSpan = document.createElement('span');
        censorSpan.className = 'word-filter-censor';
        censorSpan.setAttribute('data-original', word);
        censorSpan.setAttribute('data-normalized', normalizedWord);
        censorSpan.textContent = '';
        fragment.appendChild(censorSpan);

        lastIndex = end;
        hasMatches = true;
      }
    }

    // Add remaining text
    if (lastIndex < originalText.length) {
      fragment.appendChild(document.createTextNode(originalText.substring(lastIndex)));
    }

    // Replace node if there were matches
    if (hasMatches) {
      node.parentNode.replaceChild(fragment, node);
    }
  }

  /**
   * Check if a word is offensive based on current settings
   */
  isOffensiveWord(normalizedWord) {
    const severityLevels = ['mild', 'strong', 'severe'];
    const maxSeverityIndex = severityLevels.indexOf(this.settings.severity);

    for (let i = 0; i <= maxSeverityIndex; i++) {
      const level = severityLevels[i];
      const list = this.wordlists[level] || [];

      if (this.settings.partialMatches) {
        if (list.some(word => normalizedWord.includes(ArabicNormalizer.normalize(word)))) {
          return true;
        }
      } else {
        if (list.includes(normalizedWord)) {
          return true;
        }
      }
    }

    return false;
  }
}

// Start the content script
let contentScript;

// Check if page is ready before initializing
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    contentScript = new WordFilterContentScript();
  });
} else {
  contentScript = new WordFilterContentScript();
}

// Handle hover reveal behavior via event delegation
document.addEventListener('mouseenter', (e) => {
  if (e.target.classList?.contains('word-filter-censor')) {
    e.target.classList.add('revealed');
  }
}, true);

document.addEventListener('mouseleave', (e) => {
  if (e.target.classList?.contains('word-filter-censor')) {
    e.target.classList.remove('revealed');
  }
}, true);

// Handle click to reveal for 3 seconds on mobile
document.addEventListener('click', (e) => {
  if (e.target.classList?.contains('word-filter-censor')) {
    e.target.classList.add('revealed');
    setTimeout(() => {
      e.target.classList.remove('revealed');
    }, 3000);
  }
}, true);