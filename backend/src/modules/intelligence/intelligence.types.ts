export const AGENT_NAMES = {
  PROJECT_ANALYST: 'Agent 1: Project Analyst',
  TASK_PLANNER: 'Agent 2: Task Planner',
  TASK_COORDINATOR: 'Agent 3: Task Coordinator',
  CODE_INTELLIGENCE: 'Agent 4: Code Intelligence Agent',
  TESTING_ANALYST: 'Agent 5: Testing Analyst',
  RISK_ASSESSMENT: 'Agent 6: Risk Assessment Agent',
  REPORTING_AGENT: 'Agent 7: Reporting Agent',
  PLANNING_AGENT: 'Agent 8: Planning Agent',
} as const;

export interface SecurityFindingItem {
  file: string;
  line: number;
  label: string;
}

export interface DependencyAlertItem {
  packageName: string;
  spec: string;
  reason: string;
}

export interface DeterministicRepoMetrics {
  totalFiles: number;
  inspectedFilesCount: number;
  languages: Record<string, number>;
  sourceFilesCount: number;
  testFilesCount: number;
  hasTestSuite: boolean;
  hasCiConfig: boolean;
  hasDockerfile: boolean;
  hasLockfile?: boolean;
  todoMarkers: Array<{ file: string; line: number; text: string }>;
  securityFindings?: SecurityFindingItem[];
  dependencyAlerts?: DependencyAlertItem[];
  oversizedFiles?: Array<{ file: string; lines: number }>;
  dependencies: string[];
  devDependencies: string[];
  frameworks: string[];
}

export interface ModuleClassificationItem {
  name: string;
  category: string;
  fileCount: number;
  samplePaths: string[];
  completeness: 'COMPLETE' | 'PARTIAL' | 'MISSING_TESTS';
}
