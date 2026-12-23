import { usePageState, type PageState } from '@/shared/hooks/use-page-state.ts';
import { useEffect, useMemo, useRef } from 'react';

type UsePaginationOptions = {
  resetKey?: unknown;
  initialPage?: number;
  initialPageSize?: number;
};

export type PaginationState = PageState & {
  request: {
    page: number;
    size: number;
  };
};

export function usePagination({
  resetKey,
  initialPage = 0,
  initialPageSize = 6,
}: UsePaginationOptions = {}): PaginationState {
  const pagination = usePageState({ initialPage, initialPageSize });
  const resetKeyValue = JSON.stringify(resetKey ?? null);
  const isFirstReset = useRef(true);
  const changePageRef = useRef(pagination.changePage);
  changePageRef.current = pagination.changePage;

  useEffect(() => {
    if (isFirstReset.current) {
      isFirstReset.current = false;
      return;
    }
    changePageRef.current(0);
  }, [resetKeyValue]);

  const request = useMemo(
    () => ({
      page: pagination.page,
      size: pagination.pageSize,
    }),
    [pagination.page, pagination.pageSize],
  );

  return {
    ...pagination,
    request,
  };
}
