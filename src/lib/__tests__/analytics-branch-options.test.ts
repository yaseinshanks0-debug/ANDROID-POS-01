import test from 'node:test';
import assert from 'node:assert/strict';
import { buildAnalyticsBranchOptions } from '../analytics-branch-options';
import type { BranchRecord } from '../types';

const branches: BranchRecord[] = [
  {
    id: 'br-comp-main',
    companyId: 'comp-alpha',
    name: 'Main Branch',
    nameAr: 'الفرع الرئيسي',
    code: 'MAIN',
    isActive: true,
  },
  {
    id: 'br-comp-closed',
    companyId: 'comp-alpha',
    name: 'Closed Branch',
    nameAr: 'فرع مغلق',
    code: 'CLOSED',
    isActive: false,
  },
  {
    id: 'br-comp-north',
    companyId: 'comp-alpha',
    name: 'North Branch',
    code: 'NORTH',
    isActive: true,
  },
];

test('buildAnalyticsBranchOptions returns active company branches with Arabic-first labels', () => {
  assert.deepEqual(buildAnalyticsBranchOptions(branches), [
    { id: 'br-comp-main', nameAr: 'الفرع الرئيسي', name: 'Main Branch' },
    { id: 'br-comp-north', nameAr: 'North Branch', name: 'North Branch' },
  ]);
});

test('buildAnalyticsBranchOptions returns an empty list when no branches exist', () => {
  assert.deepEqual(buildAnalyticsBranchOptions([]), []);
});
