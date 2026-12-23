import type { CefrResponse, LanguageResponse } from '@/api/api.ts';
import { getLanguageFlag } from '@/shared/lib/language-flags.ts';
import type { FilterField } from '@/shared/filters/filter-types.ts';
import type { TFunction } from 'i18next';

export function createEnrollmentFilterFields({
  t,
  languages,
  levels,
}: {
  t: TFunction;
  languages: LanguageResponse[];
  levels: CefrResponse[];
}): FilterField[] {
  return [
    {
      id: 'name',
      label: t('dashboard.filters.fields.name'),
      type: 'text',
    },
    {
      id: 'languageIds',
      label: t('dashboard.filters.fields.languageIds'),
      type: 'multiselect',
      valueType: 'number',
      searchPlaceholder: t('filters.searchLanguages'),
      options: languages.map((language) => ({
        value: String(language.id),
        label: language.name,
        prefix: getLanguageFlag(language.code),
      })),
    },
    {
      id: 'currentLevels',
      label: t('dashboard.filters.fields.currentLevels'),
      type: 'multiselect',
      options: levels.map((level) => ({
        value: level.level,
        label: level.level,
      })),
    },
    {
      id: 'goalDoneToday',
      label: t('dashboard.filters.fields.goalDoneToday'),
      type: 'boolean',
    },
    {
      id: 'hasActivityToday',
      label: t('dashboard.filters.fields.hasActivityToday'),
      type: 'boolean',
    },
    {
      id: 'minProgressPercent',
      label: t('dashboard.filters.fields.ffff'),
      type: 'number',
    },
    {
      id: 'maxProgressPercent',
      label: t('dashboard.filters.fields.ff'),
      type: 'number',
    },
  ];
}
