import { ProjectType } from '@tornotron/echno-core/project/types';

export const PROJECT_TYPE_LABELS: Record<ProjectType, string> = {
  [ProjectType.RESIDENTIAL]: 'Residential',
  [ProjectType.COMMERCIAL]: 'Commercial',
  [ProjectType.INDUSTRIAL]: 'Industrial',
  [ProjectType.INFRASTRUCTURE]: 'Infrastructure',
  [ProjectType.INSTITUTIONAL]: 'Institutional',
  [ProjectType.MIXED_USE]: 'Mixed use',
  [ProjectType.OTHER]: 'Other',
};
