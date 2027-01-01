'use client';

import { useCallback, useEffect, useMemo } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useProjects } from '@tornotron/echno-core/project/hooks';
import {
  parseProjectId,
  pickDefaultProject,
  readLastProject,
  rememberLastProject,
} from '@/lib/utils/default-project';

/**
 * The project a page is about, for pages that show one project at a time.
 *
 * The page opens on a project instead of asking for one first (see
 * `pickDefaultProject`), and the choice is kept in `?project=`, so a reload, a
 * shared link and the back button all land on the same one. The page must sit
 * in a `Suspense` boundary, because it reads the search params.
 */
export function useSelectedProject() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { data, isLoading, isError, error, refetch } = useProjects();
  const projects = useMemo(() => data ?? [], [data]);
  const search = searchParams.toString();
  const fromUrl = parseProjectId(searchParams.get('project'));

  const projectId = useMemo(
    () =>
      pickDefaultProject(projects, { fromUrl, lastUsed: readLastProject() }),
    [projects, fromUrl]
  );

  const setProjectId = useCallback(
    (id: number) => {
      const next = new URLSearchParams(search);
      next.set('project', String(id));
      router.replace(`${pathname}?${next.toString()}`, { scroll: false });
    },
    [router, pathname, search]
  );

  useEffect(() => {
    if (projectId === undefined) return;
    rememberLastProject(projectId);
    if (projectId !== fromUrl) setProjectId(projectId);
  }, [projectId, fromUrl, setProjectId]);

  return {
    projects,
    projectId,
    setProjectId,
    isLoading,
    isError,
    error,
    refetch,
  };
}
