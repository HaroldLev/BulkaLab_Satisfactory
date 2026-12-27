#!/usr/bin/env python3
"""Generate the production-calculator dataset from official Satisfactory Docs.

The game installation is read only. No third-party Python package is required.
"""

from __future__ import annotations

import argparse
import json
import re
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

FLUID_FORMS = {"RF_LIQUID", "RF_GAS"}
RAW_RESOURCES = [
    "Desc_Coal_C",
    "Desc_LiquidOil_C",
    "Desc_NitrogenGas_C",
    "Desc_OreBauxite_C",
    "Desc_OreCopper_C",
    "Desc_OreGold_C",
    "Desc_OreIron_C",
    "Desc_OreUranium_C",
    "Desc_RawQuartz_C",
    "Desc_SAM_C",
    "Desc_Stone_C",
    "Desc_Sulfur_C",
    "Desc_Water_C",
]
STACK_SIZES = {
    "SS_ONE": 1,
    "SS_SMALL": 20,
    "SS_MEDIUM": 100,
    "SS_BIG": 200,
    "SS_HUGE": 500,
    "SS_FLUID": 1000,
}
CLASS_REF_RE = re.compile(r"([A-Za-z0-9_]+_C)")
IO_RE = re.compile(r'ItemClass="([^"]+)"\s*,\s*Amount=([0-9]+(?:\.[0-9]+)?)')
PREFIX_RE = re.compile(r"^(?:Alternate|Alternative)\s*:\s*", re.IGNORECASE)


def load_docs(path: Path) -> list[dict[str, Any]]:
    return json.loads(path.read_text(encoding="utf-16"))


def flatten_classes(groups: list[dict[str, Any]]) -> dict[str, dict[str, Any]]:
    classes: dict[str, dict[str, Any]] = {}
    for group in groups:
        for entry in group.get("Classes", []):
            name = entry.get("ClassName")
            if not name:
                continue
            if name not in classes:
                classes[name] = dict(entry)
                continue
            # Docs can repeat a class in several groups. Preserve the first
            # complete value and only fill missing fields from later entries.
            for key, value in entry.items():
                if key not in classes[name] or classes[name][key] in (None, "", []):
                    classes[name][key] = value
    return classes


def class_from_path(path: str) -> str | None:
    match = re.search(r"([A-Za-z0-9_]+_C)'?$", path)
    return match.group(1) if match else None


def parse_io(value: str | None) -> list[dict[str, Any]]:
    result: list[dict[str, Any]] = []
    for path, raw_amount in IO_RE.findall(value or ""):
        class_name = class_from_path(path)
        if class_name:
            result.append({"item": class_name, "amount": float(raw_amount)})
    return result


def parse_refs(value: str | None) -> list[str]:
    return CLASS_REF_RE.findall(value or "")


def number(value: Any, default: float = 0.0) -> float:
    try:
        return float(value)
    except (TypeError, ValueError):
        return default


def flag(value: Any) -> bool:
    """Docs booleans are exported as the strings "True" / "False"."""
    return str(value).strip().lower() == "true"


def clean_name(value: str) -> str:
    return PREFIX_RE.sub("", value or "").strip()


def normalized_name(value: str) -> str:
    return re.sub(r"[^a-z0-9]", "", (value or "").lower())


def compact_number(value: float) -> int | float:
    rounded = round(value, 6)
    return int(rounded) if rounded.is_integer() else rounded


def is_item_descriptor(entry: dict[str, Any]) -> bool:
    return bool(
        entry.get("mDisplayName")
        and entry.get("mStackSize")
        and entry.get("mForm")
    )


def is_production_building(class_name: str, classes: dict[str, dict[str, Any]]) -> bool:
    entry = classes.get(class_name, {})
    return bool(
        class_name.startswith("Build_")
        and entry.get("mDisplayName")
        and (
            entry.get("mManufacturingSpeed") is not None
            or entry.get("mPowerConsumption") is not None
        )
    )


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--docs-dir",
        type=Path,
        default=Path(r"C:\Program Files\Epic Games\Satisfactory\CommunityResources\Docs"),
    )
    parser.add_argument("--project-root", type=Path, default=Path(__file__).resolve().parents[1])
    parser.add_argument("--output", type=Path)
    args = parser.parse_args()

    project = args.project_root.resolve()
    output = args.output or project / "src" / "data" / "production-data.json"
    en_classes = flatten_classes(load_docs(args.docs_dir / "en-US.json"))
    fr_classes = flatten_classes(load_docs(args.docs_dir / "fr.json"))

    # Somersloop (Desc_WAT1_C) is a PST_ProductionBoost shard: each one adds
    # mExtraProductionBoost to the building's output multiplier, scaled by the
    # building's mProductionShardBoostMultiplier. Buildings that do not
    # override their slot size (mOverrideProductionShardSlotSize=False) use the
    # game default of 1 slot at boost 1.0, so filling every slot always doubles
    # the output (1x1.0, 2x0.5, 4x0.25). Buildings with
    # mCanChangeProductionBoost=False (miners, packagers, generators...) cannot
    # be amplified at all. The boost multiplies outputs only: ingredient
    # consumption per cycle is unchanged, while power draw scales with
    # boost^mProductionBoostPowerConsumptionExponent (2.0 in the Docs).
    somersloop_entry = en_classes.get("Desc_WAT1_C", {})
    somersloop_extra_boost = number(somersloop_entry.get("mExtraProductionBoost"), 1.0) or 1.0

    current_items = json.loads((project / "src" / "data" / "items.json").read_text(encoding="utf-8"))
    current_buildings = json.loads((project / "src" / "data" / "buildings.json").read_text(encoding="utf-8"))

    def current_lookup(entries: list[dict[str, Any]]) -> tuple[dict[str, dict[str, Any]], dict[str, dict[str, Any]]]:
        by_class = {entry.get("className"): entry for entry in entries if entry.get("className")}
        by_name = {normalized_name(entry.get("name", "")): entry for entry in entries}
        return by_class, by_name

    current_items_by_class, current_items_by_name = current_lookup(current_items)
    current_buildings_by_class, current_buildings_by_name = current_lookup(current_buildings)

    def existing_icon(class_name: str, english_name: str, kind: "items" | "buildings") -> str | None:
        candidate = project / "public" / "assets" / "icons" / kind / f"{class_name}.webp"
        if candidate.exists():
            return "/" + candidate.relative_to(project / "public").as_posix()
        by_class, by_name = (
            (current_items_by_class, current_items_by_name)
            if kind == "items"
            else (current_buildings_by_class, current_buildings_by_name)
        )
        current = by_class.get(class_name) or by_name.get(normalized_name(english_name))
        return current.get("icon") if current else None

    alternate_recipes: set[str] = set()
    recipe_tiers: dict[str, int] = {}
    for entry in en_classes.values():
        display_name = entry.get("mDisplayName", "")
        unlocks = entry.get("mUnlocks", [])
        if not isinstance(unlocks, list):
            continue
        unlocked: list[str] = []
        for unlock in unlocks:
            if isinstance(unlock, dict):
                unlocked.extend(parse_refs(unlock.get("mRecipes")))
        tier = int(number(entry.get("mTechTier"), 0))
        for recipe in unlocked:
            recipe_tiers[recipe] = max(recipe_tiers.get(recipe, 0), tier)
            if display_name.lower().startswith("alternate:"):
                alternate_recipes.add(recipe)

    recipes: list[dict[str, Any]] = []
    skipped_incomplete = 0
    for class_name, entry in sorted(en_classes.items()):
        if not class_name.startswith("Recipe_"):
            continue
        ingredients = parse_io(entry.get("mIngredients"))
        products = parse_io(entry.get("mProduct"))
        produced_in = parse_refs(entry.get("mProducedIn"))
        building_options = [
            building for building in produced_in
            if is_production_building(building, en_classes)
        ]
        duration = number(entry.get("mManufactoringDuration"))
        if not ingredients or not products or not building_options or duration <= 0:
            continue
        referenced_items = [io["item"] for io in ingredients + products]
        if any(
            item not in en_classes or not is_item_descriptor(en_classes[item])
            for item in referenced_items
        ):
            skipped_incomplete += 1
            continue

        def normalize(io: dict[str, Any]) -> dict[str, Any]:
            amount = io["amount"]
            if en_classes[io["item"]].get("mForm") in FLUID_FORMS:
                amount /= 1000.0
            return {"item": io["item"], "amount": compact_number(amount)}

        english_name = clean_name(entry.get("mDisplayName", class_name))
        french_entry = fr_classes.get(class_name, {})
        french_name = clean_name(french_entry.get("mDisplayName") or english_name)
        primary_building = en_classes[building_options[0]]
        variable_power = bool(
            number(primary_building.get("mPowerConsumption")) == 0
            and number(primary_building.get("mEstimatedMaximumPowerConsumption")) > 0
        )
        recipe: dict[str, Any] = {
            "id": class_name,
            "name": english_name,
            "nameFr": french_name,
            "building": building_options[0],
            "buildingOptions": building_options,
            "inputs": [normalize(io) for io in ingredients],
            "outputs": [normalize(io) for io in products],
            "time": compact_number(duration),
            "alternate": class_name.startswith("Recipe_Alternate_") or class_name in alternate_recipes,
            "tier": recipe_tiers.get(class_name, 0),
        }
        if variable_power:
            # Variable buildings ramp linearly during each craft. At 100%,
            # the average draw is constant + factor / 2 (wiki-confirmed for
            # the Converter: 100..400 MW, 250 MW average).
            constant = number(entry.get("mVariablePowerConsumptionConstant"))
            factor = number(entry.get("mVariablePowerConsumptionFactor"))
            recipe["variablePower"] = True
            recipe["powerMin"] = compact_number(constant)
            recipe["powerMax"] = compact_number(constant + factor)
            recipe["powerAverage"] = compact_number(constant + factor / 2)
        recipes.append(recipe)

    # Extra item referenced by the calculator UI (Somersloop) even though no
    # production recipe consumes or produces it. The AWESOME coupon descriptor
    # is not exported in the Docs, so coupon costs stay UI text only.
    extra_items = {"Desc_WAT1_C"}
    used_items = sorted({io["item"] for recipe in recipes for io in recipe["inputs"] + recipe["outputs"]} | extra_items)
    used_buildings = sorted({building for recipe in recipes for building in recipe["buildingOptions"]})

    items: list[dict[str, Any]] = []
    missing_item_icons = 0
    for class_name in used_items:
        entry = en_classes[class_name]
        english_name = entry.get("mDisplayName", class_name)
        french_entry = fr_classes.get(class_name, {})
        form = entry.get("mForm", "RF_SOLID")
        is_fluid = form in FLUID_FORMS
        energy_value = number(entry.get("mEnergyValue"))
        current = current_items_by_class.get(class_name) or current_items_by_name.get(normalized_name(english_name), {})
        icon = existing_icon(class_name, english_name, "items")
        if not icon:
            missing_item_icons += 1
        item: dict[str, Any] = {
            "id": class_name,
            "className": class_name,
            "name": english_name,
            "nameFr": french_entry.get("mDisplayName") or english_name,
            "category": (
                "raw" if class_name in RAW_RESOURCES
                else "fluid" if is_fluid
                else "fuel" if energy_value > 0
                else "component"
            ),
            "tier": 0,
            "stackSize": int(number(entry.get("mCachedStackSize"), STACK_SIZES.get(entry.get("mStackSize"), 1))),
            "isFluid": is_fluid,
            "color": current.get("color") or ("#38bdf8" if is_fluid else "#ff9f43"),
        }
        if icon:
            item["icon"] = icon
        if energy_value:
            item["energyValue"] = compact_number(energy_value)
        items.append(item)

    buildings: list[dict[str, Any]] = []
    missing_building_icons = 0
    for class_name in used_buildings:
        entry = en_classes[class_name]
        english_name = entry.get("mDisplayName", class_name)
        french_entry = fr_classes.get(class_name, {})
        current = current_buildings_by_class.get(class_name) or current_buildings_by_name.get(normalized_name(english_name), {})
        icon = existing_icon(class_name, english_name, "buildings")
        if not icon:
            missing_building_icons += 1
        building: dict[str, Any] = {
            "id": class_name,
            "className": class_name,
            "name": english_name,
            "nameFr": french_entry.get("mDisplayName") or english_name,
            "power": compact_number(number(entry.get("mPowerConsumption"))),
            "craftSpeed": compact_number(number(entry.get("mManufacturingSpeed"), 1) or 1),
        }
        # Power draw = base * clock^powerExponent * outputBoost^boostPowerExponent
        # (Docs 1.2.5.3: 1.321929 = log2(2.5) for production buildings, 2.0 for
        # the production boost). Overclock shards (PST_Overclock) each add
        # mExtraPotential=0.5 to the max clock, 3 shards max -> 250%.
        building["powerExponent"] = compact_number(number(entry.get("mPowerConsumptionExponent"), 1.321929) or 1.321929)
        building["boostPowerExponent"] = compact_number(number(entry.get("mProductionBoostPowerConsumptionExponent"), 2.0) or 2.0)
        if flag(entry.get("mCanChangeProductionBoost")):
            override_slots = flag(entry.get("mOverrideProductionShardSlotSize"))
            slots = int(number(entry.get("mProductionShardSlotSize"))) if override_slots else 1
            boost_multiplier = number(entry.get("mProductionShardBoostMultiplier"), 1.0) if override_slots else 1.0
            building["somersloopSlots"] = slots
            building["somersloopBoost"] = compact_number(boost_multiplier * somersloop_extra_boost)
        else:
            building["somersloopSlots"] = 0
        estimated_max = number(entry.get("mEstimatedMaximumPowerConsumption"))
        if number(entry.get("mPowerConsumption")) == 0 and estimated_max > 0:
            building["variablePower"] = True
            building["powerMin"] = compact_number(number(entry.get("mEstimatedMininumPowerConsumption")))
            building["powerMax"] = compact_number(estimated_max)
        if icon:
            building["icon"] = icon
        buildings.append(building)

    item_ids = {item["id"] for item in items}
    building_ids = {building["id"] for building in buildings}
    assert len(item_ids) == len(items), "Duplicate production item ids"
    assert len(building_ids) == len(buildings), "Duplicate production building ids"
    assert len({recipe["id"] for recipe in recipes}) == len(recipes), "Duplicate recipe ids"
    for recipe in recipes:
        assert recipe["building"] in building_ids
        assert all(io["item"] in item_ids and io["amount"] > 0 for io in recipe["inputs"] + recipe["outputs"])
    for entry in items + buildings:
        icon = entry.get("icon")
        if icon:
            assert icon.startswith("/assets/") and not icon.startswith("/public/"), (entry["id"], icon)

    plastic = next((recipe for recipe in recipes if recipe["id"] == "Recipe_Plastic_C"), None)
    if plastic:
        assert plastic["inputs"] == [{"item": "Desc_LiquidOil_C", "amount": 3}], plastic["inputs"]
        assert {"item": "Desc_HeavyOilResidue_C", "amount": 1} in plastic["outputs"]
    recycled = next((recipe for recipe in recipes if recipe["id"] == "Recipe_Alternate_Plastic_1_C"), None)
    if recycled:
        assert recycled["alternate"] is True
        assert any(io["item"] == "Desc_Plastic_C" for io in recycled["outputs"]), recycled["outputs"]
        assert any(io["item"] == "Desc_Rubber_C" for io in recycled["inputs"]), recycled["inputs"]

    data = {
        "meta": {
            "gameVersion": "1.2.5.3",
            "generatedAt": datetime.now(timezone.utc).isoformat(),
            "source": "Satisfactory CommunityResources/Docs en-US.json + fr.json",
            "counts": {
                "items": len(items),
                "recipes": len(recipes),
                "alternateRecipes": sum(1 for recipe in recipes if recipe["alternate"]),
                "buildings": len(buildings),
            },
            "skippedIncomplete": skipped_incomplete,
            "missingItemIcons": missing_item_icons,
            "missingBuildingIcons": missing_building_icons,
        },
        "rawResources": RAW_RESOURCES,
        "items": items,
        "recipes": recipes,
        "buildings": buildings,
    }
    output.parent.mkdir(parents=True, exist_ok=True)
    output.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(data["meta"], ensure_ascii=False, indent=2))
    print(f"Written: {output} ({output.stat().st_size / 1024:.1f} KiB)")


if __name__ == "__main__":
    main()
