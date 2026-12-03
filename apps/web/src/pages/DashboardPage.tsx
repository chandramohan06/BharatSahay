import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../app/providers/AuthProvider';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { schemeService } from '../services/schemeService';
import { IScheme } from '@bharatsahay/shared';
import { User, Shield, Search, Sparkles, Filter, ExternalLink, Info } from 'lucide-react';

export const DashboardPage: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [schemes, setSchemes] = useState<IScheme[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [selectedScheme, setSelectedScheme] = useState<IScheme | null>(null);

  const fetchPublicSchemes = async () => {
    setIsLoading(true);
    try {
      const [res, cats] = await Promise.all([
        schemeService.getPublicSchemes({
          category: selectedCategory || undefined,
          search: searchQuery || undefined,
        }),
        schemeService.getCategories(),
      ]);
      setSchemes(res.schemes);
      setCategories(cats);
    } catch (err) {
      console.error('Failed to fetch public schemes:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchPublicSchemes();
  }, [selectedCategory]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchPublicSchemes();
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-blue-900 to-indigo-900 rounded-2xl p-8 text-white shadow-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 -mt-10 -mr-10 w-40 h-40 bg-blue-500/20 rounded-full blur-2xl" />
        <div className="relative z-10">
          <div className="flex items-center space-x-3 mb-2">
            <Badge variant="blue" className="bg-blue-800/80 text-blue-200 border-blue-700">
              Verified Knowledge Base
            </Badge>
            <span className="text-xs text-blue-200">Official Source-Backed Schemes</span>
          </div>
          <h1 className="text-3xl font-bold">Namaste, {user?.fullName || 'Citizen'}!</h1>
          <p className="text-blue-200 mt-1 max-w-xl text-sm">
            Explore verified Government of India schemes sourced strictly from official portals with complete provenance.
          </p>
        </div>
      </div>

      {/* Account Profile Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="flex items-center space-x-3 p-4 bg-white rounded-xl border border-slate-200 shadow-sm">
          <User className="w-7 h-7 text-blue-600 shrink-0" />
          <div>
            <p className="text-xs text-slate-500 font-medium">Account Name</p>
            <p className="text-sm font-semibold text-slate-900">{user?.fullName}</p>
          </div>
        </div>

        <div className="flex items-center space-x-3 p-4 bg-white rounded-xl border border-slate-200 shadow-sm">
          <Shield className="w-7 h-7 text-emerald-600 shrink-0" />
          <div>
            <p className="text-xs text-slate-500 font-medium">Email Address</p>
            <p className="text-sm font-semibold text-slate-900">{user?.email}</p>
          </div>
        </div>

        <div className="flex items-center space-x-3 p-4 bg-white rounded-xl border border-slate-200 shadow-sm">
          <Sparkles className="w-7 h-7 text-purple-600 shrink-0" />
          <div>
            <p className="text-xs text-slate-500 font-medium">Verified Role</p>
            <Badge variant={user?.role === 'ADMIN' ? 'purple' : 'green'}>{user?.role}</Badge>
          </div>
        </div>
      </div>

      {/* Search & Filter Bar */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
        <div className="flex flex-col md:flex-row justify-between md:items-center gap-4">
          <h2 className="text-xl font-bold text-slate-900 flex items-center">
            <Search className="w-5 h-5 text-blue-600 mr-2" />
            Discover Government Schemes ({schemes.length})
          </h2>

          <form onSubmit={handleSearchSubmit} className="flex gap-2 w-full md:w-auto">
            <input
              type="text"
              placeholder="Search scheme, ministry, keyword..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="px-4 py-2 border border-slate-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 w-full md:w-72"
            />
            <Button type="submit" variant="primary" size="sm">
              Search
            </Button>
          </form>
        </div>

        {/* Category Pills */}
        {categories.length > 0 && (
          <div className="flex items-center space-x-2 overflow-x-auto pt-2">
            <Filter className="w-4 h-4 text-slate-400 shrink-0" />
            <button
              onClick={() => setSelectedCategory('')}
              className={`px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-colors ${
                selectedCategory === '' ? 'bg-blue-600 text-white font-bold' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              All Categories
            </button>
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-colors ${
                  selectedCategory === cat ? 'bg-blue-600 text-white font-bold' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Schemes Grid */}
      {isLoading ? (
        <div className="py-12 flex justify-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {schemes.map((scheme) => (
            <Card key={scheme.id || scheme.schemeCode} className="flex flex-col justify-between hover:shadow-md transition-shadow">
              <div className="space-y-3">
                <div className="flex justify-between items-start">
                  <Badge variant="blue">{scheme.category}</Badge>
                  <span className="text-xs font-mono font-bold text-slate-400">{scheme.level}</span>
                </div>

                <h3 className="text-lg font-bold text-slate-900 leading-snug">{scheme.name}</h3>

                <p className="text-xs font-semibold text-slate-500">{scheme.ministry}</p>

                <p className="text-sm text-slate-600 line-clamp-3">{scheme.description}</p>
              </div>

              <div className="pt-4 border-t border-slate-100 mt-4 flex items-center justify-between">
                <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-md">
                  {scheme.benefitSummary}
                </span>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => navigate(`/schemes/${encodeURIComponent(scheme.schemeCode || scheme.id)}`)}
                >
                  Details
                </Button>
              </div>
            </Card>
          ))}

          {schemes.length === 0 && (
            <div className="col-span-full py-12 text-center text-slate-500 bg-white rounded-2xl border border-slate-200 p-8 space-y-2">
              <Info className="w-8 h-8 text-slate-400 mx-auto" />
              <p className="font-semibold text-slate-800">No published schemes found</p>
              <p className="text-xs text-slate-500">Try adjusting your category filter or search keywords.</p>
            </div>
          )}
        </div>
      )}

      {/* SCHEME DETAILS MODAL */}
      {selectedScheme && (
        <div className="fixed inset-0 bg-slate-900/60 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl p-6 max-w-2xl w-full max-h-[90vh] overflow-y-auto space-y-5 shadow-2xl">
            <div className="flex justify-between items-start border-b border-slate-200 pb-4">
              <div>
                <Badge variant="green" className="mb-2">VERIFIED PUBLISHED</Badge>
                <h3 className="text-xl font-bold text-slate-900">{selectedScheme.name}</h3>
                <p className="text-xs text-slate-500 font-semibold">{selectedScheme.ministry}</p>
              </div>
              <button
                onClick={() => setSelectedScheme(null)}
                className="text-slate-400 hover:text-slate-600 font-bold text-lg p-1"
              >
                ✕
              </button>
            </div>

            <div className="space-y-4 text-sm text-slate-700">
              <div>
                <h4 className="font-bold text-slate-900 mb-1">Description</h4>
                <p className="leading-relaxed bg-slate-50 p-3 rounded-xl border border-slate-200">{selectedScheme.description}</p>
              </div>

              <div>
                <h4 className="font-bold text-slate-900 mb-1">Benefit Summary</h4>
                <p className="p-3 bg-emerald-50 text-emerald-900 rounded-xl border border-emerald-200 font-medium">
                  {selectedScheme.benefitSummary}
                </p>
              </div>

              {selectedScheme.currentVersion && (
                <>
                  {selectedScheme.currentVersion.eligibility && (
                    <div>
                      <h4 className="font-bold text-slate-900 mb-1">Key Eligibility Criteria</h4>
                      <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1 text-xs">
                        {selectedScheme.currentVersion.eligibility.minAge && (
                          <p>• Min Age: {selectedScheme.currentVersion.eligibility.minAge} years</p>
                        )}
                        {selectedScheme.currentVersion.eligibility.maxAge && (
                          <p>• Max Age: {selectedScheme.currentVersion.eligibility.maxAge} years</p>
                        )}
                        {selectedScheme.currentVersion.eligibility.specialConditions?.map((cond, i) => (
                          <p key={i}>• {cond}</p>
                        ))}
                      </div>
                    </div>
                  )}

                  {selectedScheme.currentVersion.requiredDocuments && selectedScheme.currentVersion.requiredDocuments.length > 0 && (
                    <div>
                      <h4 className="font-bold text-slate-900 mb-1">Required Documents</h4>
                      <ul className="list-disc pl-5 text-xs space-y-1">
                        {selectedScheme.currentVersion.requiredDocuments.map((doc, idx) => (
                          <li key={idx}>
                            <span className="font-semibold">{doc.documentName}</span>: {doc.description || 'Mandatory document'}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </>
              )}

              {selectedScheme.currentVersion?.officialSources && selectedScheme.currentVersion.officialSources.length > 0 && (
                <div>
                  <h4 className="font-bold text-slate-900 mb-1">Official Source Provenance</h4>
                  <div className="p-3 bg-blue-50 rounded-xl border border-blue-200 text-xs text-blue-900 space-y-1">
                    {selectedScheme.currentVersion.officialSources.map((src, i) => (
                      <p key={i} className="flex items-center">
                        • Verified URL:{' '}
                        <a href={src.sourceUrl} target="_blank" rel="noreferrer" className="underline font-mono ml-1 flex items-center">
                          {src.sourceUrl} <ExternalLink className="w-3 h-3 ml-1" />
                        </a>
                      </p>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="pt-4 border-t border-slate-200 flex justify-end">
              <Button variant="primary" onClick={() => setSelectedScheme(null)}>
                Close
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
