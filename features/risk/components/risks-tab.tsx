'use client';

import { useRisks } from '@tornotron/echno-core/risk/hooks';
import { useCan } from '@/hooks/use-can';
import {
  RISK_CREATE_ACCESS,
  RISK_DELETE_ACCESS,
  RISK_EDIT_ACCESS,
} from '@/nav/access/roles';
import { RiskRegister } from './risk-register';
import { LocalRiskImport } from './local-risk-import';

interface RisksTabProps {
  projectId: number;
}

/**
 * The project's risk register, read from the server so everyone on the
 * project sees the same one. Adding, changing and deleting a risk each ask
 * their own access-matrix permission, as on the backend.
 */
export function RisksTab({ projectId }: RisksTabProps) {
  const { allowed: canWrite } = useCan(RISK_CREATE_ACCESS);
  const { allowed: canEdit } = useCan(RISK_EDIT_ACCESS);
  const { allowed: canDelete } = useCan(RISK_DELETE_ACCESS);
  const { data: risks = [], isLoading, isError, refetch } = useRisks(projectId);

  return (
    <div className="space-y-4">
      <LocalRiskImport projectId={projectId} canWrite={canWrite} />
      <RiskRegister
        projectId={projectId}
        risks={risks}
        canWrite={canWrite}
        canEdit={canEdit}
        canDelete={canDelete}
        isLoading={isLoading}
        onRetry={isError ? () => void refetch() : undefined}
      />
    </div>
  );
}
