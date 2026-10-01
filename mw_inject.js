(function () {
    let cachedHtml = null;

    function InjectSource(sources) {
        var injected = Array.from(window.document.scripts).find(function (elem) { 
            return elem.src && elem.src.indexOf("mw_injected.js") > -1;
        });
        
        if (injected !== undefined) {
            return;
        }
        
        var body = window.top.document.querySelector('body[scroll=no]') || window.top.document.querySelector('body');
        
        if (body) {
            sources.forEach(function (s) {
                body.insertAdjacentElement("afterend", s);
            });
        }
    }
    
    function BuildScriptTag(source) {
        var script = document.createElement("script");
        script.setAttribute('type', 'text/javascript');
        script.setAttribute('src', source);
        return script;
    }
    
    function applyHtml(html) {
        var tempDiv = document.createElement("div");
        tempDiv.innerHTML = html;
        
        var buttonRecuperaTags = tempDiv.querySelector("#recuperaTags");
        var buttonInserisciTags = tempDiv.querySelector("#inserisciTags");

        var anchor1 = document.querySelector('[class ^= "tab-anchor"]');
        if (anchor1 && buttonRecuperaTags && !anchor1.querySelector("#recuperaTags")) {
            anchor1.insertAdjacentElement("beforeend", buttonRecuperaTags);
        }

        var anchor2 = document.querySelector('[class ^= "modelTags js-scroll-tags"]');
        if (anchor2 && buttonInserisciTags && !anchor2.querySelector("#inserisciTags")) {
            anchor2.insertAdjacentElement("beforeend", buttonInserisciTags);
        }
        
        var chart = BuildScriptTag(chrome.runtime.getURL("chart.js"));
        var script = BuildScriptTag(chrome.runtime.getURL("mw_injected.js"));
        var swal = BuildScriptTag(chrome.runtime.getURL("swal.js"));
        
        InjectSource([chart, swal, script]);
    }

    function injectButtons() {
        if (!chrome.runtime || !chrome.runtime.id) {
            return;
        }

        var anchor1 = document.querySelector('[class ^= "tab-anchor"]');
        var anchor2 = document.querySelector('[class ^= "modelTags js-scroll-tags"]');
        
        var needRecupera = anchor1 && !anchor1.querySelector("#recuperaTags");
        var needInserisci = anchor2 && !anchor2.querySelector("#inserisciTags");
        var needScripts = !Array.from(window.document.scripts).some(function (elem) {
            return elem.src && elem.src.indexOf("mw_injected.js") > -1;
        });

        if (!needRecupera && !needInserisci && !needScripts) {
            return;
        }

        if (cachedHtml) {
            applyHtml(cachedHtml);
            return;
        }

        var form = chrome.runtime.getURL("index.html");
        var xmlHttp = new XMLHttpRequest();
        xmlHttp.open("GET", form, true);
        xmlHttp.onreadystatechange = function () {
            if (xmlHttp.readyState === XMLHttpRequest.DONE && xmlHttp.status === 200) {
                cachedHtml = xmlHttp.responseText;
                applyHtml(cachedHtml);
            }
        };
        xmlHttp.send();
    }
    
    // Esegui subito l'inject
    injectButtons();    
    
    // Osserva i cambiamenti nel DOM per reiniettare i bottoni se necessario
    if (window.__mw_inject_observer) {
        try { window.__mw_inject_observer.disconnect(); } catch (e) {}
    }
    window.__mw_inject_observer = new MutationObserver(() => {
        injectButtons();
    });
    
    const injectTarget = document.body || document.documentElement;
    if (injectTarget) {
        window.__mw_inject_observer.observe(injectTarget, { childList: true, subtree: true });
    }
})();
