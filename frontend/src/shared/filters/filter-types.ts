import { DynamicFilterValueKindEnum } from '@/api/api.ts';

export type FilterKind = DynamicFilterValueKindEnum;

export const DEFAULT_TEXT_OPERATOR_KINDS: FilterKind[] = [
  DynamicFilterValueKindEnum.StartsWith,
  DynamicFilterValueKindEnum.Like,
];

export type FilterOption = {
  value: string;
  label: string;
  prefix?: string;
};

export type FilterOperator = {
  value: FilterKind;
  label: string;
};

export type TextFilterValue = {
  value: string;
  operator: FilterKind;
};

export type FilterField =
  | {
      id: string;
      label: string;
      type: 'text';
      operators?: FilterOperator[];
      defaultOperator?: FilterKind;
    }
  | {
      id: string;
      label: string;
      type: 'multiselect';
      options: FilterOption[];
      searchPlaceholder?: string;
      valueType?: 'string' | 'number';
    }
  | {
      id: string;
      label: string;
      type: 'boolean';
    }  | {
       id: string;
       label: string;
       type: 'number';
       min?: number;
       max?: number;
};

export type FilterFormValues = Record<
  string,
  TextFilterValue | string[] | boolean | null | number
>;

export type FilterCriteriaValue =
  | { value: string; kind: FilterKind }
  | string[]
  | number[]
  | boolean | number;

export type FilterCriteria = Record<string, FilterCriteriaValue>;

export function isTextFilterValue(value: unknown): value is TextFilterValue {
  return (
    typeof value === 'object'
    && value !== null
    && 'value' in value
    && 'operator' in value
  );
}
