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
     * Mounts the buttons parsed from index.html into the MakerWorld DOM.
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

        // 2. Check if tag action buttons are needed on the current view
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
