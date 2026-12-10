import { useState, useMemo, useEffect } from 'react';
import { useCampaign } from '@/features/campaigns/Context';
import { useAuth } from '@/features/auth/AuthContext';
import { useParams } from 'react-router-dom';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/Card';
import { DataTable } from '@/components/ui/Table';
import { formatCurrency, formatDate } from '@/lib/utils';
import { Badge } from '@/components/ui/Label';
import { PlusIcon, ArrowLeftIcon, SettingsIcon, BarChartIcon, DollarSignIcon, UsersIcon, PieChartIcon } from '@/components/ui/Icons';
import { Button } from '@/components/ui/Button';

interface CampaignSummary {
  id: string;
  name: string;
  start_date: string;
  end_date: string;
  status: string;
  total_budget: number;
  total_spent: number;
  total_views: number;
  total_engagements: number;
  cpv: number;
  cpe: number;
  creatorsCount: number;
}

const mockCampaigns = [
  { id: '1', name: 'Summer Campaign 2026', start_date: '2026-06-01', end_date: '2026-08-31', status: 'active', total_budget: 600000000, total_spent: 450000000, total_views: 1500000, total_engagements: 75000, cpv: 300, cpe: 6000, creatorsCount: 45 },
  { id: '2', name: 'Back to School', start_date: '2026-07-15', end_date: '2026-09-15', status: 'draft', total_budget: 350000000, total_spent: 100000000, total_views: 500000, total_engagements: 25000, cpv: 200, cpe: 4000, creatorsCount: 25 },
  { id: '3', name: 'Holiday Special', start_date: '2025-11-01', end_date: '2025-12-31', status: 'completed', total_budget: 250000000, total_spent: 250000000, total_views: 2000000, total_engagements: 100000, cpv: 125, cpe: 2500, creatorsCount: 18 },
];

export default function MasterDashboard() {
  const { currentCampaignId, currentCampaignName, currentCampaignPeriodStart, currentCampaignPeriodEnd, isInCampaign } = useCampaign();
  const { user } = useAuth();
  const params = useParams();
  const [activeTab, setActiveTab] = useState<'overview' | 'metrics' | 'campaigns' | 'settings'>('overview');

  // Calculate totals
  const totalBudget = mockCampaigns.reduce((sum, c) => sum + c.total_budget, 0);
  const totalSpent = mockCampaigns.reduce((sum, c) => sum + c.total_spent, 0);
  const totalCampaigns = mockCampaigns.length;
  const totalCampaignsActive = mockCampaigns.filter(c => c.status === 'active').length;
  const cpvAverage = mockCampaigns.length > 0 ? mockCampaigns.reduce((sum, c) => sum + c.cpv, 0) / mockCampaigns.length : 0;
  const cpeAverage = mockCampaigns.length > 0 ? mockCampaigns.reduce((sum, c) => sum + c.cpe, 0) / mockCampaigns.length : 0;
  const budgetRealizationPct = totalBudget > 0 ? (totalSpent / totalBudget) * 100 : 0;
  const topPerformingCampaign = mockCampaigns.length > 0
    ? mockCampaigns.reduce((best, current) =>
        (current.cpv * current.total_views + current.cpe * current.total_engagements) >
        (best.cpv * best.total_views + best.cpe * best.total_engagements) ? best : current
    ).name : '';

  const tabConfigs = [
    { id: 'overview', label: 'Overview', icon: BarChartIcon },
    { id: 'metrics', label: 'Metrics', icon: PieChartIcon },
    { id: 'campaigns', label: 'Campaigns', icon: DollarSignIcon },
    { id: 'settings', label: 'Settings', icon: SettingsIcon },
  ];

  return (
    <div className="min-h-screen bg-alabaster-grey">
      <div className="max-w-6xl mx-auto p-6">
        <Card className="rounded-xl shadow-sm">
          <CardHeader className="pb-4">
            <div className="flex items-start justify-between">
              <div>
                <h1 className="text-2xl font-bold text-espresso">Master Dashboard</h1>
                <p className="text-dust-grey/70 mt-1">Cross-campaign performance overview and analytics</p>
              </div>
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2">
                  <span className="text-sm text-dust-grey/60">User:</span>
                  <span className="text-espresso font-medium">{user?.name || 'Loading...'}</span>
                </div>
              </div>
            </div>
          </CardHeader>

          <CardContent>
            {/* Tab Navigation */}
            <div className="flex flex-wrap gap-2 border-b border-dust-grey/20 pb-2 mb-6">
              {tabConfigs.map(tab => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as typeof activeTab)}
                  className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                    activeTab === tab.id
                      ? 'bg-espresso text-white'
                      : 'text-dust-grey/60 hover:text-espresso hover:bg-[#F4F1EC]'
                  }`}
                >
                  <tab.icon size={16} />
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Tab Content */}
            {activeTab === 'overview' && (
              <div className="space-y-6">
                {/* KPI Cards */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                  <Card className="bg-[#FCFBF9] border border-dust-grey/20">
                    <CardContent className="p-4">
                      <p className="text-sm text-dust-grey/60">Total Budget</p>
                      <p className="text-2xl font-bold text-espresso mt-1">{formatCurrency(totalBudget)}</p>
                    </CardContent>
                  </Card>
                  <Card className="bg-[#FCFBF9] border border-dust-grey/20">
                    <CardContent className="p-4">
                      <p className="text-sm text-dust-grey/60">Total Spent</p>
                      <p className="text-2xl font-bold text-espresso mt-1">{formatCurrency(totalSpent)}</p>
                    </CardContent>
                  </Card>
                  <Card className="bg-[#FCFBF9] border border-dust-grey/20">
                    <CardContent className="p-4">
                      <p className="text-sm text-dust-grey/60">Budget Realization</p>
                      <p className="text-2xl font-bold text-espresso mt-1">{budgetRealizationPct.toFixed(1)}%</p>
                    </CardContent>
                  </Card>
                  <Card className="bg-[#FCFBF9] border border-dust-grey/20">
                    <CardContent className="p-4">
                      <p className="text-sm text-dust-grey/60">Active Campaigns</p>
                      <p className="text-2xl font-bold text-espresso mt-1">{totalCampaignsActive} / {totalCampaigns}</p>
                    </CardContent>
                  </Card>
                </div>

                {/* Quick Stats */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <Card className="bg-white border border-dust-grey/20">
                    <CardHeader>
                      <CardTitle>Performance Snapshot</CardTitle>
                      <CardDescription>Key metrics across all campaigns</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="grid grid-cols-2 gap-4">
                        <div className="p-3 bg-[#F4F4F4] rounded-lg">
                          <p className="text-sm text-dust-grey/60">Avg CPV</p>
                          <p className="text-xl font-bold text-espresso">{cpvAverage.toFixed(2)}</p>
                        </div>
                        <div className="p-3 bg-[#F4F4F4] rounded-lg">
                          <p className="text-sm text-dust-grey/60">Avg CPE</p>
                          <p className="text-xl font-bold text-espresso">{cpeAverage.toFixed(2)}</p>
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div className="p-3 bg-[#F4F4F4] rounded-lg">
                          <p className="text-sm text-dust-grey/60">Total Views</p>
                          <p className="text-xl font-bold text-espresso">{mockCampaigns.reduce((s, c) => s + c.total_views, 0).toLocaleString()}</p>
                        </div>
                        <div className="p-3 bg-[#F4F4F4] rounded-lg">
                          <p className="text-sm text-dust-grey/60">Total Engagements</p>
                          <p className="text-xl font-bold text-espresso">{mockCampaigns.reduce((s, c) => s + c.total_engagements, 0).toLocaleString()}</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  <Card className="bg-white border border-dust-grey/20">
                    <CardHeader>
                      <CardTitle>Top Performing Campaign</CardTitle>
                      <CardDescription>Based on cost efficiency metrics</CardDescription>
                    </CardHeader>
                    <CardContent>
                      {topPerformingCampaign ? (
                        <div className="p-4 bg-[#FCFBF9] rounded-lg">
                          <p className="text-lg font-bold text-espresso">{topPerformingCampaign}</p>
                          <p className="text-sm text-dust-grey/60 mt-1">Best cost efficiency across views and engagements</p>
                        </div>
                      ) : (
                        <p className="text-dust-grey/60">No data available</p>
                      )}
                    </CardContent>
                  </Card>
                </div>
              </div>
            )}

            {activeTab === 'metrics' && (
              <div className="space-y-6">
                <Card className="bg-white border border-dust-grey/20">
                  <CardHeader>
                    <CardTitle>CPV & CPE Analysis</CardTitle>
                    <CardDescription>Cost efficiency metrics across campaigns</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                      {mockCampaigns.map(campaign => (
                        <div key={campaign.id} className="p-4 bg-[#FCFBF9] rounded-lg">
                          <p className="font-medium text-espresso">{campaign.name}</p>
                          <div className="grid grid-cols-2 gap-2 mt-3">
                            <div>
                              <p className="text-xs text-dust-grey/60">CPV</p>
                              <p className="text-lg font-bold text-espresso">{campaign.cpv.toFixed(2)}</p>
                            </div>
                            <div>
                              <p className="text-xs text-dust-grey/60">CPE</p>
                              <p className="text-lg font-bold text-espresso">{campaign.cpe.toFixed(2)}</p>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>

                <Card className="bg-white border border-dust-grey/20">
                  <CardHeader>
                    <CardTitle>Budget Realization</CardTitle>
                    <CardDescription>Spent vs allocated budget by campaign</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      {mockCampaigns.map(campaign => {
                        const realization = campaign.total_budget > 0 ? (campaign.total_spent / campaign.total_budget) * 100 : 0;
                        return (
                          <div key={campaign.id} className="p-4 bg-[#FCFBF9] rounded-lg">
                            <div className="flex justify-between items-center mb-2">
                              <span className="font-medium text-espresso">{campaign.name}</span>
                              <Badge variant={campaign.status === 'active' ? 'success' : campaign.status === 'draft' ? 'info' : 'danger'} size="sm">
                                {campaign.status}
                              </Badge>
                            </div>
                            <div className="flex justify-between text-sm">
                              <span className="text-dust-grey/60">Spent</span>
                              <span className="font-medium text-espresso">{formatCurrency(campaign.total_spent)} / {formatCurrency(campaign.total_budget)}</span>
                            </div>
                            <div className="w-full bg-dust-grey/20 rounded-full h-2 mt-2">
                              <div
                                className={`h-2 rounded-full transition-all ${
                                  realization > 100 ? 'bg-red-500' : realization > 80 ? 'bg-yellow-500' : 'bg-green-500'
                                }`}
                                style={{ width: `${Math.min(realization, 100)}%` }}
                              />
                            </div>
                            <div className="flex justify-between text-xs text-dust-grey/60 mt-1">
                              <span>{realization.toFixed(1)}% realized</span>
                              <span>{formatCurrency(campaign.total_budget - campaign.total_spent)} remaining</span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </CardContent>
                </Card>
              </div>
            )}

            {activeTab === 'campaigns' && (
              <div className="space-y-6">
                <Card className="bg-white border border-dust-grey/20">
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <div>
                        <CardTitle>All Campaigns Comparison</CardTitle>
                        <CardDescription>Detailed performance metrics for each campaign</CardDescription>
                      </div>
                      <Button variant="outline" size="sm" icon={<PlusIcon size={16} />}>Add Campaign</Button>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <DataTable
                      columns={[
                        { accessorKey: 'name', header: 'Campaign', cell: ({ row }) => (
                          <div className="flex items-center gap-2">
                            <span className="font-medium">{row.original.name}</span>
                            <Badge
                              variant={
                                row.original.status === 'active' ? 'success' :
                                row.original.status === 'draft' ? 'info' : 'danger'
                              }
                              size="sm"
                            >
                              {row.original.status}
                            </Badge>
                          </div>
                        )},
                        { accessorKey: 'period', header: 'Period', cell: ({ row }) => (
                          <div className="text-sm">{formatDate(row.original.start_date)} - {formatDate(row.original.end_date)}</div>
                        )},
                        { accessorKey: 'status', header: 'Status', cell: ({ row }) => (
                          <Badge
                            variant={
                              row.original.status === 'active' ? 'success' :
                              row.original.status === 'draft' ? 'info' : 'danger'
                            }
                            size="sm"
                          >
                            {row.original.status}
                          </Badge>
                        )},
                        { accessorKey: 'budget', header: 'Budget', cell: ({ row }) => (
                          <span className="font-mono text-espresso">{formatCurrency(row.original.total_budget)}</span>
                        )},
                        { accessorKey: 'spent', header: 'Spent', cell: ({ row }) => (
                          <span className="font-mono text-espresso">{formatCurrency(row.original.total_spent)}</span>
                        )},
                        { accessorKey: 'realization', header: 'Realization', cell: ({ row }) => (
                          <span className="text-espresso">
                            {row.original.total_budget > 0 ? ((row.original.total_spent / row.original.total_budget) * 100).toFixed(1) : '0'}%
                          </span>
                        )},
                        { accessorKey: 'cpv', header: 'CPV', cell: ({ row }) => (
                          <span className="text-espresso">{row.original.cpv.toFixed(2)}</span>
                        )},
                        { accessorKey: 'cpe', header: 'CPE', cell: ({ row }) => (
                          <span className="text-espresso">{row.original.cpe.toFixed(2)}</span>
                        )},
                        { accessorKey: 'creators', header: 'Creators', cell: ({ row }) => (
                          <span className="text-espresso">{row.original.creatorsCount}</span>
                        )},
                      ]}
                      data={mockCampaigns.map(c => ({
                        ...c,
                        budget: formatCurrency(c.total_budget),
                        spent: formatCurrency(c.total_spent),
                        realization: c.total_budget > 0 ? ((c.total_spent / c.total_budget) * 100).toFixed(1) + '%' : '0%',
                        cpv: c.cpv,
                        cpe: c.cpe,
                        creators: c.creatorsCount
                      }))}
                      emptyMessage="No campaigns found"
                      className="border-t border-dust-grey/20"
                    />
                  </CardContent>
                </Card>
              </div>
            )}

            {activeTab === 'settings' && (
              <div className="space-y-6">
                <Card className="bg-white border border-dust-grey/20">
                  <CardHeader>
                    <CardTitle>Campaign Configuration</CardTitle>
                    <CardDescription>Manage campaign-specific settings and integrations</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="p-4 rounded-lg bg-[#FCFBF9] border border-dust-grey/20">
                        <p className="text-sm text-dust-grey/60">Campaign Name</p>
                        <p className="font-medium text-espresso mt-1">{currentCampaignName || 'Unnamed Campaign'}</p>
                      </div>
                      <div className="p-4 rounded-lg bg-[#FCFBF9] border border-dust-grey/20">
                        <p className="text-sm text-dust-grey/60">Active Period</p>
                        <p className="font-medium text-espresso mt-1">
                          {currentCampaignPeriodStart || 'Not Set'} to {currentCampaignPeriodEnd || 'Not Set'}
                        </p>
                      </div>
                    </div>

                    <div className="p-4 rounded-lg bg-[#FCFBF9] border border-dust-grey/20">
                      <p className="text-sm text-dust-grey/60">Budget Status</p>
                      <div className="flex flex-wrap justify-between items-center mt-2 gap-4">
                        <div>
                          <span className="text-dust-grey/60">Allocated</span>
                          <span className="ml-2 font-medium text-espresso">{formatCurrency(totalBudget)}</span>
                        </div>
                        <div>
                          <span className="text-dust-grey/60">Spent</span>
                          <span className="ml-2 font-medium text-espresso">{formatCurrency(totalSpent)}</span>
                        </div>
                        <div>
                          <span className="text-dust-grey/60">Remaining</span>
                          <span className="ml-2 font-medium text-espresso">{formatCurrency(totalBudget - totalSpent)}</span>
                        </div>
                      </div>
                    </div>

                    <div className="p-4 rounded-lg bg-[#FCFBF9] border border-dust-grey/20">
                      <p className="text-sm text-dust-grey/60">Campaign Status</p>
                      <div className="flex items-center gap-4 mt-2">
                        <Badge variant="info" size="sm">{totalCampaigns} Total Campaigns</Badge>
                        <Badge variant="success" size="sm">{totalCampaignsActive} Active</Badge>
                        <Badge variant="warning" size="sm">{totalCampaigns - totalCampaignsActive} Inactive/Draft</Badge>
                      </div>
                    </div>

                    <div className="p-4 rounded-lg bg-[#FCFBF9] border border-dust-grey/20">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm text-dust-grey/60">Google Sheets Integration</p>
                          <p className="font-medium text-espresso mt-1">Not Connected</p>
                        </div>
                        <Button variant="outline" size="sm" icon={<SettingsIcon size={16} />}>
                          Connect Sheets
                        </Button>
                      </div>
                    </div>

                    <div className="pt-4 border-t border-dust-grey/20">
                      <Button variant="primary" size="sm" icon={<ArrowLeftIcon size={16} />} onClick={() => setActiveTab('overview')}>
                        Back to Overview
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}