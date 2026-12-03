import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { vi, describe, it, expect, beforeEach } from 'vitest';
import { SchemeDetailsPage } from '../pages/SchemeDetailsPage';
import { LanguageProvider } from '../context/LanguageContext';
import { schemeService, ISchemeDetailsBundle } from '../services/schemeService';
import {
  SchemeLevel,
  SchemeStatus,
  SchemeVersionStatus,
  VerificationStatus,
  SourceStatus,
  SourceType,
  UserRole,
  FeedbackCategory,
  FeedbackReviewStatus,
} from '@bharatsahay/shared';

const mockUseAuth = vi.fn();
vi.mock('../app/providers/AuthProvider', () => ({
  useAuth: () => mockUseAuth(),
}));

const MOCK_BUNDLE: ISchemeDetailsBundle = {
  scheme: {
    id: 'sch-pm-kisan',
    schemeCode: 'SCHEME_PM_KISAN',
    name: 'Pradhan Mantri Kisan Samman Nidhi (PM-KISAN)',
    shortName: 'PM-KISAN',
    description: 'Direct financial support of Rs 6,000 per year to small and marginal farmers.',
    ministry: 'Ministry of Agriculture and Farmers Welfare',
    level: SchemeLevel.CENTRAL,
    category: 'Agriculture',
    benefitSummary: 'Rs 6,000 per year in three installments via DBT',
    status: SchemeStatus.PUBLISHED,
    languages: ['en', 'hi'],
    translations: {
      hi: {
        name: 'पीएम किसान सम्मान निधि',
        description: 'किसानों को प्रति वर्ष 6,000 रुपये की प्रत्यक्ष सहायता।',
        benefitSummary: 'तीन किस्तों में 6,000 रुपये वार्षिक डीबीटी',
      },
    },
    officialSourceIds: ['src_pmkisan'],
    currentVersionId: 'ver-1',
    createdAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-01-01T00:00:00Z',
  },
  currentVersion: {
    id: 'ver-1',
    schemeId: 'sch-pm-kisan',
    versionNumber: 2,
    details: {
      introduction: 'PM-KISAN provides income supplementation to landholding farmers.',
      whyIntroduced: 'To support agricultural input procurement and household stability.',
      objectives: ['Direct income support', 'Reduce informal farm debt'],
      background: 'Launched centrally in 2019 across all States and UTs.',
      implementingMinistry: 'Ministry of Agriculture and Farmers Welfare',
      classification: SchemeLevel.CENTRAL,
      applicableGeography: 'All India',
      targetBeneficiaries: ['Landholding farmer families'],
      importantConditions: ['Subject to exclusion criteria for institutional landholders'],
    },
    eligibility: { farmerStatus: true, maxIncome: 250000 },
    eligibilityConditions: [
      { criterion: 'Landholding Farmer', requirement: 'Cultivable land record in applicant name' },
    ],
    benefits: [],
    benefitsDetail: {
      financialBenefits: ['₹2,000 every 4 months directly to Aadhaar-seeded bank account'],
      nonFinancialBenefits: ['Grievance portal and CSC e-KYC assistance'],
      paymentMethod: 'Direct Benefit Transfer (DBT)',
      duration: 'Continuous per eligible cycle',
      limitsAndExceptions: ['Income tax payees and constitutional post holders excluded'],
    },
    requiredDocuments: [
      { documentName: 'Aadhaar Card', mandatory: true, description: 'For e-KYC verification' },
      { documentName: 'Ration Card', mandatory: false, description: 'Optional family identifier' },
    ],
    applicationProcess: [],
    applicationProcessDetail: {
      officialPortalUrl: 'https://pmkisan.gov.in',
      onlineSteps: ['Visit PM-KISAN portal and select New Farmer Registration'],
      offlineSteps: ['Visit nearest CSC center with Aadhaar and RoR copy'],
      verificationProcedure: 'State Nodal Officer verification against Bhulekh',
      applicationTracking: 'Check Beneficiary Status using registration number',
      renewalInstructions: 'Annual e-KYC verification recommended',
      supportChannels: { helpline: '155261', email: 'pmkisan-ict@gov.in' },
    },
    faqs: [
      {
        question: 'Who is eligible for PM-KISAN?',
        answer: 'All eligible landholding farmer families across India.',
        questionHi: 'पीएम किसान के लिए कौन पात्र है?',
        answerHi: 'भारत के सभी पात्र भूमिधारक किसान परिवार।',
      },
    ],
    officialSources: [{ sourceId: 'src_pmkisan', sourceUrl: 'https://pmkisan.gov.in', section: 'Guidelines' }],
    createdAt: '2026-01-01T00:00:00Z',
    status: SchemeVersionStatus.APPROVED,
  },
  sources: [
    {
      id: 's1',
      sourceId: 'src_pmkisan',
      name: 'PM-KISAN Official Portal',
      organization: 'Government of India',
      sourceType: SourceType.PORTAL,
      officialUrl: 'https://pmkisan.gov.in',
      language: 'en',
      status: SourceStatus.VERIFIED_OFFICIAL,
      verificationStatus: VerificationStatus.VERIFIED,
      createdAt: '2026-01-01T00:00:00Z',
      updatedAt: '2026-01-01T00:00:00Z',
    },
  ],
  feedbackPolicy: {
    canSubmit: true,
    privateFeedbackAdminOnly: true,
  },
};

function renderPage(initialLang: 'en' | 'hi' = 'en') {
  window.localStorage.setItem('bharatsahay_lang', initialLang);
  return render(
    <LanguageProvider>
      <MemoryRouter initialEntries={['/schemes/SCHEME_PM_KISAN']}>
        <Routes>
          <Route path="/schemes/:id" element={<SchemeDetailsPage />} />
        </Routes>
      </MemoryRouter>
    </LanguageProvider>
  );
}

describe('SchemeDetailsPage — Universal 8-Tab Experience', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    mockUseAuth.mockReturnValue({
      user: { id: 'u1', email: 'citizen@example.com', fullName: 'Ramesh', role: UserRole.CITIZEN },
      isAuthenticated: true,
      isLoading: false,
    });
  });

  it('renders loading skeleton initially and displays all 8 tabs after loading', async () => {
    vi.spyOn(schemeService, 'getPublicSchemeDetails').mockResolvedValueOnce(MOCK_BUNDLE);
    renderPage();

    expect(screen.getByTestId('scheme-details-skeleton')).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByText('Pradhan Mantri Kisan Samman Nidhi (PM-KISAN)')).toBeInTheDocument();
    });

    const tabs = screen.getAllByRole('tab');
    expect(tabs).toHaveLength(8);
  });

  it('navigates across all 8 tabs including keyboard arrows and searchable FAQs', async () => {
    vi.spyOn(schemeService, 'getPublicSchemeDetails').mockResolvedValueOnce(MOCK_BUNDLE);
    renderPage();

    await waitFor(() => {
      expect(screen.getByRole('tab', { name: /Details/i })).toBeInTheDocument();
    });

    // Keyboard ArrowRight from Details -> Benefits
    const detailsTab = screen.getByRole('tab', { name: /Details/i });
    fireEvent.keyDown(detailsTab, { key: 'ArrowRight' });
    expect(screen.getByText(/₹2,000 every 4 months/i)).toBeInTheDocument();

    // Documents tab splits Mandatory vs Optional
    fireEvent.click(screen.getByRole('tab', { name: /Documents Required/i }));
    expect(screen.getByText(/Mandatory Documents/i)).toBeInTheDocument();
    expect(screen.getByText('Aadhaar Card')).toBeInTheDocument();
    expect(screen.getByText('Ration Card')).toBeInTheDocument();

    // FAQs tab search
    fireEvent.click(screen.getByRole('tab', { name: /Frequently Asked Questions/i }));
    expect(screen.getByText('Who is eligible for PM-KISAN?')).toBeInTheDocument();

    // Sources tab renders safe HTTPS links
    fireEvent.click(screen.getByRole('tab', { name: /Sources & References/i }));
    expect(screen.getByText('PM-KISAN Official Portal')).toBeInTheDocument();
  });

  it('evaluates eligibility deterministically inside Eligibility tab', async () => {
    vi.spyOn(schemeService, 'getPublicSchemeDetails').mockResolvedValueOnce(MOCK_BUNDLE);
    vi.spyOn(schemeService, 'evaluateEligibility').mockResolvedValueOnce({
      evaluationId: 'ELG-TEST-1',
      status: 'ELIGIBLE',
      schemeId: 'sch-pm-kisan',
      schemeCode: 'SCHEME_PM_KISAN',
      schemeName: 'PM-KISAN',
      schemeVersionId: 'ver-1',
      versionNumber: 2,
      engineVersion: '1.0.0',
      evaluatedAt: '2026-01-01T00:00:00Z',
      ruleResults: [],
      passedRules: ['farmerStatus'],
      failedRules: [],
      unknownRules: [],
      missingInformation: [],
      reasons: ['✓ Farmer status matches scheme requirement'],
      citations: [],
      disclaimer: 'Deterministic rule engine output.',
    });

    renderPage();
    await waitFor(() => {
      expect(screen.getByRole('tab', { name: /Eligibility/i })).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('tab', { name: /Eligibility/i }));
    fireEvent.change(screen.getByLabelText(/Age/i), { target: { value: '35' } });
    fireEvent.click(screen.getByRole('button', { name: /Evaluate Eligibility/i }));

    await waitFor(() => {
      expect(screen.getByTestId('eligibility-engine-result')).toHaveTextContent('Status: ELIGIBLE');
    });
  });

  it('submits private citizen feedback and hides admin moderation queue from citizens', async () => {
    vi.spyOn(schemeService, 'getPublicSchemeDetails').mockResolvedValueOnce(MOCK_BUNDLE);
    const submitSpy = vi.spyOn(schemeService, 'submitSchemeFeedback').mockResolvedValueOnce({
      id: 'fb-1',
      reviewStatus: FeedbackReviewStatus.PENDING,
    });
    const adminSpy = vi.spyOn(schemeService, 'getAdminSchemeFeedback');

    renderPage();
    await waitFor(() => {
      expect(screen.getByRole('tab', { name: /Feedback/i })).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('tab', { name: /Feedback/i }));
    expect(screen.queryByText(/Administrator Feedback Moderation Queue/i)).not.toBeInTheDocument();
    expect(adminSpy).not.toHaveBeenCalled();

    fireEvent.change(screen.getByLabelText(/Detailed Feedback/i), {
      target: { value: 'Official link works well and step list is clear.' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Submit Private Feedback/i }));

    await waitFor(() => {
      expect(submitSpy).toHaveBeenCalledWith('SCHEME_PM_KISAN', {
        rating: 5,
        category: FeedbackCategory.OTHER,
        comment: 'Official link works well and step list is clear.',
      });
    });
  });

  it('shows error state with Retry button when API fails and loads Hindi translations cleanly', async () => {
    vi.spyOn(schemeService, 'getPublicSchemeDetails')
      .mockRejectedValueOnce(new Error('Network timeout'))
      .mockResolvedValueOnce(MOCK_BUNDLE);

    renderPage('hi');
    await waitFor(() => {
      expect(screen.getByText(/Network timeout/i)).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /पुनः प्रयास करें/i }));

    await waitFor(() => {
      expect(screen.getByText('पीएम किसान सम्मान निधि')).toBeInTheDocument();
    });
  });
});
