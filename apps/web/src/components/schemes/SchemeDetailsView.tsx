import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  IScheme,
  ISchemeVersion,
  ISource,
  ISchemeFeedback,
  IEligibilityEvaluationResponse,
  FeedbackCategory,
  FeedbackReviewStatus,
  UserRole,
  SchemeLevel,
} from '@bharatsahay/shared';
import { useAuth } from '../../app/providers/AuthProvider';
import { useLanguage } from '../../context/LanguageContext';
import { schemeService } from '../../services/schemeService';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { Card } from '../ui/Card';
import {
  Info,
  Gift,
  UserCheck,
  ListChecks,
  FileText,
  HelpCircle,
  BookOpen,
  MessageSquare,
  ExternalLink,
  ShieldCheck,
  CheckCircle2,
  XCircle,
  AlertCircle,
  ChevronDown,
  ChevronUp,
  Search,
  Lock,
  Star,
  ArrowLeft,
  Building2,
  Calendar,
  MapPin,
  Phone,
  Mail,
} from 'lucide-react';

export type SchemeTabId =
  | 'details'
  | 'benefits'
  | 'eligibility'
  | 'process'
  | 'documents'
  | 'faqs'
  | 'sources'
  | 'feedback';

interface TabConfig {
  id: SchemeTabId;
  labelEn: string;
  labelHi: string;
  icon: React.FC<{ className?: string }>;
}

export const SCHEME_DETAIL_TABS: TabConfig[] = [
  { id: 'details', labelEn: 'Details', labelHi: 'विवरण', icon: Info },
  { id: 'benefits', labelEn: 'Benefits', labelHi: 'लाभ', icon: Gift },
  { id: 'eligibility', labelEn: 'Eligibility', labelHi: 'पात्रता', icon: UserCheck },
  { id: 'process', labelEn: 'Application Process', labelHi: 'आवेदन प्रक्रिया', icon: ListChecks },
  { id: 'documents', labelEn: 'Documents Required', labelHi: 'आवश्यक दस्तावेज', icon: FileText },
  { id: 'faqs', labelEn: 'Frequently Asked Questions', labelHi: 'अक्सर पूछे जाने वाले प्रश्न', icon: HelpCircle },
  { id: 'sources', labelEn: 'Sources & References', labelHi: 'स्रोत एवं संदर्भ', icon: BookOpen },
  { id: 'feedback', labelEn: 'Feedback', labelHi: 'प्रतिक्रिया', icon: MessageSquare },
];

export function getSafeExternalUrl(raw?: string | null): string | null {
  if (!raw || typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

interface SchemeDetailsViewProps {
  scheme: IScheme;
  currentVersion: ISchemeVersion | null;
  sources: ISource[];
  initialTab?: SchemeTabId;
  onBack?: () => void;
}

export const SchemeDetailsView: React.FC<SchemeDetailsViewProps> = ({
  scheme,
  currentVersion,
  sources,
  initialTab = 'details',
  onBack,
}) => {
  const { user } = useAuth();
  const { language } = useLanguage();
  const navigate = useNavigate();
  const isHi = language === 'hi';
  const isAdmin = user?.role === UserRole.ADMIN;

  const [activeTab, setActiveTab] = useState<SchemeTabId>(initialTab);
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  // Toast feedback banner
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const showToast = (type: 'success' | 'error', message: string) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 5000);
  };

  // Interactive Deterministic Eligibility Check state
  const [eligAge, setEligAge] = useState<string>('');
  const [eligState, setEligState] = useState<string>(scheme.state || '');
  const [eligIncome, setEligIncome] = useState<string>('');
  const [eligOccupation, setEligOccupation] = useState<string>('');
  const [eligFarmer, setEligFarmer] = useState<boolean>(false);
  const [eligConsentSensitive, setEligConsentSensitive] = useState<boolean>(false);
  const [eligGender, setEligGender] = useState<string>('');
  const [eligLoading, setEligLoading] = useState<boolean>(false);
  const [eligResult, setEligResult] = useState<IEligibilityEvaluationResponse | null>(null);
  const [eligError, setEligError] = useState<string | null>(null);

  // FAQ Search & Accordion state
  const [faqQuery, setFaqQuery] = useState<string>('');
  const [openFaqIndices, setOpenFaqIndices] = useState<Record<number, boolean>>({ 0: true });

  // Citizen Feedback Form state
  const [fbRating, setFbRating] = useState<number>(5);
  const [fbCategory, setFbCategory] = useState<FeedbackCategory>(FeedbackCategory.OTHER);
  const [fbComment, setFbComment] = useState<string>('');
  const [fbSubmitting, setFbSubmitting] = useState<boolean>(false);

  // Admin Feedback Moderation state
  const [adminFeedbackList, setAdminFeedbackList] = useState<ISchemeFeedback[]>([]);
  const [adminFeedbackLoading, setAdminFeedbackLoading] = useState<boolean>(false);

  const hiTr = scheme.translations?.hi;
  const displayName = isHi && hiTr?.name ? hiTr.name : scheme.name;
  const displayDescription = isHi && hiTr?.description ? hiTr.description : scheme.description;
  const displayBenefitSummary = isHi && hiTr?.benefitSummary ? hiTr.benefitSummary : scheme.benefitSummary;

  const details = currentVersion?.details;
  const benefitsDetail = currentVersion?.benefitsDetail;
  const processDetail = currentVersion?.applicationProcessDetail;

  const primarySafeUrl = useMemo(() => {
    const candidates = [
      processDetail?.officialPortalUrl,
      sources?.[0]?.officialUrl,
      currentVersion?.officialSources?.[0]?.sourceUrl,
    ];
    for (const c of candidates) {
      const safe = getSafeExternalUrl(c);
      if (safe) return safe;
    }
    return null;
  }, [processDetail, sources, currentVersion]);

  const mandatoryDocs = useMemo(
    () => (currentVersion?.requiredDocuments || []).filter((d) => d.mandatory !== false),
    [currentVersion]
  );
  const optionalDocs = useMemo(
    () => (currentVersion?.requiredDocuments || []).filter((d) => d.mandatory === false),
    [currentVersion]
  );

  const faqs = useMemo(() => {
    const base = currentVersion?.faqs || [];
    if (base.length > 0) return base;
    if (hiTr?.faqs && hiTr.faqs.length > 0) return hiTr.faqs.map((f) => ({ ...f, questionHi: f.question, answerHi: f.answer }));
    return [];
  }, [currentVersion, hiTr]);

  const filteredFaqs = useMemo(() => {
    const q = faqQuery.trim().toLowerCase();
    if (!q) return faqs;
    return faqs.filter(
      (f) =>
        f.question.toLowerCase().includes(q) ||
        f.answer.toLowerCase().includes(q) ||
        (f.questionHi || '').toLowerCase().includes(q) ||
        (f.answerHi || '').toLowerCase().includes(q)
    );
  }, [faqs, faqQuery]);

  // Load feedback moderation list ONLY for Admins when opening feedback tab
  useEffect(() => {
    if (isAdmin && activeTab === 'feedback') {
      setAdminFeedbackLoading(true);
      schemeService
        .getAdminSchemeFeedback(scheme.schemeCode || scheme.id)
        .then(setAdminFeedbackList)
        .catch(() => setAdminFeedbackList([]))
        .finally(() => setAdminFeedbackLoading(false));
    }
  }, [isAdmin, activeTab, scheme.schemeCode, scheme.id]);

  const handleTabKeyDown = (e: React.KeyboardEvent, idx: number) => {
    let nextIdx = idx;
    if (e.key === 'ArrowRight') nextIdx = (idx + 1) % SCHEME_DETAIL_TABS.length;
    else if (e.key === 'ArrowLeft') nextIdx = (idx - 1 + SCHEME_DETAIL_TABS.length) % SCHEME_DETAIL_TABS.length;
    else if (e.key === 'Home') nextIdx = 0;
    else if (e.key === 'End') nextIdx = SCHEME_DETAIL_TABS.length - 1;
    else return;

    e.preventDefault();
    const target = SCHEME_DETAIL_TABS[nextIdx];
    setActiveTab(target.id);
    tabRefs.current[target.id]?.focus();
  };

  const handleRunEligibilityCheck = async (e: React.FormEvent) => {
    e.preventDefault();
    setEligError(null);

    const profile: Record<string, unknown> = {};
    if (eligAge.trim()) profile.age = Number(eligAge);
    if (eligState.trim()) profile.state = eligState.trim();
    if (eligIncome.trim()) profile.annualIncome = Number(eligIncome);
    if (eligOccupation.trim()) profile.occupation = eligOccupation.trim();
    if (eligFarmer) profile.farmerStatus = true;
    if (eligConsentSensitive && eligGender.trim()) profile.gender = eligGender.trim();

    if (Object.keys(profile).length === 0) {
      setEligError(
        isHi
          ? 'पात्रता जांचने के लिए कृपया कम से कम एक विवरण (जैसे आयु, राज्य या आय) दर्ज करें।'
          : 'Please enter at least one profile attribute (Age, State, Income, or Occupation) to run the eligibility engine.'
      );
      return;
    }

    setEligLoading(true);
    try {
      const result = await schemeService.evaluateEligibility({
        schemeId: scheme.schemeCode || scheme.id,
        schemeVersionId: currentVersion?.id,
        profile,
      });
      setEligResult(result);
    } catch (err: any) {
      setEligError(err?.message || 'Unable to execute deterministic eligibility check right now.');
    } finally {
      setEligLoading(false);
    }
  };

  const handleSubmitFeedback = async (e: React.FormEvent) => {
    e.preventDefault();
    if (fbComment.trim().length < 5) {
      showToast(
        'error',
        isHi ? 'कृपया कम से कम 5 अक्षरों की प्रतिक्रिया लिखें।' : 'Please enter at least 5 characters in your feedback comment.'
      );
      return;
    }
    setFbSubmitting(true);
    try {
      await schemeService.submitSchemeFeedback(scheme.schemeCode || scheme.id, {
        rating: fbRating,
        category: fbCategory,
        comment: fbComment.trim(),
      });
      setFbComment('');
      setFbRating(5);
      showToast(
        'success',
        isHi
          ? 'आपकी प्रतिक्रिया सुरक्षित रूप से जमा हो गई है (केवल अधिकृत व्यवस्थापकों को दिखाई देगी)।'
          : 'Your feedback has been submitted privately and will only be reviewed by authorized administrators.'
      );
      if (isAdmin) {
        const refreshed = await schemeService.getAdminSchemeFeedback(scheme.schemeCode || scheme.id);
        setAdminFeedbackList(refreshed);
      }
    } catch (err: any) {
      showToast('error', err?.message || 'Failed to submit feedback.');
    } finally {
      setFbSubmitting(false);
    }
  };

  const handleAdminReviewUpdate = async (feedbackId: string, reviewStatus: FeedbackReviewStatus) => {
    try {
      const updated = await schemeService.updateAdminFeedbackReview(feedbackId, { reviewStatus });
      setAdminFeedbackList((prev) => prev.map((item) => (item.id === feedbackId ? updated : item)));
      showToast('success', `Feedback marked as ${reviewStatus}.`);
    } catch (err: any) {
      showToast('error', err?.message || 'Unable to update review status.');
    }
  };

  const verifiedDateText = scheme.lastVerifiedAt
    ? new Date(scheme.lastVerifiedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
    : currentVersion?.approvedAt
    ? new Date(currentVersion.approvedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
    : '2026';

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed bottom-5 right-5 z-50 max-w-md px-4 py-3 rounded-2xl shadow-lg border flex items-center gap-2.5 text-sm font-medium ${
            toast.type === 'success'
              ? 'bg-emerald-900 text-white border-emerald-700'
              : 'bg-rose-900 text-white border-rose-700'
          }`}
        >
          {toast.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 text-rose-300 shrink-0" />
          )}
          <span>{toast.message}</span>
        </div>
      )}

      {/* Breadcrumb & Back */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => (onBack ? onBack() : navigate(-1))}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-blue-700 transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{isHi ? 'वापस जाएं' : 'Back to Schemes'}</span>
        </button>

        <div className="flex items-center gap-2 text-xs text-slate-500">
          <span className="font-mono bg-slate-100 px-2 py-0.5 rounded border border-slate-200">{scheme.schemeCode}</span>
          {currentVersion && (
            <span className="bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded font-semibold">
              v{currentVersion.versionNumber} • Approved
            </span>
          )}
        </div>
      </div>

      {/* Hero Header Card */}
      <section className="bg-gradient-to-br from-slate-900 via-blue-950 to-indigo-950 text-white rounded-3xl p-6 sm:p-8 shadow-xl border border-blue-900/40 space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="blue" className="bg-blue-500/20 text-blue-200 border border-blue-400/30">
            {scheme.category}
          </Badge>
          <Badge variant="green" className="bg-emerald-500/20 text-emerald-200 border border-emerald-400/30">
            {scheme.level === SchemeLevel.CENTRAL
              ? isHi
                ? 'केंद्रीय योजना'
                : 'Central Government'
              : `${isHi ? 'राज्य योजना' : 'State Government'}${scheme.state ? ` • ${scheme.state}` : ''}`}
          </Badge>
          {scheme.schemeActivityStatus && (
            <Badge variant="slate" className="bg-white/10 text-slate-200 border border-white/20">
              {scheme.schemeActivityStatus}
            </Badge>
          )}
        </div>

        <div className="space-y-2">
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight leading-snug">{displayName}</h1>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs sm:text-sm text-blue-200/90">
            <span className="inline-flex items-center gap-1.5">
              <Building2 className="w-4 h-4 text-blue-300" />
              <span>{scheme.ministry}</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="w-4 h-4 text-blue-300" />
              <span>{details?.applicableGeography || scheme.applicableGeography || scheme.state || 'Pan-India'}</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="w-4 h-4 text-blue-300" />
              <span>{isHi ? `सत्यापित: ${verifiedDateText}` : `Officially Verified: ${verifiedDateText}`}</span>
            </span>
          </div>
        </div>

        <div className="bg-white/10 border border-white/15 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <p className="text-sm text-blue-50 font-medium leading-relaxed">{displayBenefitSummary}</p>
          {primarySafeUrl && (
            <a
              href={primarySafeUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="shrink-0 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs shadow-sm transition-colors"
            >
              <span>{isHi ? 'आधिकारिक पोर्टल पर जाएं' : 'Visit Official Portal'}</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          )}
        </div>
      </section>

      {/* Accessible Responsive 8-Tab Navigation */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-1.5 overflow-x-auto scrollbar-none">
        <div role="tablist" aria-label={isHi ? 'योजना विवरण अनुभाग' : 'Scheme Information Sections'} className="flex items-center gap-1 min-w-max">
          {SCHEME_DETAIL_TABS.map((tab, idx) => {
            const Icon = tab.icon;
            const selected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                ref={(el) => {
                  tabRefs.current[tab.id] = el;
                }}
                id={`tab-${tab.id}`}
                role="tab"
                type="button"
                aria-selected={selected}
                aria-controls={`panel-${tab.id}`}
                tabIndex={selected ? 0 : -1}
                onClick={() => setActiveTab(tab.id)}
                onKeyDown={(e) => handleTabKeyDown(e, idx)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap transition-all cursor-pointer ${
                  selected
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{isHi ? tab.labelHi : tab.labelEn}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Tab Panel Container */}
      <div
        id={`panel-${activeTab}`}
        role="tabpanel"
        aria-labelledby={`tab-${activeTab}`}
        className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 sm:p-8 space-y-6"
      >
        {/* 1. DETAILS TAB */}
        {activeTab === 'details' && (
          <div className="space-y-6">
            <div className="space-y-2">
              <h2 className="text-xl font-bold text-slate-900">{isHi ? 'योजना का परिचय और विवरण' : 'Scheme Overview & Introduction'}</h2>
              <p className="text-sm sm:text-base text-slate-700 leading-relaxed whitespace-pre-line">
                {details?.introduction || displayDescription}
              </p>
            </div>

            {details?.whyIntroduced && (
              <div className="p-4 bg-blue-50/70 rounded-2xl border border-blue-100 space-y-1">
                <h3 className="text-sm font-bold text-blue-950">{isHi ? 'उद्देश्य और पृष्ठभूमि' : 'Why This Scheme Was Introduced'}</h3>
                <p className="text-sm text-blue-900 leading-relaxed">{details.whyIntroduced}</p>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Card className="p-4 border-slate-200 space-y-2">
                <h3 className="text-sm font-bold text-slate-900">{isHi ? 'प्रमुख उद्देश्य' : 'Key Objectives'}</h3>
                {details?.objectives && details.objectives.length > 0 ? (
                  <ul className="list-disc pl-5 text-sm text-slate-700 space-y-1.5">
                    {details.objectives.map((obj, idx) => (
                      <li key={idx}>{obj}</li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-sm text-slate-600">{displayDescription}</p>
                )}
              </Card>

              <Card className="p-4 border-slate-200 space-y-2">
                <h3 className="text-sm font-bold text-slate-900">{isHi ? 'लक्षित लाभार्थी' : 'Target Beneficiaries'}</h3>
                {details?.targetBeneficiaries && details.targetBeneficiaries.length > 0 ? (
                  <ul className="list-disc pl-5 text-sm text-slate-700 space-y-1.5">
                    {details.targetBeneficiaries.map((tb, idx) => (
                      <li key={idx}>{tb}</li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-sm text-slate-600">
                    {scheme.level === SchemeLevel.CENTRAL ? 'Eligible citizens of India meeting scheme guidelines.' : `Eligible residents of ${scheme.state || 'the applicable state'}.`}
                  </p>
                )}
              </Card>
            </div>

            {details?.importantConditions && details.importantConditions.length > 0 && (
              <div className="p-4 bg-amber-50 border border-amber-200 rounded-2xl space-y-2">
                <h3 className="text-sm font-bold text-amber-950">{isHi ? 'महत्वपूर्ण शर्तें' : 'Important Terms & Conditions'}</h3>
                <ul className="list-disc pl-5 text-sm text-amber-900 space-y-1">
                  {details.importantConditions.map((cond, idx) => (
                    <li key={idx}>{cond}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}

        {/* 2. BENEFITS TAB */}
        {activeTab === 'benefits' && (
          <div className="space-y-6">
            <div className="p-5 bg-emerald-50 border border-emerald-200 rounded-2xl space-y-1.5">
              <h2 className="text-lg font-bold text-emerald-950">{isHi ? 'प्रमुख वित्तीय एवं कल्याणकारी लाभ' : 'Benefit Highlight'}</h2>
              <p className="text-sm sm:text-base font-medium text-emerald-900 leading-relaxed">{displayBenefitSummary}</p>
            </div>

            {((benefitsDetail?.financialBenefits && benefitsDetail.financialBenefits.length > 0) ||
              (currentVersion?.benefits && currentVersion.benefits.length > 0)) && (
              <div className="space-y-3">
                <h3 className="text-base font-bold text-slate-900">{isHi ? 'वित्तीय और प्रत्यक्ष सहायता' : 'Financial & Direct Benefits'}</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {benefitsDetail?.financialBenefits?.map((fb, idx) => (
                    <div key={`fb-${idx}`} className="p-4 rounded-2xl border border-slate-200 bg-slate-50/60 flex items-start gap-2.5">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      <span className="text-sm text-slate-800">{fb}</span>
                    </div>
                  ))}
                  {currentVersion?.benefits?.map((b, idx) => (
                    <div key={`b-${idx}`} className="p-4 rounded-2xl border border-slate-200 bg-slate-50/60 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <Badge variant="green">{b.benefitType}</Badge>
                        {b.amount !== undefined && (
                          <span className="text-sm font-black text-emerald-700">₹{b.amount.toLocaleString('en-IN')} {b.frequency || ''}</span>
                        )}
                      </div>
                      <p className="text-sm text-slate-700">{b.description}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {benefitsDetail?.nonFinancialBenefits && benefitsDetail.nonFinancialBenefits.length > 0 && (
              <div className="space-y-2">
                <h3 className="text-base font-bold text-slate-900">{isHi ? 'गैर-वित्तीय एवं सेवा लाभ' : 'Non-Financial Benefits & Support'}</h3>
                <ul className="list-disc pl-5 text-sm text-slate-700 space-y-1.5">
                  {benefitsDetail.nonFinancialBenefits.map((nf, idx) => (
                    <li key={idx}>{nf}</li>
                  ))}
                </ul>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              {benefitsDetail?.paymentMethod && (
                <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200">
                  <span className="text-xs font-bold uppercase text-slate-500 block">{isHi ? 'भुगतान का माध्यम' : 'Disbursement / Payment Method'}</span>
                  <span className="font-semibold text-slate-900 mt-1 block">{benefitsDetail.paymentMethod}</span>
                </div>
              )}
              {benefitsDetail?.duration && (
                <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200">
                  <span className="text-xs font-bold uppercase text-slate-500 block">{isHi ? 'लाभ की अवधि' : 'Benefit Duration'}</span>
                  <span className="font-semibold text-slate-900 mt-1 block">{benefitsDetail.duration}</span>
                </div>
              )}
            </div>

            {benefitsDetail?.limitsAndExceptions && benefitsDetail.limitsAndExceptions.length > 0 && (
              <div className="p-4 bg-amber-50/70 rounded-2xl border border-amber-200 space-y-1.5">
                <h3 className="text-sm font-bold text-amber-950">{isHi ? 'सीमाएं और अपवाद' : 'Limits & Exceptions'}</h3>
                <ul className="list-disc pl-5 text-sm text-amber-900 space-y-1">
                  {benefitsDetail.limitsAndExceptions.map((ex, idx) => (
                    <li key={idx}>{ex}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}

        {/* 3. ELIGIBILITY TAB + LIVE DETERMINISTIC ENGINE */}
        {activeTab === 'eligibility' && (
          <div className="space-y-8">
            <div className="space-y-3">
              <h2 className="text-xl font-bold text-slate-900">{isHi ? 'आधिकारिक पात्रता मानदंड' : 'Official Eligibility Criteria'}</h2>

              {currentVersion?.eligibilityConditions && currentVersion.eligibilityConditions.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {currentVersion.eligibilityConditions.map((cond, idx) => (
                    <div key={idx} className="p-4 rounded-2xl border border-slate-200 bg-slate-50/70 space-y-1">
                      <span className="text-xs font-bold uppercase tracking-wider text-blue-700">{cond.criterion}</span>
                      <p className="text-sm text-slate-800 font-medium">{cond.requirement}</p>
                      {cond.notes && <p className="text-xs text-slate-500">{cond.notes}</p>}
                    </div>
                  ))}
                </div>
              ) : currentVersion?.eligibility ? (
                <div className="p-4 rounded-2xl border border-slate-200 bg-slate-50/70 space-y-2 text-sm text-slate-700">
                  {currentVersion.eligibility.minAge !== undefined && <p>• Minimum Age: <strong>{currentVersion.eligibility.minAge} years</strong></p>}
                  {currentVersion.eligibility.maxAge !== undefined && <p>• Maximum Age: <strong>{currentVersion.eligibility.maxAge} years</strong></p>}
                  {currentVersion.eligibility.maxIncome !== undefined && <p>• Annual Income Ceiling: <strong>₹{currentVersion.eligibility.maxIncome.toLocaleString('en-IN')}</strong></p>}
                  {currentVersion.eligibility.specialConditions?.map((c, idx) => <p key={idx}>• {c}</p>)}
                </div>
              ) : (
                <p className="text-sm text-slate-600">{isHi ? 'विस्तृत मानदंड आधिकारिक दिशानिर्देशों के अधीन हैं।' : 'Refer to official guidelines listed in Sources & References.'}</p>
              )}
            </div>

            {/* Deterministic Rule Engine Interactive Verification */}
            <div className="p-6 rounded-3xl bg-slate-50 border border-slate-200 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                    <ShieldCheck className="w-5 h-5 text-blue-600" />
                    <span>{isHi ? 'अपनी पात्रता स्वयं जांचें (Rule Engine)' : 'Check Your Eligibility (Deterministic Rule Engine)'}</span>
                  </h3>
                  <p className="text-xs text-slate-600 mt-0.5">
                    {isHi
                      ? 'यह जांच 100% सटीक सरकारी नियमों पर आधारित है (एआई का अनुमान नहीं)।'
                      : 'Evaluated strictly by deterministic official scheme rules — separate from ML recommendations.'}
                  </p>
                </div>
                <Badge variant="blue">Official Rule Engine v1.0</Badge>
              </div>

              <form onSubmit={handleRunEligibilityCheck} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div>
                  <label htmlFor="elig-age" className="block text-xs font-semibold text-slate-700 mb-1">
                    {isHi ? 'आयु (Age)' : 'Age (Years)'}
                  </label>
                  <input
                    id="elig-age"
                    type="number"
                    min={0}
                    max={120}
                    value={eligAge}
                    onChange={(e) => setEligAge(e.target.value)}
                    placeholder="e.g. 32"
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-600 outline-hidden"
                  />
                </div>

                <div>
                  <label htmlFor="elig-state" className="block text-xs font-semibold text-slate-700 mb-1">
                    {isHi ? 'राज्य (State)' : 'State / UT'}
                  </label>
                  <input
                    id="elig-state"
                    type="text"
                    value={eligState}
                    onChange={(e) => setEligState(e.target.value)}
                    placeholder="e.g. Uttar Pradesh"
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-600 outline-hidden"
                  />
                </div>

                <div>
                  <label htmlFor="elig-income" className="block text-xs font-semibold text-slate-700 mb-1">
                    {isHi ? 'वार्षिक आय (₹)' : 'Annual Household Income (₹)'}
                  </label>
                  <input
                    id="elig-income"
                    type="number"
                    min={0}
                    value={eligIncome}
                    onChange={(e) => setEligIncome(e.target.value)}
                    placeholder="e.g. 150000"
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-600 outline-hidden"
                  />
                </div>

                <div>
                  <label htmlFor="elig-occ" className="block text-xs font-semibold text-slate-700 mb-1">
                    {isHi ? 'व्यवसाय (Occupation)' : 'Occupation'}
                  </label>
                  <input
                    id="elig-occ"
                    type="text"
                    value={eligOccupation}
                    onChange={(e) => setEligOccupation(e.target.value)}
                    placeholder="e.g. Farmer / Student"
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-600 outline-hidden"
                  />
                </div>

                <div className="sm:col-span-2 lg:col-span-4 flex flex-wrap items-center justify-between gap-4 pt-1">
                  <div className="flex flex-wrap items-center gap-4 text-xs text-slate-700">
                    <label className="inline-flex items-center gap-1.5 cursor-pointer">
                      <input type="checkbox" checked={eligFarmer} onChange={(e) => setEligFarmer(e.target.checked)} className="rounded" />
                      <span>{isHi ? 'किसान परिवार से हैं' : 'Farmer household'}</span>
                    </label>
                    <label className="inline-flex items-center gap-1.5 cursor-pointer">
                      <input type="checkbox" checked={eligConsentSensitive} onChange={(e) => setEligConsentSensitive(e.target.checked)} className="rounded" />
                      <span>{isHi ? 'सहमति के साथ लिंग विकल्प शामिल करें' : 'Voluntarily include gender for woman-targeted schemes'}</span>
                    </label>
                    {eligConsentSensitive && (
                      <select
                        aria-label="Gender"
                        value={eligGender}
                        onChange={(e) => setEligGender(e.target.value)}
                        className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs"
                      >
                        <option value="">Select gender</option>
                        <option value="Female">Female</option>
                        <option value="Male">Male</option>
                        <option value="Other">Other</option>
                      </select>
                    )}
                  </div>

                  <Button type="submit" size="sm" disabled={eligLoading} className="bg-blue-600 hover:bg-blue-700">
                    {eligLoading ? 'Evaluating Rules...' : isHi ? 'पात्रता जांचें' : 'Evaluate Eligibility'}
                  </Button>
                </div>
              </form>

              {eligError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{eligError}</span>
                </div>
              )}

              {eligResult && (
                <div className="p-4 rounded-2xl bg-white border border-slate-200 space-y-3" data-testid="eligibility-engine-result">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      {eligResult.status === 'ELIGIBLE' && <CheckCircle2 className="w-5 h-5 text-emerald-600" />}
                      {eligResult.status === 'NOT_ELIGIBLE' && <XCircle className="w-5 h-5 text-rose-600" />}
                      {(eligResult.status === 'NEEDS_MORE_INFORMATION' || eligResult.status === 'INSUFFICIENT_VERIFIED_RULES') && (
                        <AlertCircle className="w-5 h-5 text-amber-600" />
                      )}
                      <span className="text-sm font-black text-slate-900">Status: {eligResult.status}</span>
                    </div>
                    <span className="text-[11px] font-mono text-slate-500">{eligResult.evaluationId}</span>
                  </div>
                  {eligResult.reasons.length > 0 && (
                    <ul className="space-y-1 text-xs text-slate-700">
                      {eligResult.reasons.map((reason, idx) => (
                        <li key={idx}>{reason}</li>
                      ))}
                    </ul>
                  )}
                  <p className="text-[11px] text-slate-500 border-t border-slate-100 pt-2">{eligResult.disclaimer}</p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* 4. APPLICATION PROCESS TAB */}
        {activeTab === 'process' && (
          <div className="space-y-6">
            <h2 className="text-xl font-bold text-slate-900">{isHi ? 'चरण-दर-चरण आवेदन प्रक्रिया' : 'Step-by-Step Application Process'}</h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Card className="p-5 border-slate-200 space-y-3">
                <h3 className="text-sm font-bold text-blue-900 uppercase tracking-wider">{isHi ? 'ऑनलाइन प्रक्रिया' : 'Online Application Steps'}</h3>
                {(processDetail?.onlineSteps || processDetail?.registrationProcess || currentVersion?.applicationProcess || []).length > 0 ? (
                  <ol className="list-decimal pl-5 text-sm text-slate-700 space-y-2">
                    {(processDetail?.onlineSteps || processDetail?.registrationProcess || currentVersion?.applicationProcess || []).map((step, i) => (
                      <li key={i} className="leading-relaxed">{step}</li>
                    ))}
                  </ol>
                ) : (
                  <p className="text-sm text-slate-500">{isHi ? 'आधिकारिक पोर्टल के माध्यम से ऑनलाइन आवेदन उपलब्ध है।' : 'Apply through the verified government portal linked below.'}</p>
                )}
              </Card>

              <Card className="p-5 border-slate-200 space-y-3">
                <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider">{isHi ? 'ऑफलाइन एवं सीएससी केंद्र प्रक्रिया' : 'Offline / CSC Assistance Steps'}</h3>
                {processDetail?.offlineSteps && processDetail.offlineSteps.length > 0 ? (
                  <ol className="list-decimal pl-5 text-sm text-slate-700 space-y-2">
                    {processDetail.offlineSteps.map((step, i) => (
                      <li key={i} className="leading-relaxed">{step}</li>
                    ))}
                  </ol>
                ) : (
                  <p className="text-sm text-slate-600">
                    {isHi
                      ? 'निकटतम कॉमन सर्विस सेंटर (CSC), तहसील या ग्राम पंचायत कार्यालय में मूल दस्तावेजों के साथ संपर्क करें।'
                      : 'Visit your nearest Common Service Centre (CSC), Block Office, or designated department helpdesk with original documents.'}
                  </p>
                )}
              </Card>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
              {processDetail?.verificationProcedure && (
                <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200">
                  <h4 className="text-xs font-bold uppercase text-slate-500 mb-1">Verification Procedure</h4>
                  <p className="text-slate-700">{processDetail.verificationProcedure}</p>
                </div>
              )}
              {processDetail?.applicationTracking && (
                <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200">
                  <h4 className="text-xs font-bold uppercase text-slate-500 mb-1">Application Tracking</h4>
                  <p className="text-slate-700">{processDetail.applicationTracking}</p>
                </div>
              )}
              {processDetail?.renewalInstructions && (
                <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200">
                  <h4 className="text-xs font-bold uppercase text-slate-500 mb-1">Renewal & Post-Approval</h4>
                  <p className="text-slate-700">{processDetail.renewalInstructions}</p>
                </div>
              )}
            </div>

            {(processDetail?.supportChannels?.helpline || processDetail?.supportChannels?.email || primarySafeUrl) && (
              <div className="p-5 bg-blue-50 border border-blue-200 rounded-2xl flex flex-wrap items-center justify-between gap-4">
                <div className="space-y-1 text-xs sm:text-sm text-blue-950">
                  <p className="font-bold">Official Support & Helpdesk</p>
                  <div className="flex flex-wrap items-center gap-4">
                    {processDetail?.supportChannels?.helpline && (
                      <span className="inline-flex items-center gap-1"><Phone className="w-3.5 h-3.5" /> {processDetail.supportChannels.helpline}</span>
                    )}
                    {processDetail?.supportChannels?.email && (
                      <span className="inline-flex items-center gap-1"><Mail className="w-3.5 h-3.5" /> {processDetail.supportChannels.email}</span>
                    )}
                  </div>
                </div>
                {primarySafeUrl && (
                  <a
                    href={primarySafeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-xs"
                  >
                    <span>{isHi ? 'ऑनलाइन आवेदन लिंक' : 'Open Official Application Portal'}</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>
            )}
          </div>
        )}

        {/* 5. DOCUMENTS REQUIRED TAB */}
        {activeTab === 'documents' && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-bold text-slate-900">{isHi ? 'आवश्यक दस्तावेजों की सूची' : 'Required Documents Checklist'}</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  {isHi ? 'आवेदन से पहले नीचे दिए गए दस्तावेज़ तैयार रखें।' : 'Keep original copies and scanned PDF/JPGs ready before starting your application.'}
                </p>
              </div>
              <Button variant="outline" size="sm" onClick={() => navigate('/documents')}>
                {isHi ? 'डॉक्यूमेंट वॉल्ट खोलें' : 'Open Citizen Document Vault'}
              </Button>
            </div>

            {mandatoryDocs.length === 0 && optionalDocs.length === 0 ? (
              <p className="text-sm text-slate-500 italic">No scheme-specific documents listed; standard identity and domicile proof (Aadhaar/Bank passbook) are typically required.</p>
            ) : (
              <div className="space-y-6">
                {mandatoryDocs.length > 0 && (
                  <div className="space-y-3">
                    <h3 className="text-sm font-bold uppercase tracking-wider text-rose-700">
                      {isHi ? `अनिवार्य दस्तावेज (${mandatoryDocs.length})` : `Mandatory Documents (${mandatoryDocs.length})`}
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {mandatoryDocs.map((doc, idx) => (
                        <div key={`m-${idx}`} className="p-4 rounded-2xl border border-slate-200 bg-white space-y-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold text-sm text-slate-900">{doc.documentName}</span>
                            <Badge variant="amber">Mandatory</Badge>
                          </div>
                          {doc.description && <p className="text-xs text-slate-600">{doc.description}</p>}
                          {doc.issuingAuthority && <p className="text-[11px] text-slate-500">Issued by: {doc.issuingAuthority}</p>}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {optionalDocs.length > 0 && (
                  <div className="space-y-3">
                    <h3 className="text-sm font-bold uppercase tracking-wider text-slate-600">
                      {isHi ? `सहायक / वैकल्पिक दस्तावेज (${optionalDocs.length})` : `Optional / Conditional Supporting Documents (${optionalDocs.length})`}
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {optionalDocs.map((doc, idx) => (
                        <div key={`o-${idx}`} className="p-4 rounded-2xl border border-slate-200 bg-slate-50 space-y-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold text-sm text-slate-900">{doc.documentName}</span>
                            <Badge variant="slate">Optional</Badge>
                          </div>
                          {doc.description && <p className="text-xs text-slate-600">{doc.description}</p>}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* 6. FAQS TAB */}
        {activeTab === 'faqs' && (
          <div className="space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <h2 className="text-xl font-bold text-slate-900">{isHi ? 'अक्सर पूछे जाने वाले प्रश्न (FAQs)' : 'Frequently Asked Questions'}</h2>
              <div className="relative w-full sm:w-72">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  aria-label="Search FAQs"
                  value={faqQuery}
                  onChange={(e) => setFaqQuery(e.target.value)}
                  placeholder={isHi ? 'प्रश्न खोजें...' : 'Search FAQs...'}
                  className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-xs sm:text-sm focus:border-blue-600 outline-hidden"
                />
              </div>
            </div>

            {filteredFaqs.length === 0 ? (
              <p className="text-sm text-slate-500 py-4">{isHi ? 'कोई प्रश्न नहीं मिला।' : 'No matching FAQs found for this scheme.'}</p>
            ) : (
              <div className="space-y-2.5">
                {filteredFaqs.map((faq, idx) => {
                  const isOpen = !!openFaqIndices[idx];
                  const qText = isHi && faq.questionHi ? faq.questionHi : faq.question;
                  const aText = isHi && faq.answerHi ? faq.answerHi : faq.answer;
                  return (
                    <div key={idx} className="rounded-2xl border border-slate-200 overflow-hidden">
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        onClick={() => setOpenFaqIndices((prev) => ({ ...prev, [idx]: !prev[idx] }))}
                        className="w-full flex items-center justify-between gap-3 p-4 text-left bg-slate-50/70 hover:bg-slate-100/80 transition-colors cursor-pointer"
                      >
                        <span className="text-sm font-bold text-slate-900">{qText}</span>
                        {isOpen ? <ChevronUp className="w-4 h-4 text-slate-500 shrink-0" /> : <ChevronDown className="w-4 h-4 text-slate-500 shrink-0" />}
                      </button>
                      {isOpen && (
                        <div className="p-4 bg-white text-sm text-slate-700 leading-relaxed border-t border-slate-100">
                          {aText}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* 7. SOURCES & REFERENCES TAB */}
        {activeTab === 'sources' && (
          <div className="space-y-5">
            <h2 className="text-xl font-bold text-slate-900">{isHi ? 'सत्यापित सरकारी स्रोत एवं संदर्भ' : 'Official Government Sources & Provenance'}</h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {sources.map((src) => {
                const safeUrl = getSafeExternalUrl(src.officialUrl);
                return (
                  <Card key={src.sourceId} className="p-4 border-slate-200 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <Badge variant="green">VERIFIED_OFFICIAL</Badge>
                      <span className="text-[11px] font-mono text-slate-500">{src.sourceId}</span>
                    </div>
                    <h3 className="text-sm font-bold text-slate-900">{src.name}</h3>
                    <p className="text-xs text-slate-600">{src.organization}</p>
                    {safeUrl && (
                      <a
                        href={safeUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-bold text-blue-600 hover:underline pt-1"
                      >
                        <span className="truncate max-w-xs">{safeUrl}</span>
                        <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                      </a>
                    )}
                  </Card>
                );
              })}

              {sources.length === 0 &&
                (currentVersion?.officialSources || []).map((prov, idx) => {
                  const safeUrl = getSafeExternalUrl(prov.sourceUrl);
                  return (
                    <Card key={idx} className="p-4 border-slate-200 space-y-2">
                      <Badge variant="blue">{prov.sourceId}</Badge>
                      <p className="text-xs text-slate-600">{prov.section || 'Official Reference'}</p>
                      {safeUrl && (
                        <a
                          href={safeUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-bold text-blue-600 hover:underline"
                        >
                          <span>{safeUrl}</span>
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      )}
                    </Card>
                  );
                })}
            </div>
          </div>
        )}

        {/* 8. FEEDBACK TAB (CITIZEN SUBMIT ONLY; ADMIN MODERATION PANEL RESTRICTED TO ADMIN ROLE) */}
        {activeTab === 'feedback' && (
          <div className="space-y-6">
            <div className="p-4 rounded-2xl bg-slate-900 text-white flex items-start gap-3">
              <Lock className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <h2 className="text-base font-bold">{isHi ? 'नागरिक प्रतिक्रिया सबमिट करें (गोपनीय एवं सुरक्षित)' : 'Submit Scheme Feedback (Private & Admin-Moderated)'}</h2>
                <p className="text-xs text-slate-300 leading-relaxed">
                  {isHi
                    ? 'आपकी प्रतिक्रिया गोपनीय रूप से संग्रहीत की जाती है और केवल अधिकृत व्यवस्थापकों को गुणवत्ता सुधार हेतु दिखाई जाती है।'
                    : 'Your feedback is stored separately and visible strictly to authorized administrators to improve scheme accuracy. Citizens never see other citizens’ submissions.'}
                </p>
              </div>
            </div>

            <form onSubmit={handleSubmitFeedback} className="space-y-4 max-w-2xl">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <span className="block text-xs font-bold text-slate-700 mb-1.5">{isHi ? 'रेटिंग चुनें (1-5)' : 'Rating (1 to 5 Stars)'}</span>
                  <div className="flex items-center gap-1.5">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        aria-label={`Rate ${star} stars`}
                        onClick={() => setFbRating(star)}
                        className="p-1.5 rounded-lg hover:bg-amber-50 cursor-pointer"
                      >
                        <Star
                          className={`w-5 h-5 ${star <= fbRating ? 'text-amber-500 fill-amber-400' : 'text-slate-300'}`}
                        />
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label htmlFor="fb-category" className="block text-xs font-bold text-slate-700 mb-1.5">
                    {isHi ? 'प्रतिक्रिया श्रेणी' : 'Feedback Category'}
                  </label>
                  <select
                    id="fb-category"
                    value={fbCategory}
                    onChange={(e) => setFbCategory(e.target.value as FeedbackCategory)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
                  >
                    {Object.values(FeedbackCategory).map((cat) => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="fb-comment" className="block text-xs font-bold text-slate-700 mb-1.5">
                  {isHi ? 'अपनी टिप्पणी / सुधार सुझाव लिखें' : 'Detailed Feedback or Correction Suggestion'}
                </label>
                <textarea
                  id="fb-comment"
                  rows={4}
                  value={fbComment}
                  onChange={(e) => setFbComment(e.target.value)}
                  placeholder={isHi ? 'योजना की जानकारी, दस्तावेज या पोर्टल लिंक के बारे में लिखें...' : 'Report outdated official links, clarify document needs, or rate helpfulness...'}
                  className="w-full rounded-2xl border border-slate-300 p-3 text-sm focus:border-blue-600 outline-hidden"
                />
              </div>

              <Button type="submit" disabled={fbSubmitting} className="bg-blue-600 hover:bg-blue-700">
                {fbSubmitting ? 'Submitting...' : isHi ? 'प्रतिक्रिया सुरक्षित रूप से भेजें' : 'Submit Private Feedback'}
              </Button>
            </form>

            {/* STRICTLY ADMIN-ONLY MODERATION VIEW */}
            {isAdmin && (
              <div className="pt-6 border-t border-slate-200 space-y-4">
                <h3 className="text-base font-bold text-slate-900">Administrator Feedback Moderation Queue</h3>
                {adminFeedbackLoading ? (
                  <p className="text-xs text-slate-500">Loading feedback submissions...</p>
                ) : adminFeedbackList.length === 0 ? (
                  <p className="text-xs text-slate-500">No feedback submissions recorded for this scheme yet.</p>
                ) : (
                  <div className="space-y-3">
                    {adminFeedbackList.map((fb) => (
                      <div key={fb.id} className="p-4 rounded-2xl border border-slate-200 bg-slate-50 space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <Badge variant="purple">{fb.category}</Badge>
                            <Badge variant={fb.reviewStatus === FeedbackReviewStatus.RESOLVED ? 'green' : 'amber'}>
                              {fb.reviewStatus}
                            </Badge>
                            <span className="text-xs font-bold text-amber-700">{fb.rating}/5 ★</span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <Button size="sm" variant="outline" onClick={() => handleAdminReviewUpdate(fb.id, FeedbackReviewStatus.REVIEWED)}>
                              Mark Reviewed
                            </Button>
                            <Button size="sm" variant="primary" onClick={() => handleAdminReviewUpdate(fb.id, FeedbackReviewStatus.RESOLVED)}>
                              Resolve
                            </Button>
                          </div>
                        </div>
                        <p className="text-sm text-slate-800">{fb.comment}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
