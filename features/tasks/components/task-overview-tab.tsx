'use client';

import { isTaskComplete } from '@/lib/tasks/is-task-complete';
import { Badge } from '@/components/shadcn/badge';
import { Button } from '@/components/shadcn/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/shadcn/card';
import {
  AlertCircle,
  Calendar,
  CalendarClock,
  Download,
  FileText,
  Image as ImageIcon,
  Sheet,
  Box,
  File,
  Paperclip,
  Tag,
  TrendingUp,
  User,
  Trash2,
  Users,
} from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { routes } from '@/nav';
import { employeeFilterHref } from '@/hooks/use-employee-filter';
import { differenceInCalendarDays, format } from 'date-fns';
import { type Task } from '@tornotron/echno-core/task/types';
import { getErrorMessage, getErrorTitle } from '@tornotron/echno-core';
import {
  AttachmentType,
  formatFileSize,
} from '@tornotron/echno-core/attachment/types';
import { taskKeys } from '@tornotron/echno-core/task/hooks/keys';
import { useQueryClient } from '@tanstack/react-query';
import { EmployeeAvatar } from '@/components/shared/employee-avatar';
import {
  DetailField,
  DetailFieldGrid,
  DetailSummary,
} from '@/components/shared/detail-summary';
import { StatTile, StatTileGrid } from '@/components/shared/stat-tiles';
import { toast } from '@/lib/styles/toast-styles';
import { AttachmentsUploader } from '@/components/common';
import { useDirectAttachmentUpload } from '@/hooks/use-direct-attachment-upload';
import { AttachmentEntityType } from '@/lib/attachments/entity-types';

const MAX_FILE_SIZE = 10 * 1024 * 1024;
import {
  isValidAttachmentUrl,
  getSafeDownloadUrl,
} from '@/lib/utils/attachment-url';

// ---------------------------------------------------------------------------
// Attachment icon helper
// ---------------------------------------------------------------------------

function getAttachmentIcon(type: AttachmentType) {
  switch (type) {
    case AttachmentType.image: {
      return ImageIcon;
    }
    case AttachmentType.pdf:
    case AttachmentType.document: {
      return FileText;
    }
    case AttachmentType.spreadsheet: {
      return Sheet;
    }
    case AttachmentType.cad: {
      return Box;
    }
    default: {
      return File;
    }
  }
}

function scrollTo(id: string) {
  document.querySelector(`#${id}`)?.scrollIntoView({ behavior: 'smooth' });
}

// ---------------------------------------------------------------------------
// TaskOverviewTab
// ---------------------------------------------------------------------------

interface TaskOverviewTabProps {
  task: Task;
  taskId: number;
  onDeleteAttachment: (id: number) => void;
  onOpenIssues: () => void;
  /**
   * Why changes and additions to the task are held by an open client remark,
   * or null when they are not.
   */
  holdMessage?: string | null;
}

export function TaskOverviewTab({
  task,
  taskId,
  onDeleteAttachment,
  onOpenIssues,
  holdMessage = null,
}: TaskOverviewTabProps) {
  const directUpload = useDirectAttachmentUpload();
  const queryClient = useQueryClient();

  const startLabel = task.startDate
    ? format(task.startDate, 'MMM d, yyyy')
    : undefined;
  const dueLabel = task.endDate
    ? format(task.endDate, 'MMM d, yyyy')
    : undefined;
  // A completed task has nothing left to count down to.
  const daysLeft =
    task.endDate && !isTaskComplete(task)
      ? differenceInCalendarDays(task.endDate, new Date())
      : undefined;

  return (
    <div className="space-y-4 sm:space-y-6">
      <DetailSummary
        title="Task details"
        data-testid="task-details"
        facts={[
          { label: 'Start', value: startLabel },
          { label: 'Due', value: dueLabel },
          { label: 'Category', value: task.category?.name },
          { label: 'Created by', value: task.creator?.name },
        ]}
      >
        <DetailFieldGrid>
          <DetailField label="Start Date" icon={Calendar}>
            {startLabel ?? 'Not set'}
          </DetailField>
          <DetailField label="Due Date" icon={Calendar}>
            {dueLabel ?? 'Not set'}
          </DetailField>
          {task.creator && (
            <DetailField label="Created By" icon={User}>
              <Link
                href={employeeFilterHref(
                  routes.projects.allTasks,
                  task.creator.id,
                  'creator'
                )}
                className="flex items-center gap-3 rounded-lg p-2 transition-colors hover:bg-zinc-100 dark:hover:bg-zinc-800"
              >
                <EmployeeAvatar employee={task.creator} size="sm" />
                <div className="flex-1 overflow-hidden">
                  <p className="truncate text-sm font-medium text-zinc-900 dark:text-zinc-100">
                    {task.creator.name}
                  </p>
                  <p className="truncate text-xs text-zinc-600 dark:text-zinc-400">
                    {task.creator.designation || 'Project Manager'}
                  </p>
                </div>
              </Link>
            </DetailField>
          )}
          {task.category && (
            <DetailField
              label="Category"
              icon={Tag}
              className="sm:col-span-2 lg:col-span-3"
            >
              <div className="flex items-start gap-3 rounded-lg border border-zinc-200 bg-linear-to-br from-zinc-50 to-zinc-100 p-4 transition-all hover:shadow-md dark:border-zinc-700 dark:from-zinc-800 dark:to-zinc-900">
                {task.category.image ? (
                  <Image
                    src={task.category.image}
                    alt={task.category.name}
                    width={48}
                    height={48}
                    className="h-12 w-12 rounded-md object-cover"
                  />
                ) : (
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-md bg-linear-to-br from-blue-500 to-blue-600 text-lg font-bold text-white shadow-sm">
                    {task.category.icon}
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <h4 className="font-semibold text-zinc-900 dark:text-zinc-100">
                    {task.category.name}
                  </h4>
                  {task.subCategory && (
                    <p className="mt-0.5 text-sm font-medium text-zinc-700 dark:text-zinc-300">
                      {task.subCategory}
                    </p>
                  )}
                  {task.category.description && (
                    <p className="mt-1 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                      {task.category.description}
                    </p>
                  )}
                </div>
              </div>
            </DetailField>
          )}
          {task.tags && task.tags.length > 0 && (
            <DetailField label="Tags" icon={Tag}>
              <div className="flex flex-wrap gap-2">
                {task.tags.map((tag, i) => (
                  <Badge key={i} variant="outline">
                    {tag}
                  </Badge>
                ))}
              </div>
            </DetailField>
          )}
        </DetailFieldGrid>
      </DetailSummary>

      <StatTileGrid className="xl:grid-cols-5">
        <StatTile
          label="Progress"
          icon={TrendingUp}
          value={`${task.progress}%`}
          tone={isTaskComplete(task) ? 'green' : 'blue'}
          hint={
            <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-700">
              <div
                className="h-full bg-blue-600 dark:bg-blue-500"
                style={{ width: `${task.progress}%` }}
              />
            </div>
          }
        />
        {daysLeft !== undefined && (
          <StatTile
            label={daysLeft < 0 ? 'Days Overdue' : 'Days Left'}
            icon={CalendarClock}
            value={Math.abs(daysLeft)}
            tone={daysLeft < 0 ? 'red' : 'neutral'}
          />
        )}
        <StatTile
          label="Related Issues"
          icon={AlertCircle}
          value={task.issues?.length ?? 0}
          onClick={onOpenIssues}
        />
        <StatTile
          label="Assignees"
          icon={Users}
          value={task.assignees?.length ?? 0}
          onClick={() => scrollTo('task-assignees')}
        />
        <StatTile
          label="Attachments"
          icon={Paperclip}
          value={task.attachments?.length ?? 0}
          onClick={() => scrollTo('task-attachments')}
        />
      </StatTileGrid>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Main content */}
        <div className="space-y-6 lg:col-span-2">
          {/* Description */}
          <Card>
            <CardHeader>
              <CardTitle>Description</CardTitle>
            </CardHeader>
            <CardContent>
              {task.description ? (
                <p className="whitespace-pre-wrap text-zinc-700 dark:text-zinc-300">
                  {task.description}
                </p>
              ) : (
                <p className="text-zinc-500 italic dark:text-zinc-500">
                  No description provided
                </p>
              )}
            </CardContent>
          </Card>

          {/* Attachments */}
          <Card id="task-attachments">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="flex items-center space-x-2">
                    <Paperclip className="h-5 w-5" />
                    <span>Attachments</span>
                    {task.attachments && task.attachments.length > 0 && (
                      <Badge variant="outline">{task.attachments.length}</Badge>
                    )}
                  </CardTitle>
                  <CardDescription>Files attached to this task</CardDescription>
                </div>
                <AttachmentsUploader
                  onUpload={async (files) => {
                    const valid = files.filter((f) => f.size <= MAX_FILE_SIZE);
                    const invalid = files
                      .filter((f) => f.size > MAX_FILE_SIZE)
                      .map((f) => f.name);
                    if (invalid.length > 0)
                      toast.error('Some files exceed 10MB', {
                        description: `Not uploaded: ${invalid.join(', ')}`,
                      });
                    if (valid.length === 0) return;
                    // Direct-to-storage upload against the existing task id.
                    try {
                      const result = await directUpload.upload(
                        taskId,
                        AttachmentEntityType.TASK_ATTACHMENTS,
                        valid
                      );
                      // The direct-upload hook only appends to the standalone
                      // attachment-list cache; refetch the task so its embedded
                      // `attachments` (rendered here) reflect the new files.
                      if (result.attachments.length > 0) {
                        queryClient.invalidateQueries({
                          queryKey: taskKeys.detail(taskId),
                        });
                      }
                      if (result.errors.length > 0) {
                        toast.warning('Some files failed to upload', {
                          description: `${result.errors.length} of ${valid.length} file(s) did not upload. Please try again.`,
                        });
                      } else {
                        toast.success('Attachments uploaded', {
                          description:
                            'The files have been attached to the task',
                        });
                      }
                    } catch (error) {
                      const title = getErrorTitle(
                        error,
                        'Failed to Upload Files'
                      );
                      const description = getErrorMessage(error);
                      toast.error(title, { description });
                    }
                  }}
                  isPending={directUpload.isUploading}
                />
              </div>
            </CardHeader>
            <CardContent>
              {task.attachments && task.attachments.length > 0 ? (
                <div className="flex flex-wrap gap-3">
                  {task.attachments.map((attachment) => {
                    const Icon = getAttachmentIcon(attachment.fileType);
                    const key =
                      attachment.id ||
                      `${attachment.file}-${attachment.createdAt?.getTime() ?? 'noDate'}`;
                    const safeDownloadUrl = getSafeDownloadUrl(attachment);
                    const isValidUrl = isValidAttachmentUrl(attachment.file);

                    return (
                      <div
                        key={key}
                        className="group relative flex h-28 w-28 flex-col items-center justify-between rounded-lg border border-zinc-200 p-3 transition-colors hover:bg-zinc-50 dark:border-zinc-800 dark:hover:bg-zinc-800/50"
                      >
                        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-100 dark:bg-blue-900/20">
                          <Icon className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                        </div>
                        <p className="w-full truncate text-center text-xs font-medium text-zinc-900 dark:text-zinc-100">
                          {attachment.fileName}
                        </p>
                        <p className="text-xs text-zinc-500 dark:text-zinc-400">
                          {formatFileSize(attachment.fileSize)}
                        </p>
                        {isValidUrl && (
                          <a
                            href={safeDownloadUrl}
                            download
                            aria-label={`Download ${attachment.fileName}`}
                            className="absolute inset-0 flex items-center justify-center gap-2 rounded-lg bg-zinc-900/60 opacity-0 transition-opacity group-hover:opacity-100"
                          >
                            <Download className="h-5 w-5 text-white" />
                          </a>
                        )}
                        {attachment.id && (
                          <Button
                            variant="ghost"
                            size="icon"
                            disabled={!!holdMessage}
                            title={holdMessage ?? undefined}
                            onClick={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              onDeleteAttachment(attachment.id);
                            }}
                            className="absolute top-1 right-1 h-6 w-6 bg-red-500/90 opacity-0 transition-opacity group-hover:opacity-100 hover:bg-red-600"
                            aria-label={`Delete ${attachment.fileName}`}
                          >
                            <Trash2 className="h-3 w-3 text-white" />
                          </Button>
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="py-8 text-center">
                  <Paperclip className="mx-auto mb-2 h-8 w-8 text-zinc-400" />
                  <p className="text-sm text-zinc-600 dark:text-zinc-400">
                    No attachments yet
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Assignees */}
          <Card id="task-assignees">
            <CardHeader>
              <CardTitle className="text-base">
                <Users className="mr-2 inline h-4 w-4" />
                Assignees
                {task.assignees && task.assignees.length > 0 && (
                  <Badge variant="outline" className="ml-2">
                    {task.assignees.length}
                  </Badge>
                )}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {task.assignees && task.assignees.length > 0 ? (
                <div className="space-y-2">
                  {task.assignees.map((assignee, i) => (
                    <Link
                      key={i}
                      href={employeeFilterHref(
                        routes.projects.allTasks,
                        assignee.id,
                        'assignee'
                      )}
                      className="flex items-center gap-3 rounded-lg p-2 transition-colors hover:bg-zinc-100 dark:hover:bg-zinc-800"
                    >
                      <EmployeeAvatar employee={assignee} size="sm" />
                      <div className="flex-1 overflow-hidden">
                        <p className="truncate text-sm font-medium text-zinc-900 dark:text-zinc-100">
                          {assignee.name}
                        </p>
                        <p className="truncate text-xs text-zinc-600 dark:text-zinc-400">
                          {assignee.designation || 'Team Member'}
                        </p>
                      </div>
                    </Link>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-zinc-600 dark:text-zinc-400">
                  No assignees
                </p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
