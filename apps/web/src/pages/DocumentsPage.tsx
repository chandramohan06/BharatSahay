import React, { useState, useEffect, useRef } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { schemeService } from '../services/schemeService';
import { useAuth } from '../app/providers/AuthProvider';
import { useLanguage } from '../context/LanguageContext';
import {
  IDocumentRecord,
  CitizenDocumentStatus,
  IScheme,
  IEligibilityEvaluationResponse,
} from '@bharatsahay/shared';
import {
  Upload,
  FileText,
  CheckCircle2,
  XCircle,
  HelpCircle,
  Trash2,
  RefreshCw,
  Eye,
  ShieldCheck,
  Lock,
  Edit2,
  ArrowRight,
  BookOpen,
  Sparkles,
} from 'lucide-react';
import { Button } from '../components/ui/Button';

// Standard Government of India Civic Document Guides
interface DocumentGuide {
  id: string;
  name: string;
  nameHi: string;
  category: string;
  issuingAuthority: string;
  howToObtain: string;
  validity: string;
  keySchemes: string[];
  acceptedFormats: string;
}

const CIVIC_DOCUMENT_GUIDES: DocumentGuide[] = [
  {
    id: 'aadhaar',
    name: 'Aadhaar Card (Identity & Proof of Address)',
    nameHi: 'आधार कार्ड (पहचान एवं निवास प्रमाण)',
    category: 'Universal Identity',
    issuingAuthority: 'Unique Identification Authority of India (UIDAI)',
    howToObtain: 'Visit nearest Aadhaar Seva Kendra, CSC center, or download e-Aadhaar from uidai.gov.in.',
    validity: 'Lifetime (regular biometrics update recommended)',
    keySchemes: ['All Central & State Welfare Schemes', 'PM-KISAN', 'Ayushman Bharat', 'PMAY'],
    acceptedFormats: 'PDF, JPG, PNG (Clear image of front & back)',
  },
  {
    id: 'income_cert',
    name: 'Income Certificate (Aay Praman Patra)',
    nameHi: 'आय प्रमाण पत्र (Income Certificate)',
    category: 'Financial Eligibility',
    issuingAuthority: 'Tehsildar / Sub-Divisional Magistrate (SDM) / Revenue Dept',
    howToObtain: 'Apply through State e-District portal or local Tehsil / CSC center with self-declaration & salary/land proof.',
    validity: 'Typically 1 to 3 years depending on State guidelines',
    keySchemes: ['Ayushman Bharat (PM-JAY)', 'Scholarships', 'PMAY Subsidy', 'Ration Card'],
    acceptedFormats: 'PDF, JPG with official digital signature / QR seal',
  },
  {
    id: 'land_record',
    name: 'Cultivable Land Record (Khatauni / RoR / 7/12 Extract)',
    nameHi: 'भूमि अभिलेख / खतौनी (Land Records)',
    category: 'Agricultural Status',
    issuingAuthority: 'State Revenue Department / Bhulekh Portal',
    howToObtain: 'Download verified digital extract from your State Bhulekh portal or visit local Lekhpal/Patwari.',
    validity: 'Current agricultural crop year / season',
    keySchemes: ['PM-KISAN (Kisan Samman Nidhi)', 'PM Kisan Maandhan Yojana', 'Kisan Credit Card (KCC)'],
    acceptedFormats: 'Digitally signed RoR / Khatauni copy in PDF or JPG',
  },
  {
    id: 'ration_card',
    name: 'Ration Card (BPL / Antyodaya / NFSA)',
    nameHi: 'राशन कार्ड (BPL / अंत्योदय)',
    category: 'Social Category & Family Composition',
    issuingAuthority: 'Department of Food, Civil Supplies & Consumer Affairs',
    howToObtain: 'Apply via State Food portal or visit Food Supply Officer (FSO) / e-Seva Kendra.',
    validity: 'Continuous subject to periodic annual verification',
    keySchemes: ['PM POSHAN', 'Ayushman Bharat PM-JAY', 'IGNOAPS Senior Pension', 'PMAY'],
    acceptedFormats: 'Original booklet page copy or digital e-Ration card',
  },
  {
    id: 'caste_cert',
    name: 'Caste / Community Certificate (SC / ST / OBC / EWS)',
    nameHi: 'जाति प्रमाण पत्र (Caste Certificate)',
    category: 'Affirmative Action & Welfare',
    issuingAuthority: 'District Magistrate (DM) / Tehsildar / Revenue Authority',
    howToObtain: 'Apply online on State e-District service or Block Development Office (BDO).',
    validity: 'Permanent for SC/ST; annual renewal for OBC Non-Creamy Layer / EWS',
    keySchemes: ['Stand Up India Scheme', 'National Merit Scholarships', 'PMEGP Subsidy Benefits'],
    acceptedFormats: 'Official certificate carrying hologram or verification bar/QR code',
  },
  {
    id: 'bank_passbook',
    name: 'Bank Passbook / Cancelled Cheque (DBT-Linked)',
    nameHi: 'बैंक पासबुक / डीबीटी लिंक्ड खाता',
    category: 'Direct Benefit Transfer (DBT)',
    issuingAuthority: 'Scheduled Commercial Bank / Regional Rural Bank / Post Office (IPPB)',
    howToObtain: 'Open a PM Jan Dhan Yojana account or active savings account linked with Aadhaar NPCI mapper.',
    validity: 'Active bank account with ongoing transaction status',
    keySchemes: ['Direct Cash Transfers (PM-KISAN, PMMVY, Pension, SVANidhi)'],
    acceptedFormats: 'Clear scan of front page showing Account No, IFSC, and Name',
  },
];

export const DocumentsPage: React.FC = () => {
  const { isAuthenticated } = useAuth();
  const { language } = useLanguage();
  const [searchParams] = useSearchParams();
  const isHi = language === 'hi';

  const [activeTab, setActiveTab] = useState<'guidance' | 'vault'>('guidance');
  const [schemes, setSchemes] = useState<IScheme[]>([]);
  const [selectedSchemeFilter, setSelectedSchemeFilter] = useState<string>(
    searchParams.get('scheme') || ''
  );

  // Authenticated Document Vault State
  const [documents, setDocuments] = useState<IDocumentRecord[]>([]);
  const [isLoadingDocs, setIsLoadingDocs] = useState<boolean>(false);
  const [isUploading, setIsUploading] = useState<boolean>(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  // Active Document for Verification Modal / Panel
  const [activeDoc, setActiveDoc] = useState<IDocumentRecord | null>(null);
  const [verificationFields, setVerificationFields] = useState<
    Record<string, { confirmed: boolean; userEditedValue?: string }>
  >({});
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [isVerifying, setIsVerifying] = useState<boolean>(false);

  // Eligibility Evaluation State
  const [selectedSchemeId, setSelectedSchemeId] = useState<string>('SCHEME_PM_KISAN');
  const [evaluationResult, setEvaluationResult] = useState<IEligibilityEvaluationResponse | null>(null);
  const [isEvaluating, setIsEvaluating] = useState<boolean>(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Load public schemes for document guidance
  useEffect(() => {
    schemeService.getPublicSchemes().then((res) => {
      setSchemes(res.schemes || []);
    });
  }, []);

  // Load personal documents only if authenticated
  useEffect(() => {
    if (isAuthenticated) {
      loadDocuments();
    }
  }, [isAuthenticated]);

  const loadDocuments = async () => {
    if (!isAuthenticated) return;
    setIsLoadingDocs(true);
    try {
      const data = await schemeService.getDocuments();
      setDocuments(data || []);
    } catch (err: any) {
      console.error('Failed to load user documents:', err);
    } finally {
      setIsLoadingDocs(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 10 * 1024 * 1024) {
      setUploadError('File size exceeds 10 MB limit.');
      return;
    }

    const allowed = ['application/pdf', 'image/jpeg', 'image/jpg', 'image/png'];
    if (!allowed.includes(file.type.toLowerCase())) {
      setUploadError('Invalid format. Please upload PDF, JPEG, or PNG.');
      return;
    }

    setIsUploading(true);
    setUploadError(null);

    try {
      const uploaded = await schemeService.uploadDocument(file);
      const processed = await schemeService.processDocument(uploaded.id || (uploaded as any)._id);
      await loadDocuments();
      openVerification(processed);
    } catch (err: any) {
      setUploadError(err.message || 'Failed to upload document');
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const openVerification = (doc: IDocumentRecord) => {
    setActiveDoc(doc);
    setEvaluationResult(null);

    const initial: Record<string, { confirmed: boolean; userEditedValue?: string }> = {};
    if (doc.extractedFields) {
      const fields =
        doc.extractedFields instanceof Map ? Object.fromEntries(doc.extractedFields) : doc.extractedFields;
      for (const [key] of Object.entries(fields)) {
        initial[key] = {
          confirmed: true,
          userEditedValue: undefined,
        };
      }
    }
    setVerificationFields(initial);
  };

  const handleProcessManual = async (docId: string) => {
    setIsProcessing(true);
    try {
      const processed = await schemeService.processDocument(docId);
      await loadDocuments();
      openVerification(processed);
    } catch (err: any) {
      alert(`Processing failed: ${err.message}`);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleConfirmVerification = async () => {
    if (!activeDoc) return;
    setIsVerifying(true);
    try {
      const payload: Record<string, { confirmed: boolean; userEditedValue?: unknown }> = {};
      for (const [k, v] of Object.entries(verificationFields)) {
        payload[k] = {
          confirmed: v.confirmed,
          userEditedValue: v.userEditedValue !== undefined && v.userEditedValue !== '' ? v.userEditedValue : undefined,
        };
      }

      const res = await schemeService.verifyDocumentFields(activeDoc.id || (activeDoc as any)._id, payload);
      setActiveDoc(res.document);
      await loadDocuments();
    } catch (err: any) {
      alert(`Verification failed: ${err.message}`);
    } finally {
      setIsVerifying(false);
    }
  };

  const handleRejectDocument = async () => {
    if (!activeDoc) return;
    const reason = prompt('Please enter reason for rejecting document extraction (optional):');
    try {
      const res = await schemeService.rejectDocument(activeDoc.id || (activeDoc as any)._id, reason || undefined);
      setActiveDoc(res);
      await loadDocuments();
    } catch (err: any) {
      alert(`Rejection failed: ${err.message}`);
    }
  };

  const handleDeleteDocument = async (docId: string) => {
    if (!confirm('Are you sure you want to delete this document? The file and extracted record will be permanently deleted.')) return;
    try {
      await schemeService.deleteDocument(docId);
      if (activeDoc && (activeDoc.id === docId || (activeDoc as any)._id === docId)) {
        setActiveDoc(null);
      }
      await loadDocuments();
    } catch (err: any) {
      alert(`Delete failed: ${err.message}`);
    }
  };

  const handleRunEligibility = async () => {
    if (!activeDoc || !selectedSchemeId) return;
    setIsEvaluating(true);
    try {
      const docId = activeDoc.id || (activeDoc as any)._id;
      const res = await schemeService.evaluateDocumentEligibility(docId, selectedSchemeId);
      setEvaluationResult(res);
    } catch (err: any) {
      alert(`Eligibility evaluation failed: ${err.message}`);
    } finally {
      setIsEvaluating(false);
    }
  };

  const formatFieldValue = (val: unknown, unit?: string): string => {
    if (val === null || val === undefined) return 'Not Provided';
    if (typeof val === 'number') {
      if (unit && ['inr', 'rs', 'rupees'].includes(unit.toLowerCase())) {
        return `₹${val.toLocaleString('en-IN')}`;
      }
      if (unit) return `${val} ${unit}`;
      return val.toLocaleString('en-IN');
    }
    if (typeof val === 'boolean') return val ? 'Yes' : 'No';
    if (typeof val === 'object' && 'value' in (val as any)) {
      const v = val as { value: number; unit?: string };
      return `${v.value} ${v.unit || unit || ''}`.trim();
    }
    return String(val);
  };

  // Filter schemes if a specific scheme was selected from URL or dropdown
  const displayedSchemes = selectedSchemeFilter
    ? schemes.filter(
        (s) =>
          s.schemeCode?.toLowerCase() === selectedSchemeFilter.toLowerCase() ||
          s.id === selectedSchemeFilter
      )
    : schemes;

  return (
    <div className="min-h-screen bg-slate-50 py-10 sm:py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Header Hero Banner */}
        <div className="bg-white rounded-3xl border border-slate-200/90 p-6 sm:p-10 shadow-xs relative overflow-hidden">
          <div className="max-w-3xl space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-purple-50 border border-purple-200 rounded-full text-purple-700 text-xs font-bold uppercase tracking-wider">
              <FileText className="w-4 h-4" />
              <span>{isHi ? 'नागरिक दस्तावेज मार्गदर्शिका' : 'Citizen Document Readiness Hub'}</span>
            </div>

            <h1 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight leading-tight">
              {isHi ? 'सरकारी योजनाओं के लिए आवश्यक दस्तावेज' : 'Required Documents & Preparation Guidance'}
            </h1>

            <p className="text-slate-600 text-sm sm:text-base leading-relaxed">
              {isHi
                ? 'सरकारी योजनाओं के आवेदन के लिए आवश्यक प्रमाण पत्रों की सूची, जारीकर्ता विभाग, और प्राप्त करने की प्रक्रिया समझें। प्रमाणित नागरिक अपने प्रमाण पत्र अपलोड कर ओसीआर द्वारा सत्यापन भी कर सकते हैं।'
                : 'Understand which certificates are required for welfare schemes, who issues them, and how to obtain them. Explore checklists freely without login, or log in to use automated OCR document intelligence.'}
            </p>

            {/* Public Access Pill */}
            <div className="pt-2 flex flex-wrap items-center gap-3 text-xs text-slate-500 font-medium">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-slate-100 rounded-full text-slate-700">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>Public Guidance — No Login Required</span>
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-slate-100 rounded-full text-slate-700">
                <Lock className="w-4 h-4 text-blue-600" />
                <span>Encrypted & Private</span>
              </span>
            </div>
          </div>
        </div>

        {/* Tab Switcher: Public Guidance vs Private Document Vault */}
        <div className="flex items-center gap-3 border-b border-slate-200 pb-3">
          <button
            type="button"
            onClick={() => setActiveTab('guidance')}
            className={`px-5 py-2.5 rounded-2xl text-sm font-bold transition-all cursor-pointer flex items-center gap-2 ${
              activeTab === 'guidance'
                ? 'bg-blue-600 text-white shadow-md shadow-blue-600/20'
                : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
            }`}
          >
            <BookOpen className="w-4 h-4" />
            <span>{isHi ? 'दस्तावेज मार्गदर्शिका (Document Guide)' : 'Document Guide & Checklists'}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('vault')}
            className={`px-5 py-2.5 rounded-2xl text-sm font-bold transition-all cursor-pointer flex items-center gap-2 ${
              activeTab === 'vault'
                ? 'bg-purple-600 text-white shadow-md shadow-purple-600/20'
                : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
            }`}
          >
            <Sparkles className="w-4 h-4 text-purple-400" />
            <span>
              {isHi ? 'मेरा दस्तावेज वॉल्ट व एआई ओसीआर' : 'My Document Vault & AI OCR'}
            </span>
            {isAuthenticated && documents.length > 0 && (
              <span className="px-2 py-0.5 rounded-full text-[11px] bg-purple-100 text-purple-900 font-bold ml-1">
                {documents.length}
              </span>
            )}
          </button>
        </div>

        {/* =========================================================================
            TAB 1: PUBLIC CITIZEN DOCUMENT GUIDANCE & SCHEME CHECKLISTS
           ========================================================================= */}
        {activeTab === 'guidance' && (
          <div className="space-y-10">
            {/* Standard Civic Document Directory */}
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h2 className="text-xl font-bold text-slate-900">
                    {isHi ? 'प्रमुख सरकारी दस्तावेज एवं प्रमाण पत्र' : 'Core Government Certificates Guide'}
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Commonly requested certificates across Indian welfare and social assistance schemes
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {CIVIC_DOCUMENT_GUIDES.map((doc) => (
                  <div
                    key={doc.id}
                    className="bg-white rounded-3xl p-6 border border-slate-200 shadow-xs hover:shadow-lg transition-all flex flex-col justify-between space-y-4"
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-blue-50 text-blue-700 border border-blue-200">
                          {doc.category}
                        </span>
                        <FileText className="w-5 h-5 text-slate-400" />
                      </div>

                      <h3 className="text-base font-bold text-slate-900 leading-snug">
                        {isHi ? doc.nameHi : doc.name}
                      </h3>

                      <div className="space-y-2 text-xs text-slate-600">
                        <div>
                          <span className="font-semibold text-slate-700 block">Issuing Authority:</span>
                          <span className="text-slate-600">{doc.issuingAuthority}</span>
                        </div>
                        <div>
                          <span className="font-semibold text-slate-700 block">How to Obtain:</span>
                          <span className="text-slate-600">{doc.howToObtain}</span>
                        </div>
                        <div>
                          <span className="font-semibold text-slate-700 block">Validity / Renewal:</span>
                          <span className="text-slate-600">{doc.validity}</span>
                        </div>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-slate-100 text-xs">
                      <span className="font-bold text-slate-700 block mb-1">Key Schemes Requiring This:</span>
                      <div className="flex flex-wrap gap-1">
                        {doc.keySchemes.map((s, idx) => (
                          <span
                            key={idx}
                            className="text-[11px] bg-slate-100 text-slate-700 px-2 py-0.5 rounded-md font-medium"
                          >
                            {s}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Scheme-Specific Document Checklists */}
            <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 space-y-6 shadow-xs">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
                <div>
                  <h2 className="text-xl font-bold text-slate-900">
                    {isHi ? 'योजना अनुसार आवश्यक दस्तावेज चेकलिस्ट' : 'Scheme-Specific Document Checklists'}
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Select any published government scheme to view mandatory vs optional document requirements
                  </p>
                </div>

                {/* Scheme Selector Filter */}
                <div className="flex items-center gap-2">
                  <label htmlFor="scheme-doc-select" className="text-xs font-semibold text-slate-700 shrink-0">
                    Filter by Scheme:
                  </label>
                  <select
                    id="scheme-doc-select"
                    value={selectedSchemeFilter}
                    onChange={(e) => setSelectedSchemeFilter(e.target.value)}
                    className="px-3 py-1.5 text-xs rounded-xl border border-slate-300 bg-white font-medium text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">All Verified Schemes ({schemes.length})</option>
                    {schemes.map((s) => (
                      <option key={s.id} value={s.schemeCode || s.id}>
                        {s.name} ({s.schemeCode})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Schemes Checklist Display */}
              <div className="space-y-6">
                {displayedSchemes.map((scheme) => {
                  const reqDocs = scheme.currentVersion?.requiredDocuments || [];
                  return (
                    <div
                      key={scheme.id || scheme.schemeCode}
                      className="p-5 rounded-2xl bg-slate-50/70 border border-slate-200 space-y-3"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-[11px] font-bold text-blue-700 bg-blue-100 px-2 py-0.5 rounded">
                              {scheme.schemeCode}
                            </span>
                            <span className="text-xs text-slate-500 font-semibold">{scheme.ministry}</span>
                          </div>
                          <h3 className="text-base font-bold text-slate-900 mt-1">{scheme.name}</h3>
                        </div>

                        <Link
                          to={`/eligibility?scheme=${encodeURIComponent(scheme.schemeCode || scheme.id)}`}
                          className="inline-flex items-center text-xs font-bold text-blue-600 hover:text-blue-800"
                        >
                          <span>Check Eligibility</span>
                          <ArrowRight className="w-3.5 h-3.5 ml-1" />
                        </Link>
                      </div>

                      {reqDocs.length === 0 ? (
                        <p className="text-xs text-slate-500 italic">
                          Standard self-declaration and Aadhaar eKYC applicable. No physical documentation specified.
                        </p>
                      ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 pt-2">
                          {reqDocs.map((doc, idx) => (
                            <div
                              key={idx}
                              className="p-3 bg-white rounded-xl border border-slate-200/90 text-xs space-y-1 shadow-2xs"
                            >
                              <div className="flex items-center justify-between">
                                <span className="font-bold text-slate-900 truncate">{doc.documentName}</span>
                                {doc.mandatory ? (
                                  <span className="text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200 px-1.5 py-0.5 rounded">
                                    Mandatory
                                  </span>
                                ) : (
                                  <span className="text-[10px] font-bold bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded">
                                    Optional
                                  </span>
                                )}
                              </div>
                              <p className="text-slate-500 text-[11px] line-clamp-2">
                                {doc.description || 'Official certificate required for verification.'}
                              </p>
                              {doc.issuingAuthority && (
                                <p className="text-slate-400 text-[10px]">Authority: {doc.issuingAuthority}</p>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* =========================================================================
            TAB 2: PRIVATE CITIZEN DOCUMENT VAULT & OCR SUBSYSTEM
           ========================================================================= */}
        {activeTab === 'vault' && (
          <div className="space-y-8">
            {!isAuthenticated ? (
              /* Unauthenticated Callout for Document Vault */
              <div className="bg-white rounded-3xl border border-blue-200 p-8 sm:p-12 text-center max-w-2xl mx-auto space-y-5 shadow-sm">
                <div className="w-16 h-16 mx-auto rounded-3xl bg-blue-50 text-blue-600 flex items-center justify-center">
                  <Lock className="w-8 h-8" />
                </div>

                <div className="space-y-2">
                  <h3 className="text-2xl font-black text-slate-900">
                    {isHi ? 'नागरिक खाता लॉगिन आवश्यक है' : 'Citizen Account Required for Document Vault'}
                  </h3>
                  <p className="text-sm text-slate-600 leading-relaxed max-w-md mx-auto">
                    {isHi
                      ? 'अपने व्यक्तिगत प्रमाण पत्र (आय प्रमाण, खतौनी, आधार आदि) अपलोड करने और एआई ओसीआर द्वारा स्वचालित सत्यापन के लिए कृपया अपने नागरिक खाते में लॉग इन करें।'
                      : 'To upload personal certificates, extract structured information via OCR, and verify details for automatic scheme matching, please log in to your personal citizen account.'}
                  </p>
                </div>

                <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
                  <Link to="/login">
                    <Button variant="primary" size="md" className="w-full sm:w-auto font-bold px-6 bg-blue-600">
                      Log in to Citizen Account
                    </Button>
                  </Link>
                  <Link to="/register">
                    <Button variant="outline" size="md" className="w-full sm:w-auto font-bold px-6">
                      Register as New Citizen
                    </Button>
                  </Link>
                </div>

                <p className="text-xs text-slate-400 pt-2">
                  Privacy Notice: Citizen documents are protected by strict IDOR controls and encrypted.
                </p>
              </div>
            ) : (
              /* Authenticated User Document Management */
              <>
                {/* Upload Card */}
                <div className="bg-white rounded-3xl border-2 border-dashed border-blue-300 p-8 text-center shadow-xs hover:border-blue-500 transition-colors">
                  <div className="max-w-md mx-auto space-y-4">
                    <div className="w-14 h-14 mx-auto rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center">
                      <Upload className="w-7 h-7" />
                    </div>
                    <div>
                      <h3 className="font-bold text-slate-900 text-lg">Upload Government Document</h3>
                      <p className="text-xs text-slate-500 mt-1">
                        Upload Income Certificate, Land Record (Khatauni), Farmer ID, or Residence Certificate.
                      </p>
                      <p className="text-[11px] text-slate-400 mt-0.5">Supported: PDF, JPG, PNG (Max 10 MB)</p>
                    </div>

                    <input
                      type="file"
                      ref={fileInputRef}
                      onChange={handleFileUpload}
                      accept=".pdf,.jpg,.jpeg,.png"
                      className="hidden"
                    />

                    <Button
                      onClick={() => fileInputRef.current?.click()}
                      disabled={isUploading}
                      className="w-full sm:w-auto px-6 py-2.5 bg-blue-600 hover:bg-blue-700"
                    >
                      {isUploading ? (
                        <>
                          <RefreshCw className="w-4 h-4 animate-spin mr-2" />
                          Uploading & Reading Document...
                        </>
                      ) : (
                        <>
                          <Upload className="w-4 h-4 mr-2" />
                          Select Document to Upload
                        </>
                      )}
                    </Button>

                    {uploadError && (
                      <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 flex items-center justify-center gap-1.5">
                        <XCircle className="w-4 h-4 shrink-0" />
                        <span>{uploadError}</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Uploaded Documents Table */}
                <div className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden">
                  <div className="p-6 border-b border-slate-200 flex items-center justify-between">
                    <div>
                      <h3 className="font-bold text-slate-900 text-base">My Uploaded Documents</h3>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Manage your verification queue and review extracted data
                      </p>
                    </div>
                    <Button variant="outline" size="sm" onClick={loadDocuments} disabled={isLoadingDocs}>
                      <RefreshCw className={`w-3.5 h-3.5 mr-1.5 ${isLoadingDocs ? 'animate-spin' : ''}`} />
                      Refresh
                    </Button>
                  </div>

                  {isLoadingDocs ? (
                    <div className="p-12 text-center text-slate-400 text-sm">
                      <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-blue-600" />
                      Loading your documents...
                    </div>
                  ) : documents.length === 0 ? (
                    <div className="p-12 text-center text-slate-500 text-sm">
                      <FileText className="w-10 h-10 mx-auto mb-2 text-slate-300" />
                      No documents uploaded yet. Upload a certificate above to get started.
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-sm">
                        <thead className="bg-slate-50 text-slate-600 text-xs uppercase font-semibold border-b border-slate-200">
                          <tr>
                            <th className="px-6 py-3.5">Document Type</th>
                            <th className="px-6 py-3.5">File Name</th>
                            <th className="px-6 py-3.5">Status</th>
                            <th className="px-6 py-3.5">OCR Confidence</th>
                            <th className="px-6 py-3.5">Uploaded</th>
                            <th className="px-6 py-3.5 text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {documents.map((doc: any) => (
                            <tr key={doc._id || doc.id} className="hover:bg-slate-50/80 transition-colors">
                              <td className="px-6 py-4 font-semibold text-slate-900">
                                <div className="flex items-center gap-2">
                                  <FileText className="w-4 h-4 text-blue-600" />
                                  <span>{doc.documentType?.replace(/_/g, ' ') || 'OTHER'}</span>
                                </div>
                              </td>
                              <td className="px-6 py-4 text-slate-600 text-xs font-mono">
                                {doc.originalFileName}
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap">
                                {doc.status === CitizenDocumentStatus.VERIFIED && (
                                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800">
                                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                                    VERIFIED
                                  </span>
                                )}
                                {doc.status === CitizenDocumentStatus.AWAITING_USER_VERIFICATION && (
                                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-800">
                                    <HelpCircle className="w-3.5 h-3.5 text-amber-600" />
                                    AWAITING VERIFICATION
                                  </span>
                                )}
                                {doc.status === CitizenDocumentStatus.PROCESSING && (
                                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-blue-100 text-blue-800">
                                    <RefreshCw className="w-3.5 h-3.5 text-blue-600 animate-spin" />
                                    PROCESSING
                                  </span>
                                )}
                                {doc.status === CitizenDocumentStatus.UPLOADED && (
                                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-slate-100 text-slate-800">
                                    UPLOADED
                                  </span>
                                )}
                                {doc.status === CitizenDocumentStatus.FAILED && (
                                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-rose-100 text-rose-800">
                                    <XCircle className="w-3.5 h-3.5 text-rose-600" />
                                    FAILED
                                  </span>
                                )}
                                {doc.status === CitizenDocumentStatus.REJECTED && (
                                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-slate-200 text-slate-700">
                                    REJECTED
                                  </span>
                                )}
                              </td>
                              <td className="px-6 py-4 text-xs font-mono text-slate-600">
                                {doc.ocrConfidence ? `${(doc.ocrConfidence * 100).toFixed(0)}%` : '—'}
                              </td>
                              <td className="px-6 py-4 text-xs text-slate-500 whitespace-nowrap">
                                {new Date(doc.createdAt).toLocaleDateString()}
                              </td>
                              <td className="px-6 py-4 text-right whitespace-nowrap space-x-2">
                                {doc.status === CitizenDocumentStatus.UPLOADED && (
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() => handleProcessManual(doc._id || doc.id)}
                                    disabled={isProcessing}
                                  >
                                    Process OCR
                                  </Button>
                                )}
                                <Button
                                  size="sm"
                                  variant={doc.status === CitizenDocumentStatus.AWAITING_USER_VERIFICATION ? 'primary' : 'outline'}
                                  onClick={() => openVerification(doc)}
                                >
                                  <Eye className="w-3.5 h-3.5 mr-1" />
                                  {doc.status === CitizenDocumentStatus.AWAITING_USER_VERIFICATION ? 'Verify' : 'View'}
                                </Button>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => handleDeleteDocument(doc._id || doc.id)}
                                  className="text-slate-400 hover:text-rose-600"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </Button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                {/* Verification Modal / Drawer */}
                {activeDoc && (
                  <div className="bg-white rounded-3xl border border-slate-200 p-6 md:p-8 shadow-md space-y-6">
                    <div className="flex flex-col md:flex-row md:items-center justify-between pb-6 border-b border-slate-200 gap-4">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold uppercase tracking-wider text-blue-600 bg-blue-50 px-2.5 py-1 rounded-full">
                            {activeDoc.documentType?.replace(/_/g, ' ')}
                          </span>
                          <span className="text-xs text-slate-500 font-mono">
                            ID: {activeDoc.id || (activeDoc as any)._id}
                          </span>
                        </div>
                        <h2 className="text-2xl font-bold text-slate-900 mt-1">
                          Citizen Review & Verification Screen
                        </h2>
                        <p className="text-xs text-slate-500 mt-0.5">
                          Confirm extracted values or edit any OCR misreads. OCR is not automatically assumed to be truth.
                        </p>
                      </div>

                      <div className="flex items-center gap-3">
                        <Button variant="outline" size="sm" onClick={() => setActiveDoc(null)}>
                          Close
                        </Button>
                        {activeDoc.status === CitizenDocumentStatus.AWAITING_USER_VERIFICATION && (
                          <Button variant="outline" size="sm" onClick={handleRejectDocument} className="text-rose-600">
                            Reject Document
                          </Button>
                        )}
                      </div>
                    </div>

                    {/* Extracted Fields Table */}
                    <div className="space-y-4">
                      <h3 className="font-bold text-slate-900 text-sm uppercase tracking-wider">
                        Extracted Attributes
                      </h3>

                      {(() => {
                        const fieldsMap =
                          activeDoc.extractedFields instanceof Map
                            ? Object.fromEntries(activeDoc.extractedFields)
                            : activeDoc.extractedFields || {};
                        const fieldEntries = Object.entries(fieldsMap);

                        if (fieldEntries.length === 0) {
                          return (
                            <div className="p-6 bg-slate-50 rounded-xl text-center text-xs text-slate-500">
                              No candidate fields extracted from document.
                            </div>
                          );
                        }

                        return (
                          <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
                            {fieldEntries.map(([fieldKey, f]: [string, any]) => {
                              const isConfirmed = verificationFields[fieldKey]?.confirmed ?? true;
                              const editedVal = verificationFields[fieldKey]?.userEditedValue;

                              return (
                                <div key={fieldKey} className="p-4 bg-white hover:bg-slate-50/50 flex flex-col md:flex-row md:items-center justify-between gap-4">
                                  <div className="space-y-1">
                                    <div className="flex items-center gap-2">
                                      <span className="font-bold text-slate-900 text-sm capitalize">
                                        {fieldKey.replace(/([A-Z])/g, ' $1')}
                                      </span>
                                      <span
                                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                                          f.confidence >= 0.9
                                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                            : 'bg-amber-50 text-amber-700 border border-amber-200'
                                        }`}
                                      >
                                        {(f.confidence * 100).toFixed(0)}% Confidence
                                      </span>
                                      <span className="text-[10px] bg-slate-100 text-slate-600 px-2 py-0.5 rounded">
                                        {f.provenance}
                                      </span>
                                    </div>
                                    <div className="text-xs text-slate-600 flex items-center gap-1.5">
                                      <span className="font-medium text-slate-500">Extracted:</span>
                                      <span className="font-mono font-semibold text-slate-800">
                                        {formatFieldValue(f.value, f.unit)}
                                      </span>
                                      {f.rawValue && (
                                        <span className="text-slate-400 text-[11px]">({f.rawValue})</span>
                                      )}
                                    </div>
                                  </div>

                                  <div className="flex items-center gap-3">
                                    <label className="flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                                      <input
                                        type="checkbox"
                                        checked={isConfirmed}
                                        onChange={(e) =>
                                          setVerificationFields({
                                            ...verificationFields,
                                            [fieldKey]: {
                                              ...verificationFields[fieldKey],
                                              confirmed: e.target.checked,
                                            },
                                          })
                                        }
                                        className="w-4 h-4 rounded text-blue-600 border-slate-300 focus:ring-blue-500"
                                      />
                                      Confirm this value
                                    </label>

                                    <div className="flex items-center gap-1.5">
                                      <Edit2 className="w-3.5 h-3.5 text-slate-400" />
                                      <input
                                        type="text"
                                        placeholder="Edit if incorrect"
                                        value={editedVal || ''}
                                        onChange={(e) =>
                                          setVerificationFields({
                                            ...verificationFields,
                                            [fieldKey]: {
                                              ...verificationFields[fieldKey],
                                              userEditedValue: e.target.value,
                                            },
                                          })
                                        }
                                        className="w-32 px-2.5 py-1 text-xs border border-slate-300 rounded-lg focus:ring-1 focus:ring-blue-600"
                                      />
                                    </div>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        );
                      })()}

                      {activeDoc.status === CitizenDocumentStatus.AWAITING_USER_VERIFICATION && (
                        <div className="pt-2">
                          <Button onClick={handleConfirmVerification} disabled={isVerifying} className="px-6 py-2 bg-blue-600 hover:bg-blue-700">
                            {isVerifying ? (
                              <>
                                <RefreshCw className="w-4 h-4 animate-spin mr-2" />
                                Saving to Verified Profile...
                              </>
                            ) : (
                              <>
                                <CheckCircle2 className="w-4 h-4 mr-2" />
                                Confirm Information & Update Profile
                              </>
                            )}
                          </Button>
                        </div>
                      )}
                    </div>

                    {/* Check Eligibility with this Document */}
                    {activeDoc.status === CitizenDocumentStatus.VERIFIED && (
                      <div className="p-6 bg-emerald-50/50 border border-emerald-200 rounded-2xl space-y-4">
                        <div className="flex items-center gap-2 text-emerald-900 font-bold text-base">
                          <ShieldCheck className="w-5 h-5 text-emerald-600" />
                          Evaluate Scheme Eligibility with Verified Document Profile
                        </div>
                        <p className="text-xs text-emerald-800">
                          This document's verified values can now be evaluated deterministically against government welfare schemes.
                        </p>

                        <div className="flex flex-col sm:flex-row items-center gap-3">
                          <select
                            value={selectedSchemeId}
                            onChange={(e) => setSelectedSchemeId(e.target.value)}
                            className="w-full sm:w-auto px-3.5 py-2 text-xs bg-white border border-emerald-300 rounded-xl text-slate-900 font-medium"
                          >
                            {schemes.map((s) => (
                              <option key={s.id} value={s.schemeCode || s.id}>
                                {s.name} ({s.schemeCode})
                              </option>
                            ))}
                          </select>

                          <Button onClick={handleRunEligibility} disabled={isEvaluating} size="sm">
                            {isEvaluating ? (
                              <>
                                <RefreshCw className="w-3.5 h-3.5 animate-spin mr-1.5" />
                                Evaluating...
                              </>
                            ) : (
                              <>
                                <span>Run Deterministic Eligibility Check</span>
                                <ArrowRight className="w-3.5 h-3.5 ml-1.5" />
                              </>
                            )}
                          </Button>
                        </div>

                        {evaluationResult && (
                          <div className="mt-4 p-4 rounded-xl bg-white border border-emerald-300 shadow-xs space-y-2">
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                                Deterministic Verdict
                              </span>
                              <span className="text-xs font-mono font-semibold px-2 py-0.5 bg-slate-100 rounded">
                                {evaluationResult.evaluationId}
                              </span>
                            </div>

                            <div className="text-lg font-black text-slate-900">
                              {evaluationResult.status === 'ELIGIBLE' && '✓ ELIGIBLE'}
                              {evaluationResult.status === 'NOT_ELIGIBLE' && '✗ NOT ELIGIBLE'}
                              {evaluationResult.status === 'NEEDS_MORE_INFORMATION' && '? NEEDS MORE INFORMATION'}
                            </div>

                            <p className="text-xs text-slate-600">
                              {evaluationResult.reasons?.[0] || 'Deterministic evaluation completed.'}
                            </p>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
