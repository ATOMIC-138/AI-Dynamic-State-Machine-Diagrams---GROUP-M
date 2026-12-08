import { beforeEach, describe, expect, it } from 'vitest';
import {
  ReferenceRegistry,
  type RegistryStorage,
} from '../../src/references/referenceRegistry';

class MemoryStorage implements RegistryStorage {
  private readonly data = new Map<string, string>();

  getItem(key: string): string | null {
    return this.data.get(key) ?? null;
  }

  setItem(key: string, value: string): void {
    this.data.set(key, value);
  }
}

describe('ReferenceRegistry', () => {
  let storage: MemoryStorage;
  let registry: ReferenceRegistry;

  beforeEach(() => {
    storage = new MemoryStorage();
    registry = new ReferenceRegistry('model-c', storage);
  });

  it('starts with an empty registry', () => {
    expect(registry.list()).toEqual([]);
  });

  it('creates and resolves a named process', () => {
    registry.create('ProcessOrder', 'i1 >> i2 >> C');

    expect(registry.resolve('ProcessOrder')).toEqual({
      name: 'ProcessOrder',
      processAlgebra: 'i1 >> i2 >> C',
    });
  });

  it('rejects duplicate names after trimming whitespace', () => {
    registry.create('ProcessOrder', 'i1 >> C');

    expect(() =>
      registry.create(' ProcessOrder ', 'i2 >> C'),
    ).toThrow('already exists');

    expect(registry.resolve('ProcessOrder').processAlgebra)
      .toBe('i1 >> C');
  });

  it('reports missing references', () => {
    expect(() => registry.resolve('MissingProcess')).toThrow(
      'Reference "MissingProcess" was not found.',
    );
  });

  it('updates an existing definition', () => {
    registry.create('ProcessOrder', 'i1 >> C');
    registry.update('ProcessOrder', 'i1 >> i2 >> C');

    expect(registry.resolve('ProcessOrder').processAlgebra)
      .toBe('i1 >> i2 >> C');
  });

  it('does not create a missing process through update', () => {
    expect(() =>
      registry.update('MissingProcess', 'i1 >> C'),
    ).toThrow('was not found');

    expect(registry.list()).toEqual([]);
  });

  it('retains saved definitions in a new registry instance', () => {
    registry.create('ProcessOrder', 'i1 >> C');

    const reopened = new ReferenceRegistry('model-c', storage);

    expect(reopened.resolve('ProcessOrder').processAlgebra)
      .toBe('i1 >> C');
  });

  it('reads changes saved by another instance', () => {
    registry.create('ProcessOrder', 'i1 >> C');

    const secondWindow = new ReferenceRegistry('model-c', storage);
    secondWindow.update('ProcessOrder', 'i2 >> C');

    expect(registry.resolve('ProcessOrder').processAlgebra)
      .toBe('i2 >> C');

    registry.create('ValidateOrder', 'i3 >> C');

    expect(secondWindow.list()).toHaveLength(2);
  });

  it('isolates different models', () => {
    registry.create('ProcessOrder', 'i1 >> C');

    const otherModel = new ReferenceRegistry('other-model', storage);

    expect(otherModel.list()).toEqual([]);
  });

  it('stores nested references without changing expressions', () => {
    registry.create('ValidateOrder', 'i2 >> C');
    registry.create('ProcessOrder', 'i1 >> ref ValidateOrder');

    expect(registry.resolve('ProcessOrder').processAlgebra)
      .toBe('i1 >> ref ValidateOrder');
    expect(registry.resolve('ValidateOrder').processAlgebra)
      .toBe('i2 >> C');
  });

  it('rejects empty model IDs, names and definitions', () => {
    expect(() => new ReferenceRegistry(' ', storage)).toThrow();
    expect(() => registry.create(' ', 'i1 >> C')).toThrow();
    expect(() => registry.create('ProcessOrder', ' ')).toThrow();

    expect(registry.list()).toEqual([]);
  });

  it('does not expose stored data through returned objects', () => {
    registry.create('ProcessOrder', 'i1 >> C');

    const result = registry.resolve('ProcessOrder');
    result.processAlgebra = 'changed';

    const entries = registry.list();
    entries[0].name = 'changed';

    expect(registry.resolve('ProcessOrder')).toEqual({
      name: 'ProcessOrder',
      processAlgebra: 'i1 >> C',
    });
  });

  it('reports corrupted storage without overwriting it', () => {
    const key = 'smd:reference-registry:model-c';
    storage.setItem(key, '{invalid');

    expect(() => registry.list()).toThrow('invalid JSON');
    expect(() =>
      registry.create('ProcessOrder', 'i1 >> C'),
    ).toThrow('invalid JSON');

    expect(storage.getItem(key)).toBe('{invalid');
  });

  it('rejects duplicate names inside stored data', () => {
    storage.setItem(
      'smd:reference-registry:model-c',
      JSON.stringify({
        schemaVersion: '1.0',
        definitions: [
          { name: 'A', processAlgebra: 'i1 >> C' },
          { name: 'A', processAlgebra: 'i2 >> C' },
        ],
      }),
    );

    expect(() => registry.list()).toThrow('Duplicate reference name');
  });

  it('reports storage read failures', () => {
    const unavailableStorage: RegistryStorage = {
      getItem: () => {
        throw new Error('Access denied');
      },
      setItem: () => {},
    };

    const unavailable = new ReferenceRegistry(
      'model-c',
      unavailableStorage,
    );

    expect(() => unavailable.list()).toThrow(
      'Unable to read the reference registry.',
    );
  });

  it('reports storage write failures', () => {
    const fullStorage: RegistryStorage = {
      getItem: () => null,
      setItem: () => {
        throw new Error('Storage full');
      },
    };

    const unavailable = new ReferenceRegistry('model-c', fullStorage);

    expect(() =>
      unavailable.create('ProcessOrder', 'i1 >> C'),
    ).toThrow('Unable to save the reference registry.');
  });
});