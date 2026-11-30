import React from 'react';
import { IScheme, SchemeLevel } from '@bharatsahay/shared';
import { Button } from '../ui/Button';
import {
  Building2,
  CheckCircle2,
  ArrowRight,
  Sparkles,
  ExternalLink,
  Calendar,
} from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';

interface SchemeCardProps {
  scheme: IScheme;
  onViewDetails: (scheme: IScheme) => void;
  onCheckEligibility?: (scheme: IScheme) => void;
}

export const SchemeCard: React.FC<SchemeCardProps> = ({
  scheme,
  onViewDetails,
  onCheckEligibility,
}) => {
  const { language } = useLanguage();
  const isHi = language === 'hi';

  const categoryColorMap: Record<string, { bg: string; text: string; border: string }> = {
    Agriculture: { bg: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-200' },
    Employment: { bg: 'bg-blue-50', text: 'text-blue-700', border: 'border-blue-200' },
    Healthcare: { bg: 'bg-rose-50', text: 'text-rose-700', border: 'border-rose-200' },
    Entrepreneurship: { bg: 'bg-amber-50', text: 'text-amber-800', border: 'border-amber-200' },
    Housing: { bg: 'bg-indigo-50', text: 'text-indigo-700', border: 'border-indigo-200' },
    Pension: { bg: 'bg-purple-50', text: 'text-purple-700', border: 'border-purple-200' },
    'Education & Child Welfare': { bg: 'bg-teal-50', text: 'text-teal-700', border: 'border-teal-200' },
    'Women & Child Welfare': { bg: 'bg-pink-50', text: 'text-pink-700', border: 'border-pink-200' },
    'Senior Citizens': { bg: 'bg-violet-50', text: 'text-violet-700', border: 'border-violet-200' },
    'Financial Assistance': { bg: 'bg-cyan-50', text: 'text-cyan-700', border: 'border-cyan-200' },
  };

  const style = categoryColorMap[scheme.category] || {
    bg: 'bg-blue-50',
    text: 'text-blue-700',
    border: 'border-blue-200',
  };

  const officialSourceUrl = scheme.currentVersion?.officialSources?.[0]?.sourceUrl;
  const verifiedDate = scheme.currentVersion?.approvedAt
    ? new Date(scheme.currentVersion.approvedAt).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })
    : scheme.publishedAt
    ? new Date(scheme.publishedAt).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })
    : '2026';

  return (
    <article className="group bg-white rounded-3xl border border-slate-200/90 shadow-xs hover:shadow-xl hover:border-blue-300 transition-all duration-300 flex flex-col justify-between overflow-hidden">
      {/* Top Header */}
      <div className="p-6 pb-4 space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <span
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border ${style.bg} ${style.text} ${style.border}`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>{scheme.category}</span>
          </span>

          <span className="text-[11px] font-semibold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full border border-slate-200">
            {scheme.level === SchemeLevel.CENTRAL
              ? isHi
                ? 'केंद्रीय'
                : 'Central Gov'
              : isHi
              ? 'राज्य'
              : 'State Gov'}
          </span>
        </div>

        <div>
          <h3 className="text-lg font-bold text-slate-900 group-hover:text-blue-600 transition-colors leading-snug">
            {scheme.name}
          </h3>
          <p className="text-xs text-slate-500 font-medium mt-1 flex items-center gap-1">
            <Building2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span className="truncate">{scheme.ministry}</span>
          </p>
        </div>

        <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
          {scheme.description}
        </p>
      </div>

      {/* Verified Benefit Highlight Banner */}
      <div className="mx-6 mb-3 p-3 bg-gradient-to-r from-emerald-50/80 to-blue-50/50 rounded-xl border border-emerald-100 flex items-start gap-2 text-xs">
        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
        <div>
          <span className="font-bold text-emerald-950 block">
            {isHi ? 'प्रमाणित लाभ:' : 'Verified Benefit:'}
          </span>
          <span className="text-slate-700 leading-tight block mt-0.5">
            {scheme.benefitSummary}
          </span>
        </div>
      </div>

      {/* Official Verification Meta */}
      <div className="mx-6 mb-3 flex items-center justify-between text-[11px] text-slate-500">
        <span className="inline-flex items-center gap-1">
          <Calendar className="w-3 h-3 text-slate-400" />
          <span>{isHi ? `सत्यापित: ${verifiedDate}` : `Verified: ${verifiedDate}`}</span>
        </span>
        {officialSourceUrl && (
          <a
            href={officialSourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-blue-600 hover:text-blue-800 font-medium hover:underline"
          >
            <span>{isHi ? 'आधिकारिक पोर्टल' : 'Official Portal'}</span>
            <ExternalLink className="w-3 h-3" />
          </a>
        )}
      </div>

      {/* Card Action Footer */}
      <div className="px-6 py-4 bg-slate-50/60 border-t border-slate-100 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => onViewDetails(scheme)}
          className="text-xs font-bold text-slate-700 hover:text-blue-600 transition-colors px-2.5 py-1.5 rounded-lg hover:bg-white"
        >
          {isHi ? 'विवरण देखें' : 'View Details'}
        </button>

        <div className="flex items-center gap-2">
          {officialSourceUrl && (
            <a
              href={officialSourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden sm:inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 hover:text-blue-600 transition-all"
            >
              <span>{isHi ? 'आवेदन करें' : 'Apply'}</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          )}
          <Button
            size="sm"
            variant="primary"
            onClick={() =>
              onCheckEligibility
                ? onCheckEligibility(scheme)
                : onViewDetails(scheme)
            }
            className="bg-blue-600 hover:bg-blue-700 text-xs py-1.5 px-3.5 font-semibold shadow-xs"
          >
            <span>{isHi ? 'पात्रता जांचें' : 'Check Eligibility'}</span>
            <ArrowRight className="w-3 h-3 ml-1" />
          </Button>
        </div>
      </div>
    </article>
  );
};
