/**
 * Options page script
 */

class OptionsPage {
  constructor() {
    this.settings = {};
    this.init();
  }

  async init() {
    const result = await chrome.runtime.sendMessage({ action: 'getSettings' });
    this.settings = result.settings;

    this.setupEventListeners();
    this.renderCustomWords();
    this.renderBlockedSites();
  }

  setupEventListeners() {
    document.getElementById('addCustomWordBtn').addEventListener('click', () => {
      this.addCustomWord();
    });

    document.getElementById('customWordInput').addEventListener('keypress', (e) => {
      if (e.key === 'Enter') {
        this.addCustomWord();
      }
    });

    document.getElementById('exportBtn').addEventListener('click', () => {
      this.exportSettings();
    });

    document.getElementById('importBtn').addEventListener('click', () => {
      document.getElementById('importFileInput').click();
    });

    document.getElementById('importFileInput').addEventListener('change', (e) => {
      this.importSettings(e.target.files[0]);
    });

    document.getElementById('resetBtn').addEventListener('click', () => {
      if (confirm('هل أنت متأكد؟ سيتم حذف جميع الإعدادات المخصصة.')) {
        this.resetSettings();
      }
    });
  }

  async addCustomWord() {
    const input = document.getElementById('customWordInput');
    const word = input.value.trim();
    const level = document.getElementById('customWordLevel').value;

    if (!word) {
      alert('يرجى إدخال كلمة');
      return;
    }

    await chrome.runtime.sendMessage({
      action: 'addCustomWord',
      word: word,
      level: level,
    });

    input.value = '';
    this.renderCustomWords();
  }

  async removeCustomWord(word) {
    await chrome.runtime.sendMessage({
      action: 'removeCustomWord',
      word: word,
    });

    this.renderCustomWords();
  }

  async renderCustomWords() {
    const result = await chrome.runtime.sendMessage({ action: 'getSettings' });
    this.settings = result.settings;

    const container = document.getElementById('customWordsList');
    const customWords = this.settings.customWords || { mild: [], strong: [], severe: [] };
    const allWords = [
      ...customWords.mild.map(w => ({ word: w, level: 'mild' })),
      ...customWords.strong.map(w => ({ word: w, level: 'strong' })),
      ...customWords.severe.map(w => ({ word: w, level: 'severe' })),
    ];

    if (allWords.length === 0) {
      container.innerHTML = '<p class="empty-state">لا توجد كلمات مخصصة</p>';
      return;
    }

    container.innerHTML = allWords
      .map(
        ({ word, level }) => `
      <div class="word-tag level-${level}">
        <span>${word}</span>
        <button class="remove-btn" data-word="${word}">✕</button>
      </div>
    `
      )
      .join('');

    // Add event listeners to remove buttons
    container.querySelectorAll('.remove-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        this.removeCustomWord(btn.dataset.word);
      });
    });
  }

  async renderBlockedSites() {
    const container = document.getElementById('blockedSitesList');
    const sites = this.settings.blockedSites || [];

    if (sites.length === 0) {
      container.innerHTML = '<p class="empty-state">لا توجد مواقع محظورة - الفلتر مفعل على جميع المواقع</p>';
      return;
    }

    container.innerHTML = sites
      .map(
        site => `
      <div class="site-item">
        <span>${site}</span>
        <button class="remove-btn" data-site="${site}">✕</button>
      </div>
    `
      )
      .join('');

    // Add event listeners
    container.querySelectorAll('.remove-btn').forEach(btn => {
      btn.addEventListener('click', async () => {
        await chrome.runtime.sendMessage({
          action: 'toggleSite',
          site: btn.dataset.site,
        });
        this.renderBlockedSites();
      });
    });
  }

  exportSettings() {
    const dataStr = JSON.stringify(this.settings, null, 2);
    const dataUri = 'data:application/json;charset=utf-8,' + encodeURIComponent(dataStr);

    const exportFileDefaultName = `word-filter-settings-${new Date().toISOString().split('T')[0]}.json`;

    const linkElement = document.createElement('a');
    linkElement.setAttribute('href', dataUri);
    linkElement.setAttribute('download', exportFileDefaultName);
    linkElement.click();
  }

  async importSettings(file) {
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (e) => {
      try {
        const imported = JSON.parse(e.target.result);

        // Merge with existing settings
        const newSettings = {
          ...this.settings,
          ...imported,
          customWords: {
            ...this.settings.customWords,
            ...(imported.customWords || {}),
          },
        };

        await chrome.runtime.sendMessage({
          action: 'updateSettings',
          settings: newSettings,
        });

        alert('تم استيراد الإعدادات بنجاح!');
        this.init();
      } catch (error) {
        alert('خطأ في استيراد الملف: ' + error.message);
      }
    };

    reader.readAsText(file);
  }

  async resetSettings() {
    const defaultSettings = {
      enabled: true,
      country: 'EG',
      severity: 'strong',
      partialMatches: false,
      blockedSites: [],
      customWords: { mild: [], strong: [], severe: [] },
    };

    await chrome.runtime.sendMessage({
      action: 'updateSettings',
      settings: defaultSettings,
    });

    alert('تم إعادة التعيين!');
    this.init();
  }
}

// Initialize options page
new OptionsPage();