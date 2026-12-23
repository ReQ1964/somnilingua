import {
  DEFAULT_TEXT_OPERATOR_KINDS,
  type FilterCriteria,
  type FilterField,
  type FilterFormValues,
  type FilterKind,
  type FilterOperator,
  type TextFilterValue,
  isTextFilterValue,
} from '@/shared/filters/filter-types.ts';

type TextFilterField = Extract<FilterField, { type: 'text' }>;

export function getTextFilterOperators(
  field: TextFilterField,
  getLabel: (kind: FilterKind) => string = (kind) => kind,
): FilterOperator[] {
  if (field.operators?.length) {
    return field.operators;
  }

  return DEFAULT_TEXT_OPERATOR_KINDS.map((value) => ({
    value,
    label: getLabel(value),
  }));
}

export function getDefaultTextOperator(field: TextFilterField): FilterKind {
  return field.defaultOperator
    ?? getTextFilterOperators(field)[0].value;
}

export function createDefaultFilterValues(fields: FilterField[]): FilterFormValues {
  return Object.fromEntries(
    fields.map((field) => {
      if (field.type === 'text') {
        return [
          field.id,
          {
            value: '',
            operator: getDefaultTextOperator(field),
          } satisfies TextFilterValue,
        ];
      }
      if (field.type === 'multiselect') {
        return [field.id, []];
      }
      return [field.id, null];
    }),
  );
}

export function getActiveFilterIds(
  values: FilterFormValues,
  fields: FilterField[],
): string[] {
  return fields
    .filter((field) => isFilterValueActive(field, values[field.id]))
    .map((field) => field.id);
}

export function areFilterValuesEqual(
  left: FilterFormValues,
  right: FilterFormValues,
  fields: FilterField[],
): boolean {
  return fields.every((field) => {
    const leftValue = left[field.id];
    const rightValue = right[field.id];

    if (field.type === 'text') {
      return isTextFilterValue(leftValue)
        && isTextFilterValue(rightValue)
        && leftValue.value === rightValue.value
        && leftValue.operator === rightValue.operator;
    }

    if (field.type === 'multiselect') {
      return Array.isArray(leftValue)
        && Array.isArray(rightValue)
        && leftValue.length === rightValue.length
        && leftValue.every((item, index) => item === rightValue[index]);
    }

    return leftValue === rightValue;
  });
}

export function isFilterValueActive(
  field: FilterField,
  value: FilterFormValues[string],
): boolean {
  if (field.type === 'number') {
    return typeof value === 'number' && Number.isFinite(value);
  }
  if (field.type === 'text') {
    return isTextFilterValue(value) && value.value.trim().length > 0;
  }
  if (field.type === 'multiselect') {
    return Array.isArray(value) && value.length > 0;
  }
  return typeof value === 'boolean';
}

export function toSearchCriteria<TCriteria = FilterCriteria>(
  values: FilterFormValues,
  fields: FilterField[],
): TCriteria | undefined {
  const criteria: FilterCriteria = {};

  for (const field of fields) {
    const value = values[field.id];
    if (!isFilterValueActive(field, value)) {
      continue;
    }

    if (field.type === 'number') {
      const numberValue = Number(value);
      criteria[field.id] = numberValue;
      continue;
    }

    if (field.type === 'text' && isTextFilterValue(value)) {
      const operators = getTextFilterOperators(field);
      const operator: FilterKind = operators.some((item) => item.value === value.operator)
        ? value.operator
        : getDefaultTextOperator(field);
      criteria[field.id] = { value: value.value.trim(), kind: operator };
      continue;
    }

    if (field.type === 'multiselect' && Array.isArray(value)) {
      const next = field.valueType === 'number'
        ? value.map(Number).filter((item) => Number.isFinite(item))
        : value;
      if (next.length) {
        criteria[field.id] = next;
      }
    }

    if (field.type === 'boolean' && typeof value === 'boolean') {
      criteria[field.id] = value;
    }
  }

  return Object.keys(criteria).length ? criteria as TCriteria : undefined;
}
