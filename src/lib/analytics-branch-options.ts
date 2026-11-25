import type { BranchRecord } from './types';

export interface AnalyticsBranchOption {
  id: string;
  nameAr: string;
  name: string;
}

export function buildAnalyticsBranchOptions(
  branches: readonly BranchRecord[]
): AnalyticsBranchOption[] {
  return branches
    .filter((branch) => branch.isActive !== false)
    .map((branch) => ({
      id: branch.id,
      nameAr: branch.nameAr || branch.name,
      name: branch.name,
    }));
}
