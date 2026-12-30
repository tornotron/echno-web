/**
 * Proof documents on a leave request: the list, attaching and removing.
 *
 * Documents can only be added to or removed from a draft. A request whose
 * policy needs proof is saved as a draft, has its document attached, then is
 * submitted; the leave form does those steps in that order.
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { leaveService } from '@tornotron/echno-core/leave/services';
import { leaveKeys } from '@tornotron/echno-core/leave/hooks/keys';
import { getErrorMessage, getErrorTitle } from '@tornotron/echno-core';
import { toast } from '@/lib/styles/toast-styles';

/** Cache key of one request's documents, under that request's own key. */
export const leaveRequestDocumentsKey = (requestId: number) =>
  [...leaveKeys.request(requestId), 'documents'] as const;

/** The documents attached to a request; idle until a request id is given. */
export const useLeaveRequestDocuments = (requestId: number | undefined) =>
  useQuery({
    queryKey: leaveRequestDocumentsKey(requestId ?? 0),
    queryFn: () => leaveService.getRequestDocuments(requestId!),
    enabled: !!requestId,
  });

/**
 * Attaches files to a draft. The caller reports failure: when the draft was
 * just created, the message has to say that it was saved.
 */
export const useUploadLeaveRequestDocuments = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ requestId, files }: { requestId: number; files: File[] }) =>
      leaveService.uploadRequestDocuments(requestId, files),
    onSuccess: (_data, { requestId }) => {
      queryClient.invalidateQueries({
        queryKey: leaveRequestDocumentsKey(requestId),
      });
      queryClient.invalidateQueries({ queryKey: leaveKeys.request(requestId) });
    },
  });
};

/** Removes one document from a draft. */
export const useDeleteLeaveRequestDocument = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      requestId,
      attachmentId,
    }: {
      requestId: number;
      attachmentId: number;
    }) => leaveService.deleteRequestDocument(requestId, attachmentId),
    onSuccess: (_data, { requestId }) => {
      queryClient.invalidateQueries({
        queryKey: leaveRequestDocumentsKey(requestId),
      });
      queryClient.invalidateQueries({ queryKey: leaveKeys.request(requestId) });
    },
    onError: (err) =>
      toast.error(getErrorTitle(err, 'Failed to Remove Document'), {
        description: getErrorMessage(err),
      }),
  });
};
