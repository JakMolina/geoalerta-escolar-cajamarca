# -*- coding: utf-8 -*-
"""Automated data quality & KPI reconciliation tests for Phase 3 outputs."""
from __future__ import annotations

from pathlib import Path
import geopandas as gpd
import pandas as pd
import pytest
import requests

ROOT = Path(__file__).resolve().parents[2]
DATA = ROOT / "public" / "data"
MAX_FILE_BYTES = 5 * 1024 * 1024
MAX_TOTAL_BYTES = 15 * 1024 * 1024
EXPECTED_FILES = ("distritos.geojson", "colegios.geojson", "rios.geojson", "fajas.geojson", "zonas_seguras.geojson")


@pytest.fixture(scope="module")
def layers() -> dict[str, gpd.GeoDataFrame]:
    loaded: dict[str, gpd.GeoDataFrame] = {}
    for fname in EXPECTED_FILES:
        p = DATA / fname
        assert p.exists(), f"Falta archivo esperado: {p}"
        loaded[fname.replace(".geojson", "")] = gpd.read_file(p, engine="pyogrio")
    return loaded


def test_size_budget() -> None:
    files = [DATA / fn for fn in EXPECTED_FILES]
    for f in files:
        assert f.exists(), f"No existe {f}"
        sz = f.stat().st_size
        assert 100 < sz <= MAX_FILE_BYTES, f"{f.name} excede 5 MB ({sz} bytes)"
    total = sum(f.stat().st_size for f in files)
    assert total <= MAX_TOTAL_BYTES, f"Peso total GeoJSON ({total} bytes) excede 15 MB"


@pytest.mark.parametrize("layer_name", ["distritos", "colegios", "rios", "fajas", "zonas_seguras"])
def test_crs_and_valid_geometries(layers: dict[str, gpd.GeoDataFrame], layer_name: str) -> None:
    gdf = layers[layer_name]
    assert gdf.crs is not None
    assert gdf.crs.to_epsg() == 4326, f"{layer_name}: CRS debe ser EPSG:4326"
    assert not gdf.geometry.isna().any(), f"{layer_name}: contiene geometrías nulas"
    assert not gdf.geometry.is_empty.any(), f"{layer_name}: contiene geometrías vacías"
    assert gdf.geometry.is_valid.all(), f"{layer_name}: contiene geometrías inválidas"

    minx, miny, maxx, maxy = gdf.total_bounds
    assert -80.2 <= minx and maxx <= -77.0, f"{layer_name}: longitud fuera de Cajamarca ({minx}, {maxx})"
    assert -8.2 <= miny and maxy <= -4.2, f"{layer_name}: latitud fuera de Cajamarca ({miny}, {maxy})"


def test_reconciled_context_kpis(layers: dict[str, gpd.GeoDataFrame]) -> None:
    col = layers["colegios"]
    dist = layers["distritos"]
    rios = layers["rios"]
    fajas = layers["fajas"]

    assert len(col) == 7134, f"Total colegios esperado 7134, obtenido {len(col)}"
    assert len(rios) == 4689, f"Total ríos/quebradas esperado 4689, obtenido {len(rios)}"
    assert len(dist) == 127, f"Total distritos esperado 127, obtenido {len(dist)}"
    assert sorted(fajas["dist_m"].astype(int).tolist()) == [100, 250, 500]

    crit_250 = col[col["dist_rio_m"] <= 250.0]
    muy_alto_100 = col[col["dist_rio_m"] <= 100.0]
    inicial_100 = muy_alto_100[muy_alto_100["nivel"] == "Inicial"]

    assert len(crit_250) == 1426, f"Críticos <=250m esperado 1426, obtenido {len(crit_250)}"
    assert len(muy_alto_100) == 470, f"Muy Alto <=100m esperado 470, obtenido {len(muy_alto_100)}"
    assert len(inicial_100) == 158, f"Inicial <=100m esperado 158, obtenido {len(inicial_100)}"

    assert int(dist["tot_iiee"].sum()) == 7134
    assert int(dist["exp_250m"].sum()) == 1426
    assert int(dist["exp_100m"].sum()) == 470

    # Provincial RP100 deduplicated across the 13 provinces equals 4522
    prov_rp100 = dist.drop_duplicates(subset=["adm2_pcode"])["rp100_u15_prov"].sum()
    assert int(prov_rp100) == 4522, f"RP100 menores esperado 4522, obtenido {prov_rp100}"


def test_precomputed_cota_and_dist_non_null(layers: dict[str, gpd.GeoDataFrame]) -> None:
    for lname in ("colegios", "zonas_seguras"):
        gdf = layers[lname]
        assert not gdf["cota_m"].isna().any(), f"{lname}: cota_m tiene nulos"
        assert not gdf["dist_rio_m"].isna().any(), f"{lname}: dist_rio_m tiene nulos"
        assert (gdf["cota_m"] >= 150.0).all() and (gdf["cota_m"] <= 4800.0).all(), f"{lname}: cota_m fuera de rango andino/amazónico"
        assert (gdf["dist_rio_m"] >= 0.0).all()

    col = layers["colegios"]
    assert set(col["nivel"].unique()) <= {"Inicial", "Primaria", "Secundaria", "Otro"}
    assert set(col["exposicion"].unique()) == {"muy_alto", "alto", "medio", "bajo"}
    assert not col["name"].isna().any() and (col["name"].str.len() > 0).all()

    zonas = layers["zonas_seguras"]
    assert (zonas["dist_rio_m"] >= 250.0).all(), "Toda zona segura debe estar a >= 250 m del cauce"
    assert "colegio_seguro" in set(zonas["category"].unique())
    assert len(zonas[zonas["category"] != "colegio_seguro"]) >= 100, "Deben existir zonas seguras OSM reales filtradas"


def test_terrarium_cota_cross_validation_against_open_meteo(layers: dict[str, gpd.GeoDataFrame]) -> None:
    sample = layers["colegios"].iloc[::350].head(20)
    params = {
        "latitude": ",".join(f"{y:.5f}" for y in sample["lat"]),
        "longitude": ",".join(f"{x:.5f}" for x in sample["lon"]),
    }
    try:
        r = requests.get("https://api.open-meteo.com/v1/elevation", params=params, timeout=15)
        if not r.ok:
            pytest.skip(f"Open-Meteo no disponible en entorno de test ({r.status_code})")
        om_elev = pd.Series(r.json()["elevation"], dtype=float)
    except requests.RequestException:
        pytest.skip("Sin red para validación cruzada opcional contra Open-Meteo")

    diffs = (sample["cota_m"].reset_index(drop=True) - om_elev).abs()
    assert float(diffs.median()) <= 35.0, f"Diferencia mediana excesiva entre DEM Terrarium y Open-Meteo: {diffs.median():.1f} m"
