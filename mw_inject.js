/**
 * MakerWorld Tags Utils - Content Script (Isolated World)
 * 
 * Bridges the Chrome Extension sandbox and the main page DOM:
 * 1. Injects scripts (chart.js, swal.js, mw_injected.js) into the main execution context.
 * 2. Injects UI buttons (Retrieve tags, Insert tags) into model creation/edit pages.
 * 3. Observes DOM mutations to handle Single Page Application (SPA) re-renders.
 */
(function () {
    'use strict';

    let cachedHtml = null;
    let isFetchingHtml = false;

    /**
     * Injects <script> tags into the page's MAIN context so they have access
     * to `window.__NEXT_DATA__` and can interact with the page's React runtime.
     */
    function injectScriptsIntoPage() {
        const alreadyInjected = Array.from(document.scripts).some(s => s.src && s.src.includes('mw_injected.js'));
        if (alreadyInjected) return;

        const target = document.head || document.documentElement || document.body;
        if (!target) return;

        const scriptFiles = ['chart.js', 'swal.js', 'mw_injected.js'];
        scriptFiles.forEach(file => {
            const script = document.createElement('script');
            script.type = 'text/javascript';
            script.src = chrome.runtime.getURL(file);
            script.async = false; // Preserve execution order: chart -> swal -> mw_injected
            target.appendChild(script);
        });
    }

    /**
     * Finds the tags field container in MakerWorld's new upload/edit layout.
     */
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

    /**
     * Creates the Retrieve and Insert tag action buttons.
     */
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

    /**
     * Mounts the buttons parsed from index.html into the legacy MakerWorld DOM.
     */
    function mountButtonsFromHtml(html) {
        const tempDiv = document.createElement('div');
        tempDiv.innerHTML = html;

        const btnRetrieve = tempDiv.querySelector('#recuperaTags');
        const btnInsert = tempDiv.querySelector('#inserisciTags');

        const anchorRetrieve = document.querySelector('[class*="tab-anchor"]');
        if (anchorRetrieve && btnRetrieve && !anchorRetrieve.querySelector('#recuperaTags')) {
            anchorRetrieve.appendChild(btnRetrieve);
        }

        const anchorInsert = document.querySelector('[class*="modelTags"][class*="js-scroll-tags"]');
        if (anchorInsert && btnInsert && !anchorInsert.querySelector('#inserisciTags')) {
            anchorInsert.appendChild(btnInsert);
        }
    }

    /**
     * Checks if buttons or scripts need to be injected into the DOM.
     */
    async function checkAndInject() {
        if (!chrome?.runtime?.id) return;

        // 1. Ensure scripts are injected in the main world as early as possible
        injectScriptsIntoPage();

        // 2. New MakerWorld upload/edit layout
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

        // 3. Legacy layout fallback
        const anchorRetrieve = document.querySelector('[class*="tab-anchor"]');
        const anchorInsert = document.querySelector('[class*="modelTags"][class*="js-scroll-tags"]');

        const needRetrieve = anchorRetrieve && !anchorRetrieve.querySelector('#recuperaTags');
        const needInsert = anchorInsert && !anchorInsert.querySelector('#inserisciTags');

        if (!needRetrieve && !needInsert) return;

        if (cachedHtml) {
            mountButtonsFromHtml(cachedHtml);
            return;
        }

        if (isFetchingHtml) return;
        isFetchingHtml = true;

        try {
            const url = chrome.runtime.getURL('index.html');
            const resp = await fetch(url);
            if (resp.ok) {
                cachedHtml = await resp.text();
                mountButtonsFromHtml(cachedHtml);
            }
        } catch (err) {
            console.warn('[MakerWorld Tags Utils] Failed loading index.html:', err);
        } finally {
            isFetchingHtml = false;
        }
    }

    // Initial injection check
    checkAndInject();

    // Re-check whenever the DOM mutates (SPA route changes, dynamic modals, tabs)
    if (window.__mw_inject_observer) {
        try { window.__mw_inject_observer.disconnect(); } catch (e) {}
    }

    window.__mw_inject_observer = new MutationObserver(() => {
        checkAndInject();
    });

    const observerTarget = document.documentElement || document.body;
    if (observerTarget) {
        window.__mw_inject_observer.observe(observerTarget, { childList: true, subtree: true });
    }
})();
