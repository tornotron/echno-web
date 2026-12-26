'use client';

import { use } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { getErrorMessage, getErrorTitle } from '@tornotron/echno-core';
import { useProject } from '@tornotron/echno-core/project/hooks';
import { useClearFormDraft } from '@/hooks/use-form-draft';
import { FORM_DRAFT_IDS } from '@/lib/forms/form-draft-ids';
import { useCreateIssue } from '@tornotron/echno-core/issue/hooks';
import { PageHeader, AccessGate } from '@/components/common';
import { toast } from '@/lib/styles/toast-styles';
import { logger } from '@/lib/logger';
import { routes } from '@/nav';
import { useDirectAttachmentUpload } from '@/hooks/use-direct-attachment-upload';
import { AttachmentEntityType } from '@/lib/attachments/entity-types';
import {
  IssueForm,
  type IssueFormSubmitData,
} from '@/features/issues/components';
import { buildCreateIssuePayload } from '@/features/issues/issue-payload';
import { ISSUE_CREATE_ACCESS } from '@/nav/access/roles';

interface PageProps {
  params: Promise<{ id: string }>;
}

function NewIssuePageContent({ params }: PageProps) {
  const { id: projectId } = use(params);
  const router = useRouter();
  const searchParams = useSearchParams();

  const fromTaskId = searchParams.get('taskId') || '';
  const fromTaskTitle = searchParams.get('taskTitle') || '';

  const { data: project } = useProject(Number.parseInt(projectId));
  const createMutation = useCreateIssue();
  const clearFormDraft = useClearFormDraft();
  const directUpload = useDirectAttachmentUpload();
  const isSubmitting = createMutation.isPending || directUpload.isUploading;

  async function handleSubmit(data: IssueFormSubmitData) {
    const issueData = buildCreateIssuePayload(data.fields, projectId);

    try {
      // Create the issue JSON-only, then upload attachments direct-to-storage
      // against the new id. The legacy multipart path (passing
      // `files: { attachments }` into the create mutation) still works and is
      // the fallback until this flow is verified across entity types.
      const created = await createMutation.mutateAsync({ data: issueData });

      // The record exists now, so the local draft describes work already done.
      // Left behind it would be offered on the next visit to this form.
      clearFormDraft(FORM_DRAFT_IDS.ISSUE, undefined, projectId);

      if (data.attachments.length > 0) {
        const result = await directUpload.upload(
          created.id,
          AttachmentEntityType.ISSUE_ATTACHMENTS,
          data.attachments
        );
        if (result.errors.length > 0) {
          toast.warning('Issue created, some files failed', {
            description: `${result.errors.length} of ${data.attachments.length} attachment(s) did not upload. You can re-add them from the issue.`,
          });
          router.push(
            routes.projects.allProjects.detail(projectId).issues.href
          );
          return;
        }
      }

      toast.success('Issue Created', {
        description: 'The issue has been created successfully',
      });
      router.push(routes.projects.allProjects.detail(projectId).issues.href);
    } catch (error) {
      const title = getErrorTitle(error, 'Failed to Create Issue');
      const description = getErrorMessage(error);
      toast.error(title, { description });
      logger.error('Failed to create issue:', error);
    }
  }

  return (
    <div className="space-y-4 sm:space-y-6">
      <PageHeader
        title="Report New Issue"
        description={
          project
            ? `Document and track issues for ${project.projectName}`
            : 'Document and track issues or problems'
        }
      />
      <IssueForm
        mode="create"
        projectId={projectId}
        initialTaskId={fromTaskId}
        initialTaskTitle={fromTaskTitle}
        isSubmitting={isSubmitting}
        uploadStates={directUpload.states}
        onSubmit={handleSubmit}
        onCancel={() => router.back()}
      />
    </div>
  );
}

export default function NewIssuePage(
  props: Parameters<typeof NewIssuePageContent>[0]
) {
  return (
    <AccessGate
      config={ISSUE_CREATE_ACCESS}
      subject="raise issues"
      allowed="roles your organization has given this permission"
      backHref={routes.projects.href}
      backLabel="Back to Projects"
    >
      <NewIssuePageContent {...props} />
    </AccessGate>
  );
}
