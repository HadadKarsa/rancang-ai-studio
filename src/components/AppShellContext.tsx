'use client';

import * as React from 'react';

interface AppShellContextValue {
  projectBreadcrumb: string | null;
  setProjectBreadcrumb: (name: string | null) => void;
  modelRefreshTick: number;
  refreshActiveModel: () => void;
  projectsRefreshTick: number;
  refreshProjects: () => void;
  composerFocusTick: number;
  requestNewProject: () => void;
}

const AppShellContext = React.createContext<AppShellContextValue>({
  projectBreadcrumb: null,
  setProjectBreadcrumb: () => {},
  modelRefreshTick: 0,
  refreshActiveModel: () => {},
  projectsRefreshTick: 0,
  refreshProjects: () => {},
  composerFocusTick: 0,
  requestNewProject: () => {},
});

export function AppShellProvider({ children }: { children: React.ReactNode }) {
  const [projectBreadcrumb, setProjectBreadcrumb] = React.useState<string | null>(null);
  const [modelRefreshTick, setModelRefreshTick] = React.useState(0);
  const [projectsRefreshTick, setProjectsRefreshTick] = React.useState(0);
  const [composerFocusTick, setComposerFocusTick] = React.useState(0);

  const refreshActiveModel = React.useCallback(() => {
    setModelRefreshTick((n) => n + 1);
  }, []);

  const refreshProjects = React.useCallback(() => {
    setProjectsRefreshTick((n) => n + 1);
  }, []);

  const requestNewProject = React.useCallback(() => {
    setComposerFocusTick((n) => n + 1);
  }, []);

  const value = React.useMemo(
    () => ({
      projectBreadcrumb,
      setProjectBreadcrumb,
      modelRefreshTick,
      refreshActiveModel,
      projectsRefreshTick,
      refreshProjects,
      composerFocusTick,
      requestNewProject,
    }),
    [
      projectBreadcrumb,
      modelRefreshTick,
      refreshActiveModel,
      projectsRefreshTick,
      refreshProjects,
      composerFocusTick,
      requestNewProject,
    ],
  );

  return <AppShellContext.Provider value={value}>{children}</AppShellContext.Provider>;
}

export function useAppShell() {
  return React.useContext(AppShellContext);
}
