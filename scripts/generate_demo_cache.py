from __future__ import annotations

import json
import math
import time
from pathlib import Path

import requests
from shapely.geometry import LineString, shape
from shapely.strtree import STRtree

ROOT = Path(__file__).resolve().parents[1]
DATA_DIR = ROOT / "public" / "data"
OUT_CACHE = DATA_DIR / "demo_routes.json"

USER_AGENT = (
    "GeoAlertaEscolarCajamarca/1.0 "
    "(UNC-SIG-Academic-Project; contact: geoalerta-unc@cajamarca.edu.pe)"
)

WALK_SPEED = {"Inicial": 2.5, "Primaria": 3.5, "Secundaria": 4.5, "Otro": 3.5}


def haversine_m(lon1: float, lat1: float, lon2: float, lat2: float) -> float:
    r = 6371008.8  # Turf default earth radius in meters
    phi1, phi2 = math.radians(lat1), math.radians(lat2)
    dphi = math.radians(lat2 - lat1)
    dlmb = math.radians(lon2 - lon1)
    a = math.sin(dphi / 2) ** 2 + math.cos(phi1) * math.cos(phi2) * math.sin(dlmb / 2) ** 2
    return 2 * r * math.atan2(math.sqrt(a), math.sqrt(1 - a))


def route_key(lon1: float, lat1: float, lon2: float, lat2: float) -> str:
    return f"{lon1:.5f},{lat1:.5f}->{lon2:.5f},{lat2:.5f}"


def fetch_fossgis_route(
    session: requests.Session, lon1: float, lat1: float, lon2: float, lat2: float
) -> dict:
    straight_m = haversine_m(lon1, lat1, lon2, lat2)
    url = (
        f"https://routing.openstreetmap.de/routed-foot/route/v1/foot/"
        f"{lon1},{lat1};{lon2},{lat2}?overview=full&geometries=geojson"
    )
    try:
        res = session.get(url, headers={"User-Agent": USER_AGENT}, timeout=8)
        if res.ok:
            routes = res.json().get("routes") or []
            if routes:
                first = routes[0]
                dist_m = float(first["distance"])
                if straight_m * 0.85 <= dist_m <= straight_m * 3.0:
                    return {
                        "geometry": first["geometry"],
                        "distanceM": round(dist_m, 1),
                        "durationS": round(float(first["duration"]), 1),
                        "provider": "fossgis",
                    }
    except Exception:
        pass

    return {
        "geometry": {"type": "LineString", "coordinates": [[lon1, lat1], [lon2, lat2]]},
        "distanceM": round(straight_m, 1),
        "durationS": 0,
        "provider": "straight",
    }


def rank_candidates(school: dict, zones: list[dict]) -> list[dict]:
    self_safe_id = f"safe_{school['id']}"
    valid = []
    for z in zones:
        if z["id"] == self_safe_id:
            continue
        if z["dist_rio_m"] < 250 or (z["cota_m"] - school["cota_m"]) < 5:
            continue
        sm = haversine_m(school["lon"], school["lat"], z["lon"], z["lat"])
        if sm <= 3000:
            valid.append({"zone": z, "straightM": sm})
    valid.sort(key=lambda item: item["straightM"])
    return valid[:5]


def main() -> None:
    schools_fc = json.loads((DATA_DIR / "colegios.geojson").read_text(encoding="utf-8"))
    zones_fc = json.loads((DATA_DIR / "zonas_seguras.geojson").read_text(encoding="utf-8"))
    rivers_fc = json.loads((DATA_DIR / "rios.geojson").read_text(encoding="utf-8"))

    schools = [f["properties"] for f in schools_fc["features"]]
    zones = [f["properties"] for f in zones_fc["features"]]
    river_geoms = [shape(f["geometry"]) for f in rivers_fc["features"]]
    river_tree = STRtree(river_geoms)

    def crosses_river(coords: list[list[float]]) -> bool:
        line = LineString(coords)
        hits = river_tree.query(line)
        return any(line.intersects(river_geoms[idx]) for idx in hits)

    # Pick candidate emblematic schools by real criteria
    named_crit = [
        s
        for s in schools
        if len((s.get("name") or "").strip()) > 5
        and not s["name"].lower().startswith("i.e. sin nombre")
        and s["dist_rio_m"] <= 120
    ]

    def pick_one(predicate):
        matches = [s for s in named_crit if predicate(s) and len(rank_candidates(s, zones)) > 0]
        matches.sort(key=lambda s: s["dist_rio_m"])
        return matches[0] if matches else None

    c1_urbano = pick_one(lambda s: "Rafael Hoyos Rubio" in s["name"])
    c2_inicial = pick_one(
        lambda s: s["adm3_name"] == "Cajamarca" and s["nivel"] == "Inicial" and s["dist_rio_m"] >= 12
    )
    c3_jaen = pick_one(lambda s: s["adm2_name"] == "Jaen" and s["dist_rio_m"] <= 90)
    c4_chilete = pick_one(
        lambda s: s["adm3_name"] in ("Chilete", "Magdalena", "Contumaza")
    ) or pick_one(lambda s: s["adm2_name"] == "Contumaza")
    c5_llacanora = pick_one(lambda s: s["adm3_name"] in ("Llacanora", "Los Baños del Inca", "Namora"))

    # Case 6: isolated Andean rural school with 0 candidates <= 3 km
    isolated = [
        s
        for s in schools
        if s["adm3_name"] == "Cajamarca"
        and s["dist_rio_m"] <= 50
        and len(rank_candidates(s, zones)) == 0
    ]
    isolated.sort(key=lambda s: s["dist_rio_m"])
    c6_aislado = isolated[0] if isolated else None

    selected = [
        ("Caso 1 (Urbano Cajamarca - Primaria)", c1_urbano),
        ("Caso 2 (Nivel Inicial Prioritario - 2.5 km/h)", c2_inicial),
        ("Caso 3 (Cuenca Norte Amazónica - Jaén)", c3_jaen),
        ("Caso 4 (Cuenca Jequetepeque - Chilete/Contumazá)", c4_chilete),
        ("Caso 5 (Valle Interandino - Llacanora/Baños del Inca)", c5_llacanora),
        ("Caso 6 (Honestidad Técnica Rural sin candidatos ≤3 km)", c6_aislado),
    ]

    session = requests.Session()
    cached_routes: dict[str, dict] = {}
    summary_rows: list[dict] = []

    for label, school in selected:
        if not school:
            continue
        cands = rank_candidates(school, zones)
        if not cands:
            summary_rows.append(
                {
                    "case": label,
                    "id": school["id"],
                    "name": school["name"],
                    "nivel": school["nivel"],
                    "district": school["adm3_name"],
                    "province": school["adm2_name"],
                    "dist_rio_m": school["dist_rio_m"],
                    "cota_m": school["cota_m"],
                    "status": "no_candidates",
                }
            )
            continue

        evaluated = []
        for c in cands:
            z = c["zone"]
            key = route_key(school["lon"], school["lat"], z["lon"], z["lat"])
            route = fetch_fossgis_route(session, school["lon"], school["lat"], z["lon"], z["lat"])
            cached_routes[key] = route
            has_cross = crosses_river(route["geometry"]["coordinates"])
            ev = {"zone": z, "route": route, "crossesRiver": has_cross}
            evaluated.append(ev)
            time.sleep(0.35)
            if not has_cross:
                break

        without_cross = next((e for e in evaluated if not e["crossesRiver"]), None)
        best = without_cross or sorted(evaluated, key=lambda e: e["route"]["distanceM"])[0]
        speed = WALK_SPEED.get(school["nivel"], 3.5)
        walk_min = max(1, round((best["route"]["distanceM"] / 1000.0 / speed) * 60))

        summary_rows.append(
            {
                "case": label,
                "id": school["id"],
                "name": school["name"],
                "nivel": school["nivel"],
                "district": school["adm3_name"],
                "province": school["adm2_name"],
                "dist_rio_m": school["dist_rio_m"],
                "cota_m": school["cota_m"],
                "status": "only_with_river_crossing" if best["crossesRiver"] else "ok",
                "safe_zone_name": best["zone"]["name"],
                "safe_zone_cat": best["zone"]["category"],
                "safe_zone_dist_rio_m": best["zone"]["dist_rio_m"],
                "gain_m": round(best["zone"]["cota_m"] - school["cota_m"]),
                "route_distance_m": round(best["route"]["distanceM"]),
                "walk_minutes": walk_min,
                "provider": best["route"]["provider"],
            }
        )

    payload = {
        "generatedAtIso": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        "description": "Pre-verified FOSSGIS pedestrian routes for Plan B offline classroom demo",
        "routes": cached_routes,
        "cases": summary_rows,
    }
    OUT_CACHE.write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"Saved {len(cached_routes)} cached routes to {OUT_CACHE} ({OUT_CACHE.stat().st_size} bytes)")
    print(json.dumps(summary_rows, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
