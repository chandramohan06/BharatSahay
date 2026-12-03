import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { schemeService } from '../services/schemeService';
import {
  IAIQueryResponse,
  IAISearchResponse,
  IScheme,
  IRecommendationResponse,
  ISemanticSearchResponse,
} from '@bharatsahay/shared';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { SchemeDetailsModal } from '../components/schemes/SchemeDetailsModal';
import { useLanguage } from '../context/LanguageContext';
import {
  Search,
  Sparkles,
  ShieldCheck,
  AlertCircle,
  ExternalLink,
  BookOpen,
  Info,
  CheckCircle2,
  UserCheck,
  Building2,
  Filter,
  ArrowRight,
} from 'lucide-react';

const EXAMPLE_QUERIES = [
  'Mere father Bihar mein farmer hain. Unke paas 3 acre zameen hai. Annual income ₹2 lakh hai. Kya government ki koi scheme hai?',
  'College scholarships and tuition financial aid for SC/ST students',
  'Medical and surgical health insurance coverage for elderly parents in rural areas',
  'Micro-credit and financial assistance schemes for women entrepreneurs',
];

export const SearchPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { language } = useLanguage();
  const isHi = language === 'hi';

  const initialQuery = searchParams.get('q') || '';

  const [query, setQuery] = useState(initialQuery);
  const [mode, setMode] = useState<'ai_query' | 'semantic' | 'recommendations' | 'search' | 'browse'>(
    searchParams.get('mode') === 'browse' ? 'browse' : 'ai_query'
  );
  const [isLoading, setIsLoading] = useState(false);
  const [queryResponse, setQueryResponse] = useState<IAIQueryResponse | null>(null);
  const [searchResponse, setSearchResponse] = useState<IAISearchResponse | null>(null);
  const [semanticResponse, setSemanticResponse] = useState<ISemanticSearchResponse | null>(null);
  const [recResponse, setRecResponse] = useState<IRecommendationResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Personalized Recommendation Profile Form State (Model 1)
  const [recAge, setRecAge] = useState<string>('');
  const [recState, setRecState] = useState<string>('');
  const [recIncome, setRecIncome] = useState<string>('');
  const [recOccupation, setRecOccupation] = useState<string>('');
  const [recNeeds, setRecNeeds] = useState<string>('');
  const [recFarmer, setRecFarmer] = useState<boolean>(false);
  const [recConsentSensitive, setRecConsentSensitive] = useState<boolean>(false);
  const [recGender, setRecGender] = useState<string>('');

  // Directory of all schemes for browsing
  const [allSchemes, setAllSchemes] = useState<IScheme[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>(searchParams.get('category') || '');
  const [selectedSchemeForModal, setSelectedSchemeForModal] = useState<IScheme | null>(null);

  useEffect(() => {
    // Load directory schemes for browsing tab & detail lookups
    schemeService.getPublicSchemes().then((res) => {
      setAllSchemes(res.schemes || []);
    });
    schemeService.getCategories().then((cats) => {
      setCategories(cats || []);
    });

    // If query was passed in URL, automatically execute search
    if (initialQuery.trim()) {
      handleSearch(initialQuery.trim());
    }
  }, []);

  const handleSearch = async (queryText: string = query) => {
    const targetQuery = queryText.trim();
    if (!targetQuery) return;

    setIsLoading(true);
    setError(null);

    try {
      if (mode === 'ai_query') {
        const res = await schemeService.aiQuery({ query: targetQuery });
        setQueryResponse(res);
        setSearchResponse(null);
        setSemanticResponse(null);
        setRecResponse(null);
      } else if (mode === 'semantic') {
        const res = await schemeService.semanticSearch({
          query: targetQuery,
          category: selectedCategory || undefined,
          limit: 12,
        });
        setSemanticResponse(res);
        setQueryResponse(null);
        setSearchResponse(null);
        setRecResponse(null);
      } else {
        const res = await schemeService.aiSearch({ query: targetQuery, limit: 12 });
        setSearchResponse(res);
        setQueryResponse(null);
        setSemanticResponse(null);
        setRecResponse(null);
      }
    } catch (err: any) {
      console.error('Search failure:', err);
      setError(err.message || 'Unable to retrieve government scheme intelligence. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleGetRecommendations = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);
    try {
      const res = await schemeService.getRecommendations({
        age: recAge ? Number(recAge) : undefined,
        state: recState.trim() || undefined,
        annualIncome: recIncome ? Number(recIncome) : undefined,
        occupation: recOccupation.trim() || undefined,
        needs: recNeeds.trim() || undefined,
        farmerStatus: recFarmer || undefined,
        consentSensitiveFields: recConsentSensitive,
        gender: recConsentSensitive && recGender ? recGender : undefined,
        categoryFilter: selectedCategory || undefined,
        limit: 12,
      });
      setRecResponse(res);
      setSemanticResponse(null);
      setQueryResponse(null);
      setSearchResponse(null);
    } catch (err: any) {
      setError(err.message || 'Unable to compute personalized scheme recommendations.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleExampleClick = (example: string) => {
    setQuery(example);
    handleSearch(example);
  };

  const openSchemeModalByCode = (schemeCode: string) => {
    const found = allSchemes.find(
      (s) => s.schemeCode?.toLowerCase() === schemeCode.toLowerCase() || s.id === schemeCode
    );
    if (found) {
      setSelectedSchemeForModal(found);
    } else {
      // Create a temporary scheme wrapper if full details not pre-loaded
      setSelectedSchemeForModal({
        id: schemeCode,
        schemeCode: schemeCode,
        name: schemeCode,
        description: 'Verified official government welfare scheme.',
        ministry: 'Government of India',
        level: 'CENTRAL' as any,
        category: 'Welfare',
        benefitSummary: 'Direct benefit assistance',
        status: 'PUBLISHED' as any,
        languages: ['en', 'hi'],
        officialSourceIds: [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });
    }
  };

  const filteredDirectorySchemes = selectedCategory
    ? allSchemes.filter((s) => s.category.toLowerCase().includes(selectedCategory.toLowerCase()))
    : allSchemes;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-blue-900 via-indigo-950 to-slate-900 rounded-3xl p-6 sm:p-10 text-white shadow-xl relative overflow-hidden border border-blue-800/40">
        <div className="absolute top-0 right-0 -mt-12 -mr-12 w-64 h-64 bg-blue-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 max-w-3xl space-y-3">
          <div className="inline-flex items-center space-x-2 bg-blue-500/20 text-blue-200 border border-blue-400/30 text-xs font-bold px-3 py-1 rounded-full">
            <Sparkles className="w-3.5 h-3.5 text-blue-300" />
            <span>Official Government Scheme Discovery</span>
          </div>

          <h1 className="text-2xl sm:text-4xl font-black tracking-tight">
            {isHi ? 'सरकारी योजना खोज एवं एआई मार्गदर्शन' : 'Find Government Schemes You Qualify For'}
          </h1>
          <p className="text-blue-200/90 text-sm sm:text-base leading-relaxed">
            Ask naturally in <span className="font-semibold text-white">English, Hindi, or Hinglish</span>. Answers are synthesized
            <span className="font-semibold text-white"> strictly from verified official government records</span> with provenance and source citations.
          </p>

          <div className="pt-2 flex flex-wrap items-center gap-y-2 gap-x-4 text-xs text-blue-300">
            <span className="inline-flex items-center space-x-1">
              <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>Zero Hallucination Guarantee</span>
            </span>
            <span className="hidden sm:inline">•</span>
            <span className="inline-flex items-center space-x-1">
              <BookOpen className="w-4 h-4 text-blue-300 shrink-0" />
              <span>Official Government Citations</span>
            </span>
            <span className="hidden sm:inline">•</span>
            <span className="inline-flex items-center space-x-1">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>Verified Portals Only</span>
            </span>
          </div>
        </div>
      </div>

      {/* Query Input Card */}
      <Card className="shadow-md border-slate-200 p-6 space-y-4 rounded-3xl">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-100 pb-3">
          <label htmlFor="search-input" className="text-sm font-bold text-slate-800 flex items-center space-x-2">
            <Search className="w-4 h-4 text-blue-600" />
            <span>Describe your background or scheme query:</span>
          </label>

          {/* Mode Switcher */}
          <div className="inline-flex flex-wrap rounded-xl p-1 bg-slate-100 border border-slate-200 text-xs font-semibold gap-1">
            <button
              type="button"
              onClick={() => setMode('ai_query')}
              className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                mode === 'ai_query'
                  ? 'bg-white text-blue-700 shadow-xs font-bold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              AI Grounded Guidance
            </button>
            <button
              type="button"
              onClick={() => setMode('semantic')}
              className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                mode === 'semantic'
                  ? 'bg-white text-blue-700 shadow-xs font-bold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Multilingual Semantic Search
            </button>
            <button
              type="button"
              onClick={() => setMode('recommendations')}
              className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                mode === 'recommendations'
                  ? 'bg-white text-blue-700 shadow-xs font-bold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Personalized Matches
            </button>
            <button
              type="button"
              onClick={() => setMode('search')}
              className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                mode === 'search'
                  ? 'bg-white text-blue-700 shadow-xs font-bold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Fast Keyword Search
            </button>
            <button
              type="button"
              onClick={() => setMode('browse')}
              className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                mode === 'browse'
                  ? 'bg-white text-blue-700 shadow-xs font-bold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Browse Directory ({allSchemes.length})
            </button>
          </div>
        </div>

        {mode === 'recommendations' ? (
          <form onSubmit={handleGetRecommendations} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Age</label>
                <input
                  type="number"
                  min={0}
                  max={120}
                  value={recAge}
                  onChange={(e) => setRecAge(e.target.value)}
                  placeholder="e.g. 34"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">State / UT</label>
                <input
                  type="text"
                  value={recState}
                  onChange={(e) => setRecState(e.target.value)}
                  placeholder="e.g. Bihar"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Annual Income (₹)</label>
                <input
                  type="number"
                  min={0}
                  value={recIncome}
                  onChange={(e) => setRecIncome(e.target.value)}
                  placeholder="e.g. 150000"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Occupation</label>
                <input
                  type="text"
                  value={recOccupation}
                  onChange={(e) => setRecOccupation(e.target.value)}
                  placeholder="e.g. Farmer / Student"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="sm:col-span-2 lg:col-span-4">
                <label className="block text-xs font-bold text-slate-700 mb-1">Primary Need / Goal (English, Hindi, or Hinglish)</label>
                <input
                  type="text"
                  value={recNeeds}
                  onChange={(e) => setRecNeeds(e.target.value)}
                  placeholder="e.g. kheti ke liye paisa ya college scholarship"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-4 text-xs text-slate-700">
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input type="checkbox" checked={recFarmer} onChange={(e) => setRecFarmer(e.target.checked)} />
                  <span>Farmer / cultivator household</span>
                </label>
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input type="checkbox" checked={recConsentSensitive} onChange={(e) => setRecConsentSensitive(e.target.checked)} />
                  <span>Consent to use optional gender filter</span>
                </label>
                {recConsentSensitive && (
                  <select value={recGender} onChange={(e) => setRecGender(e.target.value)} className="rounded-lg border border-slate-300 px-2 py-1 text-xs">
                    <option value="">Any gender</option>
                    <option value="Female">Female</option>
                    <option value="Male">Male</option>
                  </select>
                )}
              </div>
              <Button type="submit" disabled={isLoading} className="bg-blue-600 hover:bg-blue-700 font-bold">
                <Sparkles className="w-4 h-4 mr-1.5" />
                <span>{isLoading ? 'Matching Schemes...' : 'Get Personalized Recommendations'}</span>
              </Button>
            </div>
          </form>
        ) : mode !== 'browse' ? (
          /* Search Input Box */
          <div className="relative">
            <textarea
              id="search-input"
              rows={3}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
                  handleSearch();
                }
              }}
              placeholder="e.g., Mere father Bihar mein farmer hain. Unke paas 3 acre zameen hai. Annual income ₹2 lakh hai. Kya government ki koi scheme hai?"
              className="w-full rounded-2xl border border-slate-300 p-4 text-slate-900 text-sm focus:border-blue-600 focus:ring-4 focus:ring-blue-100 outline-hidden transition-all resize-none"
            />

            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mt-3 gap-3">
              <span className="text-xs text-slate-500">
                Tip: Press <kbd className="bg-slate-100 px-1.5 py-0.5 rounded border border-slate-300 text-slate-700 font-mono">Ctrl+Enter</kbd> to search
              </span>

              <Button
                onClick={() => handleSearch()}
                disabled={isLoading || !query.trim()}
                size="md"
                className="w-full sm:w-auto shadow-sm bg-blue-600 hover:bg-blue-700 text-white font-bold"
              >
                {isLoading ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent mr-2" />
                    Searching Verified Sources...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4 mr-2" />
                    {mode === 'ai_query' ? 'Ask AI Assistant' : 'Search Schemes'}
                  </>
                )}
              </Button>
            </div>

            {/* Example Queries */}
            <div className="pt-3">
              <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Example Citizen Queries:</p>
              <div className="flex flex-wrap gap-2">
                {EXAMPLE_QUERIES.map((example, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleExampleClick(example)}
                    className="text-xs bg-slate-50 hover:bg-blue-50 text-slate-700 hover:text-blue-800 border border-slate-200 hover:border-blue-300 rounded-xl px-3 py-1.5 transition-colors text-left cursor-pointer"
                  >
                    {example}
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          /* Browse Directory View */
          <div className="space-y-4">
            <div className="flex items-center gap-2 overflow-x-auto pb-2">
              <Filter className="w-4 h-4 text-slate-400 shrink-0" />
              <button
                type="button"
                onClick={() => setSelectedCategory('')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-colors cursor-pointer ${
                  selectedCategory === ''
                    ? 'bg-blue-600 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                All ({allSchemes.length})
              </button>
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-colors cursor-pointer ${
                    selectedCategory === cat
                      ? 'bg-blue-600 text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 pt-2">
              {filteredDirectorySchemes.map((scheme) => (
                <div
                  key={scheme.id || scheme.schemeCode}
                  className="p-5 bg-white rounded-2xl border border-slate-200 hover:border-blue-300 hover:shadow-md transition-all flex flex-col justify-between space-y-3"
                >
                  <div className="space-y-2">
                    <div className="flex justify-between items-start">
                      <span className="text-[11px] font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded">
                        {scheme.category}
                      </span>
                      <span className="text-[10px] font-mono text-slate-400">{scheme.level}</span>
                    </div>
                    <h3 className="font-bold text-slate-900 text-sm leading-snug">{scheme.name}</h3>
                    <p className="text-xs text-slate-500">{scheme.ministry}</p>
                    <p className="text-xs text-slate-600 line-clamp-2">{scheme.description}</p>
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => navigate(`/schemes/${encodeURIComponent(scheme.schemeCode || scheme.id)}`)}
                      className="text-xs font-bold text-blue-600 hover:text-blue-800 cursor-pointer"
                    >
                      View Details
                    </button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        navigate(`/eligibility?scheme=${encodeURIComponent(scheme.schemeCode || scheme.id)}`)
                      }
                      className="text-xs"
                    >
                      Check Eligibility
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </Card>

      {/* Loading Skeleton */}
      {isLoading && (
        <Card className="p-8 border-blue-100 bg-blue-50/30 rounded-3xl">
          <div className="flex flex-col items-center justify-center space-y-4 text-center">
            <div className="relative">
              <div className="w-12 h-12 rounded-full border-4 border-blue-200 border-t-blue-600 animate-spin" />
              <Sparkles className="w-5 h-5 text-blue-600 absolute inset-0 m-auto" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-800">Consulting BharatSahay Intelligence Layer</h3>
              <p className="text-xs text-slate-500 mt-1 max-w-md">
                Analyzing query semantics • Extracting profile attributes • Retrieving verified schemes • Cross-checking government citations
              </p>
            </div>
          </div>
        </Card>
      )}

      {/* Error Message */}
      {error && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-2xl flex items-start space-x-3 text-rose-800 text-sm">
          <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
          <div>
            <p className="font-bold">Retrieval Notice</p>
            <p className="text-xs text-rose-700 mt-0.5">{error}</p>
          </div>
        </div>
      )}

      {/* Model 2: Multilingual Semantic Search Results */}
      {semanticResponse && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 bg-white p-4 rounded-2xl border border-slate-200">
            <div>
              <p className="text-sm font-bold text-slate-900">
                Found {semanticResponse.totalResults} semantically matched scheme(s) for "{semanticResponse.query}"
              </p>
              <p className="text-xs text-slate-500">
                Backend: {semanticResponse.indexBackend} • Model: {semanticResponse.modelName}
                {semanticResponse.latencyMs !== undefined ? ` • ${semanticResponse.latencyMs}ms` : ''}
              </p>
            </div>
            <Badge variant="blue">Detected Language: {semanticResponse.detectedLanguage.toUpperCase()}</Badge>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {semanticResponse.results.map((item) => (
              <Card key={item.schemeCode} className="p-5 flex flex-col justify-between border-slate-200 rounded-2xl space-y-3">
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <Badge variant="blue">{item.category}</Badge>
                    <Badge variant="green">Match {(item.similarityScore * 100).toFixed(0)}%</Badge>
                  </div>
                  <h4 className="text-sm font-bold text-slate-900">{item.schemeName}</h4>
                  <p className="text-xs text-slate-500">{item.ministry}</p>
                  <p className="text-xs text-slate-600 line-clamp-3">{item.summary}</p>
                </div>
                <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => navigate(`/schemes/${encodeURIComponent(item.schemeCode || item.schemeId)}`)}
                    className="text-xs font-bold text-blue-600 hover:underline cursor-pointer"
                  >
                    View 8-Tab Scheme Page →
                  </button>
                </div>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* Model 1: Personalized Recommendations + Authoritative Rule Engine Decisions */}
      {recResponse && (
        <div className="space-y-4">
          <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 text-xs text-amber-950 flex flex-wrap items-center justify-between gap-2">
            <span>{recResponse.disclaimer}</span>
            <Badge variant="slate">{recResponse.modelBackend}</Badge>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {recResponse.recommendations.map((rec) => (
              <Card key={rec.schemeCode} className="p-5 border-slate-200 rounded-2xl flex flex-col justify-between space-y-4">
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <Badge variant="blue">{rec.relevanceStatus}</Badge>
                      <span className="text-xs font-bold text-slate-700">Score {(rec.relevanceScore * 100).toFixed(0)}%</span>
                    </div>
                    {rec.authoritativeEligibility && (
                      <Badge
                        variant={
                          rec.authoritativeEligibility.status === 'Eligible'
                            ? 'green'
                            : rec.authoritativeEligibility.status === 'Not Eligible'
                            ? 'slate'
                            : 'amber'
                        }
                      >
                        Rule Engine: {rec.authoritativeEligibility.status}
                      </Badge>
                    )}
                  </div>
                  <h4 className="text-base font-bold text-slate-900">{rec.schemeName}</h4>
                  <p className="text-xs text-slate-500">{rec.ministry}</p>
                  <p className="text-xs text-slate-700 leading-relaxed">{rec.explanation}</p>
                  {rec.missingProfileFields.length > 0 && (
                    <p className="text-[11px] text-amber-700 font-medium">
                      Missing profile inputs: {rec.missingProfileFields.join(', ')}
                    </p>
                  )}
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => navigate(`/schemes/${encodeURIComponent(rec.schemeCode || rec.schemeId)}`)}
                  >
                    View 8-Tab Details
                  </Button>
                  <Button
                    size="sm"
                    onClick={() => navigate(`/eligibility?scheme=${encodeURIComponent(rec.schemeCode || rec.schemeId)}`)}
                    className="bg-blue-600 hover:bg-blue-700"
                  >
                    Full Eligibility Check
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* AI Grounded Query Response Section */}
      {queryResponse && (
        <div className="space-y-6">
          {/* Grounding & Evidence Summary Pill */}
          <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
            <div className="flex items-center space-x-3">
              {queryResponse.grounding.level === 'grounded' && (
                <div className="flex items-center space-x-2 text-emerald-700 bg-emerald-50 px-3 py-1.5 rounded-full border border-emerald-200 text-xs font-bold">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  <span>Fully Grounded in Official Government Evidence</span>
                </div>
              )}
              {queryResponse.grounding.level === 'partially_grounded' && (
                <div className="flex items-center space-x-2 text-amber-800 bg-amber-50 px-3 py-1.5 rounded-full border border-amber-200 text-xs font-bold">
                  <AlertCircle className="w-4 h-4 text-amber-600" />
                  <span>Partially Grounded (General Provisions Available)</span>
                </div>
              )}
              {queryResponse.grounding.level === 'insufficient_evidence' && (
                <div className="flex items-center space-x-2 text-slate-700 bg-slate-100 px-3 py-1.5 rounded-full border border-slate-300 text-xs font-bold">
                  <Info className="w-4 h-4 text-slate-600" />
                  <span>Insufficient Verified Evidence in Records</span>
                </div>
              )}

              <span className="text-xs text-slate-500">
                {queryResponse.grounding.evidenceCount} verified source chunk(s) analyzed
              </span>
            </div>

            <div className="text-xs text-slate-500">
              Query Language: <Badge variant="slate" className="ml-1 uppercase">{queryResponse.queryUnderstanding.language}</Badge>
            </div>
          </div>

          {/* Extracted Profile Breakdown & Missing Information / Follow-up */}
          {queryResponse.queryUnderstanding && (
            <div className="space-y-3">
              <Card className="p-4 bg-slate-50/70 border-slate-200 rounded-2xl">
                <div className="flex items-center space-x-2 mb-2">
                  <UserCheck className="w-4 h-4 text-blue-600" />
                  <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                    {isHi ? 'पहचाने गए नागरिक विवरण (Citizen Profile Attributes):' : 'Extracted Citizen Attributes (User-Stated Only):'}
                  </span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {queryResponse.queryUnderstanding.profile.state?.value && (
                    <Badge variant="blue">
                      State: {queryResponse.queryUnderstanding.profile.state.value}
                      <span className="ml-1 text-[10px] text-blue-500">[User-Stated]</span>
                    </Badge>
                  )}
                  {queryResponse.queryUnderstanding.profile.occupation?.value && (
                    <Badge variant="purple">
                      Occupation: {queryResponse.queryUnderstanding.profile.occupation.value}
                      <span className="ml-1 text-[10px] text-purple-400">[User-Stated]</span>
                    </Badge>
                  )}
                  {queryResponse.queryUnderstanding.profile.landHolding?.value && (
                    <Badge variant="green">
                      Land: {queryResponse.queryUnderstanding.profile.landHolding.value.value} {queryResponse.queryUnderstanding.profile.landHolding.value.unit}
                      <span className="ml-1 text-[10px] text-emerald-500">[User-Stated]</span>
                    </Badge>
                  )}
                  {queryResponse.queryUnderstanding.profile.annualIncome?.value && (
                    <Badge variant="amber">
                      Income: ₹{queryResponse.queryUnderstanding.profile.annualIncome.value.toLocaleString()}
                      <span className="ml-1 text-[10px] text-amber-600">[User-Stated]</span>
                    </Badge>
                  )}
                  {queryResponse.queryUnderstanding.profile.socialCategory?.value && (
                    <Badge variant="slate">
                      Category: {queryResponse.queryUnderstanding.profile.socialCategory.value}
                    </Badge>
                  )}
                </div>
              </Card>

              {/* Missing Eligibility Information & Follow-Up Guidance */}
              {queryResponse.missingInformation && queryResponse.missingInformation.length > 0 && (
                <div className="p-4 bg-amber-50/80 rounded-2xl border border-amber-200/90 text-xs text-amber-950 space-y-2">
                  <div className="flex items-center gap-1.5 font-bold text-amber-900">
                    <Info className="w-4 h-4 text-amber-700 shrink-0" />
                    <span>{isHi ? 'सटीक पात्रता के लिए अतिरिक्त विवरण:' : 'Missing Information to Fully Confirm Eligibility:'}</span>
                  </div>
                  <ul className="list-disc pl-5 space-y-1 text-amber-900/90">
                    {queryResponse.missingInformation.map((info, idx) => (
                      <li key={idx}>
                        <span className="font-medium">{info}</span>
                      </li>
                    ))}
                  </ul>
                  <p className="text-[11px] text-amber-800 pt-1 border-t border-amber-200/60 font-medium">
                    {isHi
                      ? 'सुझाव: अपनी खोज में उम्र, श्रेणी (General/OBC/SC/ST) या सटीक आय जोड़कर दोबारा खोजें।'
                      : 'Tip: Refine your query by specifying exact age, category (General/OBC/SC/ST), or family income to see exact benefits.'}
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Grounded Answer Card */}
          <Card className="p-6 sm:p-8 border-blue-100 shadow-sm space-y-6 rounded-3xl">
            <div className="border-b border-slate-100 pb-4 flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900 flex items-center space-x-2">
                <Sparkles className="w-5 h-5 text-blue-600" />
                <span>Grounded Scheme Guidance</span>
              </h2>
              <span className="text-xs text-slate-500">Official Government Evidence Base</span>
            </div>

            {/* Formatted Grounded Guidance Text */}
            <div className="space-y-4 text-sm sm:text-base text-slate-800 leading-relaxed">
              {queryResponse.answer.split('\n\n').map((paragraph, pIdx) => {
                const trimmed = paragraph.trim();
                if (!trimmed) return null;

                // Check for bullet list lines
                if (trimmed.includes('\n- ') || trimmed.startsWith('- ')) {
                  const lines = trimmed.split('\n');
                  return (
                    <div key={pIdx} className="space-y-2">
                      {lines.map((line, lIdx) => {
                        const lTrimmed = line.trim();
                        if (lTrimmed.startsWith('- ')) {
                          const content = lTrimmed.slice(2);
                          // Render bold **text**
                          const parts = content.split(/(\*\*[^*]+\*\*)/g);
                          return (
                            <div key={lIdx} className="flex items-start gap-2 pl-2">
                              <span className="w-1.5 h-1.5 rounded-full bg-blue-600 mt-2 shrink-0" />
                              <span className="text-slate-700">
                                {parts.map((part, partIdx) =>
                                  part.startsWith('**') && part.endsWith('**') ? (
                                    <strong key={partIdx} className="font-bold text-slate-900">
                                      {part.slice(2, -2)}
                                    </strong>
                                  ) : (
                                    part
                                  )
                                )}
                              </span>
                            </div>
                          );
                        } else {
                          const parts = lTrimmed.split(/(\*\*[^*]+\*\*)/g);
                          return (
                            <p key={lIdx} className="font-semibold text-slate-900">
                              {parts.map((part, partIdx) =>
                                part.startsWith('**') && part.endsWith('**') ? (
                                  <strong key={partIdx} className="font-bold text-slate-950">
                                    {part.slice(2, -2)}
                                  </strong>
                                ) : (
                                  part
                                )
                              )}
                            </p>
                          );
                        }
                      })}
                    </div>
                  );
                }

                // Regular paragraph with bold support
                const parts = trimmed.split(/(\*\*[^*]+\*\*)/g);
                return (
                  <p key={pIdx} className="text-slate-700 leading-relaxed">
                    {parts.map((part, partIdx) =>
                      part.startsWith('**') && part.endsWith('**') ? (
                        <strong key={partIdx} className="font-bold text-slate-950">
                          {part.slice(2, -2)}
                        </strong>
                      ) : (
                        part
                      )
                    )}
                  </p>
                );
              })}
            </div>

            {/* Official Disclaimer */}
            <div className="mt-6 pt-4 border-t border-slate-100 text-xs text-slate-500 flex items-start space-x-2 bg-slate-50 p-3.5 rounded-xl">
              <Info className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
              <p>{queryResponse.disclaimer}</p>
            </div>
          </Card>

          {/* Supporting Citations */}
          {queryResponse.citations.length > 0 && (
            <div className="space-y-4">
              <div className="flex items-center space-x-2">
                <BookOpen className="w-5 h-5 text-blue-600" />
                <h3 className="text-base font-bold text-slate-900">
                  Supporting Verified Government Citations ({queryResponse.citations.length})
                </h3>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {queryResponse.citations.map((cite) => (
                  <div
                    key={cite.citationId}
                    className="p-4 bg-white rounded-2xl border border-slate-200 hover:border-blue-400 transition-all shadow-xs space-y-3"
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <span className="inline-block bg-blue-100 text-blue-800 text-[10px] font-bold px-2 py-0.5 rounded mr-2">
                          {cite.citationId}
                        </span>
                        <span className="text-xs font-bold text-slate-900">{cite.schemeName}</span>
                      </div>
                      <Badge variant="slate" className="text-[10px]">
                        {cite.section}
                      </Badge>
                    </div>

                    <p className="text-xs text-slate-600 bg-slate-50 p-2.5 rounded-xl border border-slate-100 font-mono italic">
                      "{cite.evidenceText}"
                    </p>

                    <div className="flex items-center justify-between pt-1">
                      <span className="text-[11px] text-slate-500">Official Portal:</span>
                      <a
                        href={cite.sourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center text-xs text-blue-600 hover:text-blue-800 font-bold hover:underline"
                      >
                        <span>View Official Source</span>
                        <ExternalLink className="w-3.5 h-3.5 ml-1" />
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Matched Scheme Cards */}
          {queryResponse.matchedSchemes.length > 0 && (
            <div className="space-y-4">
              <div className="flex items-center space-x-2">
                <Building2 className="w-5 h-5 text-indigo-600" />
                <h3 className="text-base font-bold text-slate-900">
                  Matching Verified Government Schemes ({queryResponse.matchedSchemes.length})
                </h3>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {queryResponse.matchedSchemes.map((scheme) => (
                  <Card
                    key={scheme.schemeId}
                    className="flex flex-col justify-between p-6 border-slate-200 hover:border-blue-400 hover:shadow-lg transition-all rounded-3xl bg-white"
                  >
                    <div className="space-y-3.5">
                      <div className="flex items-start justify-between gap-2">
                        <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-blue-50 text-blue-700 border border-blue-200">
                          {scheme.category}
                        </span>
                        <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                          {Math.round(scheme.relevanceScore * 100)}% Match
                        </span>
                      </div>

                      <div>
                        <h4 className="text-base font-bold text-slate-900 leading-snug">{scheme.schemeName}</h4>
                        <p className="text-xs text-slate-500 font-medium mt-1 flex items-center gap-1">
                          <Building2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span className="truncate">{scheme.ministry}</span>
                        </p>
                      </div>

                      <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 text-xs text-slate-700 leading-relaxed">
                        <span className="font-bold text-slate-900 block mb-1">
                          {isHi ? 'पात्रता एवं लाभ:' : 'Eligibility & Benefit:'}
                        </span>
                        {scheme.summary}
                      </div>
                    </div>

                    <div className="pt-4 mt-4 border-t border-slate-100 flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => openSchemeModalByCode(scheme.schemeCode || scheme.schemeId)}
                        className="text-xs font-bold text-slate-700 hover:text-blue-600 transition-colors px-2.5 py-1.5 rounded-lg hover:bg-slate-50"
                      >
                        {isHi ? 'पूर्ण विवरण देखें' : 'View Full Details'}
                      </button>

                      <div className="flex items-center gap-2">
                        {scheme.officialUrl && (
                          <a
                            href={scheme.officialUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-xs font-bold text-blue-600 hover:text-blue-800 bg-blue-50 px-3 py-1.5 rounded-lg border border-blue-200 hover:bg-blue-100 transition-all"
                          >
                            <span>{isHi ? 'पोर्टल' : 'Portal'}</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                        <Button
                          size="sm"
                          variant="primary"
                          onClick={() =>
                            navigate(`/eligibility?scheme=${encodeURIComponent(scheme.schemeCode || scheme.schemeId)}`)
                          }
                          className="text-xs py-1.5 px-3 font-semibold bg-blue-600 hover:bg-blue-700"
                        >
                          <span>{isHi ? 'जांचें' : 'Check'}</span>
                          <ArrowRight className="w-3 h-3 ml-1" />
                        </Button>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Fast Hybrid Search Results */}
      {searchResponse && (
        <div className="space-y-6">
          <div className="flex items-center justify-between bg-white p-4 rounded-2xl border border-slate-200">
            <div>
              <p className="text-sm font-bold text-slate-800">
                Found {searchResponse.totalResults} published scheme(s) matching "{searchResponse.query}"
              </p>
              <p className="text-xs text-slate-500">Indexed from verified government records with complete provenance</p>
            </div>
            <Badge variant="blue">Hybrid Retrieval</Badge>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {searchResponse.results.map((scheme) => (
              <Card
                key={scheme.schemeId}
                className="flex flex-col justify-between p-5 border-slate-200 hover:border-blue-400 hover:shadow-md transition-all rounded-2xl"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <Badge variant="blue" className="text-[10px]">
                      {scheme.schemeCode}
                    </Badge>
                    <Badge variant="slate" className="text-[10px]">
                      {scheme.category}
                    </Badge>
                  </div>

                  <div>
                    <h4 className="text-sm font-bold text-slate-900 line-clamp-2">{scheme.schemeName}</h4>
                    <p className="text-xs text-slate-500 mt-0.5">{scheme.ministry}</p>
                  </div>

                  <p className="text-xs text-slate-600 line-clamp-3 leading-relaxed">
                    {scheme.summary}
                  </p>
                </div>

                <div className="pt-4 mt-4 border-t border-slate-100 flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => navigate(`/schemes/${encodeURIComponent(scheme.schemeCode || scheme.schemeId)}`)}
                    className="text-xs font-bold text-blue-600 hover:underline cursor-pointer"
                  >
                    View Details
                  </button>

                  {scheme.officialUrl && (
                    <a
                      href={scheme.officialUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center text-xs font-semibold text-slate-600 hover:text-blue-800"
                    >
                      <span>Portal</span>
                      <ExternalLink className="w-3.5 h-3.5 ml-1" />
                    </a>
                  )}
                </div>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* Scheme Details Modal */}
      {selectedSchemeForModal && (
        <SchemeDetailsModal
          scheme={selectedSchemeForModal}
          onClose={() => setSelectedSchemeForModal(null)}
        />
      )}
    </div>
  );
};
