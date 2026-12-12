# -*- coding: utf-8 -*-
"""Offline GIS data pipeline for GeoAlerta Escolar Cajamarca (Phase 3).

Reads strictly read-only source layers from C:\\SIG_Cajamarca_Riesgo, queries and
caches Overpass safe infrastructure for PE-CAJ (including place=square), samples
elevation from cached AWS Terrarium DEM z=12 tiles, and writes clean, lightweight
WGS84 GeoJSON files (each <= 5 MB, total <= 15 MB) into public/data/.
"""
from __future__ import annotations

from concurrent.futures import ThreadPoolExecutor, as_completed
import csv
import io
import json
import math
import re
import time
from pathlib import Path
from typing import Iterable

import geopandas as gpd
import pandas as pd
from PIL import Image
import requests
from shapely.geometry import Point

ROOT = Path(__file__).resolve().parents[1]
SRC = Path(r"C:\SIG_Cajamarca_Riesgo")
OUT = ROOT / "public" / "data"
CACHE = ROOT / "scripts" / ".cache"
TERRARIUM_CACHE = CACHE / "terrarium"

WEB_CRS = "EPSG:4326"
METRIC_CRS = "EPSG:32717"  # Confirmed in Phase 0 (<0.12% scale distortion across Cajamarca)
MAX_FILE_BYTES = 5 * 1024 * 1024
MAX_TOTAL_BYTES = 15 * 1024 * 1024
UA = "GeoAlertaEscolarCajamarca/0.1 (UNC-IngenieriaSistemas; offline-pipeline)"

OVERPASS_QUERY = """[out:json][timeout:180];
area["ISO3166-2"="PE-CAJ"]->.a;
(
  nwr["leisure"~"^(park|pitch|stadium|sports_centre)$"](area.a);
  nwr["amenity"="community_centre"](area.a);
  nwr["place"="square"](area.a);
);
out center tags;"""

SECUNDARIA_RE = re.compile(r"\b(secundaria|colegio|i\.?e\.?s\.?|c\.?e\.?s\.?)\b", re.IGNORECASE)


def load_layer(name: str, gdb_layer: str | None = None) -> gpd.GeoDataFrame:
    """Load vector layer (.shp, .gpkg, or .gdb) from read-only source tree."""
    candidates: list[Path] = []
    for ext in (".shp", ".gpkg"):
        candidates.extend(p for p in SRC.rglob(f"{name}{ext}") if p.is_file())
    if not candidates:
        candidates.extend(p for p in SRC.rglob(f"{name}.gdb") if p.is_dir())
    if not candidates:
        raise FileNotFoundError(f"Capa no encontrada en {SRC}: {name}")

    # Prefer processed layers (03_Resultados / 02_UTM17S) if multiple exist
    candidates.sort(key=lambda p: ("03_Resultados" not in str(p), "02_UTM17S" not in str(p), str(p)))
    target = candidates[0]
    kwargs = {"engine": "pyogrio"}
    if gdb_layer:
        kwargs["layer"] = gdb_layer
    gdf = gpd.read_file(target, **kwargs)
    if gdf.crs is None:
        raise ValueError(f"{target}: capa sin CRS definido")
    gdf = gdf[~(gdf.geometry.isna() | gdf.geometry.is_empty)].copy()
    gdf["geometry"] = gdf.geometry.make_valid()
    return gdf.reset_index(drop=True)


def normalize_nivel(amenity: object, name: object) -> str:
    """Normalize educational level strictly to {Inicial, Primaria, Secundaria, Otro}."""
    am = amenity.strip().lower() if isinstance(amenity, str) else ""
    nm = name.strip() if isinstance(name, str) else ""
    if am == "kindergarten":
        return "Inicial"
    if am == "school":
        if SECUNDARIA_RE.search(nm):
            return "Secundaria"
        return "Primaria"
    return "Otro"


def classify_exposure(dist_m: float) -> str:
    if dist_m <= 100.0:
        return "muy_alto"
    if dist_m <= 250.0:
        return "alto"
    if dist_m <= 500.0:
        return "medio"
    return "bajo"


def safe_round_threshold(dist_m: float) -> float:
    """Round distance to 2 decimals without crossing 100 / 250 / 500 m boundaries downward."""
    val = round(float(dist_m), 2)
    for thr in (100.0, 250.0, 500.0):
        if dist_m > thr and val <= thr:
            return thr + 0.01
    return val


def dist_to_rivers(points_m: gpd.GeoDataFrame, rivers_m: gpd.GeoDataFrame) -> pd.Series:
    joined = gpd.sjoin_nearest(points_m[["geometry"]], rivers_m[["geometry"]], how="left", distance_col="_d")
    return joined.groupby(level=0)["_d"].min()


# ---------------------------------------------------------------------------
# Offline Elevation Sampler (Cached AWS Terrarium DEM z=12)
# ---------------------------------------------------------------------------
def _lonlat_to_terrarium_px(lon: float, lat: float, z: int = 12) -> tuple[int, int, float, float]:
    n = 2 ** z
    gx = (lon + 180.0) / 360.0 * n * 256.0
    lat_rad = math.radians(max(-85.0511, min(85.0511, lat)))
    gy = (1.0 - math.asinh(math.tan(lat_rad)) / math.pi) / 2.0 * n * 256.0
    tx = int(gx // 256.0)
    ty = int(gy // 256.0)
    px = gx - tx * 256.0
    py = gy - ty * 256.0
    return tx, ty, px, py


def _fetch_terrarium_tile(z: int, tx: int, ty: int) -> Path:
    TERRARIUM_CACHE.mkdir(parents=True, exist_ok=True)
    out = TERRARIUM_CACHE / f"{z}_{tx}_{ty}.png"
    if out.exists() and out.stat().st_size > 200:
        return out
    url = f"https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{tx}/{ty}.png"
    for attempt in range(4):
        try:
            r = requests.get(url, headers={"User-Agent": UA}, timeout=25)
            if r.ok and len(r.content) > 200:
                out.write_bytes(r.content)
                return out
        except requests.RequestException:
            pass
        time.sleep(1.5 ** attempt)
    raise RuntimeError(f"No se pudo descargar tesela DEM Terrarium {z}/{tx}/{ty}")


def sample_elevations(lons: Iterable[float], lats: Iterable[float], z: int = 12) -> list[float]:
    coords = list(zip(lons, lats))
    px_info = [_lonlat_to_terrarium_px(lon, lat, z) for lon, lat in coords]
    unique_tiles = sorted({(tx, ty) for tx, ty, _, _ in px_info})

    missing = [(tx, ty) for tx, ty in unique_tiles if not (TERRARIUM_CACHE / f"{z}_{tx}_{ty}.png").exists()]
    if missing:
        print(f"[DEM] Descargando {len(missing)} teselas AWS Terrarium (z={z}) a caché local...")
        with ThreadPoolExecutor(max_workers=10) as pool:
            futs = {pool.submit(_fetch_terrarium_tile, z, tx, ty): (tx, ty) for tx, ty in missing}
            for fut in as_completed(futs):
                fut.result()

    # Load required tiles into memory once (RGB -> meters matrix)
    tile_rgb: dict[tuple[int, int], bytes] = {}
    for tx, ty in unique_tiles:
        p = _fetch_terrarium_tile(z, tx, ty)
        with Image.open(p) as im:
            rgb = im.convert("RGB")
            tile_rgb[(tx, ty)] = rgb.tobytes()

    def _px_elev(buf: bytes, ix: int, iy: int) -> float:
        ix = max(0, min(255, ix))
        iy = max(0, min(255, iy))
        off = (iy * 256 + ix) * 3
        r_v, g_v, b_v = buf[off], buf[off + 1], buf[off + 2]
        return (r_v * 256.0 + g_v + b_v / 256.0) - 32768.0

    elevs: list[float] = []
    for tx, ty, px, py in px_info:
        buf = tile_rgb[(tx, ty)]
        x0 = max(0, min(255, int(math.floor(px))))
        y0 = max(0, min(255, int(math.floor(py))))
        x1 = min(255, x0 + 1)
        y1 = min(255, y0 + 1)
        fx = max(0.0, min(1.0, px - x0))
        fy = max(0.0, min(1.0, py - y0))
        e00 = _px_elev(buf, x0, y0)
        e10 = _px_elev(buf, x1, y0)
        e01 = _px_elev(buf, x0, y1)
        e11 = _px_elev(buf, x1, y1)
        val = (1 - fx) * (1 - fy) * e00 + fx * (1 - fy) * e10 + (1 - fx) * fy * e01 + fx * fy * e11
        elevs.append(round(val, 1))
    return elevs


# ---------------------------------------------------------------------------
# Overpass Safe Infrastructure (Cached)
# ---------------------------------------------------------------------------
def fetch_overpass_safe_candidates() -> list[dict]:
    CACHE.mkdir(parents=True, exist_ok=True)
    cache_file = CACHE / "overpass_pe_caj.json"
    if cache_file.exists() and cache_file.stat().st_size > 1000:
        return json.loads(cache_file.read_text(encoding="utf-8"))["elements"]

    print("[Overpass] Consultando infraestructura segura PE-CAJ (incluye place=square)...")
    endpoints = [
        "https://overpass-api.de/api/interpreter",
        "https://overpass.kumi.systems/api/interpreter",
    ]
    for url in endpoints:
        try:
            resp = requests.post(
                url,
                data={"data": OVERPASS_QUERY},
                headers={"User-Agent": UA},
                timeout=180,
            )
            if resp.ok:
                payload = resp.json()
                cache_file.write_text(json.dumps(payload, ensure_ascii=False), encoding="utf-8")
                return payload.get("elements", [])
        except requests.RequestException:
            continue
    raise RuntimeError("Todos los endpoints de Overpass fallaron.")


def write_geojson(gdf_wgs: gpd.GeoDataFrame, name: str, precision: int = 5) -> Path:
    OUT.mkdir(parents=True, exist_ok=True)
    out_path = OUT / f"{name}.geojson"
    if out_path.exists():
        out_path.unlink()
    gdf_wgs.to_file(
        out_path,
        driver="GeoJSON",
        engine="pyogrio",
        layer_options={"COORDINATE_PRECISION": str(precision)},
    )
    return out_path


def simplify_to_budget(
    gdf_metric: gpd.GeoDataFrame,
    keep_cols: list[str],
    name: str,
    tolerances_m: list[float],
    target_max_bytes: int = int(4.6 * 1024 * 1024),
    precision: int = 5,
) -> Path:
    last_path: Path | None = None
    for tol in tolerances_m:
        work = gdf_metric[keep_cols + ["geometry"]].copy()
        if tol > 0:
            work["geometry"] = work.geometry.simplify(tol, preserve_topology=True).make_valid()
        work = work[~(work.geometry.isna() | work.geometry.is_empty)].copy()
        wgs = work.to_crs(WEB_CRS)
        wgs["geometry"] = wgs.geometry.make_valid()
        out_path = write_geojson(wgs, name, precision=precision)
        # Re-read check to ensure coordinate rounding did not collapse sub-meter lines
        check_gdf = gpd.read_file(out_path, engine="pyogrio")
        if check_gdf.geometry.is_empty.any() and precision < 6:
            out_path = write_geojson(wgs, name, precision=6)
        last_path = out_path
        sz = out_path.stat().st_size
        print(f"  -> {name}.geojson (tol={tol}m, prec={precision}): {sz / (1024 * 1024):.2f} MB ({len(wgs)} entidades)")
        if sz <= target_max_bytes:
            return out_path
    assert last_path is not None
    return last_path


def load_provincial_rp100() -> dict[str, int]:
    csv_path = SRC / "01_Raw" / "caj_flood_adm2.csv"
    out: dict[str, int] = {}
    with csv_path.open("r", encoding="utf-8") as f:
        for row in csv.DictReader(f, delimiter=";"):
            out[row["ADM2_PCODE"].strip()] = int(row["RP100_U15"].strip())
    return out


def main() -> None:
    t0 = time.perf_counter()
    print("=== Fase 3: Ejecutando pipeline offline GeoAlerta Escolar Cajamarca ===")

    # 1. Load source metric layers
    rios_m = load_layer("caj_rios_proj").to_crs(METRIC_CRS)
    iiee_m = load_layer("caj_iiee_utm17s").to_crs(METRIC_CRS)
    dist_m = load_layer("caj_dist_riesgo").to_crs(METRIC_CRS)
    fajas_m = load_layer("caj_fajas_rios").to_crs(METRIC_CRS)
    rp100_by_prov = load_provincial_rp100()

    # Cross-check NEAR_DIST against sjoin_nearest
    calc_d = dist_to_rivers(iiee_m, rios_m)
    diffs = (iiee_m["NEAR_DIST"].astype(float) - calc_d).abs()
    print(
        f"[Check] |NEAR_DIST - sjoin_nearest(caj_rios_proj)|: "
        f"median={diffs.median():.4f} m, p99={diffs.quantile(0.99):.4f} m, max={diffs.max():.4f} m, "
        f"count(>1m)={(diffs > 1.0).sum()}/{len(diffs)}"
    )

    # 2. Prepare colegios.geojson (7,134 schools)
    iiee_wgs = iiee_m.to_crs(WEB_CRS)
    lons = iiee_wgs.geometry.x.round(5).tolist()
    lats = iiee_wgs.geometry.y.round(5).tolist()
    school_cotas = sample_elevations(lons, lats, z=12)

    raw_dists = iiee_m["NEAR_DIST"].astype(float).tolist()
    colegios = gpd.GeoDataFrame(
        {
            "id": iiee_m["id"].astype(str),
            "name": [
                nm.strip() if isinstance(nm, str) and nm.strip() else f"I.E. sin nombre ({oid})"
                for nm, oid in zip(iiee_m["name"], iiee_m["id"])
            ],
            "amenity": iiee_m["amenity"].astype(str),
            "nivel": [normalize_nivel(am, nm) for am, nm in zip(iiee_m["amenity"], iiee_m["name"])],
            "addr": [a.strip() if isinstance(a, str) and a.strip() else "" for a in iiee_m["addr_full"]],
            "source": [s.strip() if isinstance(s, str) and s.strip() else "minedu.gob.pe" for s in iiee_m["source"]],
            "adm2_pcode": iiee_m["adm2_pcode"].astype(str),
            "adm2_name": iiee_m["adm2_name"].astype(str),
            "adm3_pcode": iiee_m["adm3_pcode"].astype(str),
            "adm3_name": iiee_m["adm3_name"].astype(str),
            "dist_rio_m": [safe_round_threshold(d) for d in raw_dists],
            "exposicion": [classify_exposure(d) for d in raw_dists],
            "cota_m": school_cotas,
            "lon": lons,
            "lat": lats,
        },
        geometry=iiee_wgs.geometry,
        crs=WEB_CRS,
    )
    p_col = write_geojson(colegios, "colegios", precision=5)
    print(f"  -> colegios.geojson: {p_col.stat().st_size / (1024 * 1024):.2f} MB ({len(colegios)} colegios)")

    # 3. Prepare distritos.geojson (127 districts, clean columns + 100/250/500 counts)
    ctot = colegios.groupby("adm3_pcode").size().to_dict()
    c100 = colegios[colegios["dist_rio_m"] <= 100.0].groupby("adm3_pcode").size().to_dict()
    c250 = colegios[colegios["dist_rio_m"] <= 250.0].groupby("adm3_pcode").size().to_dict()
    c500 = colegios[colegios["dist_rio_m"] <= 500.0].groupby("adm3_pcode").size().to_dict()

    dist_clean = gpd.GeoDataFrame(
        {
            "adm3_pcode": dist_m["adm3_pcode"].astype(str),
            "adm3_name": dist_m["adm3_name"].astype(str),
            "adm2_pcode": dist_m["adm2_pcode"].astype(str),
            "adm2_name": dist_m["adm2_name"].astype(str),
            "area_sqkm": dist_m["area_sqkm"].astype(float).round(2),
            "center_lat": dist_m["center_lat"].astype(float).round(5),
            "center_lon": dist_m["center_lon"].astype(float).round(5),
            "tot_iiee": [int(ctot.get(code, 0)) for code in dist_m["adm3_pcode"].astype(str)],
            "exp_100m": [int(c100.get(code, 0)) for code in dist_m["adm3_pcode"].astype(str)],
            "exp_250m": [int(c250.get(code, 0)) for code in dist_m["adm3_pcode"].astype(str)],
            "exp_500m": [int(c500.get(code, 0)) for code in dist_m["adm3_pcode"].astype(str)],
            "tot_iiee_poly": dist_m["TOT_IIEE"].astype(int),
            "exp_250m_poly": dist_m["EXP_250M"].astype(int),
            "pct_exp": dist_m["PCT_EXP"].astype(float).round(2),
            "rp100_u15_prov": [int(rp100_by_prov.get(pcode, 0)) for pcode in dist_m["adm2_pcode"].astype(str)],
        },
        geometry=dist_m.geometry,
        crs=METRIC_CRS,
    )
    simplify_to_budget(
        dist_clean,
        [c for c in dist_clean.columns if c != "geometry"],
        "distritos",
        tolerances_m=[12.0, 20.0],
        target_max_bytes=int(2.0 * 1024 * 1024),
    )

    # 4. Prepare rios.geojson (all 4,689 rivers & streams for crossesRiver + display)
    rios_clean = gpd.GeoDataFrame(
        {
            "id": rios_m["id"].astype(str),
            "name": [nm.strip() if isinstance(nm, str) and nm.strip() else "" for nm in rios_m["name"]],
            "waterway": rios_m["waterway"].astype(str),
        },
        geometry=rios_m.geometry,
        crs=METRIC_CRS,
    )
    simplify_to_budget(
        rios_clean,
        ["id", "name", "waterway"],
        "rios",
        tolerances_m=[14.0, 20.0, 28.0],
        target_max_bytes=int(4.2 * 1024 * 1024),
        precision=6,
    )

    # 5. Prepare fajas.geojson (3 dissolved multi-ring buffers: 100, 250, 500 m)
    fajas_clean = gpd.GeoDataFrame(
        {
            "dist_m": fajas_m["DIST_M"].astype(float).round(0).astype(int),
        },
        geometry=fajas_m.geometry,
        crs=METRIC_CRS,
    )
    simplify_to_budget(
        fajas_clean,
        ["dist_m"],
        "fajas",
        tolerances_m=[18.0, 25.0, 35.0, 45.0, 60.0],
        target_max_bytes=int(3.8 * 1024 * 1024),
    )

    # 6. Prepare zonas_seguras.geojson (Overpass PE-CAJ + safe schools > 500 m)
    elements = fetch_overpass_safe_candidates()
    ov_rows = []
    seen_ids: set[str] = set()
    category_labels = {
        "park": "Parque",
        "pitch": "Losa deportiva",
        "stadium": "Estadio",
        "sports_centre": "Centro deportivo",
        "community_centre": "Centro comunitario",
        "square": "Plaza pública",
    }
    for el in elements:
        oid = f"osm/{el.get('type', 'n')}/{el.get('id')}"
        if oid in seen_ids:
            continue
        lat = el.get("lat") or (el.get("center") or {}).get("lat")
        lon = el.get("lon") or (el.get("center") or {}).get("lon")
        if lat is None or lon is None:
            continue
        tags = el.get("tags") or {}
        cat = tags.get("leisure") or tags.get("amenity") or tags.get("place") or "park"
        if cat not in category_labels:
            continue
        nm = (tags.get("name") or "").strip() or f"{category_labels[cat]} ({oid.split('/')[-1]})"
        seen_ids.add(oid)
        ov_rows.append({"id": oid, "name": nm, "category": cat, "lon": round(float(lon), 5), "lat": round(float(lat), 5)})

    ov_wgs = gpd.GeoDataFrame(
        ov_rows,
        geometry=[Point(r["lon"], r["lat"]) for r in ov_rows],
        crs=WEB_CRS,
    )
    ov_m = ov_wgs.to_crs(METRIC_CRS)
    ov_dists = dist_to_rivers(ov_m, rios_m)
    ov_wgs["dist_rio_m"] = [safe_round_threshold(d) for d in ov_dists.tolist()]
    ov_safe = ov_wgs[ov_wgs["dist_rio_m"] >= 250.0].copy().reset_index(drop=True)
    ov_safe["cota_m"] = sample_elevations(ov_safe["lon"].tolist(), ov_safe["lat"].tolist(), z=12)

    # Safe schools (> 500 m from any river) as rural evacuation backstop
    safe_schools = colegios[colegios["dist_rio_m"] > 500.0][
        ["id", "name", "dist_rio_m", "cota_m", "lon", "lat", "geometry"]
    ].copy()
    safe_schools["id"] = "safe_" + safe_schools["id"].astype(str)
    safe_schools["category"] = "colegio_seguro"

    zonas = pd.concat(
        [
            ov_safe[["id", "name", "category", "dist_rio_m", "cota_m", "lon", "lat", "geometry"]],
            safe_schools[["id", "name", "category", "dist_rio_m", "cota_m", "lon", "lat", "geometry"]],
        ],
        ignore_index=True,
    )
    zonas_gdf = gpd.GeoDataFrame(zonas, geometry="geometry", crs=WEB_CRS)
    p_zon = write_geojson(zonas_gdf, "zonas_seguras", precision=5)
    print(
        f"  -> zonas_seguras.geojson: {p_zon.stat().st_size / (1024 * 1024):.2f} MB "
        f"({len(ov_safe)} Overpass >=250m + {len(safe_schools)} colegios seguros >500m = {len(zonas_gdf)})"
    )

    # 7. Final budget summary
    files = sorted(OUT.glob("*.geojson"))
    tot_bytes = sum(f.stat().st_size for f in files)
    print(f"=== Total GeoJSON sin comprimir: {tot_bytes / (1024 * 1024):.2f} MB (límite 15.00 MB) en {time.perf_counter() - t0:.1f}s ===")
    for f in files:
        if f.stat().st_size > MAX_FILE_BYTES:
            raise RuntimeError(f"Presupuesto excedido en {f.name}: {f.stat().st_size} bytes > 5 MB")
    if tot_bytes > MAX_TOTAL_BYTES:
        raise RuntimeError(f"Presupuesto total excedido: {tot_bytes} bytes > 15 MB")


if __name__ == "__main__":
    main()
