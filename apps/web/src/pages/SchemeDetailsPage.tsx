import React, { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { schemeService, ISchemeDetailsBundle } from '../services/schemeService';
import { SchemeDetailsView } from '../components/schemes/SchemeDetailsView';
import { useLanguage } from '../context/LanguageContext';
import { Button } from '../components/ui/Button';
import { AlertCircle, RefreshCw } from 'lucide-react';

export const SchemeDetailsPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { language } = useLanguage();
  const isHi = language === 'hi';

  const [bundle, setBundle] = useState<ISchemeDetailsBundle | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const loadDetails = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const data = await schemeService.getPublicSchemeDetails(id);
      setBundle(data);
    } catch (err: any) {
      setError(
        err?.message ||
          (isHi ? 'योजना का विवरण लोड करने में समस्या आई।' : 'Unable to load verified scheme details.')
      );
    } finally {
      setLoading(false);
    }
  }, [id, isHi]);

  useEffect(() => {
    loadDetails();
  }, [loadDetails]);

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6" data-testid="scheme-details-skeleton">
        <div className="h-44 rounded-3xl bg-slate-200 animate-pulse" />
        <div className="h-12 rounded-2xl bg-slate-200 animate-pulse" />
        <div className="h-72 rounded-3xl bg-slate-100 border border-slate-200 animate-pulse" />
      </div>
    );
  }

  if (error || !bundle) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center space-y-4">
        <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto border border-rose-200">
          <AlertCircle className="w-6 h-6" />
        </div>
        <h1 className="text-xl font-bold text-slate-900">
          {isHi ? 'योजना विवरण उपलब्ध नहीं है' : 'Scheme Details Unavailable'}
        </h1>
        <p className="text-sm text-slate-600">{error || 'Requested scheme record could not be loaded.'}</p>
        <div className="flex items-center justify-center gap-3">
          <Button variant="outline" onClick={() => navigate('/search')}>
            {isHi ? 'योजना खोज पर लौटें' : 'Browse Schemes'}
          </Button>
          <Button onClick={loadDetails} className="bg-blue-600 hover:bg-blue-700">
            <RefreshCw className="w-4 h-4 mr-1.5" />
            <span>{isHi ? 'पुनः प्रयास करें' : 'Retry'}</span>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <SchemeDetailsView
      scheme={bundle.scheme}
      currentVersion={bundle.currentVersion}
      sources={bundle.sources}
      onBack={() => navigate(-1)}
    />
  );
};
