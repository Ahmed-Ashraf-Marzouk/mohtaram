/**
 * Service Worker: manages settings and wordlist delivery
 */

class ServiceWorker {
  constructor() {
    this.wordlists = {};
    this.settings = {
      enabled: true,
      country: 'EG',
      severity: 'strong',
      partialMatches: false,
      blockedSites: [],
      customWords: { mild: [], strong: [], severe: [] },
    };

    this.init();
  }

  init() {
    this.loadSettings();
    this.loadWordlists();
    this.setupListeners();
  }

  /**
   * Load settings from chrome.storage.sync
   */
  async loadSettings() {
    const result = await chrome.storage.sync.get([
      'enabled',
      'country',
      'severity',
      'partialMatches',
      'blockedSites',
      'customWords',
    ]);

    this.settings = {
      enabled: result.enabled ?? true,
      country: result.country ?? 'EG',
      severity: result.severity ?? 'strong',
      partialMatches: result.partialMatches ?? false,
      blockedSites: result.blockedSites ?? [],
      customWords: result.customWords ?? { mild: [], strong: [], severe: [] },
    };
  }

  /**
   * Load wordlists from the wordlists/ directory
   */
  async loadWordlists() {
    const countries = ['EG', 'SA', 'SY', 'MA'];

    for (const country of countries) {
      try {
        const response = await fetch(`/wordlists/${country}.json`);
        const data = await response.json();

        this.wordlists[country] = {
          mild: [...(data.levels.mild || []), ...this.settings.customWords.mild],
          strong: [...(data.levels.strong || []), ...this.settings.customWords.strong],
          severe: [...(data.levels.severe || []), ...this.settings.customWords.severe],
        };
      } catch (error) {
        console.error(`[ServiceWorker] Failed to load wordlist for ${country}:`, error);
        this.wordlists[country] = { mild: [], strong: [], severe: [] };
      }
    }
  }

  /**
   * Setup message listeners
   */
  setupListeners() {
    chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
      if (message.action === 'getWordlists') {
        const country = message.country || this.settings.country;
        sendResponse({ wordlists: this.wordlists[country] || {} });
      } else if (message.action === 'getSettings') {
        sendResponse({ settings: this.settings });
      } else if (message.action === 'updateSettings') {
        this.updateSettings(message.settings);
        sendResponse({ success: true });
      } else if (message.action === 'addCustomWord') {
        this.addCustomWord(message.word, message.level);
        sendResponse({ success: true });
      } else if (message.action === 'removeCustomWord') {
        this.removeCustomWord(message.word);
        sendResponse({ success: true });
      } else if (message.action === 'toggleSite') {
        this.toggleSite(message.site);
        sendResponse({ success: true });
      }
    });

    // Listen for storage changes
    chrome.storage.onChanged.addListener((changes, areaName) => {
      if (areaName === 'sync') {
        this.loadSettings();
        this.loadWordlists();
      }
    });
  }

  /**
   * Update settings and notify content scripts
   */
  async updateSettings(newSettings) {
    this.settings = { ...this.settings, ...newSettings };
    await chrome.storage.sync.set(this.settings);
    this.loadWordlists();

    // Notify all tabs
    const tabs = await chrome.tabs.query({});
    tabs.forEach(tab => {
      chrome.tabs.sendMessage(tab.id, {
        action: 'settingsChanged',
        settings: this.settings,
      }).catch(() => {
        // Tab might not have content script
      });
    });
  }

  /**
   * Add custom word
   */
  async addCustomWord(word, level = 'strong') {
    if (!this.settings.customWords[level]) {
      this.settings.customWords[level] = [];
    }
    if (!this.settings.customWords[level].includes(word)) {
      this.settings.customWords[level].push(word);
      await chrome.storage.sync.set({ customWords: this.settings.customWords });
      this.loadWordlists();
    }
  }

  /**
   * Remove custom word
   */
  async removeCustomWord(word) {
    for (const level of Object.keys(this.settings.customWords)) {
      const index = this.settings.customWords[level].indexOf(word);
      if (index > -1) {
        this.settings.customWords[level].splice(index, 1);
      }
    }
    await chrome.storage.sync.set({ customWords: this.settings.customWords });
    this.loadWordlists();
  }

  /**
   * Toggle site enabled/disabled
   */
  async toggleSite(site) {
    const index = this.settings.enabledSites.indexOf(site);
    if (index > -1) {
      this.settings.enabledSites.splice(index, 1);
    } else {
      this.settings.enabledSites.push(site);
    }
    await chrome.storage.sync.set({ enabledSites: this.settings.enabledSites });
  }
}

// Initialize service worker
new ServiceWorker();