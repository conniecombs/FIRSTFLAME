# The First Flame Codex — Complete Unified History of the Dark Souls Trilogy

**The First Flame Codex** is a museum-grade, **100% offline-capable** and **GitHub Pages (`github.io`)-ready** static primary-source history, lore encyclopedia, and verbatim FMG archive uniting the entire *Dark Souls* trilogy and all six expansions into one cohesive experience:

- **Dark Souls** (*Prepare to Die* / *Remastered*) + **Artorias of the Abyss**
- **Dark Souls II: Scholar of the First Sin** + **Crown of the Sunken King** + **Crown of the Old Iron King** + **Crown of the Ivory King**
- **Dark Souls III** + **Ashes of Ariandel** + **The Ringed City**

---

## Verified Trilogy Primary-Source Corpus Metrics

| Archive Section | Verified Count & Breakdown |
|---|---|
| **Character & Entity Dossiers** | **325** standalone scholarly dossiers (**29** Cross-Trilogy multi-game + **80** DS1/AotA + **105** DS2 SotFS/Lost Crowns + **111** DS3/AoA/TRC; **100% [`325/325`]** linked with 1-click *Connected Figures & Cross-Trilogy Lineage Bonds*) |
| **Verbatim Item, Spell & Cut/Alpha Compendium** | **3,115** verbatim items & spells (`DS1`: 702 · `DS2`: 1,265 · `DS3`: 1,148, covering 100% of retail items + distinct lore-bearing `[Cut / Unused / Alpha / Network Test]` FMG records) + **88** Character Creation Classes, Burial Gifts & Loading Lore records (**3,203** total primary-source entries) |
| **Cross-Trilogy Continuity & Variant Lineages** | **505** `continuity_group` lineages (**478** multi-game relics across Lordran ↔ Drangleic ↔ Lothric + **59** distinct-caption variant sets) |
| **Verbatim Dialogue, Cutscenes & Monuments** | **8,982** verbatim FMG lines across **153** speakers (`DS1`: 3,333 · `DS2`: 2,732 · `DS3`: 2,917) + **284** `NpcName.fmg`, **114** `PlaceName.fmg`, and **181** Bonfires |
| **Unified Historical Chronicle & Mysteries** | **9 Chronological Eras / 47 Cited Chapters** + **12 Cross-Trilogy Mystery Synthesis Essays** with English vs. Japanese (`jpnJP`) FMG philology (`はじまりの罪`, `火の封`, `淀み/深み/人の澱み/吹き溜まり`, `ソウルの奔流`) |
| **Canonical Endings & World Atlas** | **11 Canonical Endings & DLC Conclusions** (`DS1`: 2 · `DS2`: 3 · `DS3`: 6), **16 Cosmic Principles & Lord Souls**, **37 Covenants & Kingdoms**, **40 Regions (160 Subregions)**, and a **56-Node / 104-Edge** interactive cross-trilogy SVG Lineage Graph |

---

## Key Architectural Features

1. **Zero-Server / 100% Offline & GitHub Pages Compatible**:
   - Uses relative `assets/...` paths, precompiled `window.DS_DATA` JavaScript bundles (`assets/data/ds_*.js`), inline vector SVG iconography (*Darksign Eclipse Ring*, *Coiled Bonfire Sword*, *Lordvessel*), and offline classical/system font stacks.
   - Zero `fetch()` / `XMLHttpRequest` calls (opens directly via `file:///R:/DarkSouls/index.html` with zero CORS errors), zero external CDNs or web fonts, and ships with `.nojekyll` for zero-config deployment to `https://<user>.github.io/<repo>/`.

2. **Persistent Top-Bar Game & Expansion Scope Filtering**:
   - Switch between **`All Trilogy`**, **`Dark Souls I`**, **`Dark Souls II`**, and **`Dark Souls III`** (plus a dynamic **Release / DLC** selector covering `Base Game` and all 6 DLCs) from any view.
   - Every route (`#overview`, `#story`, `#mysteries`, `#characters`, `#lineage`, `#endings`, `#dialogue`, `#items`, `#world`, and `#search`) updates dynamically while surfacing multi-game cross-trilogy figures, mysteries, covenants, and eras across every game they span.

3. **Cross-Trilogy Artifact Continuity Switcher**:
   - Recurring relics across Lordran, Drangleic, and Lothric (such as *Moonlight Greatsword*, *Sunlight Medal*, *Elite Knight Armor*, *Estus Flask*, *Havel's Ring*, *Chaos Blade*, and *Greatsword of Artorias* / *Majestic Greatsword* / *Wolf Knight's Greatsword*) feature dynamic `DS1↔DS2` / `DS1↔DS3` / `DS2↔DS3` / `DS1↔DS2↔DS3 EVO` badges plus an interactive switcher and side-by-side verbatim comparison inside the Primary-Source Item Drawer.

4. **Zero-Bleed Cross-Referencing & `<10 ms` Global Search (`Ctrl+K` / `/`)**:
   - Strict stopword/kingdom moniker guards, 1-to-1 shared-name variant disambiguation (*Cinders of a Lord*, *Lord Soul*, *Bequeathed Lord Soul Shard*, retail vs. cut variants), `100%` O(1) figure-chip & region-first location-chip resolution, formatted `<kbd class="fmg-keycap">` badges for FMG tags, and `<10 ms` primary-title-weighted Global Search across 4,500+ indexed records.

---

## Running Locally or Deploying

### Option 1 — Direct Offline File Access (Zero Server Required)
Open [`index.html`](index.html) directly in any modern browser (`file:///R:/DarkSouls/index.html`).

### Option 2 — Local HTTP Server (`start-server.ps1` / `start-server.bat`)
```powershell
.\start-server.ps1 -OpenBrowser
```
Or double-click `start-server.bat`.

### Option 3 — GitHub Pages (`github.io`)
Push the repository root (including `.nojekyll`, `index.html`, and `assets/`) to a GitHub repository and enable **Settings -> Pages -> Deploy from branch**. Because all paths are strictly relative (`assets/...`), both custom root domains and project subpaths (`https://<user>.github.io/<repo>/`) work out of the box.

---

## Rebuilding Static Data Bundles

Whenever the primary-source JSON files under `data/` are updated, recompile and strictly validate all 7 static JS bundles (`assets/data/ds_*.js`):

```powershell
python scripts\build_site.py --strict
```
