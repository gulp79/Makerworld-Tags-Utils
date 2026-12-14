# MakerWorld Tags Utils — AI Agent & Developer Maintenance Guide

This document serves as the architectural reference, engineering guide, and troubleshooting handbook for AI agents and human developers maintaining, extending, or repairing the **MakerWorld Tags Utils** Chrome extension.

> [!IMPORTANT]
> **Language Policy**: All code comments, file names, documentation, commit messages, console logs, and generated texts MUST strictly be written in **English** to maintain codebase consistency and facilitate international collaboration.

---

## 1. Project Overview

**MakerWorld Tags Utils** is a dual-target project designed for the **MakerWorld** 3D printing model repository (a **Next.js** SSR/SPA web platform utilizing React, Material-UI, and Tailwind CSS). It is simultaneously distributed in two formats from a single source of truth:
1. **Manifest V3 Browser Extension** (unpacked Chrome extension).
2. **Tampermonkey / Violentmonkey Userscript** ([`TamperMonkeyScript/makerworld-tags-utils.user.js`](file:///d:/Develop/Makerworld-Tags-Utils/TamperMonkeyScript/makerworld-tags-utils.user.js)).

### Core Features
1. **Model Tag Management** (on model creation and edit pages):
   - **Retrieve Tags** (`#recuperaTags`): Copies all current model tags to clipboard as a clean, comma-separated list (e.g. `tag1, tag2, tag3`) without JSON brackets or quotes.
   - **Insert Tags** (`#inserisciTags`): Ingests tags via text or JSON array with options for raw insertion or search-frequency threshold filtering.
   - **Bulk Cleanup**: Quick "Remove all tags" action to rapidly clear assigned tags.
   - **Top Searches**: Dynamic chips showing trending search terms fetched directly from the Creator Center.
2. **Points History & Financial Projections (`/points`)**:
   - Fetches historical points transactions using the MakerWorld Point Service API.
   - Renders interactive daily earnings charts (Regular vs. Exclusive points) via Chart.js.
   - Computes USD monetary equivalents, monthly breakdowns, run rates, and milestone goals.
   - Interactive gift card redemption estimator with market currency selection (MUI Select integration).
   - Per-model revenue breakdown and performance rankings.
3. **Exact Profile Statistics (`/@username`)**:
   - Extracts and displays precise, unrounded counts for **Followers**, **Downloads**, and **Prints** stacked vertically directly below the creator header and social links.
   - Adds native tooltip hints revealing exact follower counts on native condensed badges (e.g. `3.1 k`).

---

## 2. Architecture & Execution Flow

Chrome Extension Manifest V3 enforces strict content script isolation. To directly access page memory (such as Next.js hydration state), the extension employs a dual-context architecture:

```
manifest.json (MV3)
  │
  ├── Content Script: mw_inject.js (Isolated World)
  │     ├── Listens to DOM changes via MutationObserver
  │     ├── Injects tag action buttons into model pages
  │     └── Injects library and core scripts into the MAIN world:
  │           ├── chart.js
  │           ├── swal.js (SweetAlert)
  │           └── mw_injected.js
  │
  └── Injected Script: mw_injected.js (Main World / Page Context)
        ├── Direct zero-latency access to window.__NEXT_DATA__
        ├── Automatic Dark / Light theme detection and synchronization
        ├── Chart.js rendering and interactive modals
        ├── Single Page Application (SPA) navigation tracking (history wrappers)
        └── Real-time transaction polling and background synchronization
```

### Key Files & Single Source of Truth
- [`manifest.json`](file:///d:/Develop/Makerworld-Tags-Utils/manifest.json): Extension configuration (Manifest V3, permissions, web accessible resources). Also serves as the version source for the Userscript build.
- [`mw_inject.js`](file:///d:/Develop/Makerworld-Tags-Utils/mw_inject.js): Bootstrap script running in the isolated world for Chrome extension mode. Handles DOM button mounting and scripts injection into the main world.
- [`mw_injected.js`](file:///d:/Develop/Makerworld-Tags-Utils/mw_injected.js): **Core application engine (Single Source of Truth)**. Runs directly in the page's execution scope; handles Next.js state extraction, API requests, Chart.js instances, and DOM updates.
- [`mw_injected.css`](file:///d:/Develop/Makerworld-Tags-Utils/mw_injected.css): UI styles for injected elements and modals, including full Dark Mode overrides.
- [`background.js`](file:///d:/Develop/Makerworld-Tags-Utils/background.js): Minimal Manifest V3 service worker.
- [`TamperMonkeyScript/build_userscript.py`](file:///d:/Develop/Makerworld-Tags-Utils/TamperMonkeyScript/build_userscript.py): Build automation tool that extracts version from `manifest.json`, inlines `mw_injected.css`, wraps tag injection logic, and combines it with `mw_injected.js` to produce the standalone Userscript.
- [`TamperMonkeyScript/makerworld-tags-utils.user.js`](file:///d:/Develop/Makerworld-Tags-Utils/TamperMonkeyScript/makerworld-tags-utils.user.js): Generated Userscript compatible with Tampermonkey, Violentmonkey, etc.

> [!WARNING]
> The build script does **not** read `mw_inject.js`: the tag-button mounting logic (selectors, button creation, `MutationObserver`) is duplicated inline in `build_userscript.py`. When `mw_inject.js` mounting logic changes, mirror it manually in the build script — otherwise the extension and the Userscript silently diverge (this already happened during the new upload layout migration).

---

## 3. Testing Environment & Browser Automation

> [!NOTE]
> **Live Chrome Testing via MCP**: The developer's Chrome browser is configured with an **MCP (Model Context Protocol)** server that enables AI agents to automate live browser interactions and perform real-world testing on MakerWorld.
> - **Platform Scope**: This MCP extension is connected and active within **Opencode** (not Antigravity). Agents running inside Opencode can leverage this browser MCP toolset directly to inspect live DOM structures, test button injections, and verify chart rendering in a real logged-in session.

---

## 4. Best Practices & Rules of Thumb for Upgrades

Whenever MakerWorld updates their platform, breaking changes typically fall into four categories: route localization shifts, Next.js `buildId` rotation, data schema modifications, and CSS/DOM restructuring. Always adhere to these principles:

### 4.1. Locale & Internationalization (i18n) Independence
MakerWorld serves localized routes (`/en/`, `/it/`, `/de/`, `/fr/`, `/zh-CN/`, or root without prefix).
- **NEVER** hardcode localized routes like `/en/points` or `/en/@`.
- Use [`isPointsPage()`](file:///d:/Develop/Makerworld-Tags-Utils/mw_injected.js#L70) (`location.pathname.toLowerCase().includes('/points')`) to verify points pages across all locales.
- Use [`getPageLocale()`](file:///d:/Develop/Makerworld-Tags-Utils/mw_injected.js#L60) to detect current URL language codes.
- When querying `_next/data/${buildId}/${locale}/...`, **always provide an `en` fallback** if the localized request returns non-200.

### 4.2. Resilient Next.js `buildId` Resolution
Next.js generates a unique build hash on each deployment.
- **NEVER** rely on naive regexes on `/_next/static/...` without excluding reserved static directories (`chunks`, `css`, `media`, `development`, `webpack`).
- Use [`getBuildId()`](file:///d:/Develop/Makerworld-Tags-Utils/mw_injected.js#L80) which evaluates in strict priority order:
  1. `window.__NEXT_DATA__.buildId` (accessible synchronously in main world).
  2. The `<script id="__NEXT_DATA__">` DOM tag.
  3. Scripts referencing `_buildManifest.js` or `_ssgManifest.js`.
  4. Script `src` matching `/_next/static/<id>/` where `<id>` is not a reserved asset directory.
  5. Validated cache in `localStorage.getItem('mw_build_manifest_id')`.

### 4.3. Two-Phase Profile Data Extraction (Followers, Downloads, Prints)
In [`attachProfileCounts()`](file:///d:/Develop/Makerworld-Tags-Utils/mw_injected.js#L2232):
1. **Phase 1 (Zero-Latency In-Memory)**:
   Inspect `window.__NEXT_DATA__` first. If the user loaded the profile directly or via SSR, all counts are immediately available without any network latency.
2. **Phase 2 (Ordered Endpoint Fetch)**:
   If `__NEXT_DATA__` is stale or missing after an SPA transition, fetch:
   - `/_next/data/${id}/${locale}/@${handle}.json`
   - Fallback `/_next/data/${id}/en/@${handle}.json`
   - Fallback `/_next/data/${id}/${locale}.json` (logged-in user session data)
3. **Resilient Field Schema Extraction**:
   MakerWorld's user objects have distinct keys for creator performance vs. consumer activity:
   - **Downloads (CRITICAL)**: MUST strictly use `myDesignDownloadCount` (or `MWCount.myDesignDownloadCount`). **NEVER** use `downloadCount` because `downloadCount` is the consumer history (total models downloaded by this user from the site, e.g. 50,000+), while `myDesignDownloadCount` represents downloads of the creator's published designs (e.g. 11.4k).
   - **Prints**: Use `myDesignPrintCount` (or `MWCount.myDesignPrintCount`), falling back to `printCount` if missing.
   - **Followers**: Check `fanCount`, `fansCount`, `followerCount`, `followersCount`, `fans`, `followers`, `MWCount.fanCount`, `MWCount.followerCount`. **NEVER** use `followCount` or `followingCount` because those represent "Following" (the number of accounts this user is following, e.g. 63), NOT Followers. If no exact count is found, omit Followers gracefully.
   - Always parse strings containing digits using `parseInt(val, 10)` in addition to raw numbers.

### 4.4. Resilient DOM Selectors
MakerWorld uses React with dynamic Emotion/MUI hashed classes (e.g., `.mw-css-s01idy`).
- **NEVER** bind to ephemeral hash classes like `.mw-css-XXXXX`.
- Use cascading structural queries:
  - Data attributes first: `[data-upload-field="modelBaseInfo.tags"]` identifies the tags field of the new upload/edit layout.
  - Partial class matching: `[class*="userInfo"]`, `[class*="modelTags"]`.
  - Semantic elements: `main`, `[class*="tab-anchor"]`.
  - Text-based sentinels: Buttons matching `"Get"`, `"Ottieni"`, `"Redeem"`.
- Tag button mounting has two code paths and both must keep working:
  - **New upload/edit layout**: buttons are appended to a `#mw-tags-actions` bar created inside the `[data-upload-field="modelBaseInfo.tags"]` container and use the `mw-tag-action-btn` class.
  - **Legacy layout**: buttons are appended to the `[class*="tab-anchor"]` (retrieve) and `[class*="modelTags"][class*="js-scroll-tags"]` (insert) anchors and clone MUI classes.
  - If neither container is found on a page that should expose tags, inspect the live DOM instead of guessing; the fields are renamed by MakerWorld without notice.

### 4.5. Single Page Application (SPA) Lifecycle Handling
MakerWorld routes internally using `history.pushState` and `history.replaceState`.
- `mw_injected.js` hooks these methods and dispatches a synthetic `locationchange` event.
- When navigating away from `/points`:
  - Terminate Chart.js instances (`chart.destroy()`).
  - Clear polling intervals (`stopRealtime()`).
  - Detach container nodes.
- When switching between creator profiles (`/@user1` -> `/@user2`):
  - Clear `wrap.dataset.mwProfileInserted` and `wrap.dataset.mwProfileLoading`.
  - Remove stale `#mw-profile-counts` nodes before re-fetching.

---

## 5. Known MakerWorld Endpoints

| Endpoint | Method | Purpose | Notes |
|---|---|---|---|
| `https://makerworld.com/api/v1/point-service/point-bill/my?filter=all&limit=10000` | `GET` | Historical points transactions | Cookie `same-origin`. Returns `hits[]`. |
| `https://makerworld.com/api/v1/point-service/product/products?shop=${market}` | `GET` | Market store gift cards | e.g. `shop=EU`, `shop=USA`. |
| `https://makerworld.com/api/v1/search-service/suggest?keyword=${kw}&type=design_tag` | `GET` | Search tag suggestion & frequency count | Used for tag threshold filtering. |
| `https://makerworld.com/_next/data/${buildId}/${locale}/points.json` | `GET` | Current point balance | `pageProps.pointInfo`. |
| `https://makerworld.com/_next/data/${buildId}/${locale}/@${handle}.json` | `GET` | Creator profile hydration data | `pageProps.initialState.user.profile`. |
| `https://makerworld.com/_next/data/${buildId}/${locale}/my/data-overview/model.json` | `GET` | Model analytics overview | Supports date range filters. |
| `https://makerworld.com/${locale}/my/creator-center/popular-searches` | `GET` | Popular creator search keywords | HTML page parsed for `inspirationalWordsList`. |

---

## 6. Troubleshooting & Maintenance Checklist

If any feature stops working following a MakerWorld website update:

1. **Points Chart Does Not Appear**:
   - [ ] Is `isPointsPage()` matching the current URL? Check if the route format changed.
   - [ ] Does `attachPointsChart()` find a valid `targetParent` node in the DOM?
   - [ ] Does the `/point-bill/my` fetch return HTTP 200 or is cookie re-authentication required?
   - [ ] Is `Chart` accessible on `window.Chart`?

2. **Followers, Downloads, or Prints Missing on Profile**:
   - [ ] Does the URL contain `/@`? Verify regex extraction of `handleFromUrl`.
   - [ ] Does `#userInfo_wrap` or its fallback selectors locate the profile header container?
   - [ ] In browser DevTools Console, inspect: `console.log(window.__NEXT_DATA__.props.pageProps)` to confirm property names for follower, download, and print statistics.

3. **Tag Insertion or Retrieval Fails**:
   - [ ] Does `document.querySelector('[class*="modelTags"]')` still locate the tags wrapper?
   - [ ] In `insertTags()`, check if the tag input field can still be focused via `input.MuiAutocomplete-input`.
   - [ ] Verify that `swal.js` and `mw_injected.css` are loaded without CSP or style conflicts.

4. **Release & Userscript Synchronization Validation**:
   - Check JavaScript syntax across all files using a headless browser or node/linter.
   - If developing under Opencode, use the available Chrome browser MCP server to execute live validation on MakerWorld pages.
   - Increment the extension version in [`manifest.json`](file:///d:/Develop/Makerworld-Tags-Utils/manifest.json).
   - Run `python TamperMonkeyScript/build_userscript.py` to regenerate `TamperMonkeyScript/makerworld-tags-utils.user.js` and keep the Userscript distribution 100% in sync with the extension.
   - In Chrome, navigate to `chrome://extensions`, click **Reload** under MakerWorld Tags Utils, and verify on live pages (or reinstall/update the userscript in Tampermonkey).
