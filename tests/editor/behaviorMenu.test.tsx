import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { behaviorInspection, renameInteraction } from '../../src/editor/behaviorMenuModel';
import { backend } from '../../src/editor/backend';
import { BehaviorContextMenu } from '../../src/ui/BehaviorContextMenu';
import { sampleDoc } from './sampleDoc';

const createDoc = () => {
  const doc = sampleDoc();
  doc.edges[0].augmentedInteraction = {
    wrapper: { precode: 'i = 0', postcode: 'i++' },
    behavior: { name: 'Process Order', definition: { kind: 'reference', value: 'ProcessOrder' } },
  };
  doc.edges[0].label = 'Process Order';
  return doc;
};

describe('Group C Member 2 behavior menu', () => {
  it('shows a structured reference, wrapper, and name without parsing label text', () => {
    const edge = createDoc().edges[0];
    expect(behaviorInspection(edge)).toEqual({
      precode: 'i = 0', name: 'Process Order', behavior: 'ref ProcessOrder', postcode: 'i++',
      referencedProcess: 'ProcessOrder',
    });
    const html = renderToStaticMarkup(
      <BehaviorContextMenu edge={edge} position={{ x: 10, y: 20 }} onRename={() => {}} onClose={() => {}} />,
    );
    expect(html).toContain('Edit Interaction Name...');
    expect(html).toContain('ref ProcessOrder');
    expect(html).toContain('i++');
  });

  it('shows dash for missing fields, without treating a free-text edge label as behavior', () => {
    expect(behaviorInspection(sampleDoc().edges[0]).behavior).toBe('-');
    expect(behaviorInspection(sampleDoc().edges[0]).name).toBe('-');
  });

  it('renames only the selected interaction and preserves its reference and wrapper', () => {
    const before = createDoc();
    const after = renameInteraction(before, 'enter', 'New Name');
    expect(before.edges[0].augmentedInteraction?.behavior?.name).toBe('Process Order');
    expect(after.edges[0].augmentedInteraction?.behavior?.name).toBe('New Name');
    expect(after.edges[0].augmentedInteraction?.behavior?.definition?.value).toBe('ProcessOrder');
    expect(after.edges[0].augmentedInteraction?.wrapper?.postcode).toBe('i++');
    expect(after.edges[0].label).toBe('New Name');
    expect(after.edges[1]).toBe(before.edges[1]);
  });

  it('persists structured interaction and the renamed name on save and reopen', () => {
    const renamed = renameInteraction(createDoc(), 'enter', 'Updated');
    const reopened = backend.loadSavedDocument(backend.exportDocument(renamed));
    expect(reopened.edges[0].augmentedInteraction?.behavior?.name).toBe('Updated');
    expect(reopened.edges[0].augmentedInteraction?.behavior?.definition).toEqual({
      kind: 'reference', value: 'ProcessOrder',
    });
  });

  it('accepts structured interaction fields from an external JSON graph', () => {
    const raw = {
      nodes: [{ id: 'a' }, { id: 'b' }],
      edges: [{ id: 'e', source: 'a', target: 'b', augmentedInteraction: {
        behavior: { name: 'A', definition: { kind: 'callSignature', value: 'System.call()' } },
      } }],
    };
    const imported = backend.importExternalGraph(JSON.stringify(raw));
    expect(imported.edges[0].augmentedInteraction?.behavior?.definition?.kind).toBe('callSignature');
  });
});
