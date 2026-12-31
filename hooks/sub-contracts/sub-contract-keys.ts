export const subContractKeys = {
  all: ['sub-contracts'] as const,
  lists: () => [...subContractKeys.all, 'list'] as const,
  figures: () => [...subContractKeys.all, 'figures'] as const,
  stats: (params: object) => [...subContractKeys.figures(), params] as const,
  detail: (id: number) => [...subContractKeys.all, 'detail', id] as const,
};
