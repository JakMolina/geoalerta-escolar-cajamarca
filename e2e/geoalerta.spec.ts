import { expect, test, type Page } from '@playwright/test';

async function openSidebarIfMobile(page: Page) {
  const vp = page.viewportSize();
  if (vp && vp.width < 768) {
    const toggleBtn = page
      .locator('aside[aria-label="Simulador de crecida fluvial y buscador de colegios"]')
      .getByRole('button', { name: /Abrir/i });
    await expect(toggleBtn).toBeVisible();
    await toggleBtn.click();
  }
}

async function waitForSchoolsLoaded(page: Page) {
  await openSidebarIfMobile(page);
  await expect(page.getByTestId('sim-affected-schools')).not.toHaveText(/^0$/, {
    timeout: 20_000,
  });
}

test.describe('GeoAlerta Escolar Cajamarca — Criterios de Aceptación (AC1–AC6) y Fallos', () => {
  test('AC5 & AC2: reconcilia KPIs oficiales en HUD y recalcula simulador 100/250/500 m en <300 ms', async ({
    page,
  }) => {
    await page.route('**/api/weather', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          updatedAtIso: '2026-12-13T00:00:00.000Z',
          status: 'ok',
          byDistrict: {},
        }),
      });
    });

    await page.goto('/');
    await waitForSchoolsLoaded(page);

    // AC5: Verify reconciled baseline figures exist in HUD (desktop pill or mobile ticker)
    const headerText = await page
      .locator('header[aria-label="Barra superior de mando y KPIs regionales"]')
      .textContent();
    expect(headerText).toMatch(/7[,.]?134/);
    expect(headerText).toMatch(/4[,.]?689/);
    expect(headerText).toMatch(/1[,.]?426/);
    expect(headerText).toContain('470');
    expect(headerText).toContain('158');
    expect(headerText).toMatch(/4[,.]?522/);

    // Default 250 m threshold = 1,426 critical schools
    await expect(page.getByTestId('sim-affected-schools')).toHaveText(/1[,.]?426/);

    // AC2: Switch to 100 m and measure real in-browser click-to-DOM recalculation (< 300 ms)
    const elapsed100Ms = await page.evaluate(async () => {
      const buttons = Array.from(document.querySelectorAll('button'));
      const btn = buttons.find((b) => b.textContent?.trim() === '100 m');
      const schoolsEl = document.querySelector('[data-testid="sim-affected-schools"]');
      if (!btn || !schoolsEl) throw new Error('Simulator controls not found');
      const t0 = performance.now();
      btn.click();
      while (schoolsEl.textContent?.trim() !== '470') {
        await new Promise((r) => requestAnimationFrame(r));
        if (performance.now() - t0 > 1000) break;
      }
      return performance.now() - t0;
    });
    await expect(page.getByTestId('sim-affected-schools')).toHaveText('470');
    await expect(page.getByTestId('sim-affected-inicial')).toHaveText('158');
    expect(elapsed100Ms).toBeLessThan(300);

    // Switch to 500 m and verify < 300 ms update to 2,807 schools
    const elapsed500Ms = await page.evaluate(async () => {
      const buttons = Array.from(document.querySelectorAll('button'));
      const btn = buttons.find((b) => b.textContent?.trim() === '500 m');
      const schoolsEl = document.querySelector('[data-testid="sim-affected-schools"]');
      if (!btn || !schoolsEl) throw new Error('Simulator controls not found');
      const t0 = performance.now();
      btn.click();
      while (!/2[,.]?807/.test(schoolsEl.textContent ?? '')) {
        await new Promise((r) => requestAnimationFrame(r));
        if (performance.now() - t0 > 1000) break;
      }
      return performance.now() - t0;
    });
    await expect(page.getByTestId('sim-affected-schools')).toHaveText(/2[,.]?807/);
    expect(elapsed500Ms).toBeLessThan(300);
  });

  test('AC1 & AC4: calcula zona segura (3 reglas) en <=5 s y genera ficha imprimible A4 con QR', async ({
    page,
  }) => {
    await page.route('**/api/weather', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          updatedAtIso: '2026-12-13T00:00:00.000Z',
          status: 'ok',
          byDistrict: {
            PE060101: {
              acum72hMm: 45.2,
              prox24hMm: 28.4,
              prox48hMm: 36.0,
              forecast48h: [{ unixS: 1797206400, mm: 4.2 }],
            },
          },
        }),
      });
    });

    await page.route('**/api/route*', async (route) => {
      const url = new URL(route.request().url());
      const fromLon = Number(url.searchParams.get('fromLon'));
      const fromLat = Number(url.searchParams.get('fromLat'));
      const toLon = Number(url.searchParams.get('toLon'));
      const toLat = Number(url.searchParams.get('toLat'));
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          geometry: {
            type: 'LineString',
            coordinates: [
              [fromLon, fromLat],
              [toLon, toLat],
            ],
          },
          distanceM: 620,
          durationS: 460,
          provider: 'fossgis',
        }),
      });
    });

    await page.goto('/');
    await waitForSchoolsLoaded(page);

    // Search urban Cajamarca critical school (11.66 m from river, 2672.5 m s.n.m.)
    const searchInput = page.getByLabel('Buscar colegio por nombre, distrito o código');
    await searchInput.fill('Rafael Hoyos Rubio');

    const firstSchoolBtn = page
      .locator('section[aria-label="Colegios prioritarios encontrados"] ul li button')
      .first();
    await expect(firstSchoolBtn).toBeVisible();
    await firstSchoolBtn.click();

    // AC1: Click "Calcular ruta de evacuación" and verify <= 5 s completion & 3 rules
    const calcBtn = page.getByTestId('calculate-route-btn');
    await expect(calcBtn).toBeVisible();
    const t0 = Date.now();
    await calcBtn.click();

    const resultCard = page.locator(
      'section[aria-label="Resultado de zona segura y ruta recomendada"]',
    );
    await expect(resultCard).toBeVisible({ timeout: 5000 });
    const routeElapsedMs = Date.now() - t0;
    expect(routeElapsedMs).toBeLessThanOrEqual(5000);

    // Verify 3 rules reflected: elevation gain >= +5 m and river setback >= 250 m
    const resultText = (await resultCard.textContent()) ?? '';
    const gainMatch = resultText.match(/\+(\d+(?:\.\d+)?)\s*m/);
    const setbackMatch = resultText.match(/Retiro cauce\s*(\d+(?:\.\d+)?)\s*m/);
    expect(Number(gainMatch?.[1] ?? 0)).toBeGreaterThanOrEqual(5);
    expect(Number(setbackMatch?.[1] ?? 0)).toBeGreaterThanOrEqual(250);

    const gmapsHref = await resultCard
      .getByRole('link', { name: /Google Maps/i })
      .getAttribute('href');
    expect(gmapsHref).toContain('https://www.google.com/maps/dir/?');
    expect(gmapsHref).toContain('travelmode=walking');

    // AC4: Emulate @media print and verify single A4 sheet visibility, QR SVG, and verified phones
    await page.emulateMedia({ media: 'print' });
    const printSheet = page.locator(
      'article[aria-label="Ficha imprimible de evacuación escolar A4"]',
    );
    await expect(printSheet).toBeVisible();
    await expect(
      page.locator('header[aria-label="Barra superior de mando y KPIs regionales"]'),
    ).toBeHidden();
    await expect(printSheet).toContainText('(076) 600040');
    await expect(printSheet).toContainText('115');
    await expect(printSheet.locator('svg')).toHaveCount(1);
  });

  test('AC3 & Pruebas de fallo: API de clima caída, ruteo caído y colegio sin candidatos degradan con seguridad', async ({
    page,
  }) => {
    // 1. Simulate Open-Meteo / weather failure + routing timeout/failure
    await page.route('**/api/weather', async (route) => {
      await route.fulfill({ status: 503, body: 'Service Unavailable' });
    });
    await page.route('**/api/route*', async (route) => {
      await route.abort('failed');
    });

    await page.goto('/');
    await waitForSchoolsLoaded(page);

    await page
      .getByLabel('Buscar colegio por nombre, distrito o código')
      .fill('Rafael Hoyos Rubio');
    const firstSchoolBtn = page
      .locator('section[aria-label="Colegios prioritarios encontrados"] ul li button')
      .first();
    await firstSchoolBtn.click();

    // AC3: Never show "Normal"; must explicitly show "Sin datos meteorológicos"
    const inspector = page.locator('aside[aria-label="Ficha operativa del colegio seleccionado"]');
    await expect(inspector).toContainText('Sin datos meteorológicos');
    await expect(inspector.getByRole('status')).not.toHaveText(/^Normal$/i);

    // Routing outage degrades transparently to "Ruta referencial"
    await page.getByTestId('calculate-route-btn').click();
    await expect(inspector).toContainText('Ruta referencial (zona sin red vial mapeada)');
  });

  test('Prueba de fallo: colegio sin candidatos en <=3 km informa explícitamente sin inventar zona segura', async ({
    page,
  }) => {
    await page.route('**/data/zonas_seguras.geojson', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/geo+json',
        body: JSON.stringify({ type: 'FeatureCollection', features: [] }),
      });
    });
    await page.route('**/api/weather', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          updatedAtIso: '2026-12-13T00:00:00Z',
          status: 'sin_datos',
          byDistrict: {},
        }),
      });
    });

    await page.goto('/');
    await waitForSchoolsLoaded(page);

    await page.getByRole('tab', { name: /Colegios/i }).click();
    await page
      .locator('section[aria-label="Colegios prioritarios encontrados"] ul li button')
      .first()
      .click();
    await page.getByTestId('calculate-route-btn').click();

    await expect(page.getByText(/Sin zona segura registrada en ≤ 3 km/i)).toBeVisible();
  });

  test('AC6, F6 & Regla #6: usabilidad sin scroll horizontal (incl. 360 px), reporte ciudadano y limitaciones', async ({
    page,
  }) => {
    await page.route('**/api/weather', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          updatedAtIso: '2026-12-13T00:00:00Z',
          status: 'sin_datos',
          byDistrict: {},
        }),
      });
    });

    await page.goto('/');
    await waitForSchoolsLoaded(page);

    const checkNoHorizontalOverflow = async () => {
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth,
      );
      expect(overflow).toBe(false);
    };

    await checkNoHorizontalOverflow();

    // Open & verify Technical Honesty / Limitations Modal (Rule #6)
    await page.getByRole('button', { name: 'Alcance y limitaciones técnicas' }).click();
    const limDialog = page.getByRole('dialog', {
      name: /Alcance Operativo, Supuestos y Limitaciones Técnicas/i,
    });
    await expect(limDialog).toBeVisible();
    await expect(limDialog).toContainText('No es un modelo hidráulico');
    await checkNoHorizontalOverflow();
    await limDialog.getByRole('button', { name: 'Entendido' }).click();
    await expect(limDialog).toBeHidden();

    // Open Citizen Report Modal (F6), create report, verify persistence & zero overflow
    await page
      .locator('header[aria-label="Barra superior de mando y KPIs regionales"]')
      .getByRole('button', { name: /Reportar/i })
      .click();
    const repDialog = page.getByRole('dialog', { name: /Reporte Ciudadano/i });
    await expect(repDialog).toBeVisible();
    await checkNoHorizontalOverflow();

    await repDialog.getByLabel('Latitud (°)').fill('-7.16380');
    await repDialog.getByLabel('Longitud (°)').fill('-78.50020');
    await repDialog
      .getByLabel('Observación de campo')
      .fill('Crecida observada bajo el puente peatonal San Lucas.');
    await repDialog.getByRole('button', { name: /Registrar reporte en capa local/i }).click();

    await expect(repDialog).toContainText('Reportes activos en este dispositivo (1)');
  });

  test('Integración en vivo (APIs reales Open-Meteo + FOSSGIS) sobre colegio crítico de Cajamarca', async ({
    page,
    browserName,
  }, testInfo) => {
    // Execute live external API pass once (on desktop-chromium) to respect public FOSSGIS rate limits
    test.skip(testInfo.project.name !== 'desktop-chromium' || browserName !== 'chromium');

    await page.goto('/');
    await waitForSchoolsLoaded(page);

    const searchInput = page.getByLabel('Buscar colegio por nombre, distrito o código');
    await searchInput.fill('Rafael Hoyos Rubio');

    await page
      .locator('section[aria-label="Colegios prioritarios encontrados"] ul li button')
      .first()
      .click();

    const inspector = page.locator('aside[aria-label="Ficha operativa del colegio seleccionado"]');
    // Wait for live Open-Meteo status badge to resolve (not "Consultando...")
    await expect(inspector.getByRole('status')).toBeVisible({ timeout: 15_000 });

    await page.getByTestId('calculate-route-btn').click();
    await expect(
      page.locator('section[aria-label="Resultado de zona segura y ruta recomendada"]'),
    ).toBeVisible({ timeout: 15_000 });

    // Verify Satellite + 3D close-up zoom over Celendín ("inicial Belen") loads without tile errors
    await page.getByRole('button', { name: 'Satélite', exact: true }).click();
    await page.getByRole('button', { name: /^3D/i }).click();
    await searchInput.fill('inicial Belen');
    await page
      .locator('section[aria-label="Colegios prioritarios encontrados"] ul li button')
      .first()
      .click();
    const zoomInBtn = page.getByRole('button', { name: 'Acercar mapa' });
    for (let i = 0; i < 4; i += 1) {
      await zoomInBtn.click();
    }
    await expect(page.getByText(/Mapa base sin red/i)).toBeHidden();
  });
});
