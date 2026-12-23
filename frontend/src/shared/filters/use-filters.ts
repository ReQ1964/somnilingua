import {
  type FilterCriteria,
  type FilterField,
  type FilterFormValues,
} from '@/shared/filters/filter-types.ts';
import {
  areFilterValuesEqual,
  createDefaultFilterValues,
  getActiveFilterIds,
  toSearchCriteria,
} from '@/shared/filters/filter-values.ts';
import { useCallback, useMemo, useState } from 'react';
import { useForm, useWatch, type UseFormReturn } from 'react-hook-form';

export type FiltersState<TCriteria = FilterCriteria> = {
  fields: FilterField[];
  form: UseFormReturn<FilterFormValues>;
  values: FilterFormValues;
  criteria: TCriteria | undefined;
  activeFieldIds: string[];
  hasActiveFilters: boolean;
  hasUnappliedChanges: boolean;
  activateField: (fieldId: string) => void;
  removeField: (fieldId: string) => void;
  submitFilters: () => void;
  clearFilters: () => void;
};

export function useFilters<TCriteria = FilterCriteria>(
  fields: FilterField[],
): FiltersState<TCriteria> {
  const defaultValues = useMemo(() => createDefaultFilterValues(fields), [fields]);
  const form = useForm<FilterFormValues>({
    defaultValues
  });
  const values = (useWatch({ control: form.control }) as FilterFormValues | undefined)
    ?? defaultValues;
  const [appliedValues, setAppliedValues] = useState<FilterFormValues>(defaultValues);
  const [draftFieldIds, setDraftFieldIds] = useState<string[]>([]);

  const criteria = useMemo(
    () => toSearchCriteria<TCriteria>(appliedValues, fields),
    [appliedValues, fields],
  );

  const activeFieldIds = useMemo(() => {
    const valuedIds = getActiveFilterIds(values, fields);
    return [...new Set([...valuedIds, ...draftFieldIds])];
  }, [draftFieldIds, fields, values]);

  const activateField = useCallback((fieldId: string) => {
    setDraftFieldIds((current) => (
      current.includes(fieldId) ? current : [...current, fieldId]
    ));
  }, []);

  const submitFilters = useCallback(() => {
    setAppliedValues(form.getValues());
  }, [form]);

  const removeField = useCallback((fieldId: string) => {
    const emptyValue = defaultValues[fieldId];
    form.setValue(fieldId, emptyValue, { shouldDirty: true });
    setAppliedValues((current) => ({ ...current, [fieldId]: emptyValue }));
    setDraftFieldIds((current) => current.filter((id) => id !== fieldId));
  }, [defaultValues, form]);

  const clearFilters = useCallback(() => {
    form.reset(defaultValues);
    setAppliedValues(defaultValues);
    setDraftFieldIds([]);
  }, [defaultValues, form]);

  return {
    fields,
    form,
    values,
    criteria,
    activeFieldIds,
    hasActiveFilters: getActiveFilterIds(appliedValues, fields).length > 0,
    hasUnappliedChanges: !areFilterValuesEqual(values, appliedValues, fields),
    activateField,
    removeField,
    submitFilters,
    clearFilters,
  };
}
