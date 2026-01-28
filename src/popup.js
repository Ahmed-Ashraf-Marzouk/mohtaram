/**
 * Popup script: handles UI interactions
 */

class PopupUI {
  constructor() {
    this.currentTab = null;
    this.settings = {};

    this.init();
  }

  async init() {
    // Get current tab info
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    this.currentTab = tab;

    // Load settings
    const result = await chrome.runtime.sendMessage({ action: 'getSettings' });
    this.settings = result.settings;

    // Setup UI
    this.setupEventListeners();
    this.updateUI();
  }

  setupEventListeners() {
    document.getElementById('enableToggle').addEventListener('change', (e) => {
      this.toggleSite(e.target.checked);
    });

    document.getElementById('countrySelect').addEventListener('change', (e) => {
      this.updateSettings({ country: e.target.value });
    });

    document.querySelectorAll('.severity-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const severity = e.target.dataset.severity;
        document.querySelectorAll('.severity-btn').forEach(b => b.classList.remove('active'));
        e.target.classList.add('active');
        this.updateSettings({ severity });
      });
    });

    document.getElementById('partialMatchesToggle').addEventListener('change', (e) => {
      this.updateSettings({ partialMatches: e.target.checked });
    });

    document.getElementById('reportWordBtn').addEventListener('click', () => {
      alert('📝 সাজেশন ফিচার শীঘ্রই আসছে! (Coming in v1.1)');
    });

    document.getElementById('optionsBtn').addEventListener('click', () => {
      chrome.runtime.openOptionsPage();
      window.close();
    });

    document.getElementById('privacyLink').addEventListener('click', (e) => {
      e.preventDefault();
      alert('🔒 এই এক্সটেনশন সম্পূর্ণভাবে স্থানীয়ভাবে কাজ করে। কোন ডেটা সংগ্রহ করা হয় না।\n\nThis extension runs entirely locally. No data is collected.');
    });
  }

  updateUI() {
    // Update toggle
    const siteDomain = new URL(this.currentTab.url).hostname;
    const isBlocked = this.settings.blockedSites?.includes(siteDomain);
    const isEnabled = !isBlocked; // inverted logic

    document.getElementById('enableToggle').checked = isEnabled;
    document.getElementById('siteStatus').textContent = isEnabled
      ? `✅ الفلتر مفعل على: ${siteDomain}`
      : `❌ الفلتر معطل على: ${siteDomain}`;

    // Update country
    document.getElementById('countrySelect').value = this.settings.country || 'EG';

    // Update severity
    document.querySelectorAll('.severity-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.severity === this.settings.severity);
    });

    // Update partial matches
    document.getElementById('partialMatchesToggle').checked = this.settings.partialMatches || false;
  }

  async toggleSite(enable) {
    const siteDomain = new URL(this.currentTab.url).hostname;

    if (enable) {
      // enable = remove from blocked list
      this.settings.blockedSites = this.settings.blockedSites.filter(s => s !== siteDomain);
    } else {
      // disable = add to blocked list
      if (!this.settings.blockedSites.includes(siteDomain)) {
        this.settings.blockedSites.push(siteDomain);
      }
    }

    await this.updateSettings({ blockedSites: this.settings.blockedSites });
    this.updateUI();
  }

  async updateSettings(newSettings) {
    this.settings = { ...this.settings, ...newSettings };
    await chrome.runtime.sendMessage({
      action: 'updateSettings',
      settings: newSettings,
    });
  }
}

// Initialize popup
new PopupUI();