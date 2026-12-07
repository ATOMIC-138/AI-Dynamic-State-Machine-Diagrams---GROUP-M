# Group C · Member 2: Context Menu & Name Editing

This is an incremental extension of the Group M React/TypeScript state-machine editor.

## User workflow

1. Run `npm install` followed by `npm run dev`.
2. Choose **Import External JSON** and select `fixtures/member2-demo.json`.
3. Right-click a transition **line or its visible label**.
4. The Behavior context menu shows precode, name, behavior, and postcode; missing values show `-`.
5. Click **Edit Interaction Name...**, enter a new name, then click **Save name**.
6. Use the existing Save button, reopen that saved JSON, and verify the name remains changed.

## Shared data contract (PROPOSAL; coordinate with other members before merging)

Each `TransitionEdge` can optionally have an `augmentedInteraction`:

```json
{
  "condition": { "trigger": "signal[start]", "guard": "ready" },
  "wrapper": { "precode": "i = 0", "postcode": "i++" },
  "behavior": {
    "name": "Process Order",
    "smdName": "Process Order for SMD",
    "definition": { "kind": "reference", "value": "ProcessOrder" }
  }
}
```

- `behavior.definition.kind` is `reference` or `callSignature`.
- `behavior.definition.value` contains the **reference identifier** (e.g. `ProcessOrder`) or the call signature. Never use the human-readable name to resolve references.
- **Only** `behavior.name` is edited by Member 2. Behavior definitions, conditions, and wrapper code are unchanged by rename.
- The old Group M free-form `label` still works. We never parse it to invent structured behavior.
- The basic label is displayed near its edge to make the menu accessible. Advanced transition-label formatting and dragging belong to another group.

## Files touched

- `src/types/graph.ts`: optional shared interaction type.
- `src/model/augmentedInteraction.ts` + `src/model/serialization.ts`: validate/preserve it in import and saved documents.
- `src/editor/behaviorMenuModel.ts`: pure inspection and rename logic.
- `src/ui/BehaviorContextMenu.tsx`: right-click inspector with name editor.
- `src/editor/DiagramCanvas.tsx`: right-click handler and minimal label target.
- `src/editor/useDiagramInteraction.ts`: menu dispatch and renaming callback.
- `src/App.tsx` + `src/index.css`: rendering and styles.
- `tests/editor/behaviorMenu.test.tsx` + `fixtures/member2-demo.json`: checks and demo.

## Boundaries/limitations

- Opening `ref Name` in another State Machine window is Member 4's responsibility, not implemented here.
- Persistent reference registry is Member 3's responsibility, not implemented here.
- Only the interaction name is editable. Full trigger, guard, signature, and PA expression editors are separate tasks.
- Current Group M data has no structured augmented-interaction fields, so old fixtures show `-` until structured data is supplied. A demonstration import is included.
- We used one proposed data interface. Resolve the schema with Members 1/3/4 before merging to avoid conflicts.
- The existing code's `Save` operation downloads a JSON file rather than updating one in-place.
