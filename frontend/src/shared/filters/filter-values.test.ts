import { describe, expect, it } from 'vitest';
import type { FilterField } from '@/shared/filters/filter-types.ts';
import {
  areFilterValuesEqual,
  createDefaultFilterValues,
  getActiveFilterIds,
  toSearchCriteria,
} from '@/shared/filters/filter-values.ts';

const fields: FilterField[] = [
  {
    id: 'name',
    label: 'Name',
    type: 'text',
    operators: [
      { value: 'STARTS_WITH', label: 'starts with' },
      { value: 'LIKE', label: 'like' },
    ],
    defaultOperator: 'STARTS_WITH',
  },
  {
    id: 'languageIds',
    label: 'Language',
    type: 'multiselect',
    valueType: 'number',
    options: [],
  },
  {
    id: 'currentLevels',
    label: 'Current level',
    type: 'multiselect',
    options: [],
  },
  {
    id: 'goalDoneToday',
    label: 'Goal done today',
    type: 'boolean',
  },
];

describe('filter value helpers', () => {
  it('creates empty defaults for each field type', () => {
    expect(createDefaultFilterValues(fields)).toEqual({
      name: { value: '', operator: 'STARTS_WITH' },
      languageIds: [],
      currentLevels: [],
      goalDoneToday: null,
    });
  });

  it('uses STARTS_WITH when a text field omits operators', () => {
    expect(
      createDefaultFilterValues([
        {
          id: 'name',
          label: 'Name',
          type: 'text',
        },
      ]),
    ).toEqual({
      name: { value: '', operator: 'STARTS_WITH' },
    });
  });

  it('treats blank values as inactive', () => {
    expect(
      getActiveFilterIds(
        {
          name: { value: '  ', operator: 'LIKE' },
          languageIds: [],
          currentLevels: [],
          goalDoneToday: null,
        },
        fields,
      ),
    ).toEqual([]);
  });

  it('returns ids of filters that have a value', () => {
    expect(
      getActiveFilterIds(
        {
          name: { value: 'Ben', operator: 'STARTS_WITH' },
          languageIds: ['7'],
          currentLevels: [],
          goalDoneToday: false,
        },
        fields,
      ),
    ).toEqual(['name', 'languageIds', 'goalDoneToday']);
  });

  it('detects unapplied draft changes', () => {
    const applied = createDefaultFilterValues(fields);
    expect(areFilterValuesEqual(applied, applied, fields)).toBe(true);
    expect(
      areFilterValuesEqual(
        {
          ...applied,
          name: { value: 'Ben', operator: 'STARTS_WITH' },
        },
        applied,
        fields,
      ),
    ).toBe(false);
  });
});

describe('toSearchCriteria', () => {
  it('returns undefined when no filters are set', () => {
    expect(
      toSearchCriteria(
        {
          name: { value: '', operator: 'STARTS_WITH' },
          languageIds: [],
          currentLevels: [],
          goalDoneToday: null,
        },
        fields,
      ),
    ).toBeUndefined();
  });

  it('maps values from field types', () => {
    expect(
      toSearchCriteria(
        {
          name: { value: '  Ben  ', operator: 'STARTS_WITH' },
          languageIds: ['7', '5'],
          currentLevels: ['A1', 'A2'],
          goalDoneToday: false,
        },
        fields,
      ),
    ).toEqual({
      name: { value: 'Ben', kind: 'STARTS_WITH' },
      languageIds: [7, 5],
      currentLevels: ['A1', 'A2'],
      goalDoneToday: false,
    });
  });

  it('ignores a blank name and empty lists', () => {
    expect(
      toSearchCriteria(
        {
          name: { value: '   ', operator: 'LIKE' },
          languageIds: [],
          currentLevels: [],
          goalDoneToday: null,
        },
        fields,
      ),
    ).toBeUndefined();
  });
});
