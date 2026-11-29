import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { schemeService } from '../services/schemeService';
import {
  IScheme,
  IEligibilityEvaluationResponse,
  IRuleEvaluationOutput,
} from '@bharatsahay/shared';
import {
  ShieldCheck,
  ShieldAlert,
  HelpCircle,
  AlertTriangle,
  FileText,
  ExternalLink,
  Sparkles,
  CheckCircle2,
  XCircle,
  RefreshCw,
  Search,
  SlidersHorizontal,
  Info,
} from 'lucide-react';
import { Button } from '../components/ui/Button';

export const EligibilityPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const schemeParam = searchParams.get('scheme');
  const [schemes, setSchemes] = useState<IScheme[]>([]);
  const [selectedSchemeId, setSelectedSchemeId] = useState<string>(schemeParam || 'SCHEME_PM_KISAN');
  const [activeTab, setActiveTab] = useState<'nl' | 'structured'>('nl');

  // Natural Language State
  const [nlQuery, setNlQuery] = useState<string>(
    'Mere father Bihar mein farmer hain. Unke paas 3 acre zameen hai. Annual income ₹2 lakh hai. Kya government ki koi scheme hai?'
  );

  // Structured Profile State
  const [structuredProfile, setStructuredProfile] = useState<{
    state: string;
    occupation: string;
    age: string;
    annualIncome: string;
    landHolding: string;
    farmerStatus: boolean;
    socialCategory: string;
  }>({
    state: 'Bihar',
    occupation: 'farmer',
    age: '45',
    annualIncome: '200000',
    landHolding: '3',
    farmerStatus: true,
    socialCategory: 'General',
  });

  // Evaluation Output State
  const [isEvaluating, setIsEvaluating] = useState<boolean>(false);
  const [evaluation, setEvaluation] = useState<IEligibilityEvaluationResponse | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Load published schemes on mount
  useEffect(() => {
    schemeService
      .getPublicSchemes()
      .then((data) => {
        setSchemes(data.schemes || []);
        if (schemeParam) {
          setSelectedSchemeId(schemeParam);
        } else if (data.schemes && data.schemes.length > 0 && !selectedSchemeId) {
          setSelectedSchemeId(data.schemes[0].schemeCode || data.schemes[0].id);
        }
      })
      .catch((err) => {
        console.error('Failed to load schemes:', err);
      });
  }, [schemeParam]);

  // Run Natural Language Eligibility Check
  const handleCheckNL = async (queryText?: string) => {
    const q = queryText || nlQuery;
    if (!q.trim()) return;

    setIsEvaluating(true);
    setErrorMsg(null);
    try {
      const res = await schemeService.checkEligibilityNL({
        query: q,
        schemeId: selectedSchemeId || undefined,
      });
      setEvaluation(res);
      if (res.schemeCode) {
        setSelectedSchemeId(res.schemeCode);
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Eligibility check failed');
    } finally {
      setIsEvaluating(false);
    }
  };

  // Run Structured Eligibility Evaluation
  const handleEvaluateStructured = async () => {
    if (!selectedSchemeId) {
      setErrorMsg('Please select a scheme to evaluate');
      return;
    }

    setIsEvaluating(true);
    setErrorMsg(null);
    try {
      const profile: Record<string, unknown> = {};
      if (structuredProfile.state) {
        profile.state = { value: structuredProfile.state, provenance: 'USER_STATED' };
      }
      if (structuredProfile.occupation) {
        profile.occupation = { value: structuredProfile.occupation, provenance: 'USER_STATED' };
      }
      if (structuredProfile.age) {
        profile.age = { value: Number(structuredProfile.age), provenance: 'USER_STATED' };
      }
      if (structuredProfile.annualIncome) {
        profile.annualIncome = { value: Number(structuredProfile.annualIncome), provenance: 'USER_STATED' };
      }
      if (structuredProfile.landHolding) {
        profile.landHolding = {
          value: { value: Number(structuredProfile.landHolding), unit: 'acre' },
          provenance: 'USER_STATED',
        };
      }
      profile.farmerStatus = { value: Boolean(structuredProfile.farmerStatus), provenance: 'USER_STATED' };
      if (structuredProfile.socialCategory) {
        profile.socialCategory = { value: structuredProfile.socialCategory, provenance: 'USER_STATED' };
      }

      const res = await schemeService.evaluateEligibility({
        schemeId: selectedSchemeId,
        profile,
      });
      setEvaluation(res);
    } catch (err: any) {
      setErrorMsg(err.message || 'Evaluation failed');
    } finally {
      setIsEvaluating(false);
    }
  };

  // Sample quick queries for testing convenience
  const sampleQueries = [
    {
      label: 'PM-KISAN (Bihar Farmer, 3 Acre)',
      query: 'Mere father Bihar mein farmer hain. Unke paas 3 acre zameen hai. Annual income ₹2 lakh hai. Kya PM-KISAN ke liye eligible hain?',
      scheme: 'SCHEME_PM_KISAN',
    },
    {
      label: 'MGNREGA Rural Adult Worker',
      query: 'I am 28 years old living in a rural area in Rajasthan looking for 100 days unskilled manual work.',
      scheme: 'SCHEME_MGNREGA',
    },
    {
      label: 'Atal Pension Yojana (Age 25)',
      query: 'Meri umar 25 saal hai, unorganized sector mein kaam karta hoon. Kya APY pension mil sakti hai?',
      scheme: 'SCHEME_ATAL_PENSION',
    },
    {
      label: 'Missing Info Test (No Land Stated)',
      query: 'Main UP mein farmer hoon, meri annual income ₹1.5 lakh hai.',
      scheme: 'SCHEME_PM_KISAN',
    },
  ];

  return (
    <div className="min-h-screen bg-slate-50 py-8">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Header Banner */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 md:p-8 shadow-sm">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 bg-blue-50 border border-blue-200 rounded-full text-blue-700 text-xs font-semibold uppercase tracking-wider mb-3">
                <ShieldCheck className="w-4 h-4" />
                Deterministic Eligibility Engine v1.0.0
              </div>
              <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">
                Check Government Scheme Eligibility
              </h1>
              <p className="text-slate-600 mt-2 max-w-2xl text-sm leading-relaxed">
                BharatSahay evaluates citizen eligibility using 100% deterministic rules directly verified from official government gazettes. The AI layer explains the results but cannot override the rules.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 text-xs text-emerald-800 flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold">Zero Fabrication</span>
                  <p className="text-emerald-700 mt-0.5">Only evaluates verified Phase 2 knowledge base criteria.</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Input Interface */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          {/* Tabs */}
          <div className="flex border-b border-slate-200 bg-slate-50/50">
            <button
              onClick={() => setActiveTab('nl')}
              className={`flex-1 py-4 px-6 text-sm font-semibold flex items-center justify-center gap-2 border-b-2 transition-colors ${
                activeTab === 'nl'
                  ? 'border-blue-600 text-blue-700 bg-white'
                  : 'border-transparent text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <Sparkles className="w-4 h-4 text-blue-600" />
              Natural Language (Hindi / English / Hinglish)
            </button>
            <button
              onClick={() => setActiveTab('structured')}
              className={`flex-1 py-4 px-6 text-sm font-semibold flex items-center justify-center gap-2 border-b-2 transition-colors ${
                activeTab === 'structured'
                  ? 'border-blue-600 text-blue-700 bg-white'
                  : 'border-transparent text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <SlidersHorizontal className="w-4 h-4 text-blue-600" />
              Structured Profile Questionnaire
            </button>
          </div>

          <div className="p-6 md:p-8 space-y-6">
            {/* Scheme Selector */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-2">
                Target Government Scheme
              </label>
              <select
                value={selectedSchemeId}
                onChange={(e) => setSelectedSchemeId(e.target.value)}
                className="w-full max-w-md px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-slate-900 font-medium text-sm focus:ring-2 focus:ring-blue-600 focus:border-blue-600 shadow-sm"
              >
                {schemes.map((s) => (
                  <option key={s.id} value={s.schemeCode || s.id}>
                    {s.name} ({s.schemeCode})
                  </option>
                ))}
              </select>
            </div>

            {/* TAB A: Natural Language */}
            {activeTab === 'nl' && (
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-2">
                    Describe your father's, family's, or personal situation
                  </label>
                  <textarea
                    rows={3}
                    value={nlQuery}
                    onChange={(e) => setNlQuery(e.target.value)}
                    placeholder="e.g. Mere father Bihar mein farmer hain, 3 acre zameen hai aur income ₹2 lakh hai. Kya PM-KISAN ke liye eligible hain?"
                    className="w-full px-4 py-3 border border-slate-300 rounded-xl text-slate-900 text-sm focus:ring-2 focus:ring-blue-600 focus:border-blue-600 shadow-inner"
                  />
                </div>

                {/* Quick Examples */}
                <div>
                  <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider mr-2">
                    Try Example:
                  </span>
                  <div className="flex flex-wrap gap-2 mt-1.5">
                    {sampleQueries.map((ex, idx) => (
                      <button
                        key={idx}
                        onClick={() => {
                          setNlQuery(ex.query);
                          setSelectedSchemeId(ex.scheme);
                          handleCheckNL(ex.query);
                        }}
                        className="text-xs font-medium bg-slate-100 hover:bg-blue-50 text-slate-700 hover:text-blue-700 border border-slate-200 hover:border-blue-300 rounded-lg px-2.5 py-1.5 transition-all text-left"
                      >
                        {ex.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="pt-2">
                  <Button
                    onClick={() => handleCheckNL()}
                    disabled={isEvaluating || !nlQuery.trim()}
                    className="w-full sm:w-auto px-8 py-2.5"
                  >
                    {isEvaluating ? (
                      <>
                        <RefreshCw className="w-4 h-4 animate-spin mr-2" />
                        Evaluating Rules...
                      </>
                    ) : (
                      <>
                        <Search className="w-4 h-4 mr-2" />
                        Run Deterministic Check
                      </>
                    )}
                  </Button>
                </div>
              </div>
            )}

            {/* TAB B: Structured Profile */}
            {activeTab === 'structured' && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">State Residency</label>
                    <input
                      type="text"
                      value={structuredProfile.state}
                      onChange={(e) => setStructuredProfile({ ...structuredProfile, state: e.target.value })}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                      placeholder="e.g. Bihar"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Occupation</label>
                    <input
                      type="text"
                      value={structuredProfile.occupation}
                      onChange={(e) => setStructuredProfile({ ...structuredProfile, occupation: e.target.value })}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                      placeholder="e.g. farmer"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Age (Years)</label>
                    <input
                      type="number"
                      value={structuredProfile.age}
                      onChange={(e) => setStructuredProfile({ ...structuredProfile, age: e.target.value })}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                      placeholder="e.g. 45"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Annual Income (₹ INR)</label>
                    <input
                      type="number"
                      value={structuredProfile.annualIncome}
                      onChange={(e) => setStructuredProfile({ ...structuredProfile, annualIncome: e.target.value })}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                      placeholder="e.g. 200000"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Land Holding (Acres)</label>
                    <input
                      type="number"
                      step="0.1"
                      value={structuredProfile.landHolding}
                      onChange={(e) => setStructuredProfile({ ...structuredProfile, landHolding: e.target.value })}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                      placeholder="e.g. 3.0"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Active Farmer?</label>
                    <select
                      value={structuredProfile.farmerStatus ? 'true' : 'false'}
                      onChange={(e) =>
                        setStructuredProfile({
                          ...structuredProfile,
                          farmerStatus: e.target.value === 'true',
                        })
                      }
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                    >
                      <option value="true">Yes (Active Farmer)</option>
                      <option value="false">No</option>
                    </select>
                  </div>
                </div>

                <div className="pt-2">
                  <Button
                    onClick={handleEvaluateStructured}
                    disabled={isEvaluating}
                    className="w-full sm:w-auto px-8 py-2.5"
                  >
                    {isEvaluating ? (
                      <>
                        <RefreshCw className="w-4 h-4 animate-spin mr-2" />
                        Evaluating Rules...
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="w-4 h-4 mr-2" />
                        Evaluate Structured Profile
                      </>
                    )}
                  </Button>
                </div>
              </div>
            )}

            {errorMsg && (
              <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl text-sm flex items-center gap-2">
                <XCircle className="w-5 h-5 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}
          </div>
        </div>

        {/* Evaluation Output Section */}
        {evaluation && (
          <div className="space-y-6">
            {/* Top Decision Banner */}
            <div
              className={`rounded-2xl border p-6 md:p-8 shadow-sm transition-all ${
                evaluation.status === 'ELIGIBLE'
                  ? 'bg-emerald-50/80 border-emerald-300 text-emerald-950'
                  : evaluation.status === 'NOT_ELIGIBLE'
                  ? 'bg-rose-50/80 border-rose-300 text-rose-950'
                  : evaluation.status === 'NEEDS_MORE_INFORMATION'
                  ? 'bg-amber-50/80 border-amber-300 text-amber-950'
                  : 'bg-slate-100 border-slate-300 text-slate-900'
              }`}
            >
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div
                    className={`w-14 h-14 rounded-2xl flex items-center justify-center shadow-sm shrink-0 ${
                      evaluation.status === 'ELIGIBLE'
                        ? 'bg-emerald-600 text-white'
                        : evaluation.status === 'NOT_ELIGIBLE'
                        ? 'bg-rose-600 text-white'
                        : evaluation.status === 'NEEDS_MORE_INFORMATION'
                        ? 'bg-amber-500 text-white'
                        : 'bg-slate-600 text-white'
                    }`}
                  >
                    {evaluation.status === 'ELIGIBLE' && <ShieldCheck className="w-8 h-8" />}
                    {evaluation.status === 'NOT_ELIGIBLE' && <ShieldAlert className="w-8 h-8" />}
                    {evaluation.status === 'NEEDS_MORE_INFORMATION' && <HelpCircle className="w-8 h-8" />}
                    {evaluation.status === 'INSUFFICIENT_VERIFIED_RULES' && <AlertTriangle className="w-8 h-8" />}
                    {evaluation.status === 'RULE_CONFLICT' && <AlertTriangle className="w-8 h-8" />}
                  </div>

                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold uppercase tracking-wider opacity-75">
                        Deterministic Decision
                      </span>
                      <span className="text-xs font-mono px-2 py-0.5 rounded bg-black/5 font-semibold">
                        {evaluation.evaluationId}
                      </span>
                    </div>
                    <h2 className="text-2xl md:text-3xl font-black tracking-tight mt-0.5">
                      {evaluation.status === 'ELIGIBLE' && '✓ Eligible for Government Scheme'}
                      {evaluation.status === 'NOT_ELIGIBLE' && '✗ Currently Not Eligible'}
                      {evaluation.status === 'NEEDS_MORE_INFORMATION' && '? Additional Information Required'}
                      {evaluation.status === 'INSUFFICIENT_VERIFIED_RULES' && '⚠ Insufficient Verified Rules in Database'}
                      {evaluation.status === 'RULE_CONFLICT' && '⚡ Conflicting Government Criteria Detected'}
                    </h2>
                    <p className="text-sm font-medium opacity-90 mt-1">
                      {evaluation.schemeName} ({evaluation.schemeCode}) — Version {evaluation.versionNumber}
                    </p>
                  </div>
                </div>

                <div className="text-xs opacity-75 md:text-right font-mono">
                  <div>Engine: v{evaluation.engineVersion}</div>
                  <div>Evaluated: {new Date(evaluation.evaluatedAt).toLocaleTimeString()}</div>
                </div>
              </div>

              {/* Missing Fields Interactive Prompt */}
              {evaluation.status === 'NEEDS_MORE_INFORMATION' && evaluation.missingInformation.length > 0 && (
                <div className="mt-6 p-4 rounded-xl bg-amber-100/70 border border-amber-300">
                  <div className="flex items-center gap-2 text-amber-900 font-bold text-sm mb-2">
                    <Info className="w-4 h-4" />
                    Missing Required Attributes (No Assumptions Made)
                  </div>
                  <p className="text-xs text-amber-800 mb-3">
                    Safety constraint: BharatSahay never guesses or assumes default values for missing data. Please state:
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {evaluation.missingInformation.map((m, i) => (
                      <span
                        key={i}
                        className="px-3 py-1 bg-white border border-amber-300 rounded-lg text-xs font-semibold text-amber-900 shadow-2xs"
                      >
                        {m}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Grounded AI Explanation */}
            {evaluation.explanation && (
              <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
                <div className="flex items-center gap-2 mb-3">
                  <Sparkles className="w-5 h-5 text-blue-600" />
                  <h3 className="font-bold text-slate-900 text-base">Grounded Rule Explanation</h3>
                  <span className="text-[11px] text-slate-500 font-medium px-2 py-0.5 bg-slate-100 rounded">
                    Strictly Grounded in Engine Output
                  </span>
                </div>
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 font-sans text-sm text-slate-800 whitespace-pre-line leading-relaxed">
                  {evaluation.explanation}
                </div>
              </div>
            )}

            {/* Detailed Rule Breakdown Table */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="p-6 border-b border-slate-200 flex items-center justify-between">
                <div>
                  <h3 className="font-bold text-slate-900 text-base">Rule-by-Rule Evaluation Audit</h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Individual deterministic comparison for each official requirement
                  </p>
                </div>
                <span className="text-xs font-semibold px-2.5 py-1 bg-slate-100 text-slate-700 rounded-full">
                  {evaluation.ruleResults.length} Rules Evaluated
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-slate-600 text-xs uppercase font-semibold border-b border-slate-200">
                    <tr>
                      <th className="px-6 py-3.5">Status</th>
                      <th className="px-6 py-3.5">Criterion / Field</th>
                      <th className="px-6 py-3.5">Expected Condition</th>
                      <th className="px-6 py-3.5">Citizen Value</th>
                      <th className="px-6 py-3.5">Official Provenance</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {evaluation.ruleResults.map((r: IRuleEvaluationOutput, idx: number) => (
                      <tr key={idx} className="hover:bg-slate-50/80 transition-colors">
                        <td className="px-6 py-4 whitespace-nowrap">
                          {r.result === 'PASS' && (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800">
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                              PASS
                            </span>
                          )}
                          {r.result === 'FAIL' && (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-rose-100 text-rose-800">
                              <XCircle className="w-3.5 h-3.5 text-rose-600" />
                              FAIL
                            </span>
                          )}
                          {r.result === 'UNKNOWN' && (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-800">
                              <HelpCircle className="w-3.5 h-3.5 text-amber-600" />
                              UNKNOWN
                            </span>
                          )}
                        </td>
                        <td className="px-6 py-4 font-semibold text-slate-900">
                          {r.field}
                        </td>
                        <td className="px-6 py-4 text-slate-700 font-mono text-xs">
                          {r.operator} {String(r.expected)} {r.unit || ''}
                        </td>
                        <td className="px-6 py-4 text-slate-700 font-mono text-xs">
                          {r.actual !== null && r.actual !== undefined ? (
                            String(r.actual)
                          ) : (
                            <span className="text-amber-700 italic">Not Provided</span>
                          )}
                        </td>
                        <td className="px-6 py-4 text-xs text-slate-600">
                          {r.source?.sourceUrl ? (
                            <a
                              href={r.source.sourceUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-blue-600 hover:text-blue-800 underline inline-flex items-center gap-1 font-medium"
                            >
                              {r.source.section || 'Official Guidelines'}
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          ) : (
                            <span className="text-slate-400">Official Portal</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Official Citations Section */}
            {evaluation.citations && evaluation.citations.length > 0 && (
              <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
                <div className="flex items-center gap-2 mb-4">
                  <FileText className="w-5 h-5 text-emerald-600" />
                  <h3 className="font-bold text-slate-900 text-base">Official Government Evidence & Citations</h3>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {evaluation.citations.map((cite, i) => (
                    <div
                      key={i}
                      className="p-3.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-white transition-all text-xs"
                    >
                      <div className="flex items-center justify-between font-semibold text-slate-900 mb-1">
                        <span>{cite.section || 'Government Portal'}</span>
                        {cite.sourceUrl && (
                          <a
                            href={cite.sourceUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-blue-600 hover:text-blue-800 inline-flex items-center gap-1"
                          >
                            Verify <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </div>
                      <p className="text-slate-600 line-clamp-2">{cite.evidenceText}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
