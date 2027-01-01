'use client';

import { Suspense } from 'react';
import Link from 'next/link';
import { Building2 } from 'lucide-react';
import {
  EmptyState,
  ErrorState,
  PageHeader,
  PageSkeleton,
} from '@/components/common';
import { AccessGate } from '@/components/common/access-gate';
import { Button } from '@/components/shadcn/button';
import { Card } from '@/components/shadcn/card';
import { ProjectFilter } from '@/components/shared/project-filter';
import { AddObservationDialog } from '@/features/inspections/components/add-observation-dialog';
import { ObservationQueue } from '@/features/inspections/components/observation-queue';
import { useSelectedProject } from '@/hooks/use-selected-project';
import { OBSERVATION_READ_ACCESS } from '@/nav/access/roles';
import { routes } from '@/nav';

/**
 * The observation queue: findings from people, models and devices on one
 * project, pending first. A reviewer decides on each from the drawer. The
 * page opens on a project, so there is work on screen from the start.
 */
function ObservationsPageContent() {
  const { projects, projectId, setProjectId, isLoading, isError, refetch } =
    useSelectedProject();

  return (
    <div className="space-y-4 sm:space-y-6">
      <PageHeader
        title="Observations"
        description="What was seen on site, by whom or what, and what it became."
        actions={
          projectId !== undefined && (
            <AddObservationDialog projectId={projectId} />
          )
        }
      />
      {isLoading ? (
        <PageSkeleton withHeader={false} label="Loading observations" />
      ) : isError ? (
        <Card className="py-0">
          <ErrorState
            title="Your projects could not be loaded"
            onRetry={() => void refetch()}
          />
        </Card>
      ) : projectId === undefined ? (
        <Card className="py-0">
          <EmptyState
            icon={Building2}
            title="No projects yet"
            description="Observations belong to a project. They appear here once you are on one."
            action={
              <Button asChild size="sm">
                <Link href={routes.projects.allProjects.href}>
                  Go to projects
                </Link>
              </Button>
            }
          />
        </Card>
      ) : (
        <ObservationQueue
          // Filters and the page in hand belong to one project.
          key={projectId}
          projectId={projectId}
          showSummary
          leadingFilter={
            <ProjectFilter
              projects={projects}
              projectId={projectId}
              onChange={setProjectId}
            />
          }
          addAction={<AddObservationDialog projectId={projectId} />}
        />
      )}
    </div>
  );
}

export default function ObservationsPage() {
  return (
    <AccessGate
      config={OBSERVATION_READ_ACCESS}
      subject="view observations"
      allowed="roles your organization has given this permission"
      backHref={routes.href}
      backLabel="Back to Home"
    >
      <Suspense fallback={<PageSkeleton />}>
        <ObservationsPageContent />
      </Suspense>
    </AccessGate>
  );
}
