import { Button } from '@/shared/components/ui/button.tsx';
import { Checkbox } from '@/shared/components/ui/checkbox.tsx';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/shared/components/ui/command.tsx';
import { Input } from '@/shared/components/ui/input.tsx';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/shared/components/ui/popover.tsx';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/shared/components/ui/select.tsx';
import { type FilterField } from '@/shared/filters/filter-types.ts';
import {
  getDefaultTextOperator,
  getTextFilterOperators,
} from '@/shared/filters/filter-values.ts';
import { type FiltersState } from '@/shared/filters/use-filters.ts';
import { cn } from '@/shared/lib/utils.ts';
import { ListFilter, Plus, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Controller, FormProvider } from 'react-hook-form';
import { useTranslation } from 'react-i18next';

export default function Filters<TCriteria>(filters: FiltersState<TCriteria>) {
  const {
    fields,
    form,
    activeFieldIds,
    hasUnappliedChanges,
    activateField,
    removeField,
    submitFilters,
    clearFilters,
  } = filters;
  const { t } = useTranslation();
  const [addFilterOpen, setAddFilterOpen] = useState(false);
  const unusedFields = fields.filter((field) => !activeFieldIds.includes(field.id));
  const activeFields = activeFieldIds
    .map((id) => fields.find((field) => field.id === id))
    .filter((field): field is FilterField => Boolean(field));

  return (
    <FormProvider {...form}>
      <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
        <ListFilter className="h-4 w-4 shrink-0 text-muted-foreground" />

        {activeFields.map((field) => (
          <FilterChip
            key={field.id}
            field={field}
            onRemove={() => removeField(field.id)}
            onSubmit={submitFilters}
          />
        ))}

        {unusedFields.length > 0 && (
          <Popover open={addFilterOpen} onOpenChange={setAddFilterOpen}>
            <PopoverTrigger asChild>
              <Button type="button" variant="outline" size="sm" className="h-8 border-dashed">
                <Plus className="h-4 w-4" />
                {t('filters.add')}
              </Button>
            </PopoverTrigger>
            <PopoverContent align="start" className="w-56 p-1">
              {unusedFields.map((field) => (
                <button
                  key={field.id}
                  type="button"
                  className="flex w-full rounded-sm px-2 py-1.5 text-left text-sm hover:bg-accent"
                  onClick={() => {
                    activateField(field.id);
                    setAddFilterOpen(false);
                  }}
                >
                  {field.label}
                </button>
              ))}
            </PopoverContent>
          </Popover>
        )}

        {activeFieldIds.length > 0 && (
          <>
            <Button type="button" size="sm" className="h-8" disabled={!hasUnappliedChanges} onClick={submitFilters}>
              {t('filters.apply')}
            </Button>
            <Button type="button" variant="ghost" size="sm" className="h-8" onClick={clearFilters}>
              {t('filters.clear')}
            </Button>
          </>
        )}
      </div>
    </FormProvider>
  );
}

function FilterChip({
  field,
  onRemove,
  onSubmit,
}: {
  field: FilterField;
  onRemove: () => void;
  onSubmit: () => void;
}) {
  const { t } = useTranslation();

  return (
    <div className="inline-flex h-8 max-w-full items-stretch overflow-hidden rounded-md border bg-background text-sm shadow-sm">
      <span className="flex items-center bg-muted/60 px-2 text-muted-foreground">
        {field.label}
      </span>
      <FilterChipEditor field={field} onSubmit={onSubmit} />
      <button
        type="button"
        className="border-l px-1.5 text-muted-foreground hover:bg-accent hover:text-foreground"
        aria-label={t('filters.remove')}
        onClick={onRemove}
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}

function FilterChipEditor({
  field,
  onSubmit,
}: {
  field: FilterField;
  onSubmit: () => void;
}) {
  switch (field.type) {
    case 'text':
      return <TextFilterEditor field={field} onSubmit={onSubmit} />;
    case 'number':
      return <NumberFilterEditor field={field} onSubmit={onSubmit} />;
    case 'multiselect':
      return <MultiSelectFilterEditor field={field} />;
    case 'boolean':
      return <BooleanFilterEditor field={field} />;
  }
}

function NumberFilterEditor({
                            field,
                            onSubmit,
                          }: {
  field: Extract<FilterField, { type: 'number' }>;
  onSubmit: () => void;
}) {
  const { t } = useTranslation();

  return (
    <>
      <Controller
        name={`${field.id}`}
        render={({ field: valueField }) => (
          <Input
            value={valueField.value ?? ''}
            onChange={(event) => {
              const val = event.target.value;
              const numberValue = Number(val);
              if(val !== null && !Number.isNaN(numberValue)){
                valueField.onChange(numberValue)
              }
            }}
            onBlur={valueField.onBlur}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault();
                onSubmit();
              }
            }}
            name={valueField.name}
            ref={valueField.ref}
            placeholder={t('filters.valuePlaceholder')}
            className="h-8 w-36 rounded-none border-0 border-l px-2 shadow-none focus-visible:ring-0"
          />
        )}
      />
    </>
  );
}
function TextFilterEditor({
  field,
  onSubmit,
}: {
  field: Extract<FilterField, { type: 'text' }>;
  onSubmit: () => void;
}) {
  const { t } = useTranslation();
  const operators = getTextFilterOperators(
    field,
    (kind) => t(`filters.operators.${kind}`),
  );

  return (
    <>
      <Controller
        name={`${field.id}.operator`}
        render={({ field: operatorField }) => (
          <Select
            value={String(operatorField.value ?? getDefaultTextOperator(field))}
            onValueChange={(next) => {
              const operator = operators.find((item) => item.value === next);
              if (operator) {
                operatorField.onChange(operator.value);
              }
            }}
          >
            <SelectTrigger className="h-8 w-auto gap-1 rounded-none border-0 border-l px-2 shadow-none focus:ring-0">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {operators.map((operator) => (
                <SelectItem key={operator.value} value={operator.value}>
                  {operator.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      />
      <Controller
        name={`${field.id}.value`}
        render={({ field: valueField }) => (
          <Input
            value={String(valueField.value ?? '')}
            onChange={valueField.onChange}
            onBlur={valueField.onBlur}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault();
                onSubmit();
              }
            }}
            name={valueField.name}
            ref={valueField.ref}
            placeholder={t('filters.valuePlaceholder')}
            className="h-8 w-36 rounded-none border-0 border-l px-2 shadow-none focus-visible:ring-0"
          />
        )}
      />
    </>
  );
}

function BooleanFilterEditor({
  field,
}: {
  field: Extract<FilterField, { type: 'boolean' }>;
}) {
  const { t } = useTranslation();

  return (
    <>
      <span className="flex items-center border-l px-2 text-muted-foreground">
        {t('filters.operators.is')}
      </span>
      <Controller
        name={field.id}
        render={({ field: booleanField }) => (
          <Select
            value={
              typeof booleanField.value === 'boolean'
                ? String(booleanField.value)
                : undefined
            }
            onValueChange={(next) => booleanField.onChange(next === 'true')}
          >
            <SelectTrigger className="h-8 w-auto gap-1 rounded-none border-0 border-l px-2 shadow-none focus:ring-0">
              <SelectValue placeholder={t('filters.select')} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="true">{t('filters.yes')}</SelectItem>
              <SelectItem value="false">{t('filters.no')}</SelectItem>
            </SelectContent>
          </Select>
        )}
      />
    </>
  );
}

function MultiSelectFilterEditor({
  field,
}: {
  field: Extract<FilterField, { type: 'multiselect' }>;
}) {
  const { t } = useTranslation();

  return (
    <>
      <span className="flex items-center border-l px-2 text-muted-foreground">
        {t('filters.operators.isAnyOf')}
      </span>
      <Controller
        name={field.id}
        render={({ field: multiField }) => {
          const values = Array.isArray(multiField.value) ? multiField.value : [];
          return (
            <MultiSelectFilterPopover
              values={values}
              options={field.options}
              searchPlaceholder={field.searchPlaceholder}
              onChange={multiField.onChange}
            />
          );
        }}
      />
    </>
  );
}

function MultiSelectFilterPopover({
  values,
  options,
  searchPlaceholder,
  onChange,
}: {
  values: string[];
  options: Extract<FilterField, { type: 'multiselect' }>['options'];
  searchPlaceholder?: string;
  onChange: (values: string[]) => void;
}) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(values.length === 0);
  const selectedLabels = useMemo(
    () =>
      options
        .filter((option) => values.includes(option.value))
        .map((option) => option.label),
    [options, values],
  );

  const toggle = (value: string) => {
    onChange(
      values.includes(value)
        ? values.filter((item) => item !== value)
        : [...values, value],
    );
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          className={cn(
            'max-w-[14rem] truncate border-l px-2 text-left hover:bg-accent',
            selectedLabels.length === 0 && 'text-muted-foreground',
          )}
        >
          {selectedLabels.length
            ? selectedLabels.join(', ')
            : t('filters.select')}
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-64 p-0">
        <Command>
          {searchPlaceholder && <CommandInput placeholder={searchPlaceholder} />}
          <CommandList>
            <CommandEmpty>{t('filters.noResults')}</CommandEmpty>
            <CommandGroup>
              {options.map((option) => {
                const checked = values.includes(option.value);
                return (
                  <CommandItem
                    key={option.value}
                    value={`${option.label} ${option.value}`}
                    onSelect={() => toggle(option.value)}
                  >
                    <Checkbox checked={checked} className="mr-2" />
                    {option.prefix && <span className="mr-2">{option.prefix}</span>}
                    <span>{option.label}</span>
                  </CommandItem>
                );
              })}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
