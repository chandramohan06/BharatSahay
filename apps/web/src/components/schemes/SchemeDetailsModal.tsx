import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { IScheme, SchemeLevel } from '@bharatsahay/shared';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import {
  X,
  Building2,
  CheckCircle2,
  FileText,
  ExternalLink,
  ShieldCheck,
  ArrowRight,
  Scale,
  Sparkles,
} from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';

interface SchemeDetailsModalProps {
  scheme: IScheme | null;
  onClose: () => void;
}

export const SchemeDetailsModal: React.FC<SchemeDetailsModalProps> = ({ scheme, onClose }) => {
  const navigate = useNavigate();
  const { language } = useLanguage();

  // Close on Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  if (!scheme) return null;

  const version = scheme.currentVersion;
  const isHi = language === 'hi';

  const handleCheckEligibility = () => {
    onClose();
    navigate(`/eligibility?scheme=${encodeURIComponent(scheme.schemeCode || scheme.id)}`);
  };

  const handleViewDocuments = () => {
    onClose();
    navigate(`/documents?scheme=${encodeURIComponent(scheme.schemeCode || scheme.id)}`);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="scheme-modal-title"
      className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 md:p-6"
    >
      {/* Background click to close */}
      <div className="fixed inset-0 -z-10" onClick={onClose} aria-hidden="true" />

      <div className="bg-white rounded-3xl max-w-3xl w-full max-h-[92vh] flex flex-col shadow-2xl border border-slate-200 overflow-hidden transform transition-all animate-in fade-in zoom-in-95 duration-200">
        {/* Header with Tricolor accent */}
        <div className="h-1.5 bg-gradient-to-r from-orange-500 via-white to-emerald-600 w-full shrink-0" />

        <div className="p-6 sm:p-8 border-b border-slate-100 flex items-start justify-between gap-4 bg-slate-50/60">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-blue-50 text-blue-700 border border-blue-200">
                <ShieldCheck className="w-3.5 h-3.5 text-blue-600" />
                {scheme.level === SchemeLevel.CENTRAL
                  ? isHi
                    ? 'केंद्रीय योजना'
                    : 'Central Government'
                  : isHi
                  ? 'राज्य योजना'
                  : 'State Government'}
              </span>

              <Badge variant="blue" className="text-[11px]">
                {scheme.category}
              </Badge>

              <span className="text-xs font-mono font-semibold text-slate-500 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                {scheme.schemeCode}
              </span>
            </div>

            <h2 id="scheme-modal-title" className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight leading-snug">
              {scheme.name}
            </h2>

            <p className="text-xs sm:text-sm font-medium text-slate-600 flex items-center gap-1.5">
              <Building2 className="w-4 h-4 text-slate-400 shrink-0" />
              <span>{scheme.ministry}{scheme.department ? ` • ${scheme.department}` : ''}</span>
            </p>
          </div>

          <button
            onClick={onClose}
            aria-label="Close dialog"
            className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content Body */}
        <div className="p-6 sm:p-8 space-y-6 overflow-y-auto flex-1">
          {/* Benefit Highlight Box */}
          <div className="p-4 sm:p-5 bg-gradient-to-br from-emerald-50 via-emerald-50/50 to-white border border-emerald-200 rounded-2xl">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                <Sparkles className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-800">
                  {isHi ? 'मुख्य लाभ (Verified Benefits)' : 'Verified Direct Benefits'}
                </h3>
                <p className="text-base sm:text-lg font-bold text-emerald-950 leading-snug">
                  {scheme.benefitSummary}
                </p>
              </div>
            </div>

            {version?.benefits && version.benefits.length > 0 && (
              <div className="mt-4 pt-3 border-t border-emerald-100 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                {version.benefits.map((b, i) => (
                  <div key={i} className="bg-white/80 p-2.5 rounded-lg border border-emerald-100">
                    <span className="font-semibold text-emerald-900 block">{b.description}</span>
                    {b.amount && (
                      <span className="text-emerald-700 font-mono text-[11px] block mt-0.5">
                        Amount: ₹{b.amount.toLocaleString('en-IN')} {b.frequency ? `(${b.frequency})` : ''}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Scheme Description */}
          <div className="space-y-2">
            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
              {isHi ? 'योजना का विवरण' : 'Scheme Overview'}
            </h3>
            <p className="text-sm text-slate-700 leading-relaxed bg-slate-50 p-4 rounded-xl border border-slate-200/80">
              {scheme.description}
            </p>
          </div>

          {/* Key Eligibility Rules */}
          {version?.eligibility && (
            <div className="space-y-3">
              <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                <Scale className="w-4 h-4 text-blue-600" />
                <span>{isHi ? 'पात्रता मानदंड (Eligibility Criteria)' : 'Eligibility Criteria'}</span>
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {version.eligibility.minAge !== undefined && (
                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs">
                    <span className="text-slate-500 block">Minimum Age:</span>
                    <span className="font-bold text-slate-900 text-sm">{version.eligibility.minAge} Years</span>
                  </div>
                )}
                {version.eligibility.maxAge !== undefined && (
                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs">
                    <span className="text-slate-500 block">Maximum Age:</span>
                    <span className="font-bold text-slate-900 text-sm">{version.eligibility.maxAge} Years</span>
                  </div>
                )}
                {version.eligibility.maxIncome !== undefined && (
                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs">
                    <span className="text-slate-500 block">Income Ceiling:</span>
                    <span className="font-bold text-slate-900 text-sm">₹{version.eligibility.maxIncome.toLocaleString('en-IN')} / year</span>
                  </div>
                )}
                {version.eligibility.farmerStatus !== undefined && (
                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs">
                    <span className="text-slate-500 block">Occupation / Category:</span>
                    <span className="font-bold text-slate-900 text-sm">Landholding Farmer</span>
                  </div>
                )}
                {version.eligibility.socialCategory && version.eligibility.socialCategory.length > 0 && (
                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs col-span-full">
                    <span className="text-slate-500 block">Target Social Category:</span>
                    <span className="font-bold text-slate-900">{version.eligibility.socialCategory.join(', ')}</span>
                  </div>
                )}
              </div>

              {version.eligibility.specialConditions && version.eligibility.specialConditions.length > 0 && (
                <div className="p-3.5 bg-blue-50/60 rounded-xl border border-blue-100 text-xs space-y-1">
                  <span className="font-bold text-blue-900 block">Specific Conditions:</span>
                  <ul className="list-disc pl-4 space-y-1 text-blue-950">
                    {version.eligibility.specialConditions.map((cond, idx) => (
                      <li key={idx}>{cond}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}

          {/* Required Documents */}
          {version?.requiredDocuments && version.requiredDocuments.length > 0 && (
            <div className="space-y-3">
              <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                <FileText className="w-4 h-4 text-purple-600" />
                <span>{isHi ? 'आवश्यक दस्तावेज (Required Documents)' : 'Required Documents'}</span>
              </h3>

              <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden bg-white text-xs">
                {version.requiredDocuments.map((doc, idx) => (
                  <div key={idx} className="p-3.5 hover:bg-slate-50/60 flex items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-900">{doc.documentName}</span>
                        {doc.mandatory ? (
                          <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                            {isHi ? 'अनिवार्य' : 'Mandatory'}
                          </span>
                        ) : (
                          <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-600">
                            {isHi ? 'वैकल्पिक' : 'Optional'}
                          </span>
                        )}
                      </div>
                      {doc.description && <p className="text-slate-600">{doc.description}</p>}
                      {doc.issuingAuthority && (
                        <p className="text-slate-400 text-[11px]">Issuing Authority: {doc.issuingAuthority}</p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Application Process */}
          {version?.applicationProcess && version.applicationProcess.length > 0 && (
            <div className="space-y-3">
              <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-blue-600" />
                <span>{isHi ? 'आवेदन प्रक्रिया' : 'Application Procedure'}</span>
              </h3>
              <ol className="list-decimal pl-5 text-xs text-slate-700 space-y-2 bg-slate-50 p-4 rounded-xl border border-slate-200">
                {version.applicationProcess.map((step, idx) => (
                  <li key={idx} className="leading-relaxed pl-1 font-medium">{step}</li>
                ))}
              </ol>
            </div>
          )}

          {/* Official Source Citations */}
          {version?.officialSources && version.officialSources.length > 0 && (
            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-2">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500 block">
                {isHi ? 'आधिकारिक स्रोत (Official Citations)' : 'Verified Government Sources'}
              </span>
              <div className="space-y-2">
                {version.officialSources.map((source, idx) => (
                  <div key={idx} className="flex flex-col sm:flex-row sm:items-center justify-between text-xs gap-2">
                    <span className="text-slate-700 font-mono">
                      {source.sourceId} {source.section ? `• ${source.section}` : ''}
                    </span>
                    {source.sourceUrl && (
                      <a
                        href={source.sourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center text-blue-600 hover:text-blue-800 font-semibold hover:underline"
                      >
                        <span>{isHi ? 'आधिकारिक पोर्टल खोलें' : 'Visit Official Portal'}</span>
                        <ExternalLink className="w-3.5 h-3.5 ml-1" />
                      </a>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Modal Actions Footer */}
        <div className="p-4 sm:p-6 border-t border-slate-200 bg-slate-50/80 flex flex-col sm:flex-row items-center justify-between gap-3">
          <Button variant="outline" size="sm" onClick={onClose} className="w-full sm:w-auto">
            {isHi ? 'बंद करें' : 'Close'}
          </Button>

          <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto justify-end">
            {version?.officialSources?.[0]?.sourceUrl && (
              <a
                href={version.officialSources[0].sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-bold text-slate-700 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 hover:text-blue-600 transition-all shadow-xs"
              >
                <span>{isHi ? 'आधिकारिक पोर्टल पर आवेदन करें' : 'Apply on Official Portal'}</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}

            <Button
              variant="outline"
              size="sm"
              onClick={handleViewDocuments}
              className="w-full sm:w-auto text-purple-700 border-purple-200 hover:bg-purple-50"
            >
              <FileText className="w-4 h-4 mr-1.5" />
              <span>{isHi ? 'दस्तावेज गाइड' : 'Document Checklist'}</span>
            </Button>

            <Button
              variant="primary"
              size="sm"
              onClick={handleCheckEligibility}
              className="w-full sm:w-auto bg-blue-600 hover:bg-blue-700 shadow-sm"
            >
              <span>{isHi ? 'इस योजना की पात्रता जांचें' : 'Check Eligibility for this Scheme'}</span>
              <ArrowRight className="w-4 h-4 ml-1.5" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};
