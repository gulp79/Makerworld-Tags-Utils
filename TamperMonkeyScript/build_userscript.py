#!/usr/bin/env python3
"""
Build script to generate the Tampermonkey Userscript (makerworld-tags-utils.user.js)
from the existing Chrome extension source files.

Maintains a single source of truth:
- Manifest version & description from manifest.json (root)
- CSS styles from mw_injected.css (root)
- Button mounting from index.html & mw_inject.js (root)
- Core business logic from mw_injected.js (root)
"""

import json
from pathlib import Path

SCRIPT_DIR = Path(__file__).parent.resolve()
ROOT = SCRIPT_DIR.parent

def build():
    # 1. Read manifest.json for version and metadata
    manifest_path = ROOT / "manifest.json"
    with open(manifest_path, "r", encoding="utf-8") as f:
        manifest = json.load(f)

    version = manifest.get("version", "1.0.0")
    name = manifest.get("name", "Makerworld Tags Utils")
    description = manifest.get("description", "Tag helper, points projections, and exact profile statistics for MakerWorld")

    # 2. Read CSS
    css_path = ROOT / "mw_injected.css"
    with open(css_path, "r", encoding="utf-8") as f:
        css_content = f.read()

    # 3. Read mw_injected.js (core application logic)
    injected_js_path = ROOT / "mw_injected.js"
    with open(injected_js_path, "r", encoding="utf-8") as f:
        injected_js_content = f.read()

    # Escape backticks and template expressions in CSS for insertion
    escaped_css = css_content.replace("\\", "\\\\").replace("`", "\\`").replace("${", "\\${")

    # 4. Construct Userscript Header
    header = f"""// ==UserScript==
// @name         {name}
// @namespace    https://github.com/gulp79/Makerworld-Tags-Utils
// @version      {version}
// @description  {description}
// @author       gulp79
// @match        https://makerworld.com/*
// @icon         https://makerworld.com/favicon.ico
// @homepageURL  https://github.com/gulp79/Makerworld-Tags-Utils
// @supportURL   https://github.com/gulp79/Makerworld-Tags-Utils/issues
// @updateURL    https://raw.githubusercontent.com/gulp79/Makerworld-Tags-Utils/main/TamperMonkeyScript/makerworld-tags-utils.user.js
// @downloadURL  https://raw.githubusercontent.com/gulp79/Makerworld-Tags-Utils/main/TamperMonkeyScript/makerworld-tags-utils.user.js
// @require      https://cdn.jsdelivr.net/npm/chart.js@4.4.0/dist/chart.umd.min.js
// @require      https://cdn.jsdelivr.net/npm/sweetalert@2.1.2/dist/sweetalert.min.js
// @grant        none
// @run-at       document-end
// ==/UserScript==
"""

    # 5. Injected UI styles and Button injector
    button_injector = """
/* === INJECTED UI STYLES === */
(function() {
    if (!document.getElementById('mw-injected-styles')) {
        const styleEl = document.createElement('style');
        styleEl.id = 'mw-injected-styles';
        styleEl.textContent = `__CSS_PLACEHOLDER__`;
        (document.head || document.documentElement).appendChild(styleEl);
    }
})();

/* === TAG ACTION BUTTONS INJECTION (from mw_inject.js & index.html) === */
(function() {
    'use strict';

    function createButtons(isNewLayout) {
        const btnRetrieve = document.createElement('button');
        btnRetrieve.type = 'button';
        btnRetrieve.id = 'recuperaTags';
        if (isNewLayout) {
            btnRetrieve.className = 'mw-tag-action-btn';
        } else {
            btnRetrieve.style.marginLeft = '10px';
            btnRetrieve.style.marginTop = '50px';
            btnRetrieve.className = 'MuiButtonBase-root MuiButton-root MuiButton-contained MuiButton-containedPrimary MuiButton-sizeMedium MuiButton-containedSizeMedium MuiButton-colorPrimary mw-css-xqcik0';
        }
        btnRetrieve.textContent = 'Retrieve tags';

        const btnInsert = document.createElement('button');
        btnInsert.type = 'button';
        btnInsert.id = 'inserisciTags';
        if (isNewLayout) {
            btnInsert.className = 'mw-tag-action-btn';
        } else {
            btnInsert.style.marginTop = '50px';
            btnInsert.style.marginBottom = '20px';
            btnInsert.className = 'MuiButtonBase-root MuiButton-root MuiButton-contained MuiButton-containedPrimary MuiButton-sizeMedium MuiButton-containedSizeMedium MuiButton-colorPrimary mw-css-1aawt91';
        }
        btnInsert.textContent = 'Insert tags';

        return { btnRetrieve, btnInsert };
    }

    function findNewLayoutTagField() {
        const byAttr = document.querySelector('[data-upload-field="modelBaseInfo.tags"]');
        if (byAttr) return byAttr;

        const tagInput = Array.from(document.querySelectorAll('input.MuiAutocomplete-input, input[role="combobox"]'))
            .find(el => /separate tags|\btags?\b|etichett/i.test(el.placeholder || ''));
        if (tagInput) {
            return tagInput.closest('[data-upload-field]') ||
                   tagInput.closest('.MuiAutocomplete-root')?.parentElement?.parentElement ||
                   null;
        }
        return null;
    }

    function checkAndMountButtons() {
        // 1. New MakerWorld upload/edit layout
        const newTagField = findNewLayoutTagField();
        if (newTagField) {
            let actionsBar = newTagField.querySelector('#mw-tags-actions');
            if (!actionsBar) {
                actionsBar = document.createElement('div');
                actionsBar.id = 'mw-tags-actions';
                newTagField.appendChild(actionsBar);
            }

            const needRetrieve = !actionsBar.querySelector('#recuperaTags');
            const needInsert = !actionsBar.querySelector('#inserisciTags');
            if (!needRetrieve && !needInsert) return;

            const { btnRetrieve, btnInsert } = createButtons(true);
            if (needInsert) actionsBar.appendChild(btnInsert);
            if (needRetrieve) actionsBar.appendChild(btnRetrieve);
            return;
        }

        // 2. Legacy layout fallback
        const anchorRetrieve = document.querySelector('[class*="tab-anchor"]');
        const anchorInsert = document.querySelector('[class*="modelTags"][class*="js-scroll-tags"]');

        const needRetrieve = anchorRetrieve && !anchorRetrieve.querySelector('#recuperaTags');
        const needInsert = anchorInsert && !anchorInsert.querySelector('#inserisciTags');

        if (!needRetrieve && !needInsert) return;

        const { btnRetrieve, btnInsert } = createButtons(false);

        if (needRetrieve) {
            anchorRetrieve.appendChild(btnRetrieve);
        }
        if (needInsert) {
            anchorInsert.appendChild(btnInsert);
        }
    }

    // Initial check
    checkAndMountButtons();

    // Observe DOM mutations for SPA route changes
    const observer = new MutationObserver(() => {
        checkAndMountButtons();
    });

    const target = document.documentElement || document.body;
    if (target) {
        observer.observe(target, { childList: true, subtree: true });
    }
})();

/* === CORE ENGINE (mw_injected.js) === */
"""

    button_injector = button_injector.replace("__CSS_PLACEHOLDER__", escaped_css)

    # 6. Assemble complete file
    full_userscript = header + button_injector + injected_js_content + "\n"

    output_path = SCRIPT_DIR / "makerworld-tags-utils.user.js"
    with open(output_path, "w", encoding="utf-8") as f:
        f.write(full_userscript)

    print(f"[OK] Generated {output_path.name} (v{version}) inside {SCRIPT_DIR.name}/ successfully.")

if __name__ == "__main__":
    build()
