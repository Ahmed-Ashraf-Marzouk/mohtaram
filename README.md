# Arabic Word Filter Chrome Extension

A lightweight, privacy-first Chrome extension that hides offensive Arabic terms with customizable country/dialect profiles and severity levels.

## Features

✅ **Instant Hiding**: Replace offensive words with ▇▇▇ blocks
✅ **Hover/Click Reveal**: Temporarily show original text on hover or click
✅ **Country Profiles**: Egypt, Saudi Arabia, Levantine, Morocco (v1)
✅ **Severity Levels**: Mild, Strong, Severe
✅ **Per-Site Control**: Enable/disable on specific websites
✅ **Custom Words**: Add your own offensive terms
✅ **Import/Export**: Backup and share your settings
✅ **Privacy First**: Runs entirely locally, zero data collection
✅ **Dynamic Content**: Automatically scans Twitter, YouTube, Reddit, etc.

## Installation

### From GitHub (Development)

1. Clone this repository:
   ```bash
   git clone https://github.com/yourusername/arabic-word-filter.git
   cd arabic-word-filter
   ```

2. Open Chrome and go to `chrome://extensions/`

3. Enable "Developer mode" (top right)

4. Click "Load unpacked" and select this folder

5. 🎉 Done! The extension is now active.

### From Chrome Web Store (Coming Soon)

- [Install from Chrome Web Store](#)

## Usage

### Popup (Click extension icon)

- **Toggle**: Enable/disable filter on current site
- **Country**: Choose your Arabic dialect
- **Severity**: Set sensitivity level (mild/strong/severe)
- **Advanced**: Enable partial matches (e.g., "كس" → "كسر")

### Options Page

- **Custom Words**: Add/remove custom offensive terms
- **Enabled Sites**: Manage where the filter runs
- **Import/Export**: Backup or share your wordlists

## Architecture

```
content-script.js      → Scans pages, replaces words, handles reveals
service-worker.js      → Manages settings, wordlist delivery
normalize.js           → Arabic text normalization (diacritics, variants)
utils.js               → Tokenization, word boundary detection
popup.html/js/css      → User-friendly popup UI
options.html/js/css    → Settings management page
wordlists/*.json       → Country-specific offensive word lists
censor.css             → Styling for hidden words
```

## Technical Details

### Arabic Normalization

Before matching, the extension normalizes text:

1. **Remove diacriticals** (tashkeel): ِ ُ َ etc.
2. **Normalize character variants**:
   - أ إ آ → ا
   - ى → ي
   - ؤ → و, ئ → ي
3. **Collapse elongation**: "كبيييير" → "كبير"

### Permissions (Minimal)

- `storage`: Save settings locally
- `activeTab`: Detect current website
- `<all_urls>`: Scan content (only on enabled sites)

### Performance

- MutationObserver for dynamic content
- TreeWalker for efficient DOM traversal
- Regex-based normalization (fast)
- Optional on-device ML model (v2)

## Roadmap

### v1.0 (Current)
- ✅ Dictionary-based filtering
- ✅ Country profiles (4 regions)
- ✅ Custom word management
- ✅ Per-site enable/disable

### v1.1 (Next)
- 📝 Suggest word feature
- 🌐 More dialects (Yemen, Oman, etc.)
- 🔧 Advanced regex rules

### v2.0 (Future)
- 🤖 Optional TensorFlow.js on-device model
- 🎯 Context-aware detection
- ⚡ Performance optimizations

### v3.0 (Long-term)
- 🧠 LLM integration (opt-in)
- 🌍 Community wordlist sync
- 📊 Analytics dashboard (privacy-preserving)

## Privacy

🔒 **Your data is yours. Always.**

- **No tracking**: We never collect IP, location, or browsing history
- **No cloud**: Everything runs locally in your browser
- **No sharing**: Settings are stored only in Chrome sync (encrypted)
- **No ads**: This extension is completely ad-free
- **Open source**: Audit the code anytime

See [PRIVACY.md](PRIVACY.md) for details.

## Contributing

We welcome community contributions!

### Add a New Dialect

Edit `wordlists/[CODE].json`:

```json
{
  "country": "YE",
  "dialect": "Yemeni Arabic",
  "version": 1,
  "levels": {
    "mild": [...],
    "strong": [...],
    "severe": [...]
  }
}
```

Then update `manifest.json` and `service-worker.js`.

### Suggest Words

Use the "Report word" button in the popup, or open an issue on GitHub.

### Code Improvements

1. Fork the repo
2. Create a branch: `git checkout -b feature/my-feature`
3. Commit: `git commit -am 'Add my feature'`
4. Push: `git push origin feature/my-feature`
5. Open a pull request

## Code Quality

```bash
npm run lint        # Check code style
npm run test        # Run tests (coming soon)
```

## FAQ

**Q: Does this work offline?**
A: Yes! Everything runs locally. No internet required.

**Q: Can I use multiple country profiles?**
A: Not simultaneously in v1. Switch profiles in the popup. Multi-profile coming in v2.

**Q: Will this slow down my browser?**
A: No. The extension uses efficient DOM traversal and regex matching.

**Q: What about false positives?**
A: Use "partial matches off" for safer filtering. Report false positives on GitHub.

**Q: Can I contribute words?**
A: Absolutely! Use the "Report word" button or open a PR with updated wordlists.

## License

MIT License © 2024. See [LICENSE](LICENSE) for details.

## Support

- 🐛 **Bug reports**: [GitHub Issues](#)
- 💬 **Discussions**: [GitHub Discussions](#)
- 📧 **Email**: support@example.com

---

**Made with ❤️ for a better Arabic web experience.**