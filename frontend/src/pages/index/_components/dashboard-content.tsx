import AddLanguageDialog
  from '@/pages/index/_components/add-language-dialog/add-language-dialog.tsx';
import DashboardHeader from '@/pages/index/_components/dashboard-header.tsx';
import { createEnrollmentFilterFields } from '@/pages/index/_components/enrollment-filters/enrollment-filter-fields.ts';
import LanguageCardsEmptyState from '@/pages/index/_components/language-cards-empty-state.tsx';
import LanguageCardsGrid from '@/pages/index/_components/language-cards-grid.tsx';
import LanguageCardsLoading from '@/pages/index/_components/language-cards-loading.tsx';
import {
  CEFRControllerApi,
  EnrollmentControllerApi,
  type LanguageEnrollmentsSearchCriteria,
} from '@/api/api.ts';
import Paginator from '@/shared/components/paginator.tsx';
import Filters from '@/shared/filters/filters.tsx';
import { useFilters } from '@/shared/filters/use-filters.ts';
import { useApiClient } from '@/shared/hooks/use-api-client.ts';
import { usePagination } from '@/shared/hooks/use-pagination.ts';
import { usePaginator } from '@/shared/hooks/use-paginator.ts';
import { useQuery } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  CEFR_LIST,
  ENROLLMENTS_LIST,
  USER_LANGUAGES_LIST,
} from '@/shared/constants/queryKeys.ts';


export default function DashboardContent() {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const enrollmentApi = useApiClient(EnrollmentControllerApi);
  const cefrApi = useApiClient(CEFRControllerApi);

  const { data: userLanguages = [], isLoading: userLanguagesLoading } = useQuery({
    queryKey: [USER_LANGUAGES_LIST],
    queryFn: () =>
      enrollmentApi.getLanguageEnrollmentsByUser(),
    select: (response) => response.data,
  });
  const userEnrolledLanguageIds = userLanguages.map((language) => language.id);

  const { data: cefrLevels = [] } = useQuery({
    queryKey: [CEFR_LIST],
    queryFn: () => cefrApi.getAllCefrs(),
    select: (response) => response.data,
  });

  const filterFields = useMemo(
    () => createEnrollmentFilterFields({ t, languages: userLanguages, levels: cefrLevels }),
    [cefrLevels, t, userLanguages],
  );
  const filters = useFilters<LanguageEnrollmentsSearchCriteria>(filterFields);
  const pagination = usePagination({ resetKey: filters.criteria });

  const { data: enrollmentsPage, isLoading } = useQuery({
    queryKey: [ENROLLMENTS_LIST, pagination.request, filters.criteria],
    queryFn: () =>
      enrollmentApi.getPaginatedLanguageEnrollments({
        request: {
          ...pagination.request,
          criteria: filters.criteria,
        },
      }),
    select: (response) => response.data,
  });
  const { data: enrollments = [], meta } = enrollmentsPage ?? {};
  const { totalElements = 0, totalPages = 0 } = meta ?? {};
  const paginator = usePaginator({
    totalPages,
    pagination,
  });

  const openAddLanguageDialog = () => setOpen(true);
  const hasLanguages = userLanguages.length > 0;
  const showFilters = hasLanguages || filters.activeFieldIds.length > 0;
  const showFilteredEmptyState =
    hasLanguages && totalElements === 0 && filters.hasActiveFilters;

  return (
    <main className="container py-10">
      <DashboardHeader
        showAddLanguageButton={hasLanguages || totalElements > 0}
        onAddLanguage={openAddLanguageDialog}
      />

      {(showFilters || totalPages > 0) && (
        <div className="mb-6 flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
          {showFilters ? (
            <Filters {...filters} />
          ) : (
            <div />
          )}
          <Paginator {...paginator} />
        </div>
      )}

      {isLoading || userLanguagesLoading ? (
        <LanguageCardsLoading />
      ) : !hasLanguages && totalElements === 0 ? (
        <LanguageCardsEmptyState onAddLanguage={openAddLanguageDialog} />
      ) : showFilteredEmptyState || totalElements === 0 ? (
        <LanguageCardsEmptyState
          onAddLanguage={openAddLanguageDialog}
          filtered
          onClearFilters={filters.clearFilters}
        />
      ) : (
        <LanguageCardsGrid enrollments={enrollments} />
      )}

      <AddLanguageDialog open={open} onOpenChange={setOpen}
                         userEnrolledLanguagesIds={userEnrolledLanguageIds} />
    </main>
  );
}
