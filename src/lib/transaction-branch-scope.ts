export interface BranchScopedTransaction {
  branchId: string;
}

export function applyActiveBranchScope<T extends object>(
  draft: T,
  activeBranchId: string
): T & BranchScopedTransaction {
  const branchId: BranchScopedTransaction = { branchId: activeBranchId };
  return Object.assign({}, draft, branchId);
}
