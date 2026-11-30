import mongoose from 'mongoose';
import { env } from '../config/env';
import { SourceModel } from '../models/Source.model';
import { SchemeModel } from '../models/Scheme.model';
import { SchemeVersionModel } from '../models/SchemeVersion.model';
import { IngestionJobModel } from '../models/IngestionJob.model';
import {
  SourceType,
  SourceStatus,
  SchemeLevel,
  SchemeStatus,
  SchemeVersionStatus,
  IngestionJobType,
  IngestionJobStatus,
  BenefitType,
} from '@bharatsahay/shared';
import logger from '../utils/logger';

export const verifiedSourcesData = [
  {
    sourceId: 'src_pmkisan_gov',
    name: 'PM-KISAN Official Portal',
    organization: 'Ministry of Agriculture and Farmers Welfare',
    department: 'Department of Agriculture and Farmers Welfare',
    sourceType: SourceType.OFFICIAL_PORTAL,
    officialUrl: 'https://pmkisan.gov.in',
    description: 'Official portal for Pradhan Mantri Kisan Samman Nidhi',
    language: 'en',
    status: SourceStatus.VERIFIED_OFFICIAL,
  },
  {
    sourceId: 'src_nrega_nic',
    name: 'MGNREGA Official Portal',
    organization: 'Ministry of Rural Development',
    department: 'Department of Rural Development',
    sourceType: SourceType.OFFICIAL_PORTAL,
    officialUrl: 'https://nrega.nic.in',
    description: 'Mahatma Gandhi National Rural Employment Guarantee Act Portal',
    language: 'en',
    status: SourceStatus.VERIFIED_OFFICIAL,
  },
  {
    sourceId: 'src_pmjay_gov',
    name: 'Ayushman Bharat PM-JAY Portal',
    organization: 'National Health Authority',
    department: 'Ministry of Health and Family Welfare',
    sourceType: SourceType.OFFICIAL_PORTAL,
    officialUrl: 'https://pmjay.gov.in',
    description: 'Official portal for Ayushman Bharat Pradhan Mantri Jan Arogya Yojana',
    language: 'en',
    status: SourceStatus.VERIFIED_OFFICIAL,
  },
  {
    sourceId: 'src_mudra_org',
    name: 'Mudra Official Portal',
    organization: 'Micro Units Development & Refinance Agency Ltd.',
    department: 'Department of Financial Services, Ministry of Finance',
    sourceType: SourceType.OFFICIAL_PORTAL,
    officialUrl: 'https://www.mudra.org.in',
    description: 'Pradhan Mantri MUDRA Yojana Portal',
    language: 'en',
    status: SourceStatus.VERIFIED_OFFICIAL,
  },
  {
    sourceId: 'src_ssy_indiagov',
    name: 'Sukanya Samriddhi Yojana - India Portal',
    organization: 'Ministry of Finance / Department of Posts',
    department: 'Department of Posts',
    sourceType: SourceType.OFFICIAL_DOCUMENT,
    officialUrl: 'https://www.indiapost.gov.in/Financial/Pages/Content/Sukanya-Samriddhi-Account.aspx',
    description: 'Official National Small Savings scheme for girl child',
    language: 'en',
    status: SourceStatus.VERIFIED_OFFICIAL,
  },
  {
    sourceId: 'src_apy_npscra',
    name: 'Atal Pension Yojana Portal',
    organization: 'Pension Fund Regulatory and Development Authority',
    department: 'Department of Financial Services',
    sourceType: SourceType.OFFICIAL_PORTAL,
    officialUrl: 'https://www.npscra.nsdl.co.in/scheme-details.php',
    description: 'Government of India pension scheme focused on unorganized sector',
    language: 'en',
    status: SourceStatus.VERIFIED_OFFICIAL,
  },
  {
    sourceId: 'src_pmay_gov',
    name: 'PMAY Urban Official Portal',
    organization: 'Ministry of Housing and Urban Affairs',
    department: 'Housing for All Division',
    sourceType: SourceType.OFFICIAL_PORTAL,
    officialUrl: 'https://pmaymis.gov.in',
    description: 'Pradhan Mantri Awas Yojana - Housing for All (Urban)',
    language: 'en',
    status: SourceStatus.VERIFIED_OFFICIAL,
  },
  {
    sourceId: 'src_pmsvanidhi_mohua',
    name: 'PM SVANidhi Portal',
    organization: 'Ministry of Housing and Urban Affairs',
    department: 'Urban Poverty Alleviation',
    sourceType: SourceType.OFFICIAL_PORTAL,
    officialUrl: 'https://pmsvanidhi.mohua.gov.in',
    description: 'Micro-credit scheme for street vendors',
    language: 'en',
    status: SourceStatus.VERIFIED_OFFICIAL,
  },
  {
    sourceId: 'src_nsap_nic',
    name: 'National Social Assistance Programme Portal',
    organization: 'Ministry of Rural Development',
    department: 'NSAP Division',
    sourceType: SourceType.OFFICIAL_PORTAL,
    officialUrl: 'https://nsap.nic.in',
    description: 'Social assistance pensions for elderly, widows, and disabled persons',
    language: 'en',
    status: SourceStatus.VERIFIED_OFFICIAL,
  },
  {
    sourceId: 'src_pmposhan_education',
    name: 'PM POSHAN Scheme Portal',
    organization: 'Ministry of Education',
    department: 'Department of School Education & Literacy',
    sourceType: SourceType.OFFICIAL_PORTAL,
    officialUrl: 'https://pmposhan.education.gov.in',
    description: 'National programme for mid-day meal in schools',
    language: 'en',
    status: SourceStatus.VERIFIED_OFFICIAL,
  },
  {
    sourceId: 'src_standupindia_gov',
    name: 'Stand Up India Portal',
    organization: 'SIDBI / Ministry of Finance',
    department: 'Department of Financial Services',
    sourceType: SourceType.OFFICIAL_PORTAL,
    officialUrl: 'https://www.standupmitra.in',
    description: 'Loans for SC/ST and Women entrepreneurs',
    language: 'en',
    status: SourceStatus.VERIFIED_OFFICIAL,
  },
  {
    sourceId: 'src_pmvishwakarma_gov',
    name: 'PM Vishwakarma Portal',
    organization: 'Ministry of Micro, Small and Medium Enterprises',
    department: 'MSME Division',
    sourceType: SourceType.OFFICIAL_PORTAL,
    officialUrl: 'https://pmvishwakarma.gov.in',
    description: 'Scheme for traditional artisans and craftspeople',
    language: 'en',
    status: SourceStatus.VERIFIED_OFFICIAL,
  },
  {
    sourceId: 'src_pmegp_kvic',
    name: 'PMEGP Official Portal',
    organization: 'Khadi and Village Industries Commission',
    department: 'Ministry of MSME',
    sourceType: SourceType.OFFICIAL_PORTAL,
    officialUrl: 'https://www.kviconline.gov.in/pmegpeportal',
    description: 'Prime Minister Employment Generation Programme',
    language: 'en',
    status: SourceStatus.VERIFIED_OFFICIAL,
  },
  {
    sourceId: 'src_pmkmy_gov',
    name: 'PM Kisan Maandhan Yojana Portal',
    organization: 'Ministry of Agriculture and Farmers Welfare / LIC',
    department: 'Department of Agriculture',
    sourceType: SourceType.OFFICIAL_PORTAL,
    officialUrl: 'https://pmkmy.gov.in',
    description: 'Voluntary and contributory pension scheme for small and marginal farmers',
    language: 'en',
    status: SourceStatus.VERIFIED_OFFICIAL,
  },
  {
    sourceId: 'src_pmmvy_wcd',
    name: 'Pradhan Mantri Matru Vandana Yojana Portal',
    organization: 'Ministry of Women and Child Development',
    department: 'PMMVY Division',
    sourceType: SourceType.OFFICIAL_PORTAL,
    officialUrl: 'https://pmmvy.wcd.gov.in',
    description: 'Maternity benefit programme for pregnant women and lactating mothers',
    language: 'en',
    status: SourceStatus.VERIFIED_OFFICIAL,
  },
  {
    sourceId: 'src_scholarships_gov',
    name: 'National Scholarship Portal',
    organization: 'Ministry of Social Justice and Empowerment / Ministry of Tribal Affairs',
    department: 'Department of Higher Education',
    sourceType: SourceType.OFFICIAL_PORTAL,
    officialUrl: 'https://scholarships.gov.in',
    description: 'Central portal for Post-Matric Scholarships for SC, ST and minority students',
    language: 'en',
    status: SourceStatus.VERIFIED_OFFICIAL,
  },
];

export const verifiedSchemesData = [
  {
    schemeCode: 'SCHEME_PM_KISAN',
    name: 'Pradhan Mantri Kisan Samman Nidhi (PM-KISAN)',
    shortName: 'PM-KISAN',
    description: 'An income support scheme providing Rs. 6,000 per year in three equal installments to all landholding farmer families across India.',
    ministry: 'Ministry of Agriculture and Farmers Welfare',
    department: 'Department of Agriculture and Farmers Welfare',
    level: SchemeLevel.CENTRAL,
    category: 'Agriculture',
    benefitSummary: 'Direct income support of ₹6,000 per year paid in 3 installments of ₹2,000 each.',
    languages: ['en', 'hi'],
    sourceId: 'src_pmkisan_gov',
    sourceUrl: 'https://pmkisan.gov.in',
    eligibility: {
      farmerStatus: true,
      rules: [
        {
          ruleId: 'pmkisan_farmer_status',
          field: 'farmerStatus',
          operator: 'EQUALS',
          value: true,
          explanation: 'Applicant must be an active farmer.',
          source: {
            sourceId: 'src_pmkisan_gov',
            section: 'Scheme Guidelines - Section 1.1',
            pageNumber: 1,
            sourceUrl: 'https://pmkisan.gov.in',
          },
        },
        {
          ruleId: 'pmkisan_land_holding',
          field: 'landHolding',
          operator: 'GREATER_THAN',
          value: 0,
          unit: 'acre',
          explanation: 'Must own cultivable agricultural land.',
          source: {
            sourceId: 'src_pmkisan_gov',
            section: 'Eligibility Criteria - Section 2',
            pageNumber: 2,
            sourceUrl: 'https://pmkisan.gov.in',
          },
        },
      ],
      specialConditions: [
        'Must be a landholding farmer family',
        'Excludes institutional landholders and high net-worth tax payers',
      ],
    },
    benefits: [
      {
        benefitType: BenefitType.FINANCIAL_ASSISTANCE,
        amount: 6000,
        frequency: 'ANNUAL',
        unit: 'INR',
        description: '₹6,000 per year transferred directly to bank account in 3 installments of ₹2,000 every 4 months.',
      },
    ],
    requiredDocuments: [
      { documentName: 'Aadhaar Card', mandatory: true, description: 'Mandatory for bank account linking and verification.' },
      { documentName: 'Land Holding Ownership Document', mandatory: true, description: 'Revenue land records showing ownership.' },
      { documentName: 'Bank Account Details', mandatory: true, description: 'Active bank account linked with Aadhaar.' },
    ],
    applicationProcess: [
      'Farmers can register online at pmkisan.gov.in via Farmers Corner.',
      'Alternatively, register through nearest Common Service Centre (CSC).',
      'Verification conducted by State Nodal Officers.',
    ],
  },
  {
    schemeCode: 'SCHEME_MGNREGA',
    name: 'Mahatma Gandhi National Rural Employment Guarantee Act (MGNREGA)',
    shortName: 'MGNREGA',
    description: 'Guarantees at least 100 days of wage employment in a financial year to every rural household whose adult members volunteer to do unskilled manual work.',
    ministry: 'Ministry of Rural Development',
    department: 'Department of Rural Development',
    level: SchemeLevel.CENTRAL,
    category: 'Employment',
    benefitSummary: 'Guaranteed 100 days of unskilled manual employment per rural household per year.',
    languages: ['en', 'hi'],
    sourceId: 'src_nrega_nic',
    sourceUrl: 'https://nrega.nic.in',
    eligibility: {
      minAge: 18,
      residency: ['Rural Areas'],
      specialConditions: ['Adult member of rural household willing to perform unskilled manual work'],
    },
    benefits: [
      {
        benefitType: BenefitType.FINANCIAL_ASSISTANCE,
        frequency: 'DAILY_WAGE',
        description: 'Statutory wage for up to 100 days per household; wages paid within 15 days directly into bank/post office account.',
      },
    ],
    requiredDocuments: [
      { documentName: 'Aadhaar Card', mandatory: true, description: 'Identity and wage transfer.' },
      { documentName: 'Job Card Request Form', mandatory: true, description: 'Submitted to Gram Panchayat.' },
      { documentName: 'Bank / Post Office Account Details', mandatory: true, description: 'For direct benefit transfer.' },
    ],
    applicationProcess: [
      'Submit written application for Job Card to local Gram Panchayat.',
      'Gram Panchayat issues Job Card within 15 days of application.',
      'Submit employment demand application to Gram Panchayat.',
    ],
  },
  {
    schemeCode: 'SCHEME_PM_JAY',
    name: 'Ayushman Bharat Pradhan Mantri Jan Arogya Yojana (PM-JAY)',
    shortName: 'PM-JAY',
    description: 'World largest government-funded health insurance scheme offering health cover of Rs. 5 Lakh per family per year for secondary and tertiary care hospitalization.',
    ministry: 'Ministry of Health and Family Welfare',
    department: 'National Health Authority',
    level: SchemeLevel.CENTRAL,
    category: 'Healthcare',
    benefitSummary: 'Cashless health insurance cover up to ₹5,00,000 per family per year.',
    languages: ['en', 'hi'],
    sourceId: 'src_pmjay_gov',
    sourceUrl: 'https://pmjay.gov.in',
    eligibility: {
      socialCategory: ['SECC 2011 Deprivation Criteria', 'Occupational Criteria'],
      specialConditions: ['Families identified in SECC 2011 database or covered state beneficiary lists'],
    },
    benefits: [
      {
        benefitType: BenefitType.INSURANCE,
        amount: 500000,
        frequency: 'ANNUAL',
        unit: 'INR',
        description: 'Cashless and paperless treatment up to ₹5 Lakh per family per year across empaneled public and private hospitals.',
      },
    ],
    requiredDocuments: [
      { documentName: 'Aadhaar Card or Ration Card', mandatory: true, description: 'Family verification at empaneled hospital.' },
      { documentName: 'Ayushman Card / SECC Verification', mandatory: true, description: 'Identity verification at Ayushman Mitra counter.' },
    ],
    applicationProcess: [
      'Check eligibility on pmjay.gov.in or via helpline 14555.',
      'Visit empaneled hospital with Aadhaar/Ration card.',
      'Ayushman Mitra verifies identity and issues Ayushman Card.',
    ],
  },
  {
    schemeCode: 'SCHEME_PM_MUDRA',
    name: 'Pradhan Mantri MUDRA Yojana (PMMY)',
    shortName: 'MUDRA Yojana',
    description: 'Provides collateral-free loans up to Rs. 10 Lakh to micro and small non-corporate, non-farm enterprises under three categories: Shishu, Kishor, and Tarun.',
    ministry: 'Ministry of Finance',
    department: 'Department of Financial Services',
    level: SchemeLevel.CENTRAL,
    category: 'Entrepreneurship',
    benefitSummary: 'Collateral-free micro loans up to ₹10 Lakh (Shishu, Kishor, Tarun categories).',
    languages: ['en', 'hi'],
    sourceId: 'src_mudra_org',
    sourceUrl: 'https://www.mudra.org.in',
    eligibility: {
      minAge: 18,
      businessType: ['Micro Enterprise', 'Small Business', 'Shopkeeper', 'Artisan', 'Vendor'],
      specialConditions: ['Non-farm enterprise in manufacturing, trading, or service sector'],
    },
    benefits: [
      {
        benefitType: BenefitType.CREDIT_LOAN,
        amount: 1000000,
        unit: 'INR',
        description: 'Shishu (up to ₹50,000), Kishor (₹50,000 to ₹5 Lakh), Tarun (₹5 Lakh to ₹10 Lakh). No collateral required.',
      },
    ],
    requiredDocuments: [
      { documentName: 'Identity Proof (Aadhaar/Voter ID/PAN)', mandatory: true, description: 'Personal identification.' },
      { documentName: 'Proof of Business Address & Registration', mandatory: true, description: 'Business entity proof.' },
      { documentName: 'Project Proposal / Business Plan', mandatory: true, description: 'Details of machinery/equipment to be purchased.' },
    ],
    applicationProcess: [
      'Approach any commercial bank, RRB, MFI, or NBFC.',
      'Fill out MUDRA loan application form.',
      'Submit business proposal and identity documents for loan approval.',
    ],
  },
  {
    schemeCode: 'SCHEME_SUKANYA_SAMRIDDHI',
    name: 'Sukanya Samriddhi Yojana (SSY)',
    shortName: 'SSY',
    description: 'A small deposit savings scheme for girl child launched under Beti Bachao Beti Padhao campaign offering high government-backed interest rates and tax exemption.',
    ministry: 'Ministry of Finance',
    department: 'Department of Posts',
    level: SchemeLevel.CENTRAL,
    category: 'Senior Citizens & Child Welfare',
    benefitSummary: 'High interest savings scheme for girl child with Section 80C tax exemption.',
    languages: ['en', 'hi'],
    sourceId: 'src_ssy_indiagov',
    sourceUrl: 'https://www.indiapost.gov.in/Financial/Pages/Content/Sukanya-Samriddhi-Account.aspx',
    eligibility: {
      gender: ['Female'],
      maxAge: 10,
      specialConditions: ['Account can be opened by natural or legal guardian for girl child below 10 years of age'],
    },
    benefits: [
      {
        benefitType: BenefitType.FINANCIAL_ASSISTANCE,
        description: 'Compounded annual interest rate declared quarterly by Govt of India. EEE tax status under Section 80C.',
      },
    ],
    requiredDocuments: [
      { documentName: 'Girl Child Birth Certificate', mandatory: true, description: 'Issued by municipal authority or registrar.' },
      { documentName: 'Guardian Identity & Address Proof', mandatory: true, description: 'Aadhaar / PAN / Passport of guardian.' },
    ],
    applicationProcess: [
      'Visit designated Post Office or authorized commercial bank branch.',
      'Submit SSY account opening form along with birth certificate and guardian KYC.',
      'Deposit initial minimum amount of ₹250.',
    ],
  },
  {
    schemeCode: 'SCHEME_ATAL_PENSION',
    name: 'Atal Pension Yojana (APY)',
    shortName: 'APY',
    description: 'A guaranteed pension scheme for unorganized sector workers providing a fixed monthly pension of Rs. 1,000 to Rs. 5,000 from age 60.',
    ministry: 'Ministry of Finance',
    department: 'Pension Fund Regulatory and Development Authority',
    level: SchemeLevel.CENTRAL,
    category: 'Pension',
    benefitSummary: 'Guaranteed monthly pension of ₹1,000 to ₹5,000 after age 60.',
    languages: ['en', 'hi'],
    sourceId: 'src_apy_npscra',
    sourceUrl: 'https://www.npscra.nsdl.co.in/scheme-details.php',
    eligibility: {
      minAge: 18,
      maxAge: 40,
      specialConditions: ['Must possess savings bank account', 'Must not be an income tax payer'],
    },
    benefits: [
      {
        benefitType: BenefitType.PENSION,
        amount: 5000,
        frequency: 'MONTHLY',
        unit: 'INR',
        description: 'Fixed guaranteed pension of ₹1,000, ₹2,000, ₹3,000, ₹4,000, or ₹5,000 per month upon attaining age 60.',
      },
    ],
    requiredDocuments: [
      { documentName: 'Aadhaar Card', mandatory: true, description: 'Mandatory for registration and auto-debit.' },
      { documentName: 'Savings Bank Account Details', mandatory: true, description: 'For monthly auto-debit contribution.' },
    ],
    applicationProcess: [
      'Approach bank branch where savings account is held.',
      'Fill APY registration form with auto-debit authorization.',
      'System deducts monthly/quarterly contribution automatically.',
    ],
  },
  {
    schemeCode: 'SCHEME_PMAY_URBAN',
    name: 'Pradhan Mantri Awas Yojana - Urban (PMAY-U)',
    shortName: 'PMAY-U',
    description: 'Provides central assistance to urban local bodies and implementing agencies for housing all eligible urban families (EWS, LIG, MIG).',
    ministry: 'Ministry of Housing and Urban Affairs',
    department: 'Housing for All Division',
    level: SchemeLevel.CENTRAL,
    category: 'Housing',
    benefitSummary: 'Credit Linked Subsidy up to ₹2.67 Lakh and central assistance for urban home construction.',
    languages: ['en', 'hi'],
    sourceId: 'src_pmay_gov',
    sourceUrl: 'https://pmaymis.gov.in',
    eligibility: {
      residency: ['Urban Areas'],
      maxIncome: 1800000,
      specialConditions: ['Beneficiary family must not own a pucca house anywhere in India'],
    },
    benefits: [
      {
        benefitType: BenefitType.SUBSIDY,
        amount: 267000,
        unit: 'INR',
        description: 'Interest subsidy up to ₹2.67 Lakh under Credit Linked Subsidy Scheme (CLSS) or financial assistance of ₹1.5 Lakh for house construction.',
      },
    ],
    requiredDocuments: [
      { documentName: 'Aadhaar Card of Family Members', mandatory: true, description: 'Universal identification.' },
      { documentName: 'Income Certificate / Self-Declaration', mandatory: true, description: 'Proof of EWS / LIG / MIG income category.' },
      { documentName: 'Affidavit of No Pucca House', mandatory: true, description: 'Declaration that family owns no existing home.' },
    ],
    applicationProcess: [
      'Apply online via pmaymis.gov.in under Citizen Assessment.',
      'Alternatively apply through Common Service Centres (CSCs) or primary lending institutions for housing loans.',
    ],
  },
  {
    schemeCode: 'SCHEME_PM_SVANIDHI',
    name: 'PM Street Vendor\'s AtmaNirbhar Nidhi (PM SVANidhi)',
    shortName: 'PM SVANidhi',
    description: 'A special micro-credit facility providing collateral-free working capital loans up to Rs. 50,000 to urban street vendors impacted by COVID-19 lockdowns.',
    ministry: 'Ministry of Housing and Urban Affairs',
    department: 'Urban Poverty Alleviation',
    level: SchemeLevel.CENTRAL,
    category: 'Financial Assistance',
    benefitSummary: 'Collateral-free working capital micro-loans of ₹10k, ₹20k, and ₹50k with 7% interest subsidy.',
    languages: ['en', 'hi'],
    sourceId: 'src_pmsvanidhi_mohua',
    sourceUrl: 'https://pmsvanidhi.mohua.gov.in',
    eligibility: {
      occupation: ['Street Vendor', 'Hawker'],
      specialConditions: ['Street vendors engaged in vending in urban areas on or before March 24, 2020 with Certificate of Vending'],
    },
    benefits: [
      {
        benefitType: BenefitType.CREDIT_LOAN,
        amount: 50000,
        unit: 'INR',
        description: 'Initial tranche of ₹10,000; second tranche of ₹20,000 upon timely repayment; third tranche of ₹50,000. Interest subsidy at 7% per annum.',
      },
    ],
    requiredDocuments: [
      { documentName: 'Certificate of Vending / ID Card', mandatory: true, description: 'Issued by Urban Local Body.' },
      { documentName: 'Aadhaar Card', mandatory: true, description: 'Identity verification.' },
      { documentName: 'Bank Account / Savings Account', mandatory: true, description: 'For direct loan disbursement.' },
    ],
    applicationProcess: [
      'Apply online via PM SVANidhi portal (pmsvanidhi.mohua.gov.in) or mobile app.',
      'Common Service Centres (CSCs) assist vendors with digital application.',
    ],
  },
  {
    schemeCode: 'SCHEME_IGNOAPS',
    name: 'Indira Gandhi National Old Age Pension Scheme (IGNOAPS)',
    shortName: 'IGNOAPS',
    description: 'Under NSAP, provides monthly pension support to senior citizens belonging to Below Poverty Line (BPL) households aged 60 years and above.',
    ministry: 'Ministry of Rural Development',
    department: 'National Social Assistance Programme',
    level: SchemeLevel.CENTRAL,
    category: 'Senior Citizens',
    benefitSummary: 'Monthly social pension for BPL senior citizens aged 60+ years.',
    languages: ['en', 'hi'],
    sourceId: 'src_nsap_nic',
    sourceUrl: 'https://nsap.nic.in',
    eligibility: {
      minAge: 60,
      socialCategory: ['BPL Household'],
      specialConditions: ['Applicant must belong to a household identified below poverty line'],
    },
    benefits: [
      {
        benefitType: BenefitType.PENSION,
        amount: 500,
        frequency: 'MONTHLY',
        unit: 'INR',
        description: 'Monthly pension of ₹200 per month for ages 60-79, and ₹500 per month for ages 80+ (supplemented further by state governments).',
      },
    ],
    requiredDocuments: [
      { documentName: 'BPL Ration Card / BPL Certificate', mandatory: true, description: 'Proof of BPL status.' },
      { documentName: 'Age Proof Certificate', mandatory: true, description: 'Aadhaar / Voter ID / Birth Certificate.' },
      { documentName: 'Bank Account Details', mandatory: true, description: 'For direct benefit transfer.' },
    ],
    applicationProcess: [
      'Submit application to Block Development Officer (BDO) or District Social Welfare Officer.',
      'Gram Panchayat / Municipality verifies BPL status and age.',
    ],
  },
  {
    schemeCode: 'SCHEME_PM_POSHAN',
    name: 'Pradhan Mantri Poshan Shakti Nirman (PM POSHAN)',
    shortName: 'PM POSHAN',
    description: 'Provides one hot cooked meal per day to elementary school children studying in classes I to VIII in government and government-aided schools.',
    ministry: 'Ministry of Education',
    department: 'Department of School Education & Literacy',
    level: SchemeLevel.CENTRAL,
    category: 'Education & Child Welfare',
    benefitSummary: 'Free nutritious hot cooked meal every school day for children in Classes I–VIII.',
    languages: ['en', 'hi'],
    sourceId: 'src_pmposhan_education',
    sourceUrl: 'https://pmposhan.education.gov.in',
    eligibility: {
      education: ['Primary School', 'Upper Primary School'],
      specialConditions: ['Children enrolled in Classes I–VIII of eligible government and government-aided schools'],
    },
    benefits: [
      {
        benefitType: BenefitType.OTHER,
        description: 'Nutritious hot cooked meal containing minimum 450 calories and 12g protein for Primary, and 700 calories and 20g protein for Upper Primary.',
      },
    ],
    requiredDocuments: [
      { documentName: 'School Enrollment Record', mandatory: true, description: 'Automatic entitlement upon school admission.' },
    ],
    applicationProcess: [
      'Direct benefit provided to all enrolled students at school premises during school hours.',
    ],
  },
  {
    schemeCode: 'SCHEME_STANDUP_INDIA',
    name: 'Stand Up India Scheme',
    shortName: 'Stand Up India',
    description: 'Facilitates bank loans between Rs. 10 Lakh and Rs. 1 Crore to at least one SC or ST borrower and at least one woman borrower per bank branch for setting up greenfield enterprises.',
    ministry: 'Ministry of Finance',
    department: 'Department of Financial Services',
    level: SchemeLevel.CENTRAL,
    category: 'Entrepreneurship',
    benefitSummary: 'Bank loans between ₹10 Lakh and ₹1 Crore for SC/ST and Women greenfield entrepreneurs.',
    languages: ['en', 'hi'],
    sourceId: 'src_standupindia_gov',
    sourceUrl: 'https://www.standupmitra.in',
    eligibility: {
      minAge: 18,
      socialCategory: ['SC', 'ST', 'Woman Entrepreneur'],
      specialConditions: ['Greenfield project in manufacturing, services, or trading sector'],
    },
    benefits: [
      {
        benefitType: BenefitType.CREDIT_LOAN,
        amount: 10000000,
        unit: 'INR',
        description: 'Composite loan between ₹10 Lakh and ₹1 Crore covering up to 75% of project cost.',
      },
    ],
    requiredDocuments: [
      { documentName: 'Caste Certificate (for SC/ST)', mandatory: true, description: 'Issued by competent authority.' },
      { documentName: 'Identity and Address Proof', mandatory: true, description: 'Aadhaar / PAN / Passport.' },
      { documentName: 'Project Report / Business Plan', mandatory: true, description: 'Detailed financial projections.' },
    ],
    applicationProcess: [
      'Apply online through Stand Up Mitra portal (standupmitra.in) or directly at bank branches.',
    ],
  },
  {
    schemeCode: 'SCHEME_PM_VISHWAKARMA',
    name: 'PM Vishwakarma Scheme',
    shortName: 'PM Vishwakarma',
    description: 'Comprehensive support scheme for traditional artisans and craftspeople providing skill training, toolkit incentive of Rs. 15,000, and collateral-free loans up to Rs. 3 Lakh.',
    ministry: 'Ministry of Micro, Small and Medium Enterprises',
    department: 'MSME Division',
    level: SchemeLevel.CENTRAL,
    category: 'Entrepreneurship',
    benefitSummary: 'Toolkit incentive of ₹15,000, basic/advanced skill training, and collateral-free loan up to ₹3 Lakh at 5% interest.',
    languages: ['en', 'hi'],
    sourceId: 'src_pmvishwakarma_gov',
    sourceUrl: 'https://pmvishwakarma.gov.in',
    eligibility: {
      minAge: 18,
      occupation: ['Artisan', 'Craftsperson', 'Carpenter', 'Blacksmith', 'Locksmith', 'Goldsmith', 'Potter', 'Sculptor', 'Cobbler', 'Tailor', 'Mason'],
      specialConditions: ['Hands-on traditional trade practitioner; limited to one member per family'],
    },
    benefits: [
      {
        benefitType: BenefitType.FINANCIAL_ASSISTANCE,
        amount: 15000,
        unit: 'INR',
        description: 'Toolkit incentive grant of ₹15,000 e-voucher; collateral-free credit support up to ₹1 Lakh (Tranche 1) and ₹2 Lakh (Tranche 2) at concessional 5% interest.',
      },
    ],
    requiredDocuments: [
      { documentName: 'Aadhaar Card & Mobile Number', mandatory: true, description: 'Identity and e-KYC.' },
      { documentName: 'Bank Account Details', mandatory: true, description: 'For direct benefit transfer.' },
      { documentName: 'Ration Card', mandatory: true, description: 'Family verification.' },
    ],
    applicationProcess: [
      'Register at Common Service Centre (CSC) on pmvishwakarma.gov.in portal.',
      'Three-step verification: Gram Panchayat/ULB level, District Implementation Committee, and Screening Committee.',
    ],
  },
  {
    schemeCode: 'SCHEME_PMEGP',
    name: 'Prime Minister Employment Generation Programme (PMEGP)',
    shortName: 'PMEGP',
    description: 'Credit-linked subsidy programme aiming to generate employment opportunities through establishment of micro-enterprises in rural and urban areas.',
    ministry: 'Ministry of Micro, Small and Medium Enterprises',
    department: 'Khadi and Village Industries Commission (KVIC)',
    level: SchemeLevel.CENTRAL,
    category: 'Employment',
    benefitSummary: 'Margin money subsidy of 15% to 35% on micro-enterprise bank loans up to ₹50 Lakh.',
    languages: ['en', 'hi'],
    sourceId: 'src_pmegp_kvic',
    sourceUrl: 'https://www.kviconline.gov.in/pmegpeportal',
    eligibility: {
      minAge: 18,
      education: ['Class 8th Pass for projects > ₹10 Lakh in manufacturing'],
      specialConditions: ['Any individual above 18 years; self-help groups and registered trusts'],
    },
    benefits: [
      {
        benefitType: BenefitType.SUBSIDY,
        amount: 5000000,
        unit: 'INR',
        description: 'Max project cost ₹50 Lakh for manufacturing, ₹20 Lakh for service sector. Margin money subsidy 15%-35% depending on category and area.',
      },
    ],
    requiredDocuments: [
      { documentName: 'Project Report / Detailed Business Profile', mandatory: true, description: 'Detailed financial estimate.' },
      { documentName: 'Educational Qualification Certificate', mandatory: true, description: 'Mark sheet for Class 8th or higher.' },
      { documentName: 'Cast / Category Certificate', mandatory: true, description: 'If claiming special category higher subsidy.' },
    ],
    applicationProcess: [
      'Submit online application on KVIC e-portal (kviconline.gov.in/pmegpeportal).',
      'District Task Force Committee reviews and forwards to participating bank branch.',
    ],
  },
  {
    schemeCode: 'SCHEME_PM_KMY',
    name: 'Pradhan Mantri Kisan Maandhan Yojana (PM-KMY)',
    shortName: 'PM-KMY',
    description: 'A voluntary and contributory pension scheme for small and marginal farmers (SMF) providing a guaranteed minimum pension of Rs. 3,000 per month upon reaching 60 years.',
    ministry: 'Ministry of Agriculture and Farmers Welfare',
    department: 'Department of Agriculture',
    level: SchemeLevel.CENTRAL,
    category: 'Pension',
    benefitSummary: 'Guaranteed minimum pension of ₹3,000/month after age 60 for small/marginal farmers.',
    languages: ['en', 'hi'],
    sourceId: 'src_pmkmy_gov',
    sourceUrl: 'https://pmkmy.gov.in',
    eligibility: {
      minAge: 18,
      maxAge: 40,
      farmerStatus: true,
      landHoldingMax: 2,
      specialConditions: ['Small and Marginal Farmers owning cultivable land up to 2 hectares as per state land records'],
    },
    benefits: [
      {
        benefitType: BenefitType.PENSION,
        amount: 3000,
        frequency: 'MONTHLY',
        unit: 'INR',
        description: 'Fixed pension of ₹3,000 per month upon attaining 60 years of age. Matching equal monthly contribution paid by Central Govt.',
      },
    ],
    requiredDocuments: [
      { documentName: 'Aadhaar Card', mandatory: true, description: 'Primary identity verification.' },
      { documentName: 'Savings Bank Account Details / PM-KISAN Account', mandatory: true, description: 'For auto-debit contribution.' },
      { documentName: 'Land Holding Document', mandatory: true, description: 'Khasra / Khatauni document.' },
    ],
    applicationProcess: [
      'Visit nearest Common Service Centre (CSC) or self-register on pmkmy.gov.in.',
      'Monthly contribution (₹55 to ₹200 depending on entry age) deducted via auto-debit.',
    ],
  },
  {
    schemeCode: 'SCHEME_PMMVY',
    name: 'Pradhan Mantri Matru Vandana Yojana (PMMVY)',
    shortName: 'PMMVY',
    description: 'Direct Benefit Transfer (DBT) maternity benefit scheme offering cash incentive to pregnant women and lactating mothers for first and second child (if girl child).',
    ministry: 'Ministry of Women and Child Development',
    department: 'PMMVY Division',
    level: SchemeLevel.CENTRAL,
    category: 'Women & Child Welfare',
    benefitSummary: 'Direct cash maternity incentive of ₹5,000 to ₹6,000 transferred in installments.',
    languages: ['en', 'hi'],
    sourceId: 'src_pmmvy_wcd',
    sourceUrl: 'https://pmmvy.wcd.gov.in',
    eligibility: {
      gender: ['Female'],
      minAge: 19,
      specialConditions: ['Pregnant women and lactating mothers for 1st child (₹5,000) and 2nd child if girl child (₹6,000)'],
    },
    benefits: [
      {
        benefitType: BenefitType.FINANCIAL_ASSISTANCE,
        amount: 5000,
        unit: 'INR',
        description: 'Cash incentive of ₹5,000 paid in installments upon ANC registration and child birth registration.',
      },
    ],
    requiredDocuments: [
      { documentName: 'MCP Card (Mother and Child Protection Card)', mandatory: true, description: 'Issued by Anganwadi / Health Centre.' },
      { documentName: 'Aadhaar Card of Mother and Husband', mandatory: true, description: 'Identity verification.' },
      { documentName: 'Bank / Post Office Account Details', mandatory: true, description: 'Active bank account linked with Aadhaar.' },
    ],
    applicationProcess: [
      'Register at nearest Anganwadi Centre (AWC) or approved health facility.',
      'Submit Form 1-A along with MCP card and Aadhaar details within 730 days of last menstrual period.',
    ],
  },
  {
    schemeCode: 'SCHEME_POST_MATRIC_SC_ST',
    name: 'Post-Matric Scholarship for SC/ST College Students',
    shortName: 'Post-Matric SC/ST Scholarship',
    description: 'Centrally sponsored scholarship scheme providing financial assistance, tuition fee reimbursement and monthly maintenance allowances to Scheduled Caste (SC) and Scheduled Tribe (ST) students pursuing post-matriculation or higher education in college or universities.',
    ministry: 'Ministry of Social Justice and Empowerment',
    department: 'Department of Higher Education',
    level: SchemeLevel.CENTRAL,
    category: 'Education & Child Welfare',
    benefitSummary: 'Full tuition fee reimbursement plus monthly maintenance allowance of up to ₹13,500/year for SC/ST college students.',
    languages: ['en', 'hi'],
    sourceId: 'src_scholarships_gov',
    sourceUrl: 'https://scholarships.gov.in',
    eligibility: {
      socialCategory: ['SC', 'ST'],
      maxIncome: 250000,
      education: ['Post-Matric', 'Higher Secondary', 'College', 'Undergraduate', 'Postgraduate'],
      rules: [
        {
          ruleId: 'sc_st_social_category',
          field: 'socialCategory',
          operator: 'IN',
          value: ['SC', 'ST'],
          explanation: 'Applicant must belong to Scheduled Caste (SC) or Scheduled Tribe (ST).',
          source: {
            sourceId: 'src_scholarships_gov',
            sourceUrl: 'https://scholarships.gov.in',
            section: 'Eligibility Guidelines',
          },
        },
        {
          ruleId: 'sc_st_income_limit',
          field: 'annualIncome',
          operator: 'LESS_THAN_OR_EQUAL',
          value: 250000,
          explanation: 'Annual family income from all sources must not exceed ₹2.5 Lakh per annum.',
          source: {
            sourceId: 'src_scholarships_gov',
            sourceUrl: 'https://scholarships.gov.in',
            section: 'Income Criteria',
          },
        },
      ],
    },
    benefits: [
      {
        benefitType: BenefitType.FINANCIAL_ASSISTANCE,
        amount: 13500,
        frequency: 'ANNUAL',
        unit: 'INR',
        description: 'Complete non-refundable mandatory fee reimbursement plus monthly academic maintenance allowance.',
      },
    ],
    requiredDocuments: [
      { documentName: 'Caste Certificate (SC/ST)', mandatory: true, description: 'Issued by competent revenue authority.' },
      { documentName: 'Income Certificate', mandatory: true, description: 'Family income certificate not older than 1 year (income <= ₹2.5 lakh).' },
      { documentName: 'College / Institute Admission Fee Receipt', mandatory: true, description: 'Proof of admission in recognized post-matric course.' },
      { documentName: 'Aadhaar Card', mandatory: true, description: 'For Aadhaar-seeded direct benefit transfer.' },
      { documentName: 'Bank Account Passbook', mandatory: true, description: 'Active savings account linked with Aadhaar.' },
    ],
    applicationProcess: [
      'Apply online on the National Scholarship Portal (NSP) at scholarships.gov.in.',
      'Submit verification of academic institution and district welfare officer.',
      'Scholarship disbursed directly to student bank account via DBT.',
    ],
  },
];

export const seedVerifiedSchemes = async (): Promise<void> => {
  try {
    logger.info('Starting verified scheme dataset seeding (Quality-First Target: 15 Verified Schemes)...');

    // 1. Create Ingestion Job Record
    const job = await IngestionJobModel.create({
      jobId: `job_bootstrap_${Date.now()}`,
      type: IngestionJobType.BOOTSTRAP,
      status: IngestionJobStatus.RUNNING,
      startedAt: new Date(),
      recordsProcessed: 0,
      recordsCreated: 0,
      recordsUpdated: 0,
      recordsSkipped: 0,
      errors: [],
    });

    let createdCount = 0;
    let skippedCount = 0;

    // 2. Upsert Verified Sources
    for (const srcData of verifiedSourcesData) {
      await SourceModel.findOneAndUpdate(
        { sourceId: srcData.sourceId },
        { ...srcData },
        { upsert: true, new: true }
      );
    }
    logger.info(`Registered/verified ${verifiedSourcesData.length} official government sources.`);

    // 3. Upsert Verified Schemes & Create Version Snapshots
    for (const schemeItem of verifiedSchemesData) {
      const existingScheme = await SchemeModel.findOne({ schemeCode: schemeItem.schemeCode });

      let schemeDoc = existingScheme;

      if (!existingScheme) {
        schemeDoc = await SchemeModel.create({
          schemeCode: schemeItem.schemeCode,
          name: schemeItem.name,
          shortName: schemeItem.shortName,
          description: schemeItem.description,
          ministry: schemeItem.ministry,
          department: schemeItem.department,
          level: schemeItem.level,
          category: schemeItem.category,
          benefitSummary: schemeItem.benefitSummary,
          languages: schemeItem.languages,
          officialSourceIds: [schemeItem.sourceId],
          status: SchemeStatus.PUBLISHED,
          publishedAt: new Date(),
        });
        createdCount++;
      } else {
        skippedCount++;
      }

      if (schemeDoc) {
        // Upsert Scheme Version 1 (APPROVED & PUBLISHED)
        const versionDoc = await SchemeVersionModel.findOneAndUpdate(
          { schemeId: schemeDoc._id, versionNumber: 1 },
          {
            schemeId: schemeDoc._id,
            versionNumber: 1,
            changeSummary: 'Initial verified official government release',
            eligibility: schemeItem.eligibility,
            benefits: schemeItem.benefits,
            requiredDocuments: schemeItem.requiredDocuments,
            applicationProcess: schemeItem.applicationProcess,
            officialSources: [
              {
                sourceId: schemeItem.sourceId,
                sourceUrl: schemeItem.sourceUrl,
                retrievedAt: new Date().toISOString(),
              },
            ],
            status: SchemeVersionStatus.APPROVED,
            approvedAt: new Date(),
          },
          { upsert: true, new: true }
        );

        schemeDoc.currentVersionId = versionDoc._id as mongoose.Types.ObjectId;
        schemeDoc.status = SchemeStatus.PUBLISHED;
        if (!schemeDoc.publishedAt) schemeDoc.publishedAt = new Date();
        await schemeDoc.save();
      }
    }

    // 4. Complete Ingestion Job Record
    job.status = IngestionJobStatus.COMPLETED;
    job.completedAt = new Date();
    job.recordsProcessed = verifiedSchemesData.length;
    job.recordsCreated = createdCount;
    job.recordsSkipped = skippedCount;
    await job.save();

    logger.info(
      `Successfully seeded verified dataset: ${createdCount} schemes created, ${skippedCount} existing schemes preserved/updated.`
    );
  } catch (error) {
    logger.error('Error seeding verified scheme dataset:', error);
    throw error;
  }
};

if (require.main === module) {
  mongoose
    .connect(env.MONGODB_URI)
    .then(async () => {
      await seedVerifiedSchemes();
      await mongoose.disconnect();
      process.exit(0);
    })
    .catch((err) => {
      logger.error('MongoDB connection error in seedVerifiedSchemes:', err);
      process.exit(1);
    });
}
