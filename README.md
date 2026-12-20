# The First Flame Codex

Explore the Dark Souls trilogy and its six expansions. The Chronicle connects Lordran, Drangleic and Lothric. Each source card opens the matching item or highlights a passage in the speaker’s transcript. The essays give a reading of the evidence and discuss other possible explanations.

## Open the archive

Open [index.html](index.html) in a modern browser. Search, reading, comparisons, gallery images and the underlying text work locally. External videos and source pages need an internet connection. To serve a single codex over HTTP on Windows, use `.\start-server.ps1 -OpenBrowser` or `start-server.bat`. For a shared reading library, use the portal’s preview server with all four repositories side by side.

On a small screen, open **Menu** for the game and expansion filters. **Contents** opens the chapter list. **Tools** gives access to reading mode, spoiler settings, comparisons and the timeline. Bookmarks, notes and reading history are stored in the browser. Export a copy from **My library** before clearing browser storage.

Use **Ctrl+K** or **/** to search, including Japanese text such as ソウルの奔流. When you follow a source, press **Back** to return to the passage. **Escape** closes the current inspector or reader dialog. Addresses include the selected entry, query, filter and page extent.

## Contents

| Section | Scope |
| --- | --- |
| Chronicle | 47 chapters in 9 eras |
| Mysteries | 12 essays with evidence assessments and alternative readings |
| Characters | 325 dossiers, including 29 cross-game figures |
| Items and related texts | 3,115 item and spell records plus 88 origins, gifts and loading texts |
| Dialogue | 8,982 lines from 153 speakers and text collections, including notes and unused material |
| Endings and epilogues | 8 ending paths and variants plus 3 expansion conclusions |
| Lineage | 56 figures and 104 relationships. Dashed lines indicate interpretations. |
| World | 16 cosmic principles, 37 groups and 40 regions |

Compare the [Moonlight Greatsword](index.html#items?item=ds1_weapon_309000&compare=1) across all three games or follow the [Yhorm chapter](index.html#story?chapter=era6_ch02_yhorm_the_giant_and_the_profaned_flame) to its [Cinders of a Lord](index.html#items?item=ds3_goods_2125). The item and dialogue filters can isolate records marked as cut, unused or test content. Those labels reflect this archive’s classification.

## Edit and verify

Edit the JSON under `data/`. Use the exact `record_id` from the item or speaker record for every quotation. Match its source name and game, and choose a continuous passage from that record. For a mystery essay, also provide `evidence`, `answer_short`, `counterpoint` and the one-based `lead_source` card number. Mark uncertain lineage edges with `"disputed": true`.

Run both checks from the repository root with Python 3.10 or later.

```powershell
python scripts/build_site.py --strict
python scripts/check_sources.py
```

The compiler writes seven local JavaScript bundles under `assets/data/`. It verifies record IDs, labels, games and quotations, and locates dialogue by transcript order even when game text IDs are nonconsecutive. The second check reads the compiled bundles and verifies the passage in each card’s actual destination. It covers 1,322 cards across chapters, mysteries, biographies and the World section. The checks compare against the included archive and allow variations in spacing, punctuation and case. They do not independently verify game files, translations or interpretations.

To publish with GitHub Pages, keep `.nojekyll`, `index.html` and `assets/` together at the site root. Keep the shared reader files synchronized with the other editions.
