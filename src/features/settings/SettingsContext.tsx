import {
  createContext,
  useContext,
  useState,
  type Dispatch,
  type ReactNode,
  type SetStateAction,
} from 'react';
import type { SettingsState } from './types';

interface SettingsContextValue {
  state: SettingsState;
  setState: Dispatch<SetStateAction<SettingsState>>;
}

const initialState: SettingsState = {
  users: [],
  kpiConfigs: [],
  assignmentRules: [],
  campaignConfigs: [],
  workflowStages: [],
  creatorRules: [],
  dashboardConfigs: [],
  calculationConfigs: [],
  auditLogs: [],
};

const SettingsContext = createContext<SettingsContextValue | null>(null);

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState(initialState);

  return (
    <SettingsContext.Provider value={{ state, setState }}>
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettings() {
  const context = useContext(SettingsContext);
  if (!context) {
    throw new Error('useSettings must be used within SettingsProvider');
  }
  return context;
}
