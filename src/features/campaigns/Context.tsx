import { createContext, useContext, useState, type ReactNode } from 'react';
import { useAuth } from '@/features/auth/AuthContext';

export interface CampaignContextValue {
  currentCampaignId: string | null;
  currentCampaignName: string | null;
  currentCampaignPeriodStart: string | null;
  currentCampaignPeriodEnd: string | null;
  selectCampaign: (campaignId: string) => Promise<void>;
  clearCurrentCampaign: () => void;
  isInCampaign: boolean;
}

const CampaignContext = createContext<CampaignContextValue | null>(null);

export function CampaignProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [currentCampaignId, setCurrentCampaignId] = useState<string | null>(null);
  const [currentCampaignName, setCurrentCampaignName] = useState<string | null>(null);
  const [currentCampaignPeriodStart, setCurrentCampaignPeriodStart] = useState<string | null>(null);
  const [currentCampaignPeriodEnd, setCurrentCampaignPeriodEnd] = useState<string | null>(null);
  const [isInCampaign, setIsInCampaign] = useState(false);

  const selectCampaign = async (campaignId: string) => {
    // In a real implementation, this would fetch campaign data from API
    // For now, we'll simulate the behavior
    const campaignData = await fakeFetchCampaignData(campaignId);

    if (campaignData) {
      setCurrentCampaignId(campaignId);
      setCurrentCampaignName(campaignData.name);
      setCurrentCampaignPeriodStart(campaignData.start_date);
      setCurrentCampaignPeriodEnd(campaignData.end_date);
      setIsInCampaign(true);
    }
  };

  const clearCurrentCampaign = () => {
    setCurrentCampaignId(null);
    setCurrentCampaignName(null);
    setCurrentCampaignPeriodStart(null);
    setCurrentCampaignPeriodEnd(null);
    setIsInCampaign(false);
  };

  return (
    <CampaignContext.Provider
      value={{
        currentCampaignId,
        currentCampaignName,
        currentCampaignPeriodStart,
        currentCampaignPeriodEnd,
        selectCampaign,
        clearCurrentCampaign,
        isInCampaign,
      }}
    >
      {children}
    </CampaignContext.Provider>
  );
}

function fakeFetchCampaignData(campaignId: string) {
  // Simulate API call - in real app this would fetch from backend
  if (campaignId === 'campaign-1') {
    return {
      id: 'campaign-1',
      name: 'Summer Campaign 2026',
      start_date: '2026-06-01',
      end_date: '2026-08-31',
      status: 'active'
    };
  }
  return null;
}

export function useCampaign() {
  const context = useContext(CampaignContext);
  if (!context) {
    throw new Error('useCampaign must be used within CampaignProvider');
  }
  return context;
}