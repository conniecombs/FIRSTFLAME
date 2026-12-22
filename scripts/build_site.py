#!/usr/bin/env python3
"""
The First Flame Codex — Offline & GitHub Pages Static Bundle Compiler
=====================================================================
Compiles all 9 primary-source JSON corpora in `data/` into
7 zero-CORS, 100% offline-capable JavaScript bundles in `assets/data/ds_*.js`:
  1. ds_story.js       (overview, 9 eras, chapters, 12 mysteries_resolved)
  2. ds_characters.js  (merged 325 trilogy + DS1 + DS2 + DS3 character dossiers)
  3. ds_endings.js     (8 ending paths and variants plus 3 expansion conclusions across DS1/DS2/DS3)
  4. ds_world.js       (divine forces, covenants/kingdoms, regions, 56-node lineage_graph, gazetteer)
  5. ds_items.js       (complete 3-game item & spell compendium + loading_screens + continuity index)
  6. ds_dialogue.js    (complete 3-game verbatim dialogue, cutscenes & monuments)
  7. ds_xref.js        (zero-hijack entity chip resolution table, item/dialogue/story cross-links, FMG maps)

Usage:
  python scripts/build_site.py --strict
"""

from __future__ import annotations

import argparse
import datetime
import json
import os
import re
import sys
import unicodedata
from collections import defaultdict
from pathlib import Path
from typing import Any, Dict, List, Optional, Set, Tuple

CANONICAL_GAMES = ["Dark Souls", "Dark Souls II", "Dark Souls III"]
GAME_ORDER = {g: i for i, g in enumerate(CANONICAL_GAMES)}

CANONICAL_DLCS = [
    "Base Game",
    "Scholar of the First Sin",
    "Artorias of the Abyss",
    "Crown of the Sunken King",
    "Crown of the Old Iron King",
    "Crown of the Ivory King",
    "Ashes of Ariandel",
    "The Ringed City",
]

# Extended Dark Souls stopwords (single & multi-word combinations blocked from
# stripped/partial moniker generation and fuzzy item-caption cross-linking).
EXTENDED_DS_STOPWORDS: Set[str] = {
    # Core prompt-mandated Dark Souls stopwords
    "dark", "soul", "souls", "fire", "flame", "flames", "knight", "knights",
    "king", "kings", "queen", "queens", "lord", "lords", "ring", "rings",
    "dragon", "dragons", "great", "old", "black", "silver", "white", "hollow",
    "hollows", "undead", "abyss", "chaos", "sun", "sunlight", "crystal",
    "deep", "cinder", "cinders", "shadow", "shadows", "crown", "crowns",
    # Generic qualifiers, relational nouns & function words (never unique proper monikers)
    "first", "ancient", "lost", "ash", "ashes", "ashen", "blood", "stone",
    "giant", "giants", "witch", "witches", "saint", "saints", "prince",
    "princes", "princess", "father", "mother", "child", "children", "son",
    "sons", "daughter", "daughters", "sister", "sisters", "brother", "brothers",
    "hand", "hands", "eye", "eyes", "order", "church", "legion", "city",
    "tower", "keep", "valley", "wood", "woods", "swamp", "cathedral", "shrine",
    "throne", "keeper", "keepers", "watcher", "watchers", "guardian",
    "guardians", "warrior", "warriors", "master", "masters", "scholar",
    "scholars", "priest", "priestess", "deacon", "deacons", "pilgrim",
    "pilgrims", "chosen", "bearer", "curse", "cursed", "sin", "want", "light",
    "life", "death", "god", "gods", "goddess", "royal", "high", "elder",
    "young", "true", "pale", "red", "blue", "gold", "golden", "gray", "grey",
    "painted", "world", "land", "realm", "realms", "clan", "covenant", "way",
    "blade", "blades", "spear", "spears", "sword", "shield", "armor", "helm",
    "staff", "chime", "talisman", "tome", "scroll", "ember", "embers",
    "humanity", "effigy", "vessel", "man", "men", "woman", "women", "beast",
    "beasts", "wolf", "wolves", "crow", "serpent", "serpents", "demon", "demons",
    "head", "heads", "body", "sorcerer", "sorcerers", "cleric", "clerics",
    "pyromancer", "pyromancers", "merchant", "merchants", "soldier", "soldiers",
    "archer", "archers", "sentinel", "sentinels", "warden", "wardens",
    "swordsman", "swordsmen", "exile", "exiles", "phantom", "phantoms",
    "monastery", "apostle", "apostles", "pioneer", "pioneers", "male", "female",
    "cut", "content", "unused", "ds1", "ds2", "ds3",
    "the", "of", "and", "in", "at", "to", "from", "for", "with", "by", "on",
    "a", "an", "or", "his", "her", "their", "its", "who", "one", "two",
    "three", "four", "five", "all", "other", "new", "last", "lone", "mad",
}

# Kingdom, city & realm nouns blocked from becoming bare derived character monikers
# (preventing e.g. 'lothric' -> prince_lothric or 'ariamis' -> cut_shiva_and_priscilla_arcs item bleeds).
PLACE_AND_REALM_NOUNS: Set[str] = {
    "lothric", "lordran", "drangleic", "izalith", "oolacile", "irithyll",
    "ariandel", "ariamis", "londor", "carim", "astora", "catarina", "vinheim",
    "thorolund", "mirrah", "forossa", "shulva", "farron", "carthus", "courland",
    "melfia", "olaphis", "lindelt", "lindeldt", "zena", "jugo", "lanafir",
    "berenike", "balder", "tseldora", "heide", "eleum", "loyce", "dreg",
    "heap", "archdragon", "peak", "anor", "londo", "firelink", "amana",
    "blighttown", "profaned", "capital", "untended", "graves", "kiln",
    "ringed", "earl", "kingdom", "realms", "sunless",
}

CURATED_CROSS_TRILOGY_BONDS: List[Tuple[str, str, str]] = [
    ("abyss_watchers", "knight_artorias", "Wolf-Blood Covenant Legacy"),
    ("abyss_watchers", "great_grey_wolf_sif", "Guardian of the Wolf's Blood"),
    ("abyss_watchers", "old_wolf_of_farron", "Covenant Patron of Farron"),
    ("abyss_watchers", "hawkwood_the_deserter", "Deserter of the Undead Legion"),
    ("abyss_watchers", "followers_of_farron_in_ariandel", "Abyss-Hunting Vanguard"),
    ("knight_artorias", "great_grey_wolf_sif", "Sworn Wolf Companion"),
    ("knight_artorias", "lords_blade_ciaran", "Fellow Four Knight of Gwyn"),
    ("knight_artorias", "hawkeye_gough", "Fellow Four Knight of Gwyn"),
    ("knight_artorias", "dragon_slayer_ornstein", "Captain of the Four Knights"),
    ("knight_artorias", "slave_knight_gael", "Abyssal Mirror Across the Cycle"),
    ("manus_father_of_the_abyss", "nashandra", "Shard of Want"),
    ("manus_father_of_the_abyss", "elana_squalid_queen", "Shard of Wrath"),
    ("manus_father_of_the_abyss", "nadalia_bride_of_ash", "Shard of Solitude"),
    ("manus_father_of_the_abyss", "alsanna_silent_oracle", "Shard of Fear"),
    ("manus_father_of_the_abyss", "karla_child_of_the_abyss", "Spurned Child of the Abyss"),
    ("nashandra", "karla_child_of_the_abyss", "Kin Shard of Manus"),
    ("nashandra", "elana_squalid_queen", "Sister Shard of Manus"),
    ("nashandra", "nadalia_bride_of_ash", "Sister Shard of Manus"),
    ("nashandra", "alsanna_silent_oracle", "Sister Shard of Manus"),
    ("karla_child_of_the_abyss", "alva_and_zullie", "Zullie's Witchcraft Legacy"),
    ("karla_child_of_the_abyss", "alsanna_silent_oracle", "Kindred Child of the Abyss"),
    ("karla_child_of_the_abyss", "elana_squalid_queen", "Kindred Shard of the Abyss"),
    ("karla_child_of_the_abyss", "nadalia_bride_of_ash", "Kindred Shard of the Abyss"),
    ("the_lost_sinner", "witch_of_izalith", "Old Witch Soul Reincarnation"),
    ("old_iron_king", "gwyn_lord_of_cinder", "Old King Soul Reincarnation"),
    ("the_rotten", "gravelord_nito", "Old Dead One Soul Reincarnation"),
    ("dukes_dear_freja", "seath_the_scaleless", "Old Paledrake Soul Keeper"),
    ("soul_of_cinder", "gwyn_lord_of_cinder", "Final Manifestation in the Kiln"),
    ("soul_of_cinder", "chosen_undead", "Incarnation of Past Fire-Linkers"),
    ("soul_of_cinder", "bearer_of_the_curse", "Heir of the Cycle"),
    ("soul_of_cinder", "ashen_one", "Final Challenger at the Kiln"),
    ("aldia_scholar_of_the_first_sin", "first_scholar_of_grand_archives", "Soul Stream (ソウルの奔流) Heresy"),
    ("aldia_scholar_of_the_first_sin", "prince_lothric", "Refusal to Link the Fire"),
    ("queen_of_lothric", "gwynevere_princess_of_sunlight", "Divine Fertility & Sunlight Lineage"),
    ("queen_of_lothric", "rosaria_mother_of_rebirth", "Bountiful Sunlight Kinship"),
    ("queen_of_lothric", "gertrude_heavenly_daughter", "Heavenly Daughter"),
    ("queen_of_lothric", "ocelotte_child_of_dragons", "Youngest Child of Dragons"),
    ("havel_the_rock", "silver_knight_ledo", "Close Friend in Anor Londo"),
    ("nameless_king", "ivory_warrior_forossa_lion_knights", "War God Faraam Echo"),
    ("nameless_king", "dragon_slayer_ornstein", "First Knight at Archdragon Peak"),
    ("siegward_of_catarina", "siegmeyer_of_catarina", "Knights of Catarina Heritage"),
    ("siegward_of_catarina", "yhorm_the_giant", "Sworn Storm Ruler Promise"),
    ("slave_knight_gael", "painter_of_ariandel", "Pigment of the Dark Soul"),
    ("slave_knight_gael", "furtive_pygmy_and_pygmy_lords", "Blood of the Dark Soul"),
    # Pass 2 Expanded Mythic, Historical & Cross-Trilogy Pantheon Bonds
    ("fina_goddess_of_love", "knight_lautrec_of_carim", "Fateful Beauty Patronage"),
    ("caitha_goddess_of_tears", "apostle_morne_and_archbishop_of_carim", "Carim Tears & Morne Apostlehood"),
    ("caitha_goddess_of_tears", "irina_of_carim", "Carim Clerical Tradition"),
    ("caitha_goddess_of_tears", "pantheon_of_the_name_engraved_ring", "Drangleic Name-Engraved Remembrance"),
    ("earl_arstor_of_carim", "oswald_of_carim", "Carim Sin & Bite-Ring Craft"),
    ("salaman_and_carmina_pyromancy_masters", "quelana_of_izalith", "First Human Pupils of Pyromancy"),
    ("salaman_and_carmina_pyromancy_masters", "laurentius_of_the_great_swamp", "Great Swamp Pyromancy Lineage"),
    ("salaman_and_carmina_pyromancy_masters", "cornyx_of_the_great_swamp", "Great Swamp Pyromancy Lineage"),
    ("king_rendal_and_balder_royalty", "balder_knights", "Sovereign of Balder"),
    ("king_rendal_and_balder_royalty", "iron_golem", "Challenger of Sen's Fortress"),
    ("stone_knights_and_ancient_ents_of_oolacile", "dusk_of_oolacile", "Guardians of Oolacile Sanctuary"),
    ("silver_knight_archers_and_giant_sentinels", "black_knights_and_silver_knights", "Garrison of Anor Londo"),
    ("crow_demons_and_engorged_exiles_of_ariamis", "crossbreed_priscilla", "Exiles of the Painted World"),
    ("crow_demons_and_engorged_exiles_of_ariamis", "velka_goddess_of_sin", "Corvian Devotees of Velka"),
    ("pantheon_of_the_name_engraved_ring", "titchy_gren", "Nahr Alma God of Blood"),
    ("prince_of_alken_and_princess_of_venn", "bell_keepers_alken_and_venn", "Twin Bell Lovers' Pact"),
    ("prince_of_alken_and_princess_of_venn", "mytha_baneful_queen", "Unrequited Royal Tragedy"),
    ("archdrake_sect_of_lindelt", "licia_of_lindelt", "Lindelt Clerical Orthodoxy"),
    ("archdrake_sect_of_lindelt", "old_dragonslayer_heide", "Heide & Lindelt Continuity"),
    ("pharros_the_vagabond", "the_rotten", "Contraptions of the Gutter"),
    ("pharros_the_vagabond", "rat_king", "Doors of Pharros Domain"),
    ("gilleah_father_of_hexing_and_olenford", "felkin_the_outcast", "Hexing Legacy in Drangleic"),
    ("eygil_idol_smith_of_the_iron_king", "old_iron_king", "Chief Pyromancer-Architect of Iron Keep"),
    ("eygil_idol_smith_of_the_iron_king", "nadalia_bride_of_ash", "Flame Idols of Brume Tower"),
    ("master_smith_llewellyn_and_chancellor_ghosts", "king_vendrick", "Royal Master Armorer of Drangleic"),
    ("shieldless_lothian_of_forossa", "ivory_warrior_forossa_lion_knights", "General of Forossa"),
    ("shieldless_lothian_of_forossa", "head_of_vengarl", "Fellow Forossa Veteran"),
    ("durgo_and_aurous_hero_kings_of_jugo", "benhart_of_jugo", "Heroic Legacy of Jugo"),
    ("mytha_wardens_and_desert_sorceresses", "desert_pyromancer_zoey", "Last Survivors in the Dreg Heap"),
    ("mytha_wardens_and_desert_sorceresses", "mytha_baneful_queen", "Attendants of Earthen Peak"),
    ("apostle_morne_and_archbishop_of_carim", "eygon_of_carim", "Morne Knighthood Prototype"),
    ("soulfeeder_beast_and_kingdom_of_courland", "ludleth_of_courland", "Transposition & Soulfeeder Curse"),
    ("old_king_of_the_eclipse_and_sunless_realms", "sirris_of_the_sunless_realms", "Sunless Realms Heritage"),
    ("eleonora_and_cursed_women_of_profaned_capital", "yhorm_the_giant", "Profaned Flame Calamity"),
    ("sulyvahns_scholar_brother_and_grand_archives_trio", "pontiff_sulyvahn", "Grand Archives Conspiracy"),
    ("sulyvahns_scholar_brother_and_grand_archives_trio", "crystal_sages", "Twin Crystal Sages"),
    ("faraam_lion_knight_and_black_hands_lineage", "lion_knight_albert", "Forossa Lion & Black Hand Tradition"),
    ("faraam_lion_knight_and_black_hands_lineage", "ivory_warrior_forossa_lion_knights", "Faraam Lion Knight Continuity"),
    ("grave_wardens_of_carthus_and_cathedral", "high_lord_wolnir", "Crypt Wardens of Carthus"),
    ("silver_knights_of_irithyll_and_anor_londo_ds3", "black_knights_and_silver_knights", "Surviving Anor Londo Guard"),
    ("abyssal_dragon_slayers_ringed_city_clerics", "princess_filianore", "Clerics of Filianore's Church"),
]

RELATIONAL_ALIAS_RE = re.compile(
    r"^(?:the\s+)?(?:child|children|son|daughter|mother|father|sister|brother|"
    r"wife|consort|queen|king|lord|lady|knight|servant|bride|shard|fragment|"
    r"heir|vessel|disciple|student|mentor|voice|shadow|ghost|phantom|echo|"
    r"legacy|founder|leader|member|members|denizen|denizens|protector|protectors)\s+of\b",
    re.IGNORECASE,
)

TITLE_PREFIX_RE = re.compile(
    r"^(?:Knight|Sir|King|Queen|Prince|Princess|Lord|Lady|Saint|Father|Sister|"
    r"Master|Pontiff|Archdeacon|High\s+Priestess|High\s+Lord|Company\s+Captain|"
    r"Darkstalker|Kingseeker|Gravelord|Executioner|Hawkeye|Crossbreed|Paladin|"
    r"Blacksmith|Weaponsmith|Steady\s+Hand|Laddersmith|Chancellor|Captain|"
    r"Manscorpion|Scorpioness|Royal\s+Sorcerer|Grave\s+Warden|Darkdiver|"
    r"Blue\s+Sentinel|Ringfinger|Yellowfinger|Holy\s+Knight|Black\s+Hand|"
    r"Silver\s+Knight|Slave\s+Knight|Fume\s+Knight|Dragon\s+Slayer|Dragonslayer|"
    r"Great\s+Grey\s+Wolf|Black\s+Dragon|Chaos\s+Witch|Dark\s+Sun|Big\s+Hat|"
    r"Xanthous\s+King|Maneater|Black\s+Iron|Marvelous|Trusty|Unbreakable|"
    r"Amnesiac|Mild-Mannered|Mild\s+Mannered|Lonesome|Sweet|Crestfallen|"
    r"Merchant\s+Hag|Stone\s+Trader|Desert\s+Pyromancer|Knight\s+Slayer|"
    r"Lion\s+Knight|Daughter\s+of\s+Crystal)\s+(.+)$",
    re.IGNORECASE,
)


def fold_text(s: str) -> str:
    """Case-fold, strip accents, normalize quotes/ampersands/whitespace."""
    if not s:
        return ""
    s = unicodedata.normalize("NFKD", str(s))
    s = "".join(ch for ch in s if not unicodedata.combining(ch))
    s = s.replace("\u2019", "'").replace("\u2018", "'").replace("`", "'")
    s = s.replace("\u2013", "-").replace("\u2014", "-")
    s = s.replace("&", " and ")
    s = s.lower()
    s = re.sub(r"\s+", " ", s).strip()
    return s


def fold_key(s: str) -> str:
    """Canonical dictionary lookup key stripped of apostrophes & punctuation."""
    f = fold_text(s)
    f = f.replace("'", "")
    f = re.sub(r"[^a-z0-9\s]", " ", f)
    f = re.sub(r"\s+", " ", f).strip()
    return f


def strip_leading_the(k: str) -> str:
    return k[4:].strip() if k.startswith("the ") and len(k) > 4 else k


def tokenize_words(s: str) -> List[str]:
    return [w for w in re.split(r"[^a-z0-9]+", fold_text(s).replace("'", "")) if w]


def is_stopword_only(s: str) -> bool:
    words = tokenize_words(s)
    if not words:
        return True
    return all(w in EXTENDED_DS_STOPWORDS for w in words)


def is_relational_alias(s: str) -> bool:
    return bool(RELATIONAL_ALIAS_RE.search(fold_text(s)))


def strip_outer_quotes_if_whole(s: str) -> str:
    """
    Strip outer wrapping quotes ONLY if the entire string is enclosed by one
    matching outer quote pair (never corrupting multi-clause quotes like:
    '"Fear not," said the preacher, "and let the feast begin."').
    """
    if not s:
        return ""
    t = str(s).strip()
    for _ in range(2):
        if len(t) >= 2 and t[0] == '"' and t[-1] == '"':
            inner = t[1:-1]
            if '"' not in inner:
                t = inner.strip()
                continue
        if len(t) >= 2 and t[0] == "\u201c" and t[-1] == "\u201d":
            inner = t[1:-1]
            if "\u201c" not in inner and "\u201d" not in inner:
                t = inner.strip()
                continue
        if len(t) >= 2 and t[0] == "'" and t[-1] == "'":
            inner = t[1:-1]
            if "'" not in inner:
                t = inner.strip()
                continue
        break
    return t


def normalize_game(g: Any) -> str:
    if not g:
        return ""
    raw = str(g).strip()
    low = raw.lower()
    if low in ("dark souls iii", "ds3", "dark souls 3"):
        return "Dark Souls III"
    if low in (
        "dark souls ii",
        "ds2",
        "dark souls 2",
        "dark souls ii: scholar of the first sin",
        "scholar of the first sin",
    ):
        return "Dark Souls II"
    if low in (
        "dark souls",
        "dark souls i",
        "ds1",
        "dark souls 1",
        "dark souls: remastered",
        "dark souls: prepare to die edition",
    ):
        return "Dark Souls"
    return raw


def normalize_games_list(games_val: Any, fallback_game: Any = None) -> List[str]:
    found: Set[str] = set()
    if isinstance(games_val, list):
        for g in games_val:
            ng = normalize_game(g)
            if ng in GAME_ORDER:
                found.add(ng)
    elif isinstance(games_val, str) and games_val.strip():
        ng = normalize_game(games_val)
        if ng in GAME_ORDER:
            found.add(ng)
        else:
            # Handle composite strings like "Dark Souls + Dark Souls III"
            for part in re.split(r"[,+/|&]+", games_val):
                ngp = normalize_game(part)
                if ngp in GAME_ORDER:
                    found.add(ngp)
    if fallback_game:
        ng = normalize_game(fallback_game)
        if ng in GAME_ORDER:
            found.add(ng)
    if not found:
        found.add("Dark Souls")
    return sorted(found, key=lambda x: GAME_ORDER[x])


def normalize_dlcs(dlc_val: Any) -> Tuple[str, List[str]]:
    """
    Returns (display_dlc, filter_dlcs_list).
    Note: 'Scholar of the First Sin' also includes 'Base Game' in filter_dlcs_list
    so selecting 'Base Game' in the UI cleanly includes DS2 SotFS base content.
    """
    if isinstance(dlc_val, list):
        raw_parts = [str(x).strip() for x in dlc_val if str(x).strip()]
        display = ", ".join(raw_parts) if raw_parts else "Base Game"
    else:
        display = str(dlc_val or "").strip() or "Base Game"
        raw_parts = [display]

    matched: List[str] = []
    combined_low = " | ".join(raw_parts).lower()
    for canon in CANONICAL_DLCS:
        if canon.lower() in combined_low:
            matched.append(canon)
    if not matched:
        matched.append("Base Game")
    if "Scholar of the First Sin" in matched and "Base Game" not in matched:
        matched.append("Base Game")
    return display, matched


def ensure_paragraphs(val: Any) -> List[str]:
    if not val:
        return []
    if isinstance(val, list):
        out: List[str] = []
        for item in val:
            if isinstance(item, str):
                for p in re.split(r"\n\s*\n", item.strip()):
                    if p.strip():
                        out.append(p.strip())
        return out
    if isinstance(val, str):
        return [p.strip() for p in re.split(r"\n\s*\n", val.strip()) if p.strip()]
    return [str(val).strip()]


def load_json(path: Path) -> Any:
    with path.open("r", encoding="utf-8") as f:
        return json.load(f)


def write_js_bundle(out_path: Path, key: str, payload: Any) -> int:
    out_path.parent.mkdir(parents=True, exist_ok=True)
    json_text = json.dumps(payload, ensure_ascii=False, separators=(",", ":"))
    # Prevent accidental </script> termination inside JSON strings
    json_text = json_text.replace("</script>", "<\\/script>")
    content = (
        f"/* Auto-generated by build_site.py — DO NOT EDIT MANUALLY */\n"
        f"window.DS_DATA=window.DS_DATA||{{}};\n"
        f"window.DS_DATA[{json.dumps(key)}]={json_text};\n"
    )
    out_path.write_text(content, encoding="utf-8")
    return out_path.stat().st_size


def compile_site(data_dir: Path, out_dir: Path, strict: bool = False, dry_run: bool = False) -> int:
    errors: List[str] = []
    warnings: List[str] = []

    required_files = {
        "items": data_dir / "items" / "items_master.json",
        "dialogue": data_dir / "dialogue" / "dialogue_master.json",
        "npcs_places": data_dir / "dialogue" / "npcs_places.json",
        "story": data_dir / "lore" / "story_chronicle.json",
        "endings": data_dir / "lore" / "endings.json",
        "world": data_dir / "lore" / "cosmology_factions.json",
        "chars_ds1": data_dir / "lore" / "characters_trilogy_and_ds1.json",
        "chars_ds2": data_dir / "lore" / "characters_ds2.json",
        "chars_ds3": data_dir / "lore" / "characters_ds3.json",
    }

    missing = [f"{k}: {p}" for k, p in required_files.items() if not p.exists()]
    if missing:
        for m in missing:
            errors.append(f"Missing required input JSON -> {m}")
        print("[ERROR] Missing required input files:", file=sys.stderr)
        for e in errors:
            print("  -", e, file=sys.stderr)
        return 1

    raw_items = load_json(required_files["items"])
    raw_dialogue = load_json(required_files["dialogue"])
    raw_npcs_places = load_json(required_files["npcs_places"])
    raw_story = load_json(required_files["story"])
    raw_endings = load_json(required_files["endings"])
    raw_world = load_json(required_files["world"])
    raw_chars_1 = load_json(required_files["chars_ds1"])
    raw_chars_2 = load_json(required_files["chars_ds2"])
    raw_chars_3 = load_json(required_files["chars_ds3"])

    # -------------------------------------------------------------------------
    # 1. Normalize Characters (Merged Trilogy + DS1 + DS2 + DS3)
    # -------------------------------------------------------------------------
    merged_characters: List[Dict[str, Any]] = []
    seen_char_ids: Dict[str, str] = {}
    seen_char_names: Dict[str, str] = {}

    char_sources = [
        ("characters_trilogy_and_ds1.json", raw_chars_1),
        ("characters_ds2.json", raw_chars_2),
        ("characters_ds3.json", raw_chars_3),
    ]

    for src_name, src_obj in char_sources:
        clist = src_obj.get("characters", []) if isinstance(src_obj, dict) else src_obj
        for c in clist:
            cid = str(c.get("id", "")).strip()
            cname = str(c.get("name", "")).strip()
            if not cid or not cname:
                errors.append(f"[{src_name}] Character missing id or name: {c}")
                continue
            if cid in seen_char_ids:
                errors.append(f"Duplicate character id '{cid}' in {src_name} and {seen_char_ids[cid]}")
                continue
            seen_char_ids[cid] = src_name

            nkey = fold_key(cname)
            if nkey in seen_char_names:
                errors.append(f"Duplicate character primary name '{cname}' ({cid} vs {seen_char_names[nkey]})")
            seen_char_names[nkey] = cid

            p_game = normalize_game(c.get("primary_game") or (c.get("games") or ["Dark Souls"])[0])
            games = normalize_games_list(c.get("games"), p_game)
            if p_game not in games:
                p_game = games[0]
            disp_dlc, filter_dlcs = normalize_dlcs(c.get("dlc"))

            aliases = []
            for al in c.get("aliases") or []:
                als = str(al).strip()
                if not als:
                    continue
                if strict and len(tokenize_words(als)) == 1 and is_stopword_only(als):
                    warnings.append(f"[{cid}] Generic single-word stopword alias ignored for indexing: '{als}'")
                aliases.append(als)

            bio_sections = []
            for sec in c.get("biography") or []:
                if isinstance(sec, dict):
                    bio_sections.append({
                        "heading": str(sec.get("heading", "Biography")).strip(),
                        "paragraphs": ensure_paragraphs(sec.get("body") or sec.get("paragraphs") or ""),
                    })
                elif isinstance(sec, str) and sec.strip():
                    bio_sections.append({"heading": "Biography", "paragraphs": ensure_paragraphs(sec)})

            quotes_clean = []
            for q in c.get("iconic_quotes") or []:
                if not isinstance(q, dict):
                    continue
                raw_q = str(q.get("quote") or q.get("text") or "").strip()
                cleaned_q = strip_outer_quotes_if_whole(raw_q)
                q_game = normalize_game(q.get("game") or p_game)
                quotes_clean.append({
                    "record_id": str(q.get("record_id") or "").strip(),
                    "speaker": str(q.get("speaker") or cname).strip(),
                    "game": q_game if q_game in GAME_ORDER else p_game,
                    "quote": cleaned_q,
                    "context": str(q.get("context") or "").strip(),
                })

            merged_characters.append({
                "id": cid,
                "name": cname,
                "aliases": aliases,
                "category": str(c.get("category") or "Figures of the Cycle").strip(),
                "primary_game": p_game,
                "games": games,
                "is_multi_game": len(games) > 1,
                "dlc": disp_dlc,
                "dlcs": filter_dlcs,
                "affiliations": [str(x).strip() for x in (c.get("affiliations") or []) if str(x).strip()],
                "locations": [str(x).strip() for x in (c.get("locations") or []) if str(x).strip()],
                "lineage": str(c.get("lineage") or "").strip(),
                "summary": str(c.get("summary") or "").strip(),
                "biography": bio_sections,
                "quest_or_encounter": ensure_paragraphs(c.get("quest_or_encounter") or ""),
                "associated_items": [str(x).strip() for x in (c.get("associated_items") or []) if str(x).strip()],
                "iconic_quotes": quotes_clean,
                "source_file": src_name,
            })

    char_by_id: Dict[str, Dict[str, Any]] = {c["id"]: c for c in merged_characters}

    # -------------------------------------------------------------------------
    # 2. Normalize Items & Cross-Trilogy Continuity Groups
    # -------------------------------------------------------------------------
    items_list_raw = raw_items.get("items", []) if isinstance(raw_items, dict) else raw_items
    loading_raw = raw_items.get("loading_screens", []) if isinstance(raw_items, dict) else []

    normalized_items: List[Dict[str, Any]] = []
    seen_item_ids: Set[str] = set()
    items_by_name_fold: Dict[str, List[str]] = defaultdict(list)
    item_by_fmg: Dict[str, Dict[str, str]] = defaultdict(dict)  # game -> {str(fmg_id): name}

    for idx_i, it in enumerate(items_list_raw):
        iid = str(it.get("id") or f"item_{idx_i}").strip()
        if iid in seen_item_ids:
            errors.append(f"Duplicate item id '{iid}'")
            continue
        seen_item_ids.add(iid)

        iname = str(it.get("name") or "").strip()
        icaption = str(it.get("caption") or it.get("description") or "").strip()
        if not iname or "%null%" in iname.lower() or "%null%" in icaption.lower():
            errors.append(f"Invalid or %null% item record: {iid} ({iname})")
            continue

        igame = normalize_game(it.get("game") or "Dark Souls")
        disp_dlc, filter_dlcs = normalize_dlcs(it.get("dlc"))
        vlabel = str(it.get("variant_label") or "").strip()
        cgroup = str(it.get("continuity_group") or "").strip()
        fmg_id = it.get("fmg_id")
        if fmg_id is not None:
            item_by_fmg[igame][str(fmg_id)] = iname

        norm_item = {
            "id": iid,
            "fmg_id": fmg_id,
            "game": igame,
            "games": [igame],
            "dlc": disp_dlc,
            "dlcs": filter_dlcs,
            "name": iname,
            "variant_label": vlabel,
            "continuity_group": cgroup,
            "category": str(it.get("category") or "Key Items, Covenants, Embers & Tomes").strip(),
            "subcategory": str(it.get("subcategory") or "").strip(),
            "info": str(it.get("info") or "").strip(),
            "caption": icaption,
            "related_entities": [str(x).strip() for x in (it.get("related_entities") or []) if str(x).strip()],
        }
        normalized_items.append(norm_item)
        items_by_name_fold[fold_key(iname)].append(iid)
        if vlabel:
            items_by_name_fold[fold_key(f"{iname} ({vlabel})")].append(iid)
            items_by_name_fold[fold_key(f"{iname} - {vlabel}")].append(iid)

    item_by_id: Dict[str, Dict[str, Any]] = {it["id"]: it for it in normalized_items}

    # Build Continuity Groups: explicit continuity_group OR shared exact item name (>=2 records)
    continuity_groups: Dict[str, List[str]] = defaultdict(list)
    for it in normalized_items:
        cg = it["continuity_group"]
        if cg:
            continuity_groups[cg].append(it["id"])

    for nfold, id_list in items_by_name_fold.items():
        if len(id_list) >= 2:
            # Check if any items in id_list lack an explicit continuity_group
            existing_cgs = [item_by_id[x]["continuity_group"] for x in id_list if item_by_id[x]["continuity_group"]]
            target_cg = existing_cgs[0] if existing_cgs else f"auto_{nfold.replace(' ', '_')}"
            for iid in id_list:
                if not item_by_id[iid]["continuity_group"]:
                    item_by_id[iid]["continuity_group"] = target_cg
                if iid not in continuity_groups[target_cg]:
                    continuity_groups[target_cg].append(iid)

    # Sort each continuity group cleanly by game order (DS1 -> DS2 -> DS3), then fmg_id/name
    clean_continuity_groups: Dict[str, List[str]] = {}
    for cg, id_list in continuity_groups.items():
        if len(id_list) < 2:
            continue
        sorted_ids = sorted(
            id_list,
            key=lambda x: (
                GAME_ORDER.get(item_by_id[x]["game"], 99),
                int(item_by_id[x]["fmg_id"] or 0) if str(item_by_id[x]["fmg_id"] or "").isdigit() else 0,
                item_by_id[x]["variant_label"],
                item_by_id[x]["id"],
            ),
        )
        clean_continuity_groups[cg] = sorted_ids
        games_spanned = {item_by_id[x]["game"] for x in sorted_ids}
        for x in sorted_ids:
            item_by_id[x]["has_continuity"] = True
            item_by_id[x]["is_cross_trilogy"] = len(games_spanned) >= 2

    normalized_loading: List[Dict[str, Any]] = []
    for idx_l, ld in enumerate(loading_raw):
        lid = str(ld.get("id") or f"load_{idx_l}").strip()
        lgame = normalize_game(ld.get("game") or "Dark Souls")
        disp_dlc, filter_dlcs = normalize_dlcs(ld.get("dlc"))
        ltitle = str(ld.get("title") or ld.get("name") or f"Loading Lore #{idx_l + 1}").strip()
        ltext = str(ld.get("text") or ld.get("caption") or "").strip()
        if not ltext:
            continue
        normalized_loading.append({
            "id": lid,
            "fmg_id": ld.get("fmg_id"),
            "game": lgame,
            "games": [lgame],
            "dlc": disp_dlc,
            "dlcs": filter_dlcs,
            "title": ltitle,
            "text": ltext,
        })

    # -------------------------------------------------------------------------
    # 3. Normalize World, Cosmology, Factions, Regions, Gazetteer & Lineage
    # -------------------------------------------------------------------------
    forces_norm: List[Dict[str, Any]] = []
    for f in raw_world.get("outer_gods_and_divine_forces") or []:
        fid = str(f.get("id") or "").strip()
        fname = str(f.get("name") or "").strip()
        games = normalize_games_list(f.get("games"), f.get("game"))
        disp_dlc, filter_dlcs = normalize_dlcs(f.get("dlc"))
        cites = []
        for ct in f.get("citations") or []:
            if isinstance(ct, dict):
                cites.append({
                    "type": str(ct.get("type") or ct.get("source_type") or "item").strip(),
                    "game": normalize_game(ct.get("game") or games[0]),
                    "record_id": str(ct.get("record_id") or "").strip(),
                    "source": str(ct.get("source") or ct.get("source_name") or "").strip(),
                    "quote": strip_outer_quotes_if_whole(ct.get("quote") or ""),
                })
        forces_norm.append({
            "id": fid,
            "name": fname,
            "games": games,
            "is_multi_game": len(games) > 1,
            "dlc": disp_dlc,
            "dlcs": filter_dlcs,
            "domain": str(f.get("domain") or "").strip(),
            "symbol_or_medium": str(f.get("symbol_or_medium") or "").strip(),
            "champions_and_vassals": [str(x).strip() for x in (f.get("champions_and_vassals") or []) if str(x).strip()],
            "sacred_relics": [str(x).strip() for x in (f.get("sacred_relics") or []) if str(x).strip()],
            "lore": ensure_paragraphs(f.get("lore") or ""),
            "citations": cites,
        })

    factions_norm: List[Dict[str, Any]] = []
    for fac in raw_world.get("factions_and_orders") or []:
        fid = str(fac.get("id") or "").strip()
        fname = str(fac.get("name") or "").strip()
        games = normalize_games_list(fac.get("games"), fac.get("game"))
        disp_dlc, filter_dlcs = normalize_dlcs(fac.get("dlc"))
        factions_norm.append({
            "id": fid,
            "name": fname,
            "games": games,
            "is_multi_game": len(games) > 1,
            "dlc": disp_dlc,
            "dlcs": filter_dlcs,
            "headquarters": str(fac.get("headquarters") or "").strip(),
            "leaders": [str(x).strip() for x in (fac.get("leaders") or []) if str(x).strip()],
            "philosophy": str(fac.get("philosophy") or "").strip(),
            "history": ensure_paragraphs(fac.get("history") or ""),
            "key_items": [str(x).strip() for x in (fac.get("key_items") or []) if str(x).strip()],
        })

    regions_norm: List[Dict[str, Any]] = []
    for reg in raw_world.get("regions") or []:
        rid = str(reg.get("id") or "").strip()
        rname = str(reg.get("name") or "").strip()
        games = normalize_games_list(reg.get("games"), reg.get("game"))
        disp_dlc, filter_dlcs = normalize_dlcs(reg.get("dlc"))
        subs = []
        for sr in reg.get("subregions") or []:
            if isinstance(sr, dict) and sr.get("name"):
                subs.append({
                    "name": str(sr.get("name")).strip(),
                    "lore": str(sr.get("lore") or sr.get("description") or "").strip(),
                })
        regions_norm.append({
            "id": rid,
            "name": rname,
            "game": games[0],
            "games": games,
            "is_multi_game": len(games) > 1,
            "dlc": disp_dlc,
            "dlcs": filter_dlcs,
            "era_character": str(reg.get("era_character") or "").strip(),
            "overview": ensure_paragraphs(reg.get("overview") or ""),
            "subregions": subs,
            "key_bosses_and_npcs": [str(x).strip() for x in (reg.get("key_bosses_and_npcs") or []) if str(x).strip()],
        })

    raw_lg = raw_world.get("lineage_graph") or {}
    lg_nodes_norm: List[Dict[str, Any]] = []
    lg_node_ids: Set[str] = set()
    for nd in raw_lg.get("nodes") or []:
        nid = str(nd.get("id") or "").strip()
        if not nid:
            continue
        if nid not in char_by_id:
            errors.append(f"Lineage graph node id '{nid}' does not match 1-to-1 any character.id")
        if nid in lg_node_ids:
            errors.append(f"Duplicate lineage graph node id '{nid}'")
            continue
        lg_node_ids.add(nid)
        ch_ref = char_by_id.get(nid)
        games = normalize_games_list(nd.get("games"), ch_ref["games"] if ch_ref else "Dark Souls")
        lg_nodes_norm.append({
            "id": nid,
            "label": str(nd.get("label") or (ch_ref["name"] if ch_ref else nid)).strip(),
            "group": str(nd.get("group") or "gods_anor_londo").strip(),
            "tier": int(nd.get("tier", 0)),
            "games": games,
            "dlcs": ch_ref["dlcs"] if ch_ref else ["Base Game"],
            "title": str(nd.get("title") or (ch_ref["category"] if ch_ref else "")).strip(),
        })

    lg_edges_norm: List[Dict[str, Any]] = []
    for ed in raw_lg.get("edges") or []:
        src = str(ed.get("source") or "").strip()
        tgt = str(ed.get("target") or "").strip()
        if src not in lg_node_ids or tgt not in lg_node_ids:
            errors.append(f"Dangling lineage_graph edge: '{src}' -> '{tgt}'")
            continue
        lg_edges_norm.append({
            "source": src,
            "target": tgt,
            "disputed": bool(ed.get("disputed")),
            "relation": str(ed.get("relation") or "").strip(),
            "type": str(ed.get("type") or "kinship").strip(),
        })

    # Gazetteer (npcs_places.json)
    npc_by_fmg: Dict[str, Dict[str, str]] = defaultdict(dict)
    npcs_gaz: List[Dict[str, Any]] = []
    for n in (raw_npcs_places.get("npcs") or []):
        nm = str(n.get("name") or "").strip()
        if not nm or "%null%" in nm.lower():
            continue
        gm = normalize_game(n.get("game") or "Dark Souls")
        disp_dlc, filter_dlcs = normalize_dlcs(n.get("dlc"))
        fid = n.get("fmg_id")
        if fid is not None:
            npc_by_fmg[gm][str(fid)] = nm
        npcs_gaz.append({"fmg_id": fid, "game": gm, "dlc": disp_dlc, "dlcs": filter_dlcs, "name": nm})

    places_gaz: List[Dict[str, Any]] = []
    for p in (raw_npcs_places.get("places") or []):
        nm = str(p.get("name") or "").strip()
        if not nm or "%null%" in nm.lower():
            continue
        gm = normalize_game(p.get("game") or "Dark Souls")
        disp_dlc, filter_dlcs = normalize_dlcs(p.get("dlc"))
        places_gaz.append({"fmg_id": p.get("fmg_id"), "game": gm, "dlc": disp_dlc, "dlcs": filter_dlcs, "name": nm})

    bonfires_gaz: List[Dict[str, Any]] = []
    for b in (raw_npcs_places.get("bonfires") or []):
        if isinstance(b, str):
            bonfires_gaz.append({"fmg_id": None, "game": "Dark Souls", "dlc": "Base Game", "dlcs": ["Base Game"], "region": "", "name": b.strip()})
            continue
        nm = str(b.get("name") or "").strip()
        if not nm or "%null%" in nm.lower():
            continue
        gm = normalize_game(b.get("game") or "Dark Souls")
        disp_dlc, filter_dlcs = normalize_dlcs(b.get("dlc"))
        bonfires_gaz.append({
            "fmg_id": b.get("fmg_id"),
            "game": gm,
            "dlc": disp_dlc,
            "dlcs": filter_dlcs,
            "region": str(b.get("region") or b.get("area") or "").strip(),
            "name": nm,
        })

    # -------------------------------------------------------------------------
    # 4. Normalize Dialogue Archive
    # -------------------------------------------------------------------------
    speakers_norm: List[Dict[str, Any]] = []
    total_dialogue_lines = 0
    seen_speaker_ids: Set[str] = set()

    for sp in (raw_dialogue.get("speakers") or []):
        sp_id = str(sp.get("speaker_id") or sp.get("id") or "").strip()
        sp_name = str(sp.get("speaker_name") or sp.get("name") or "").strip()
        if not sp_id or not sp_name:
            errors.append(f"Dialogue speaker missing speaker_id or speaker_name: {sp}")
            continue
        if sp_id in seen_speaker_ids:
            errors.append(f"Duplicate speaker_id '{sp_id}'")
            continue
        seen_speaker_ids.add(sp_id)

        gm = normalize_game(sp.get("game") or "Dark Souls")
        disp_dlc, filter_dlcs = normalize_dlcs(sp.get("dlc"))
        cid_link = str(sp.get("character_id") or "").strip()
        if cid_link and cid_link not in char_by_id:
            if strict:
                warnings.append(f"Dialogue speaker '{sp_id}' references unknown character_id '{cid_link}'")

        secs_norm = []
        sp_line_count = 0
        for sec in (sp.get("sections") or []):
            lines_norm = []
            for ln in (sec.get("lines") or []):
                ltxt = str(ln.get("text") or "").strip()
                if not ltxt or "%null%" in ltxt.lower():
                    if "%null%" in ltxt.lower():
                        errors.append(f"%null% in dialogue line of {sp_id}: {ln}")
                    continue
                lines_norm.append({
                    "fmg_id": ln.get("fmg_id"),
                    "source_fmg": str(ln.get("source_fmg") or "TalkMsg").strip(),
                    "text": ltxt,
                })
                sp_line_count += 1
            if lines_norm:
                secs_norm.append({
                    "section_title": str(sec.get("section_title") or sec.get("title") or "Dialogue").strip(),
                    "context": str(sec.get("context") or "").strip(),
                    "lines": lines_norm,
                })

        total_dialogue_lines += sp_line_count
        speakers_norm.append({
            "speaker_id": sp_id,
            "speaker_name": sp_name,
            "character_id": cid_link if cid_link in char_by_id else "",
            "game": gm,
            "games": [gm],
            "dlc": disp_dlc,
            "dlcs": filter_dlcs,
            "role": str(sp.get("role") or "").strip(),
            "regions": [str(r).strip() for r in (sp.get("regions") or []) if str(r).strip()],
            "is_cut": "[cut" in sp_name.lower() or any("[cut" in s["section_title"].lower() for s in secs_norm),
            "line_count": sp_line_count,
            "sections": secs_norm,
        })

    # -------------------------------------------------------------------------
    # 5. Normalize Story Chronicle, Overview Epigraph & 12 Mysteries
    # -------------------------------------------------------------------------
    ov_raw = raw_story.get("overview") or {}
    ep_quote = str(ov_raw.get("epigraph_quote") or "").strip()
    ep_attr = str(ov_raw.get("epigraph_attribution") or "").strip()
    ep_full = str(ov_raw.get("epigraph") or "").strip()

    if not ep_quote and ep_full:
        if " \u2014 " in ep_full:
            q_part, a_part = ep_full.rsplit(" \u2014 ", 1)
            ep_quote, ep_attr = q_part.strip(), a_part.strip()
        elif " -- " in ep_full:
            q_part, a_part = ep_full.rsplit(" -- ", 1)
            ep_quote, ep_attr = q_part.strip(), a_part.strip()
        else:
            ep_quote = ep_full

    # Strip any trailing attribution or outer quotes from epigraph_quote
    if " \u2014 " in ep_quote and not ep_attr:
        ep_quote, ep_attr = [x.strip() for x in ep_quote.rsplit(" \u2014 ", 1)]
    ep_quote = strip_outer_quotes_if_whole(ep_quote).strip("\u201c\u201d\"").strip()
    ep_attr = re.sub(r"^[\s\u2014\u2013\-]+", "", strip_outer_quotes_if_whole(ep_attr)).strip()

    if strict and ('"' in ep_quote or "\u201d" in ep_quote):
        errors.append(f"Mid-string quotation mark found inside overview.epigraph_quote: {ep_quote}")

    overview_norm = {
        "title": str(ov_raw.get("title") or "The First Flame Codex: Complete Unified History of the Dark Souls Trilogy").strip(),
        "subtitle": str(ov_raw.get("subtitle") or "").strip(),
        "epigraph_quote": ep_quote,
        "epigraph_attribution": ep_attr,
        "introduction": ensure_paragraphs(ov_raw.get("introduction") or ""),
        "canon_note": ensure_paragraphs(ov_raw.get("canon_note") or ""),
    }

    mysteries_norm: List[Dict[str, Any]] = []
    for m in (raw_story.get("mysteries_resolved") or []):
        mid = str(m.get("id") or "").strip()
        mtitle = str(m.get("title") or "").strip()
        games = normalize_games_list(m.get("games"), m.get("game"))
        disp_dlc, filter_dlcs = normalize_dlcs(m.get("dlc"))
        proofs = []
        for pr in (m.get("primary_proofs") or []):
            if not isinstance(pr, dict):
                continue
            pg = normalize_game(pr.get("game") or games[0])
            proofs.append({
                "source_type": str(pr.get("source_type") or pr.get("type") or "item").strip(),
                "game": pg if pg in GAME_ORDER else games[0],
                "record_id": str(pr.get("record_id") or "").strip(),
                "source_name": str(pr.get("source_name") or pr.get("source") or "").strip(),
                "quote": strip_outer_quotes_if_whole(pr.get("quote") or ""),
                "insight": str(pr.get("insight") or "").strip(),
            })
        mysteries_norm.append({
            "id": mid,
            "title": mtitle,
            "games": games,
            "is_multi_game": len(games) > 1,
            "dlc": disp_dlc,
            "dlcs": filter_dlcs,
            "evidence": m["evidence"],
            "answer_short": m["answer_short"],
            "counterpoint": m["counterpoint"],
            "lead_source": m["lead_source"],
            "question": str(m.get("question") or "").strip(),
            "synthesis": ensure_paragraphs(m.get("synthesis") or ""),
            "primary_proofs": proofs,
        })

    eras_norm: List[Dict[str, Any]] = []
    total_chapters = 0
    for idx_e, era in enumerate(raw_story.get("eras") or []):
        eid = str(era.get("id") or era.get("era_id") or f"era_{idx_e + 1}").strip()
        etitle = str(era.get("title") or era.get("name") or f"Era {idx_e + 1}").strip()
        chaps_norm = []
        era_games_union: Set[str] = set()
        era_dlcs_union: Set[str] = set()

        for idx_c, ch in enumerate(era.get("chapters") or []):
            chid = str(ch.get("id") or f"{eid}_ch_{idx_c + 1}").strip()
            chtitle = str(ch.get("title") or "").strip()
            cgames = normalize_games_list(ch.get("games"), ch.get("game") or era.get("games"))
            cdisp_dlc, cfilter_dlcs = normalize_dlcs(ch.get("dlc") or era.get("dlc"))
            era_games_union.update(cgames)
            era_dlcs_union.update(cfilter_dlcs)

            cites = []
            for ct in (ch.get("citations") or []):
                if not isinstance(ct, dict):
                    continue
                cg = normalize_game(ct.get("game") or cgames[0])
                cites.append({
                    "type": str(ct.get("type") or ct.get("source_type") or "item").strip(),
                    "game": cg if cg in GAME_ORDER else cgames[0],
                    "record_id": str(ct.get("record_id") or "").strip(),
                    "source": str(ct.get("source") or ct.get("source_name") or "").strip(),
                    "quote": strip_outer_quotes_if_whole(ct.get("quote") or ""),
                })

            chaps_norm.append({
                "id": chid,
                "era_id": eid,
                "era_title": etitle,
                "title": chtitle,
                "games": cgames,
                "is_multi_game": len(cgames) > 1,
                "dlc": cdisp_dlc,
                "dlcs": cfilter_dlcs,
                "summary": str(ch.get("summary") or "").strip(),
                "narrative": ensure_paragraphs(ch.get("narrative") or ""),
                "key_figures": [str(x).strip() for x in (ch.get("key_figures") or []) if str(x).strip()],
                "key_locations": [str(x).strip() for x in (ch.get("key_locations") or []) if str(x).strip()],
                "citations": cites,
            })
            total_chapters += 1

        egames = normalize_games_list(era.get("games"), list(era_games_union) if era_games_union else "Dark Souls")
        for g in era_games_union:
            if g not in egames:
                egames.append(g)
        egames = sorted(egames, key=lambda x: GAME_ORDER[x])
        edisp_dlc, efilter_dlcs = normalize_dlcs(era.get("dlc"))
        for d in era_dlcs_union:
            if d not in efilter_dlcs:
                efilter_dlcs.append(d)

        eras_norm.append({
            "id": eid,
            "era_index": idx_e + 1,
            "title": etitle,
            "summary": str(era.get("summary") or era.get("overview") or "").strip(),
            "games": egames,
            "is_multi_game": len(egames) > 1,
            "dlc": edisp_dlc,
            "dlcs": efilter_dlcs,
            "chapters": chaps_norm,
        })

    # -------------------------------------------------------------------------
    # 6. Normalize Endings (11 Canonical Endings across DS1/DS2/DS3)
    # -------------------------------------------------------------------------
    endings_raw_list = raw_endings.get("endings", []) if isinstance(raw_endings, dict) else raw_endings
    endings_norm: List[Dict[str, Any]] = []
    for idx_end, end in enumerate(endings_raw_list):
        endid = str(end.get("id") or f"ending_{idx_end + 1}").strip()
        endname = str(end.get("name") or end.get("title") or "").strip()
        egame = normalize_game(end.get("game") or (end.get("games") or ["Dark Souls"])[0])
        egames = normalize_games_list(end.get("games"), egame)
        disp_dlc, filter_dlcs = normalize_dlcs(end.get("dlc"))

        transcript = []
        for tr in (end.get("verbatim_transcript") or []):
            if isinstance(tr, dict):
                raw_line = str(tr.get("line") or tr.get("text") or tr.get("quote") or "").strip()
                transcript.append({
                    "speaker": str(tr.get("speaker") or "Narrator").strip(),
                    "line": strip_outer_quotes_if_whole(raw_line),
                    "fmg_id": tr.get("fmg_id"),
                })

        loc_notes_raw = end.get("localization_notes")
        if isinstance(loc_notes_raw, dict):
            loc_notes = [f"{k}: {v}" for k, v in loc_notes_raw.items() if v]
        else:
            loc_notes = ensure_paragraphs(loc_notes_raw or "")

        endings_norm.append({
            "id": endid,
            "name": endname,
            "game": egame,
            "games": egames,
            "dlc": disp_dlc,
            "dlcs": filter_dlcs,
            "age_ushered": str(end.get("age_ushered") or "").strip(),
            "patron_or_architect": str(end.get("patron_or_architect") or "").strip(),
            "key_catalyst": str(end.get("key_catalyst") or "").strip(),
            "classification": str(end.get("classification") or "").strip(),
            "summary": str(end.get("summary") or "").strip(),
            "unlock_steps": [str(x).strip() for x in (end.get("unlock_steps") or []) if str(x).strip()],
            "points_of_no_return": [str(x).strip() for x in (end.get("points_of_no_return") or []) if str(x).strip()],
            "verbatim_transcript": transcript,
            "lore_analysis": ensure_paragraphs(end.get("lore_analysis") or ""),
            "localization_notes": loc_notes,
        })

    # -------------------------------------------------------------------------
    # 7. Zero-Hijack Entity Chip & Cross-Reference Engine (ds_xref.js)
    # -------------------------------------------------------------------------
    exact_char_primary: Dict[str, str] = {}
    exact_faction_by_name: Dict[str, str] = {}
    exact_force_by_name: Dict[str, str] = {}
    exact_region_by_name: Dict[str, str] = {}
    char_alias_candidates: Dict[str, Set[str]] = defaultdict(set)
    char_derived_monikers: Dict[str, Set[str]] = defaultdict(set)

    for fac in factions_norm:
        fk = fold_key(fac["name"])
        if fk:
            exact_faction_by_name[fk] = fac["id"]
            exact_faction_by_name[strip_leading_the(fk)] = fac["id"]
            no_p = fold_key(re.sub(r"\s*\([^)]*\)\s*", " ", fac["name"]))
            if no_p:
                exact_faction_by_name.setdefault(no_p, fac["id"])
                exact_faction_by_name.setdefault(strip_leading_the(no_p), fac["id"])

    for frc in forces_norm:
        fk = fold_key(frc["name"])
        if fk:
            exact_force_by_name[fk] = frc["id"]
            exact_force_by_name[strip_leading_the(fk)] = frc["id"]

    for reg in regions_norm:
        rk = fold_key(reg["name"])
        if rk:
            exact_region_by_name[rk] = reg["id"]
            exact_region_by_name[strip_leading_the(rk)] = reg["id"]
        no_p_reg = re.sub(r"\s*\([^)]*\)\s*", " ", reg["name"]).strip()
        if no_p_reg:
            nprk = fold_key(no_p_reg)
            exact_region_by_name.setdefault(nprk, reg["id"])
            exact_region_by_name.setdefault(strip_leading_the(nprk), reg["id"])
            # Index individual clauses of compound region titles ("Firelink Shrine & Undead Burg", etc.)
            for clause in re.split(r"\s*(?:,|&|\band\b)\s*", no_p_reg, flags=re.IGNORECASE):
                ck = fold_key(clause)
                if ck and len(ck) >= 4 and not is_stopword_only(clause):
                    exact_region_by_name.setdefault(ck, reg["id"])
                    exact_region_by_name.setdefault(strip_leading_the(ck), reg["id"])
        for sr in reg["subregions"]:
            srk = fold_key(sr["name"])
            if srk:
                exact_region_by_name.setdefault(srk, reg["id"])
                for clause in re.split(r"\s*(?:,|&|\band\b)\s*", sr["name"], flags=re.IGNORECASE):
                    ck = fold_key(clause)
                    if ck and len(ck) >= 5 and not is_stopword_only(clause):
                        exact_region_by_name.setdefault(ck, reg["id"])
                        exact_region_by_name.setdefault(strip_leading_the(ck), reg["id"])

    for ch in merged_characters:
        cid = ch["id"]
        pk = fold_key(ch["name"])
        exact_char_primary[pk] = cid
        exact_char_primary.setdefault(strip_leading_the(pk), cid)

        # Parenthetical-stripped primary name
        no_p_name = re.sub(r"\s*\([^)]*\)\s*", " ", ch["name"]).strip()
        if no_p_name and fold_key(no_p_name) != pk:
            exact_char_primary.setdefault(fold_key(no_p_name), cid)

        # Parenthetical inner proper name (e.g. "Emerald Herald (Shanalotte)" -> "Shanalotte"),
        # excluding known region/subregion location disambiguators like "(Firelink Shrine)"!
        for pm in re.findall(r"\(([^)]+)\)", ch["name"]):
            pm_clean = pm.strip()
            pm_k = fold_key(pm_clean)
            if (
                pm_clean
                and len(pm_k) >= 5
                and not is_stopword_only(pm_clean)
                and not is_relational_alias(pm_clean)
                and pm_k not in exact_region_by_name
                and strip_leading_the(pm_k) not in exact_region_by_name
            ):
                char_derived_monikers[pm_k].add(cid)

        # Canonical ID phrase moniker (e.g. "oscar_of_astora" -> "oscar of astora", "prince_lothric" -> "prince lothric")
        id_phrase = re.sub(r"_ds[123]$", "", cid).replace("_", " ").strip()
        if id_phrase and not is_stopword_only(id_phrase) and len(fold_key(id_phrase)) >= 5:
            char_derived_monikers[fold_key(id_phrase)].add(cid)

        # Safe aliases (never stopword-only, never relational "Child of..."/"Mother of...")
        for al in ch["aliases"]:
            if is_stopword_only(al) or is_relational_alias(al):
                continue
            ak = fold_key(al)
            if len(ak) >= 3:
                char_alias_candidates[ak].add(cid)
                char_alias_candidates[strip_leading_the(ak)].add(cid)

        # Safe derived monikers:
        # (a) Comma head: "Gwyn, Lord of Cinder" -> "Gwyn", "Solaire of Astora"
        comma_head = no_p_name.split(",")[0].strip()
        if comma_head and comma_head != no_p_name and not is_stopword_only(comma_head):
            chk = fold_key(comma_head)
            if len(chk) >= 3:
                char_derived_monikers[chk].add(cid)

        # (b) "X of Y" head when X is a proper noun (not all stopwords!), e.g. "Solaire of Astora" -> "Solaire"
        if " of " in no_p_name:
            of_head = no_p_name.split(" of ", 1)[0].strip()
            if of_head and not is_stopword_only(of_head) and not is_relational_alias(no_p_name):
                ohk = fold_key(of_head)
                if len(ohk) >= 4:
                    char_derived_monikers[ohk].add(cid)
                m_tp = TITLE_PREFIX_RE.match(of_head)
                if m_tp:
                    rem = m_tp.group(1).strip()
                    if rem and not is_stopword_only(rem) and len(fold_key(rem)) >= 3:
                        char_derived_monikers[fold_key(rem)].add(cid)

        # (c) Title-prefix stripped remainder: "King Vendrick" -> "Vendrick", "Great Grey Wolf Sif" -> "Sif"
        for base_str in (no_p_name, comma_head):
            m_tp = TITLE_PREFIX_RE.match(base_str)
            if m_tp:
                rem = m_tp.group(1).strip()
                if rem and not is_stopword_only(rem) and not is_relational_alias(rem):
                    rk = fold_key(rem)
                    if len(rk) >= 3:
                        char_derived_monikers[rk].add(cid)
                    if " the " in rem.lower():
                        before_the = re.split(r"\s+the\s+", rem, maxsplit=1, flags=re.IGNORECASE)[0].strip()
                        if before_the and not is_stopword_only(before_the) and len(fold_key(before_the)) >= 4:
                            char_derived_monikers[fold_key(before_the)].add(cid)

        # (d) "X the Y" proper name before epithet: "Velka, Goddess of Sin" / "Havel the Rock" -> "Havel"
        if " the " in no_p_name.lower():
            before_the = re.split(r"\s+the\s+", no_p_name, maxsplit=1, flags=re.IGNORECASE)[0].strip()
            if before_the and not is_stopword_only(before_the) and len(fold_key(before_the)) >= 4:
                char_derived_monikers[fold_key(before_the)].add(cid)

        # (e) Composite "A & B" / "A and B" dossiers: e.g. "Vince and Nico of Thorolund", "Alva and Zullie"
        for part in re.split(r"\s+(?:and|&)\s+", no_p_name, flags=re.IGNORECASE):
            pt = part.strip()
            if pt and pt != no_p_name and not is_stopword_only(pt) and len(fold_key(pt)) >= 5:
                char_derived_monikers[fold_key(pt)].add(cid)

    def is_blocked_derived_moniker(mk: str) -> bool:
        if not mk or is_stopword_only(mk):
            return True
        if mk in exact_region_by_name or strip_leading_the(mk) in exact_region_by_name:
            return True
        if mk in ("prince lothric", "queen of lothric"):
            return False
        words = mk.split()
        if all((w in EXTENDED_DS_STOPWORDS or w in PLACE_AND_REALM_NOUNS) for w in words):
            return True
        return False

    # Keep only UNAMBIGUOUS (1-to-1) alias and derived moniker bindings!
    unique_char_alias: Dict[str, str] = {
        k: next(iter(v)) for k, v in char_alias_candidates.items() if len(v) == 1
    }
    unique_char_moniker: Dict[str, str] = {
        k: next(iter(v))
        for k, v in char_derived_monikers.items()
        if len(v) == 1 and not is_blocked_derived_moniker(k)
    }

    def resolve_entity_chip(raw_label: str) -> Optional[Dict[str, str]]:
        """
        Zero-hijack deterministic resolver:
          1. Exact character.id
          2. Exact character.name (if not pure faction collision) & exact faction.name BEFORE fuzzy character matching!
          3. Full parenthetical-stripped `noParen` BEFORE `.split(",")[0]`
          4. Never unanchored substring matching on <5-char names or stopword combinations
        """
        lbl = str(raw_label or "").strip()
        if not lbl:
            return None
        if lbl in char_by_id:
            return {"kind": "character", "id": lbl, "name": char_by_id[lbl]["name"]}

        def lookup_exact_chain(candidate: str) -> Optional[Dict[str, str]]:
            ck = fold_key(candidate)
            if not ck:
                return None
            ck_nothe = strip_leading_the(ck)
            # Check exact primary character name first; if none, check exact faction/force/region BEFORE aliases!
            for key_try in (ck, ck_nothe):
                if key_try in exact_char_primary:
                    cid = exact_char_primary[key_try]
                    return {"kind": "character", "id": cid, "name": char_by_id[cid]["name"]}
            for key_try in (ck, ck_nothe):
                if key_try in exact_faction_by_name:
                    fid = exact_faction_by_name[key_try]
                    return {"kind": "faction", "id": fid, "name": candidate}
            for key_try in (ck, ck_nothe):
                if key_try in exact_force_by_name:
                    fid = exact_force_by_name[key_try]
                    return {"kind": "force", "id": fid, "name": candidate}
            for key_try in (ck, ck_nothe):
                if key_try in unique_char_alias:
                    cid = unique_char_alias[key_try]
                    return {"kind": "character", "id": cid, "name": char_by_id[cid]["name"]}
            for key_try in (ck, ck_nothe):
                if key_try in unique_char_moniker:
                    cid = unique_char_moniker[key_try]
                    return {"kind": "character", "id": cid, "name": char_by_id[cid]["name"]}
            for key_try in (ck, ck_nothe):
                if key_try in exact_region_by_name:
                    rid = exact_region_by_name[key_try]
                    return {"kind": "region", "id": rid, "name": candidate}
            return None

        # Step A: Full string exact chain
        hit = lookup_exact_chain(lbl)
        if hit:
            return hit

        # Step B: Full parenthetical-stripped `noParen` BEFORE `.split(",")[0]`
        no_paren = re.sub(r"\s*\([^)]*\)\s*", " ", lbl).strip()
        if no_paren and no_paren != lbl:
            hit = lookup_exact_chain(no_paren)
            if hit:
                return hit

        # Step C: Comma-head of `noParen` (only if >= 5 chars and not all stopwords)
        base_for_split = no_paren or lbl
        if "," in base_for_split:
            comma_head = base_for_split.split(",", 1)[0].strip()
            if len(comma_head) >= 5 and not is_stopword_only(comma_head):
                hit = lookup_exact_chain(comma_head)
                if hit:
                    return hit

        # Step D: En-dash / slash / colon head (e.g. "patches / Amnesiac Lapp")
        for sep in (" / ", " - ", ": "):
            if sep in base_for_split:
                part0 = base_for_split.split(sep, 1)[0].strip()
                if len(part0) >= 5 and not is_stopword_only(part0):
                    hit = lookup_exact_chain(part0)
                    if hit:
                        return hit

        return None

    # Pre-resolve every figure chip across story, cosmology, factions & regions
    entity_chip_map: Dict[str, Dict[str, str]] = {}
    unresolved_chips: List[Tuple[str, str]] = []

    def register_chip_list(chips: List[str], context_desc: str) -> None:
        for ch_lbl in chips:
            if ch_lbl in entity_chip_map:
                continue
            res = resolve_entity_chip(ch_lbl)
            if res:
                entity_chip_map[ch_lbl] = res
            else:
                unresolved_chips.append((context_desc, ch_lbl))

    def resolve_location_chip(loc_lbl: str) -> Optional[Dict[str, str]]:
        no_p = re.sub(r"\s*\([^)]*\)\s*", " ", str(loc_lbl or "")).strip()
        for cand in (loc_lbl, no_p):
            rk = fold_key(cand)
            if not rk:
                continue
            for k_try in (rk, strip_leading_the(rk)):
                if k_try in exact_region_by_name:
                    return {"kind": "region", "id": exact_region_by_name[k_try], "name": loc_lbl}
        return None

    location_chip_map: Dict[str, Dict[str, str]] = {}
    for era in eras_norm:
        for ch in era["chapters"]:
            register_chip_list(ch["key_figures"], f"story:{ch['id']}:key_figures")
            # Resolve key_locations strictly against exact_region_by_name first
            for loc_lbl in ch["key_locations"]:
                if loc_lbl not in location_chip_map:
                    res_loc = resolve_location_chip(loc_lbl)
                    if res_loc:
                        location_chip_map[loc_lbl] = res_loc

    for frc in forces_norm:
        register_chip_list(frc["champions_and_vassals"], f"force:{frc['id']}:champions_and_vassals")
    for fac in factions_norm:
        register_chip_list(fac["leaders"], f"faction:{fac['id']}:leaders")
    for reg in regions_norm:
        register_chip_list(reg["key_bosses_and_npcs"], f"region:{reg['id']}:key_bosses_and_npcs")

    if unresolved_chips and strict:
        for ctx, lbl in unresolved_chips[:30]:
            errors.append(f"Unresolved figure chip '{lbl}' in {ctx}")

    # -------------------------------------------------------------------------
    # 8. Cross-Link Characters <-> Items, Dialogue, Chapters, Mysteries, Endings
    # -------------------------------------------------------------------------
    char_to_items: Dict[str, List[str]] = defaultdict(list)
    item_to_chars: Dict[str, List[str]] = defaultdict(list)

    def link_char_item(cid: str, iid: str) -> None:
        if iid not in char_to_items[cid]:
            char_to_items[cid].append(iid)
        if cid not in item_to_chars[iid]:
            item_to_chars[iid].append(cid)

    # 8a. Explicit character.associated_items (with shared-name variant disambiguation!)
    for ch in merged_characters:
        cid = ch["id"]
        c_games = set(ch["games"])
        is_cut_char = "[cut" in ch["name"].lower() or "cut" in cid.split("_")
        owner_clues: List[str] = []
        primary_clue = strip_leading_the(fold_key(ch["name"]))
        if primary_clue and len(primary_clue) >= 4:
            owner_clues.append(primary_clue)
        for raw_clue in list(ch["aliases"]):
            ck = strip_leading_the(fold_key(raw_clue))
            if ck and len(ck) >= 4 and not is_stopword_only(ck) and ck not in owner_clues:
                owner_clues.append(ck)
        for mk, ocid in unique_char_moniker.items():
            if ocid == cid and len(mk) >= 4 and mk not in owner_clues:
                owner_clues.append(mk)

        for assoc_name in ch["associated_items"]:
            afold = fold_key(assoc_name)
            cand_ids = items_by_name_fold.get(afold, [])
            if not cand_ids:
                no_p = fold_key(re.sub(r"\s*\([^)]*\)\s*", " ", assoc_name))
                cand_ids = items_by_name_fold.get(no_p, [])
            if not cand_ids:
                if strict:
                    errors.append(f"[{cid}] associated_item not found in items_master.json: '{assoc_name}'")
                continue
            game_filtered = [i for i in cand_ids if item_by_id[i]["game"] in c_games]
            pool = game_filtered or cand_ids

            if len(pool) > 1 and owner_clues:
                clue_alt = "|".join(re.escape(c) for c in sorted(set(owner_clues), key=len, reverse=True))
                clue_re = re.compile(rf"(?<![a-z0-9])(?:{clue_alt})(?![a-z0-9])")
                # Step 1: Match character clues against variant_label (e.g. Cinders of a Lord, Lord Soul, Bequeathed Shard)
                vlabel_hits = [
                    i for i in pool
                    if item_by_id[i]["variant_label"] and clue_re.search(fold_key(item_by_id[i]["variant_label"]))
                ]
                if vlabel_hits:
                    pool = vlabel_hits
                else:
                    # Step 2: Prefer retail over [Cut / Alpha] unless character is cut or assoc_name asks for cut
                    wants_cut = is_cut_char or "cut" in assoc_name.lower() or "alpha" in assoc_name.lower()
                    retail_pool = [
                        i for i in pool
                        if not any(tag in item_by_id[i]["variant_label"].lower() for tag in ("[cut", "[alpha", "network test", "unused"))
                    ]
                    sub_pool = pool if wants_cut or not retail_pool else retail_pool
                    if len(sub_pool) > 1:
                        cap_hits = [
                            i for i in sub_pool
                            if clue_re.search(fold_key(item_by_id[i]["caption"] + " " + " ".join(item_by_id[i]["related_entities"])))
                        ]
                        pool = cap_hits if cap_hits else sub_pool
                    else:
                        pool = sub_pool

            for iid in pool:
                link_char_item(cid, iid)

    # 8b. Explicit item.related_entities (guarded against multi-word stopword combinations!)
    for it in normalized_items:
        iid = it["id"]
        for ent in it["related_entities"]:
            if is_stopword_only(ent) or is_relational_alias(ent):
                continue
            res = resolve_entity_chip(ent)
            if res and res["kind"] == "character":
                cid = res["id"]
                if it["game"] in char_by_id[cid]["games"] or char_by_id[cid]["is_multi_game"]:
                    link_char_item(cid, iid)

    # 8c. Whole-word anchored item name/caption scan ONLY for unambiguous >=5-char non-stopword terms
    safe_caption_patterns: List[Tuple[re.Pattern[str], str, Set[str]]] = []
    for ch in merged_characters:
        cid = ch["id"]
        c_games = set(ch["games"])
        terms: Set[str] = set()
        pk = fold_key(ch["name"])
        if len(pk) >= 5 and not is_stopword_only(pk):
            terms.add(pk)
        for al in ch["aliases"]:
            ak = fold_key(al)
            if len(ak) >= 6 and not is_stopword_only(ak) and not is_relational_alias(al) and ak in unique_char_alias:
                terms.add(ak)
        for mk, owner_cid in unique_char_moniker.items():
            if owner_cid == cid and len(mk) >= 5 and not is_stopword_only(mk):
                terms.add(mk)
        if terms:
            # Sort longest first
            alt = "|".join(re.escape(t) for t in sorted(terms, key=len, reverse=True))
            pat = re.compile(rf"(?<![a-z0-9])(?:{alt})(?![a-z0-9])")
            safe_caption_patterns.append((pat, cid, c_games))

    for it in normalized_items:
        iid = it["id"]
        igame = it["game"]
        hay = fold_key(it["name"] + " " + it["caption"])
        for pat, cid, c_games in safe_caption_patterns:
            if igame not in c_games and not char_by_id[cid]["is_multi_game"]:
                continue
            if pat.search(hay):
                link_char_item(cid, iid)

    # 8d. Dialogue speaker <-> Character links
    char_to_speakers: Dict[str, List[str]] = defaultdict(list)
    speaker_by_name_fold: Dict[str, List[str]] = defaultdict(list)
    for sp in speakers_norm:
        speaker_by_name_fold[fold_key(sp["speaker_name"])].append(sp["speaker_id"])
        no_p_sp = fold_key(re.sub(r"\s*\[[^\]]*\]\s*|\s*\([^)]*\)\s*", " ", sp["speaker_name"]))
        if no_p_sp:
            speaker_by_name_fold[no_p_sp].append(sp["speaker_id"])
        cid = sp["character_id"]
        if not cid:
            res = resolve_entity_chip(no_p_sp or sp["speaker_name"])
            if res and res["kind"] == "character":
                cid = res["id"]
                sp["character_id"] = cid
        if cid and cid in char_by_id:
            if sp["speaker_id"] not in char_to_speakers[cid]:
                char_to_speakers[cid].append(sp["speaker_id"])

    # 8e. Story chapters, Mysteries & Endings -> Character links + Citation resolution
    char_to_chapters: Dict[str, List[str]] = defaultdict(list)
    char_to_mysteries: Dict[str, List[str]] = defaultdict(list)
    char_to_endings: Dict[str, List[str]] = defaultdict(list)
    # Bind each card to one record. Reused names (e.g. Cinders of a Lord)
    # cannot disambiguate game, variant or speaker. Fail closed on stale IDs.
    speakers_by_id = {sp["speaker_id"]: sp for sp in speakers_norm}

    def normalized(text: str) -> str:
        return "".join(ch for ch in text.casefold() if ch.isalnum())

    def verify_card(card, owner):
        rid = card["record_id"]
        item = item_by_id.get(rid)
        speaker = speakers_by_id.get(rid)
        record = item or speaker
        target = f"{owner} / {rid}"
        if not record or record["game"] != card["game"]:
            errors.append(f"Unknown citation or wrong game: {target}")
            return
        label = card.get("source") or card.get("source_name") or card.get("speaker")
        if label != (item["name"] if item else speaker["speaker_name"]):
            errors.append(f"Stale citation label: {target} ({label})")
        needle = normalized(card["quote"])
        if not needle:
            errors.append(f"Empty quote: {target}")
            return
        if item:
            if not any(needle in normalized(item[key]) for key in ("caption", "info")):
                errors.append(f"Passage absent from item: {target}")
            card.update(kind="item", variant=item["variant_label"],
                        is_cut=bool(re.search(r"cut|unused|alpha|network test", item["variant_label"], re.I)))
            return
        lines = [line for section in speaker["sections"] for line in section["lines"]]
        fragments = [normalized(line["text"]) for line in lines]
        offset = "".join(fragments).find(needle)
        if offset < 0:
            errors.append(f"Passage absent from transcript: {target}")
            return
        cursor = 0
        hits = []
        for index, fragment in enumerate(fragments):
            if cursor < offset + len(needle) and cursor + len(fragment) > offset:
                hits.append(index)
            cursor += len(fragment)
        # Track order rather than assuming FMG IDs increase, e.g. interleaved voices.
        first, last = hits[0], hits[-1]
        card.update(kind="dialogue", line_start=lines[first]["fmg_id"],
                    line_end=lines[last]["fmg_id"], line_index=first,
                    is_cut=speaker["is_cut"])

    for person in merged_characters:
        for quote in person["iconic_quotes"]:
            verify_card(quote, person["id"])

    for era in eras_norm:
        for ch in era["chapters"]:
            for fig in ch["key_figures"]:
                res = entity_chip_map.get(fig)
                if res and res["kind"] == "character":
                    if ch["id"] not in char_to_chapters[res["id"]]:
                        char_to_chapters[res["id"]].append(ch["id"])
            for ct in ch["citations"]:
                verify_card(ct, ch["id"])

    for mys in mysteries_norm:
        if mys["evidence"] not in {"Confirmed", "Strongly supported", "Interpretation", "Unresolved"} or not (
            mys["answer_short"] and mys["counterpoint"] and 1 <= mys["lead_source"] <= len(mys["primary_proofs"])
        ):
            errors.append(f"Missing editorial assessment: {mys['id']}")
        hay_mys = fold_key(mys["title"] + " " + mys["question"] + " " + " ".join(mys["synthesis"]))
        for pat, cid, _ in safe_caption_patterns:
            if pat.search(hay_mys):
                if mys["id"] not in char_to_mysteries[cid]:
                    char_to_mysteries[cid].append(mys["id"])
        for pr in mys["primary_proofs"]:
            verify_card(pr, mys["id"])

    for end in endings_norm:
        hay_end = fold_key(
            end["name"]
            + " "
            + end["patron_or_architect"]
            + " "
            + end["summary"]
            + " "
            + " ".join(end["lore_analysis"])
            + " "
            + " ".join(t["speaker"] for t in end["verbatim_transcript"])
        )
        for pat, cid, c_games in safe_caption_patterns:
            if end["game"] in c_games or char_by_id[cid]["is_multi_game"]:
                if pat.search(hay_end) and end["id"] not in char_to_endings[cid]:
                    char_to_endings[cid].append(end["id"])

    for frc in forces_norm:
        for ct in frc["citations"]:
            verify_card(ct, frc["id"])

    # 8f. Cross-Trilogy Connected Figures & Lineage Bonds per Character (100% Coverage Guarantee)
    char_to_related_chars: Dict[str, List[Dict[str, str]]] = defaultdict(list)
    seen_rel_pairs: Dict[str, Set[str]] = defaultdict(set)

    def add_char_bond(src_id: str, tgt_id: str, rel_label: str = "", direction: str = "ref", max_bonds: int = 12) -> None:
        if src_id == tgt_id or src_id not in char_by_id or tgt_id not in char_by_id:
            return
        if tgt_id in seen_rel_pairs[src_id] or len(char_to_related_chars[src_id]) >= max_bonds:
            return
        seen_rel_pairs[src_id].add(tgt_id)
        char_to_related_chars[src_id].append({"id": tgt_id, "relation": rel_label, "dir": direction})

    # Tier 1: Curated cross-trilogy convoluted-lore bonds (bidirectional)
    for id_a, id_b, rel_lbl in CURATED_CROSS_TRILOGY_BONDS:
        add_char_bond(id_a, id_b, rel_lbl, "ref")
        add_char_bond(id_b, id_a, rel_lbl, "ref")

    # Tier 2: Lineage graph edges (bidirectional with directional arrow)
    for ed in lg_edges_norm:
        s_id, t_id, rel = ed["source"], ed["target"], ed["relation"]
        add_char_bond(s_id, t_id, rel, "out")
        add_char_bond(t_id, s_id, rel, "in")

    # Tier 3: Full dossier prose mentions (lineage + summary + biography + quest_or_encounter)
    for ch in merged_characters:
        cid = ch["id"]
        bio_txt = " ".join(" ".join(sec["paragraphs"]) for sec in ch["biography"])
        quest_txt = " ".join(ch["quest_or_encounter"])
        hay_full = fold_key(f"{ch['lineage']} {ch['summary']} {bio_txt} {quest_txt}")
        for pat, other_cid, _ in safe_caption_patterns:
            if len(char_to_related_chars[cid]) >= 10:
                break
            if other_cid == cid or other_cid in seen_rel_pairs[cid]:
                continue
            if pat.search(hay_full):
                add_char_bond(cid, other_cid, "", "ref")

    # Tier 4: Co-chronicled figures in Story Chapters, Covenants/Factions, Forces & Regions
    def link_peer_group(char_ids: List[str], label_hint: str) -> None:
        valid = [x for x in char_ids if x in char_by_id]
        for a in valid:
            if len(char_to_related_chars[a]) >= 6:
                continue
            for b in valid:
                if a != b and len(char_to_related_chars[a]) < 6:
                    add_char_bond(a, b, label_hint, "ref")

    for fac in factions_norm:
        l_ids = [entity_chip_map[x]["id"] for x in fac["leaders"] if x in entity_chip_map and entity_chip_map[x]["kind"] == "character"]
        link_peer_group(l_ids, fac["name"])
    for frc in forces_norm:
        c_ids = [entity_chip_map[x]["id"] for x in frc["champions_and_vassals"] if x in entity_chip_map and entity_chip_map[x]["kind"] == "character"]
        link_peer_group(c_ids, frc["name"])
    for era in eras_norm:
        for chp in era["chapters"]:
            f_ids = [entity_chip_map[x]["id"] for x in chp["key_figures"] if x in entity_chip_map and entity_chip_map[x]["kind"] == "character"]
            link_peer_group(f_ids, "Co-Chronicled")
    for reg in regions_norm:
        r_ids = [entity_chip_map[x]["id"] for x in reg["key_bosses_and_npcs"] if x in entity_chip_map and entity_chip_map[x]["kind"] == "character"]
        link_peer_group(r_ids, reg["name"])

    # Tier 5: Shared signature relics or shared affiliation/category fallback so 100% of dossiers have >=2 bonds
    chars_by_affil: Dict[str, List[str]] = defaultdict(list)
    chars_by_cat: Dict[str, List[str]] = defaultdict(list)
    for ch in merged_characters:
        chars_by_cat[ch["category"]].append(ch["id"])
        for af in ch["affiliations"]:
            chars_by_affil[fold_key(af)].append(ch["id"])

    for ch in merged_characters:
        cid = ch["id"]
        if len(char_to_related_chars[cid]) < 2:
            for iid in char_to_items.get(cid, []):
                for peer_cid in item_to_chars.get(iid, []):
                    if len(char_to_related_chars[cid]) < 4:
                        add_char_bond(cid, peer_cid, item_by_id[iid]["name"], "ref")
        if len(char_to_related_chars[cid]) < 2:
            for af in ch["affiliations"]:
                for peer_cid in chars_by_affil.get(fold_key(af), []):
                    if len(char_to_related_chars[cid]) < 4:
                        add_char_bond(cid, peer_cid, af, "ref")
        if len(char_to_related_chars[cid]) < 2:
            for peer_cid in chars_by_cat.get(ch["category"], []):
                if len(char_to_related_chars[cid]) < 3:
                    add_char_bond(cid, peer_cid, ch["primary_game"], "ref")

    unlinked_chars = [c["id"] for c in merged_characters if not char_to_related_chars.get(c["id"])]
    if unlinked_chars and strict:
        errors.append(f"Characters missing Connected Figures bonds: {unlinked_chars}")

    # -------------------------------------------------------------------------
    # 9. Report Errors / Strict Check Gate
    # -------------------------------------------------------------------------
    if warnings:
        print(f"[WARN] {len(warnings)} non-fatal warning(s):")
        for w in warnings[:20]:
            print("  -", w)

    if errors:
        print(f"[ERROR] {len(errors)} validation defect(s) detected:", file=sys.stderr)
        for e in errors[:50]:
            print("  -", e, file=sys.stderr)
        if strict:
            return 1

    # -------------------------------------------------------------------------
    # 10. Assemble & Write the 7 Static JS Bundles
    # -------------------------------------------------------------------------
    counts_by_game = {
        g: {
            "characters": sum(1 for c in merged_characters if g in c["games"]),
            "items": sum(1 for i in normalized_items if i["game"] == g),
            "loading_screens": sum(1 for l in normalized_loading if l["game"] == g),
            "speakers": sum(1 for s in speakers_norm if s["game"] == g),
            "dialogue_lines": sum(s["line_count"] for s in speakers_norm if s["game"] == g),
            "chapters": sum(1 for e in eras_norm for c in e["chapters"] if g in c["games"]),
            "mysteries": sum(1 for m in mysteries_norm if g in m["games"]),
            "endings": sum(1 for e in endings_norm if g in e["games"]),
            "regions": sum(1 for r in regions_norm if g in r["games"]),
        }
        for g in CANONICAL_GAMES
    }

    repo_root = data_dir.parent
    media_dir = data_dir / "media"
    media_valid_ids: Dict[str, Set[str]] = {
        "places": {r["id"] for r in regions_norm},
        "characters": {c["id"] for c in merged_characters},
        "items": {i["id"] for i in normalized_items} | {l["id"] for l in normalized_loading},
    }
    media_payload: Dict[str, Any] = {
        "places": {},
        "characters": {},
        "items": {},
        "meta": {"places": 0, "characters": 0, "items": 0, "total_images": 0},
    }
    media_errors: List[str] = []
    for section, valid_set in media_valid_ids.items():
        manifest_paths = sorted(media_dir.glob(f"{section}*.json")) if media_dir.exists() else []
        if not manifest_paths:
            continue
        compiled_section: Dict[str, List[Dict[str, Any]]] = {}
        for manifest_path in manifest_paths:
            raw_manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
            entries = raw_manifest.get("entries", {})
            if not isinstance(entries, dict):
                media_errors.append(f"{manifest_path.name}: 'entries' must be an object")
                continue
            for entity_id, rec in entries.items():
                if entity_id not in valid_set:
                    media_errors.append(f"media/{manifest_path.name}: unknown entity id '{entity_id}'")
                    continue
                raw_imgs = rec.get("images", []) if isinstance(rec, dict) else rec
                if not isinstance(raw_imgs, list) or not raw_imgs:
                    continue
                norm_imgs: List[Dict[str, Any]] = []
                for idx_img, img in enumerate(raw_imgs):
                    rel_file = str(img.get("file", "")).replace("\\", "/").strip()
                    alt = str(img.get("alt", "")).strip()
                    source_url = str(img.get("source_url", "")).strip()
                    if not rel_file:
                        media_errors.append(f"media/{manifest_path.name}:{entity_id}[{idx_img}]: missing 'file'")
                        continue
                    disk_path = repo_root / rel_file
                    if not disk_path.exists() or disk_path.stat().st_size == 0:
                        media_errors.append(f"media/{manifest_path.name}:{entity_id}[{idx_img}]: missing/empty file '{rel_file}'")
                        continue
                    if not alt:
                        media_errors.append(f"media/{manifest_path.name}:{entity_id}[{idx_img}]: missing 'alt'")
                    if not source_url:
                        media_errors.append(f"media/{manifest_path.name}:{entity_id}[{idx_img}]: missing 'source_url'")
                    entry_obj: Dict[str, Any] = {
                        "file": rel_file,
                        "alt": alt,
                        "caption": str(img.get("caption", "")).strip(),
                        "game": str(img.get("game", "")).strip(),
                        "source_name": str(img.get("source_name", "")).strip(),
                        "source_url": source_url,
                        "kind": str(img.get("kind", "screenshot")).strip(),
                    }
                    if img.get("label"):
                        entry_obj["label"] = str(img["label"]).strip()
                    if img.get("position"):
                        entry_obj["position"] = str(img["position"]).strip()
                    if img.get("width") and img.get("height"):
                        entry_obj["width"] = int(img["width"])
                        entry_obj["height"] = int(img["height"])
                    norm_imgs.append(entry_obj)
                if norm_imgs:
                    if entity_id in compiled_section:
                        media_errors.append(f"media/{manifest_path.name}: duplicate entity id '{entity_id}'")
                        continue
                    compiled_section[entity_id] = norm_imgs
                    media_payload["meta"]["total_images"] += len(norm_imgs)
        media_payload[section] = compiled_section
        media_payload["meta"][section] = len(compiled_section)

    if media_errors and strict:
        raise ValueError("Media manifest validation failed:\n  - " + "\n  - ".join(media_errors))
    elif media_errors:
        print("[WARN] Media manifest issues:\n  - " + "\n  - ".join(media_errors), file=sys.stderr)

    bundles = {
        "ds_media.js": ("media", media_payload),
        "ds_story.js": (
            "story",
            {
                "overview": overview_norm,
                "eras": eras_norm,
                "mysteries_resolved": mysteries_norm,
                "meta": {
                    "era_count": len(eras_norm),
                    "chapter_count": total_chapters,
                    "mystery_count": len(mysteries_norm),
                },
            },
        ),
        "ds_characters.js": (
            "characters",
            {
                "meta": {
                    "total_characters": len(merged_characters),
                    "multi_game_characters": sum(1 for c in merged_characters if c["is_multi_game"]),
                },
                "characters": merged_characters,
            },
        ),
        "ds_endings.js": (
            "endings",
            {
                "meta": {"total_endings": len(endings_norm)},
                "endings": endings_norm,
            },
        ),
        "ds_world.js": (
            "world",
            {
                "outer_gods_and_divine_forces": forces_norm,
                "factions_and_orders": factions_norm,
                "regions": regions_norm,
                "lineage_graph": {
                    "nodes": lg_nodes_norm,
                    "edges": lg_edges_norm,
                },
                "gazetteer": {
                    "npcs": npcs_gaz,
                    "places": places_gaz,
                    "bonfires": bonfires_gaz,
                },
            },
        ),
        "ds_items.js": (
            "items",
            {
                "meta": {
                    "total_items": len(normalized_items),
                    "loading_screens_count": len(normalized_loading),
                    "continuity_groups_count": len(clean_continuity_groups),
                },
                "items": normalized_items,
                "loading_screens": normalized_loading,
                "continuity_groups": clean_continuity_groups,
            },
        ),
        "ds_dialogue.js": (
            "dialogue",
            {
                "meta": {
                    "total_speakers": len(speakers_norm),
                    "total_lines": total_dialogue_lines,
                },
                "speakers": speakers_norm,
            },
        ),
        "ds_xref.js": (
            "xref",
            {
                "built_at": datetime.datetime.now(datetime.timezone.utc).isoformat(),
                "counts_by_game": counts_by_game,
                "totals": {
                    "characters": len(merged_characters),
                    "multi_game_characters": sum(1 for c in merged_characters if c["is_multi_game"]),
                    "items": len(normalized_items),
                    "loading_screens": len(normalized_loading),
                    "continuity_groups": len(clean_continuity_groups),
                    "speakers": len(speakers_norm),
                    "dialogue_lines": total_dialogue_lines,
                    "eras": len(eras_norm),
                    "chapters": total_chapters,
                    "mysteries": len(mysteries_norm),
                    "endings": len(endings_norm),
                    "forces": len(forces_norm),
                    "factions": len(factions_norm),
                    "regions": len(regions_norm),
                    "lineage_nodes": len(lg_nodes_norm),
                    "lineage_edges": len(lg_edges_norm),
                },
                "entity_chip_map": entity_chip_map,
                "location_chip_map": location_chip_map,
                "char_to_items": dict(char_to_items),
                "item_to_chars": dict(item_to_chars),
                "char_to_speakers": dict(char_to_speakers),
                "char_to_chapters": dict(char_to_chapters),
                "char_to_mysteries": dict(char_to_mysteries),
                "char_to_endings": dict(char_to_endings),
                "char_to_related_chars": dict(char_to_related_chars),
                "item_by_fmg": {k: v for k, v in item_by_fmg.items()},
                "npc_by_fmg": {k: v for k, v in npc_by_fmg.items()},
            },
        ),
    }

    if dry_run:
        print(
            f"[DRY-RUN OK] Verified {len(merged_characters)} characters, "
            f"{len(normalized_items)} items (+{len(normalized_loading)} loading lore), "
            f"{len(clean_continuity_groups)} continuity groups, "
            f"{total_dialogue_lines} dialogue lines across {len(speakers_norm)} speakers, "
            f"{len(eras_norm)} eras / {total_chapters} chapters, "
            f"{len(mysteries_norm)} mysteries, {len(endings_norm)} endings, "
            f"{len(lg_nodes_norm)} lineage nodes / {len(lg_edges_norm)} edges, "
            f"{len(entity_chip_map)} resolved chips ({len(unresolved_chips)} unresolved)."
        )
        return 0

    total_bytes = 0
    print("Compiled First Flame Codex static bundles:")
    for fname, (key, payload) in bundles.items():
        sz = write_js_bundle(out_dir / fname, key, payload)
        total_bytes += sz
        print(f"  - {fname:<18} {sz / 1024:8.1f} KB")
    print(
        f"Total bundle size: {total_bytes / (1024 * 1024):.2f} MB | "
        f"Characters: {len(merged_characters)} | Items: {len(normalized_items)} (+{len(normalized_loading)} loading) | "
        f"Continuity Groups: {len(clean_continuity_groups)} | Dialogue Lines: {total_dialogue_lines} | "
        f"Chips Resolved: {len(entity_chip_map)} ({len(unresolved_chips)} unresolved)"
    )
    return 0


def main() -> int:
    repo_root = Path(__file__).resolve().parent.parent
    parser = argparse.ArgumentParser(description="Compile Dark Souls Trilogy offline JS bundles.")
    parser.add_argument("--data-dir", type=Path, default=repo_root / "data", help="Input JSON data directory")
    parser.add_argument("--out-dir", type=Path, default=repo_root / "assets" / "data", help="Output JS bundle directory")
    parser.add_argument("--strict", action="store_true", help="Fail on any cross-reference or hygiene defect")
    parser.add_argument("--dry-run", action="store_true", help="Validate without writing output JS files")
    args = parser.parse_args()
    return compile_site(args.data_dir, args.out_dir, strict=args.strict, dry_run=args.dry_run)


if __name__ == "__main__":
    sys.exit(main())
