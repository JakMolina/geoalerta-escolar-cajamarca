import { describe, expect, it } from 'vitest';
import {
  LocalStorageReportRepository,
  type MinimalStorage,
} from '../reportRepository';

function createMemoryStorage(): MinimalStorage {
  const store = new Map<string, string>();
  return {
    getItem: (key) => store.get(key) ?? null,
    setItem: (key, value) => {
      store.set(key, value);
    },
    removeItem: (key) => {
      store.delete(key);
    },
  };
}

describe('LocalStorageReportRepository (F6)', () => {
  it('validates, stores, lists, and deletes citizen reports cleanly', async () => {
    const repo = new LocalStorageReportRepository({
      storageKey: 'test.reports',
      storage: createMemoryStorage(),
    });

    const created = await repo.create({
      type: 'puente_colapsado',
      severity: 'critica',
      lat: -7.16378,
      lon: -78.50021,
      comment: 'Pasarela peatonal socavada por crecida del río Mashcón.',
    });

    expect(created.id).toBeTruthy();
    const all = await repo.list();
    expect(all).toHaveLength(1);
    expect(all[0]?.type).toBe('puente_colapsado');

    await repo.remove(created.id);
    expect(await repo.list()).toHaveLength(0);
  });

  it('rejects out-of-bounds coordinates or too-short comments', async () => {
    const repo = new LocalStorageReportRepository({
      storageKey: 'test.reports.invalid',
      storage: createMemoryStorage(),
    });

    await expect(
      repo.create({
        type: 'rio_crecido',
        severity: 'alta',
        lat: 0,
        lon: 0,
        comment: 'Río desbordado',
      }),
    ).rejects.toThrow(/Cajamarca/i);

    await expect(
      repo.create({
        type: 'rio_crecido',
        severity: 'alta',
        lat: -7.16,
        lon: -78.5,
        comment: 'ok',
      }),
    ).rejects.toThrow(/mínimo 5/i);
  });
});
