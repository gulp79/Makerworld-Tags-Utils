# Makerworld Tags Utils

[![Manifest V3](https://img.shields.io/badge/Manifest-V3-blue.svg)](https://developer.chrome.com/docs/extensions/mv3/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

**Makerworld Tags Utils** is a lightweight, open-source browser extension designed to enhance the creator workflow on [MakerWorld](https://makerworld.com). It streamlines tag management when publishing or editing 3D models, and provides creators with integrated points visualization and performance metrics.

---

## ✨ Features

### 🏷️ Tag Management

- **Retrieve Tags**: Copy existing model tags to your clipboard in a single click (as a clean, comma-separated list).
- **Batch Tag Insertion**: Rapidly insert tags into model upload or edit forms.
- **Top Tags Suggestions**: Fetch and suggest top trending tags directly from the MakerWorld Creator Center.
- **Occurrence Threshold Filtering**: Filter trending search suggestions by setting a minimum occurrence count.
- **One-Click Tag Clear**: Easily remove all existing tags with a single button click when restructuring model metadata.

### 📊 Creator Analytics & Points Dashboard

- **Points History Chart**: Interactive visual breakdown of points accrued over time using Chart.js.
- **Recent Activity Tracking**: Prominent display of recent points transactions and activity details.
- **Performance Overview**: Per-model metrics breakdown including downloads, prints, and points earned.
- **Monthly Summary & Estimates**: Monthly point totals with estimated value calculations in USD.
- **Market Detection**: Region detection and gift card status visibility.

### 🌓 Seamless Theming

- Automatically syncs with MakerWorld's native theme (Light Mode and Dark Mode).

---

## 🚀 Installation Guide

You can use **MakerWorld Tags Utils** either as a **Tampermonkey Userscript** (recommended for quick one-click installation and automatic updates across Chrome, Firefox, Edge, Safari, and Mobile) or as a **Standalone Chrome Extension**.

### Option A: Tampermonkey / Violentmonkey Userscript (Easiest)

1. Install a userscript manager extension if you haven't already:
   - [Tampermonkey](https://www.tampermonkey.net/) (Chrome, Edge, Firefox, Safari, Opera)
   - Or [Violentmonkey](https://violentmonkey.github.io/)
2. Click here to install directly: **[TamperMonkeyScript/makerworld-tags-utils.user.js](TamperMonkeyScript/makerworld-tags-utils.user.js?raw=1)** (or copy-paste its content into a new userscript).
3. Tampermonkey will prompt you to install. Click **Install**.
4. Open [MakerWorld](https://makerworld.com) — the utilities are active!

---

### Option B: Standalone Chrome Extension (Developer Mode)

Since this is an open-source extension, you can install it directly in developer mode on any Chromium-based browser (Google Chrome, Microsoft Edge, Brave, Opera, Vivaldi, etc.):

1. **Clone or Download the Repository**:

   ```bash
   git clone https://github.com/<your-username>/MakerworldTagsUtils.git
   ```

   *(Or download and extract the ZIP file to a folder on your computer)*

2. **Open Extensions Management**:

   - In Chrome / Brave: navigate to `chrome://extensions/`
   - In Edge: navigate to `edge://extensions/`

3. **Enable Developer Mode**:

   - Toggle the **Developer mode** switch (usually found in the top-right corner).

4. **Load Unpacked Extension**:

   - Click the **Load unpacked** button.
   - Select the directory containing `manifest.json`.

5. **Start Using**:

   - Navigate to [MakerWorld](https://makerworld.com) and explore the tag utilities on model pages and the creator analytics on your points dashboard.

---

## 📁 Project Structure

```text
├── manifest.json                # Extension configuration (Manifest V3)
├── background.js                # Background service worker
├── index.html                   # Template for injected UI action buttons
├── mw_inject.js                 # Content script handling DOM injection & observer
├── mw_injected.js               # Main logic: tags, charts, modals, and data processing
├── mw_injected.css              # Styling for injected components (Light & Dark themes)
├── swal.js                      # SweetAlert dialog library
├── chart.js                     # Chart.js library (bundled locally, no CDN dependency)
├── logo.png                     # Extension icon (256x256)
├── TamperMonkeyScript/          # Dedicated directory for Tampermonkey distribution
│   ├── makerworld-tags-utils.user.js # Standalone Tampermonkey / Violentmonkey Userscript
│   └── build_userscript.py      # Build tool to synchronize Userscript with core code
├── .gitignore                   # Git ignore rules
├── LICENSE                      # MIT License
└── README.md                    # Project documentation
```

---

## 🔨 Development & Building the Userscript

All core logic lives in `mw_injected.js` and styling in `mw_injected.css`.

Whenever you update the extension code or bump the version in `manifest.json`, synchronize the Tampermonkey Userscript by running:

```bash
python TamperMonkeyScript/build_userscript.py
```

This automatically inlines the styles, wraps the button injection routines, updates the metadata header, and generates `TamperMonkeyScript/makerworld-tags-utils.user.js`.

---

## 🔒 Privacy & Permissions

- **Scoped Permissions**: The extension only activates on `https://makerworld.com/*`.
- **Zero Telemetry**: No personal data, tracking cookies, or usage statistics are gathered or sent to third-party servers.
- **Direct Communication**: All network requests occur strictly between your browser session and MakerWorld APIs.

---

## 🤝 Contributing

Contributions, feature suggestions, and bug reports are welcome!
Feel free to open an issue or submit a pull request.

---

## 📄 License

This project is licensed under the [MIT License](LICENSE).
