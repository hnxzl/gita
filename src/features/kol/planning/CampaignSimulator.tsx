import { useState, useMemo } from 'react';
import {
  TrashIcon,
  EyeIcon,
} from '@/components/ui/Icons';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import {
  Select,
} from '@/components/ui/Select';
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from '@/components/ui/Card';
import { toast } from '@/lib/alerts';
import { formatCurrency, formatNumber } from '@/lib/utils';

interface SimulatorInput {
  creators: number;
  fee_per_creator: number;
  sample_cost_per_creator: number;
  shipping_cost_per_creator: number;
  agency_fee_pct: number;
  tax_pct: number;
  ads_budget: number;
  other_costs: number;
  sow_per_creator: number;
  completion_rate: number;
  views_per_content: number;
  cost_basis: 'fee_only' | 'total';
  scenario_name: string;
}

interface SimulatorOutput {
  total_cost: number;
  cost_per_creator: number;
  expected_content: number;
  expected_views: number;
  cost_per_content: number;
  cpv: number;
  cpm: number;
  cpe: number;
}

const defaultInput: SimulatorInput = {
  creators: 100,
  fee_per_creator: 200000,
  sample_cost_per_creator: 150000,
  shipping_cost_per_creator: 50000,
  agency_fee_pct: 15,
  tax_pct: 10,
  ads_budget: 50000000,
  other_costs: 10000000,
  sow_per_creator: 2,
  completion_rate: 85,
  views_per_content: 5000,
  cost_basis: 'total',
  scenario_name: 'Default Scenario',
};

function calculateOutput(input: SimulatorInput): SimulatorOutput {
  const fee_cost = input.creators * input.fee_per_creator;
  const sample_cost = input.creators * input.sample_cost_per_creator;
  const shipping_cost = input.creators * input.shipping_cost_per_creator;
  const agency_fee = (fee_cost + sample_cost + shipping_cost) * (input.agency_fee_pct / 100);
  const tax = (fee_cost + sample_cost + shipping_cost + agency_fee) * (input.tax_pct / 100);
  const total_cost = fee_cost + sample_cost + shipping_cost + agency_fee + tax + input.ads_budget + input.other_costs;

  const cost_per_creator = total_cost / input.creators;
  const expected_content = input.creators * input.sow_per_creator * (input.completion_rate / 100);
  const expected_views = expected_content * input.views_per_content;
  const cost_per_content = total_cost / expected_content;
  const cpv = total_cost / expected_views;
  const cpm = (total_cost / expected_views) * 1000;
  const cpe = 0; // engagement would need to be estimated

  return {
    total_cost,
    cost_per_creator,
    expected_content,
    expected_views,
    cost_per_content,
    cpv,
    cpm,
    cpe,
  };
}

export function CampaignSimulator() {
  const [input, setInput] = useState<SimulatorInput>(defaultInput);
  const [scenarios, setScenarios] = useState<Array<{ input: SimulatorInput; output: ReturnType<typeof calculateOutput> }>>([]);

  const output = useMemo(() => calculateOutput(input), [input]);

  const handleInputChange = (field: keyof SimulatorInput, value: string | number) => {
    setInput({ ...input, [field]: value });
  };

  const loadScenario = (scenario: { input: SimulatorInput; output: ReturnType<typeof calculateOutput> }) => {
    setInput(scenario.input);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-espresso">Campaign Simulator</h1>
          <p className="text-dust-grey/70 mt-1">Creators × (fee + sample + shipping) + agency/tax/ads/other costs; expected content = creators × SOW × completion rate</p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            onClick={() => {
              try {
                window.localStorage.setItem('gita:kol:campaign-scenarios', JSON.stringify(scenarios));
              } catch {
                // ignore
              }
              toast.success(`${scenarios.length} skenario campaign disimpan.`);
            }}
          >
            Save Scenario
          </Button>
          <Button onClick={() => { setScenarios([...scenarios, { input: { ...input }, output: calculateOutput(input) }]); toast.success('Skenario ditambahkan ke perbandingan.'); }}>Add to Compare</Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card variant="default" padding="lg">
          <CardHeader>
            <CardTitle>Input Parameters</CardTitle>
            <CardDescription>Adjust variables to simulate campaign costs</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-espresso mb-1.5">Number of Creators</label>
                  <Input type="number" min="1" max="1000" value={input.creators} onChange={(e) => handleInputChange('creators', parseInt(e.target.value) || 0)} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-espresso mb-1.5">Fee per Creator</label>
                  <Input type="number" min="0" value={input.fee_per_creator} onChange={(e) => handleInputChange('fee_per_creator', parseInt(e.target.value) || 0)} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-espresso mb-1.5">Sample Cost per Creator</label>
                  <Input type="number" min="0" value={input.sample_cost_per_creator} onChange={(e) => handleInputChange('sample_cost_per_creator', parseInt(e.target.value) || 0)} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-espresso mb-1.5">Shipping Cost per Creator</label>
                  <Input type="number" min="0" value={input.shipping_cost_per_creator} onChange={(e) => handleInputChange('shipping_cost_per_creator', parseInt(e.target.value) || 0)} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-espresso mb-1.5">Agency Fee %</label>
                  <Input type="number" min="0" max="100" value={input.agency_fee_pct} onChange={(e) => handleInputChange('agency_fee_pct', parseFloat(e.target.value) || 0)} step="0.1" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-espresso mb-1.5">Tax %</label>
                  <Input type="number" min="0" max="100" value={input.tax_pct} onChange={(e) => handleInputChange('tax_pct', parseFloat(e.target.value) || 0)} step="0.1" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-espresso mb-1.5">Ads Budget</label>
                  <Input type="number" min="0" value={input.ads_budget} onChange={(e) => handleInputChange('ads_budget', parseInt(e.target.value) || 0)} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-espresso mb-1.5">Other Costs</label>
                  <Input type="number" min="0" value={input.other_costs} onChange={(e) => handleInputChange('other_costs', parseInt(e.target.value) || 0)} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-espresso mb-1.5">SOW per Creator</label>
                  <Input type="number" min="1" max="10" value={input.sow_per_creator} onChange={(e) => handleInputChange('sow_per_creator', parseInt(e.target.value) || 1)} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-espresso mb-1.5">Completion Rate %</label>
                  <Input type="number" min="0" max="100" value={input.completion_rate} onChange={(e) => handleInputChange('completion_rate', parseFloat(e.target.value) || 0)} step="0.1" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-espresso mb-1.5">Views per Content</label>
                  <Input type="number" min="1" value={input.views_per_content} onChange={(e) => handleInputChange('views_per_content', parseInt(e.target.value) || 1)} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-espresso mb-1.5">Cost Basis</label>
                  <Select value={input.cost_basis} onChange={(e) => handleInputChange('cost_basis', e.target.value)}>
                    <option value="fee_only">Fee Only</option>
                    <option value="total">Total Cost</option>
                  </Select>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card variant="default" padding="lg">
          <CardHeader>
            <CardTitle>Simulation Results</CardTitle>
            <CardDescription>Real-time calculations based on inputs</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <Card variant="default" padding="md"><p className="text-sm text-dust-grey/70">Total Cost</p><p className="text-2xl font-bold text-espresso">{formatCurrency(output.total_cost)}</p></Card>
              <Card variant="default" padding="md" className="border-l-4 border-l-blue-500"><p className="text-sm text-dust-grey/70">Cost/Creator</p><p className="text-2xl font-bold text-blue-600">{formatCurrency(output.cost_per_creator)}</p></Card>
              <Card variant="default" padding="md" className="border-l-4 border-l-green-500"><p className="text-sm text-dust-grey/70">Expected Content</p><p className="text-2xl font-bold text-green-600">{formatNumber(output.expected_content)}</p></Card>
              <Card variant="default" padding="md" className="border-l-4 border-l-amber-500"><p className="text-sm text-dust-grey/70">Expected Views</p><p className="text-2xl font-bold text-amber-600">{formatNumber(output.expected_views)}</p></Card>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-4">
              <Card variant="default" padding="md"><p className="text-sm text-dust-grey/70">Cost/Content</p><p className="text-2xl font-bold text-espresso">{formatCurrency(output.cost_per_content)}</p></Card>
              <Card variant="default" padding="md" className="border-l-4 border-l-red-500"><p className="text-sm text-dust-grey/70">CPV</p><p className="text-2xl font-bold text-red-600">{formatCurrency(output.cpv)}</p></Card>
              <Card variant="default" padding="md" className="border-l-4 border-l-purple-500"><p className="text-sm text-dust-grey/70">CPM</p><p className="text-2xl font-bold text-purple-600">{formatCurrency(output.cpm)}</p></Card>
              <Card variant="default" padding="md" className="border-l-4 border-l-pink-500"><p className="text-sm text-dust-grey/70">CPE</p><p className="text-2xl font-bold text-pink-600">{output.cpe > 0 ? formatCurrency(output.cpe) : 'N/A'}</p></Card>
            </div>

            <div className="mt-6">
              <h3 className="font-medium text-espresso mb-4">Scenario Comparison</h3>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="text-left text-sm text-dust-grey/60 border-b border-dust-grey/30">
                      <th className="pb-2">Scenario</th>
                      <th className="pb-2">Total Cost</th>
                      <th className="pb-2">Cost/Creator</th>
                      <th className="pb-2">Expected Content</th>
                      <th className="pb-2">Expected Views</th>
                      <th className="pb-2">CPV</th>
                      <th className="pb-2">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {scenarios.map((scenario, index) => (
                      <tr key={index} className="border-b border-dust-grey/20">
                        <td className="py-2 font-medium text-espresso">{scenario.input.scenario_name || `Scenario ${index + 1}`}</td>
                        <td className="py-2 font-mono text-espresso">{formatCurrency(scenario.output.total_cost)}</td>
                        <td className="py-2 font-mono text-espresso">{formatCurrency(scenario.output.cost_per_creator)}</td>
                        <td className="py-2 font-mono text-espresso">{formatNumber(scenario.output.expected_content)}</td>
                        <td className="py-2 font-mono text-espresso">{formatNumber(scenario.output.expected_views)}</td>
                        <td className="py-2 font-mono text-espresso">{formatCurrency(scenario.output.cpv)}</td>
                        <td className="py-2">
                          <Button variant="ghost" size="sm" onClick={() => loadScenario(scenarios[index])} icon={<EyeIcon size={14} />} title="Load">Load</Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              setScenarios((prev) => prev.filter((_, i) => i !== index));
                              toast.info('Skenario dihapus.');
                            }}
                            icon={<TrashIcon size={14} />}
                            title="Delete"
                          >
                            Delete
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}