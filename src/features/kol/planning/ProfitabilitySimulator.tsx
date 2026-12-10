import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from '@/components/ui/Card';
import { toast } from '@/lib/alerts';
import {
  formatCurrency,
} from '@/lib/utils';

interface ProfitabilityInput {
  net_revenue: number;
  cogs: number;
  commission: number;
  platform_fee: number;
  ads_spend: number;
  sample_reward_cost: number;
  other_costs: number;
}

const defaultInput: ProfitabilityInput = {
  net_revenue: 330000000,
  cogs: 50000000,
  commission: 45000000,
  platform_fee: 33000000,
  ads_spend: 50000000,
  sample_reward_cost: 20000000,
  other_costs: 10000000,
};

export function ProfitabilitySimulator() {
  const [input, setInput] = useState<ProfitabilityInput>(() => {
    try {
      const saved = window.localStorage.getItem('gita:kol:profitability-scenario');
      return saved ? (JSON.parse(saved) as ProfitabilityInput) : defaultInput;
    } catch {
      return defaultInput;
    }
  });
  const [compared, setCompared] = useState<Array<{ label: string; netProfit: number; roiPct: number }>>([]);

  const handleInputChange = (field: keyof ProfitabilityInput, value: string | number) => {
    setInput({ ...input, [field]: value });
  };

  const totalCost = input.cogs + input.commission + input.platform_fee + input.ads_spend + input.sample_reward_cost + input.other_costs;
  const netProfit = input.net_revenue - totalCost;
  const roiPct = totalCost > 0 ? Math.round((netProfit / totalCost) * 100) : 0;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-espresso">Profitability Simulator</h1>
          <p className="text-dust-grey/70 mt-1">Net revenue − COGS − commission − platform fee − ads − sample/reward − other attributable costs</p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            onClick={() => {
              try {
                window.localStorage.setItem('gita:kol:profitability-scenario', JSON.stringify(input));
              } catch {
                // ignore
              }
              toast.success('Skenario profitabilitas disimpan.');
            }}
          >
            Save Scenario
          </Button>
          <Button
            onClick={() => {
              setCompared((prev) => [...prev, { label: `Scenario ${prev.length + 1}`, netProfit, roiPct }]);
              toast.success(`Ditambahkan ke perbandingan (${compared.length + 1} skenario).`);
            }}
          >
            Add to Compare ({compared.length})
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card variant="default" padding="lg">
          <CardHeader>
            <CardTitle>Input Parameters</CardTitle>
            <CardDescription>Adjust variables to simulate profitability</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-espresso mb-1.5">Net Revenue</label>
                  <Input type="number" min="0" value={defaultInput.net_revenue} onChange={(e) => handleInputChange('net_revenue', parseInt(e.target.value) || 0)} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-espresso mb-1.5">COGS</label>
                  <Input type="number" min="0" value={defaultInput.cogs} onChange={(e) => handleInputChange('cogs', parseInt(e.target.value) || 0)} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-espresso mb-1.5">Commission</label>
                  <Input type="number" min="0" value={defaultInput.commission} onChange={(e) => handleInputChange('commission', parseInt(e.target.value) || 0)} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-espresso mb-1.5">Platform Fee</label>
                  <Input type="number" min="0" value={defaultInput.platform_fee} onChange={(e) => handleInputChange('platform_fee', parseInt(e.target.value) || 0)} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-espresso mb-1.5">Ads Spend</label>
                  <Input type="number" min="0" value={defaultInput.ads_spend} onChange={(e) => handleInputChange('ads_spend', parseInt(e.target.value) || 0)} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-espresso mb-1.5">Sample/Reward Cost</label>
                  <Input type="number" min="0" value={defaultInput.sample_reward_cost} onChange={(e) => handleInputChange('sample_reward_cost', parseInt(e.target.value) || 0)} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-espresso mb-1.5">Other Attributable Costs</label>
                  <Input type="number" min="0" value={defaultInput.other_costs} onChange={(e) => handleInputChange('other_costs', parseInt(e.target.value) || 0)} />
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card variant="default" padding="lg">
          <CardHeader>
            <CardTitle>Profitability Results</CardTitle>
            <CardDescription>Real-time calculations based on inputs</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <Card variant="default" padding="md"><p className="text-sm text-dust-grey/70">Net Revenue</p><p className="text-2xl font-bold text-espresso">{formatCurrency(defaultInput.net_revenue)}</p></Card>
              <Card variant="default" padding="md" className="border-l-4 border-l-red-500"><p className="text-sm text-dust-grey/70">COGS</p><p className="text-2xl font-bold text-red-600">{formatCurrency(defaultInput.cogs)}</p></Card>
              <Card variant="default" padding="md" className="border-l-4 border-l-orange-500"><p className="text-sm text-dust-grey/70">Commission</p><p className="text-2xl font-bold text-orange-600">{formatCurrency(defaultInput.commission)}</p></Card>
              <Card variant="default" padding="md" className="border-l-4 border-l-blue-500"><p className="text-sm text-dust-grey/70">Platform Fee</p><p className="text-2xl font-bold text-blue-600">{formatCurrency(defaultInput.platform_fee)}</p></Card>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-4">
              <Card variant="default" padding="md"><p className="text-sm text-dust-grey/70">Ads Spend</p><p className="text-2xl font-bold text-purple-600">{formatCurrency(defaultInput.ads_spend)}</p></Card>
              <Card variant="default" padding="md" className="border-l-4 border-l-amber-500"><p className="text-sm text-dust-grey/70">Sample/Reward</p><p className="text-2xl font-bold text-amber-600">{formatCurrency(defaultInput.sample_reward_cost)}</p></Card>
              <Card variant="default" padding="md" className="border-l-4 border-l-pink-500"><p className="text-sm text-dust-grey/70">Other Costs</p><p className="text-2xl font-bold text-pink-600">{formatCurrency(defaultInput.other_costs)}</p></Card>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-4">
              <Card variant="default" padding="md" className="border-l-4 border-l-green-500"><p className="text-sm text-dust-grey/70">Gross Profit</p><p className="text-2xl font-bold text-green-600">{formatCurrency(defaultInput.net_revenue - defaultInput.cogs)}</p></Card>
              <Card variant="default" padding="md" className="border-l-4 border-l-emerald-500"><p className="text-sm text-dust-grey/70">Contribution Margin</p><p className="text-2xl font-bold text-emerald-600">{formatCurrency(defaultInput.net_revenue - defaultInput.cogs - defaultInput.commission - defaultInput.platform_fee - defaultInput.ads_spend - defaultInput.sample_reward_cost - defaultInput.other_costs)}</p></Card>
              <Card variant="default" padding="md" className="border-l-4 border-l-amber-500"><p className="text-sm text-dust-grey/70">Incremental Profit</p><p className="text-2xl font-bold text-amber-600">{formatCurrency(defaultInput.net_revenue - defaultInput.cogs - defaultInput.commission - defaultInput.platform_fee - defaultInput.ads_spend - defaultInput.sample_reward_cost - defaultInput.other_costs)}</p></Card>
              <Card variant="default" padding="md" className="border-l-4 border-l-red-500"><p className="text-sm text-dust-grey/70">Margin %</p><p className="text-2xl font-bold text-red-600">{(defaultInput.net_revenue - defaultInput.cogs - defaultInput.commission - defaultInput.platform_fee - defaultInput.ads_spend - defaultInput.sample_reward_cost - defaultInput.other_costs) / defaultInput.net_revenue * 100 || 0}%</p></Card>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}