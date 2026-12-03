import {
  BenefitType,
  Phase2SchemeInput,
  SchemeActivityStatus,
  SchemeLevel,
  VerificationStatus,
} from '../types';

const VERIFIED_DATE = '2026-12-03';

export const pilotSchemesBatch: Phase2SchemeInput[] = [
  {
    schemeCode: 'SCHEME_PMFBY',
    name: 'Pradhan Mantri Fasal Bima Yojana (PMFBY)',
    shortName: 'PMFBY',
    sectorBucket: 'AGRICULTURE',
    description:
      'Pradhan Mantri Fasal Bima Yojana (PMFBY) is the Government of India flagship crop insurance scheme protecting farmers against financial loss caused by natural calamities, pests, and crop diseases across pre-sowing to post-harvest stages.',
    ministry: 'Ministry of Agriculture and Farmers Welfare',
    department: 'Department of Agriculture and Farmers Welfare',
    level: SchemeLevel.CENTRAL,
    applicableGeography: 'Pan-India (Participating States and Union Territories for notified crops)',
    category: 'Agriculture',
    subCategory: 'Crop Insurance',
    benefitSummary:
      'Comprehensive crop loss insurance at capped farmer premium of 2% (Kharif), 1.5% (Rabi), and 5% (Commercial/Horticultural crops).',
    schemeActivityStatus: SchemeActivityStatus.ACTIVE,
    verificationStatus: VerificationStatus.VERIFIED,
    lastVerifiedAt: VERIFIED_DATE,
    languages: ['en', 'hi'],
    sourceId: 'src_pmfby_gov',
    sourceUrl: 'https://pmfby.gov.in',
    sourceName: 'PMFBY Official Portal',
    sourceAuthority: 'Department of Agriculture and Farmers Welfare, Govt. of India',
    notificationOrGuideline: 'PMFBY Revised Operational Guidelines',
    effectiveFrom: '2016-01-13',
    details: {
      introduction:
        'Launched in January 2016, Pradhan Mantri Fasal Bima Yojana (PMFBY) replaces earlier high-premium insurance programs to provide affordable and comprehensive risk coverage for Indian farmers from sowing until post-harvest.',
      whyIntroduced:
        'Indian agriculture faces heavy vulnerability to drought, unseasonal floods, hailstorms, cyclones, and pest attacks. PMFBY prevents farmers from falling into debt traps after crop failure.',
      objectives: [
        'Provide affordable crop insurance and financial stability to farmers suffering crop loss.',
        'Stabilize farmer incomes so they can continue modern agricultural practices.',
        'Ensure credit flow to the agricultural sector and insulate farmers from production risks.',
      ],
      background:
        'Under PMFBY, the Central and State governments share the actuarial premium subsidy equally (90:10 in North-Eastern states), ensuring farmers pay a minimal fixed premium.',
      launchDate: '2016-01-13',
      implementingMinistry: 'Ministry of Agriculture and Farmers Welfare',
      implementingDepartment: 'Department of Agriculture and Farmers Welfare',
      classification: SchemeLevel.CENTRAL,
      applicableGeography: 'Pan-India (across notified crops and districts in participating states)',
      targetBeneficiaries: ['Landholding Farmers', 'Tenant Farmers', 'Sharecroppers'],
      importantConditions: [
        'Enrollment is voluntary for both loanee and non-loanee farmers.',
        'Crop and village/district must be officially notified by the State Government for the specific Kharif or Rabi season.',
      ],
    },
    eligibility: {
      farmerStatus: true,
      rules: [
        {
          ruleId: 'pmfby_farmer_status',
          field: 'farmerStatus',
          operator: 'EQUALS',
          value: true,
          explanation: 'Applicant must be an active farmer (owner, tenant, or sharecropper) cultivating notified crops.',
          source: { sourceId: 'src_pmfby_gov', sourceUrl: 'https://pmfby.gov.in', section: 'Eligibility Section' },
        },
      ],
      specialConditions: [
        'Must cultivate a notified crop in an area officially notified by the State Government.',
        'Tenant farmers and sharecroppers must furnish valid tenancy agreements or declarations as per state rules.',
      ],
    },
    eligibilityConditions: [
      {
        criterion: 'Beneficiary Status',
        requirement: 'All farmers including landowner cultivators, sharecroppers, and tenant farmers.',
      },
      {
        criterion: 'Notified Crop & Area',
        requirement: 'Crop sown must be notified by the State Government for the respective block/gram panchayat and season.',
      },
      {
        criterion: 'Voluntary Enrollment',
        requirement: 'Enrollment is completely voluntary for both loanee (KCC) and non-loanee farmers.',
        notes: 'Loanee farmers may opt out in writing at their bank branch at least 7 days prior to cutoff date.',
      },
    ],
    benefits: [
      {
        benefitType: BenefitType.INSURANCE,
        description:
          'Full sum insured claim payout on crop failure; farmer premium capped at 2% for Kharif food/oilseed crops, 1.5% for Rabi crops, and 5% for annual commercial/horticultural crops.',
        conditions: ['Remaining actuarial premium subsidized jointly by Central and State Governments.'],
      },
    ],
    benefitsDetail: {
      financialBenefits: [
        'Kharif crops premium capped at maximum 2% of sum insured.',
        'Rabi crops premium capped at maximum 1.5% of sum insured.',
        'Annual commercial and horticultural crops premium capped at 5%.',
        'Localized calamity, prevented sowing, and post-harvest loss (up to 14 days) covered.',
      ],
      nonFinancialBenefits: ['Remote-sensing and smart-technology backed loss assessment via YES-TECH and WINDS.'],
      paymentMethod: 'Direct Benefit Transfer (DBT) directly into the insured farmer Aadhaar-linked bank account.',
      duration: 'Season-wise coverage (Kharif / Rabi / Annual Horticultural).',
      limitsAndExceptions: ['Losses caused by war, nuclear risk, malicious damage, or preventable negligence are excluded.'],
    },
    requiredDocuments: [
      { documentName: 'Aadhaar Card', documentType: 'IDENTITY_DOCUMENT', mandatory: true, description: 'Mandatory for biometric KYC and DBT payout.' },
      { documentName: 'Land Ownership Record (Khata / RoR)', documentType: 'LAND_RECORD', mandatory: true, description: 'Land passbook or revenue extract showing cultivation area.' },
      { documentName: 'Bank Passbook Copy', documentType: 'BANK_DOCUMENT', mandatory: true, description: 'Active Aadhaar-seeded bank account for claim settlement.' },
      { documentName: 'Sowing Certificate / Self-Declaration', documentType: 'FARMER_CERTIFICATE', mandatory: true, description: 'Proof or declaration of notified crop sown.' },
      { documentName: 'Tenancy / Lease Agreement', documentType: 'OTHER', mandatory: false, description: 'Mandatory only for tenant farmers and sharecroppers.' },
    ],
    applicationProcess: [
      'Visit the official PMFBY portal at pmfby.gov.in or your nearest Common Service Centre (CSC) / bank branch before the seasonal cutoff date.',
      'Select Farmer Corner and complete registration using Aadhaar, mobile OTP, and bank account details.',
      'Select State, District, Season (Kharif/Rabi), notified crop, and land survey/khasra number.',
      'Upload land record (RoR/Khata) and sowing certificate, verify calculated farmer premium, and pay online or via CSC.',
      'Retain the generated policy receipt number; report any localized crop damage within 72 hours via the Krishi Rakshak helpline (14447) or Crop Insurance App.',
    ],
    applicationProcessDetail: {
      officialPortalUrl: 'https://pmfby.gov.in',
      onlineSteps: [
        'Open pmfby.gov.in -> Click "Apply for Crop Insurance by Yourself".',
        'Create/login with mobile number and verify Aadhaar e-KYC.',
        'Enter land parcels, crop details, and pay farmer share premium.',
      ],
      offlineSteps: [
        'Visit nearest Common Service Centre (CSC) or Cooperative/Commercial Bank branch with Aadhaar, bank passbook, and land records.',
      ],
      verificationProcedure: 'State agriculture revenue officials and empanelled insurance companies verify land records and crop cutting experiments (CCE).',
      applicationTracking: 'Track policy and claim status on pmfby.gov.in -> Application Status using Application/Policy ID.',
      supportChannels: { helpline: '14447 (Krishi Rakshak)', email: 'help.agri-insurance@gov.in' },
    },
    faqs: [
      {
        question: 'Is PMFBY mandatory for farmers taking Kisan Credit Card (KCC) loans?',
        answer: 'No. Since Kharif 2020, PMFBY enrollment has been made completely voluntary for all farmers, including KCC loanee farmers.',
      },
      {
        question: 'How soon must a farmer report localized calamity damage like hailstorm or inundation?',
        answer: 'Farmers should report localized crop damage within 72 hours through the Crop Insurance mobile app, CSC, bank, or toll-free helpline 14447.',
      },
      {
        question: 'Can tenant farmers or sharecroppers apply under PMFBY?',
        answer: 'Yes. Tenant farmers and sharecroppers cultivating notified crops in notified areas are eligible if they submit valid tenancy documents as specified by the State Government.',
      },
    ],
    translations: {
      hi: {
        name: 'प्रधानमंत्री फसल बीमा योजना (PMFBY)',
        shortName: 'PMFBY',
        description: 'प्रधानमंत्री फसल बीमा योजना भारत सरकार की प्रमुख फसल बीमा योजना है जो किसानों को प्राकृतिक आपदाओं, कीटों और रोगों से होने वाले फसल नुकसान से वित्तीय सुरक्षा प्रदान करती है।',
        benefitSummary: 'खरीफ फसलों पर अधिकतम 2%, रबी पर 1.5% और वाणिज्यिक फसलों पर 5% प्रीमियम पर पूर्ण फसल बीमा सुरक्षा।',
      },
    },
  },
  {
    schemeCode: 'SCHEME_KCC',
    name: 'Kisan Credit Card (KCC) Scheme',
    shortName: 'KCC',
    sectorBucket: 'AGRICULTURE',
    description:
      'The Kisan Credit Card (KCC) Scheme provides farmers, fishermen, and animal husbandry farmers with timely, flexible short-term institutional credit for crop cultivation, post-harvest expenses, and working capital needs with interest subvention.',
    ministry: 'Ministry of Agriculture and Farmers Welfare',
    department: 'Department of Agriculture and Farmers Welfare / DFS',
    level: SchemeLevel.CENTRAL,
    applicableGeography: 'Pan-India (All Scheduled Commercial Banks, RRBs, and Cooperative Banks)',
    category: 'Agriculture',
    subCategory: 'Agricultural Credit',
    benefitSummary:
      'Short-term crop and allied credit up to ₹3 lakh at effective 4% annual interest (after 3% prompt repayment incentive) plus collateral-free limit up to ₹1.60 lakh.',
    schemeActivityStatus: SchemeActivityStatus.ACTIVE,
    verificationStatus: VerificationStatus.VERIFIED,
    lastVerifiedAt: VERIFIED_DATE,
    languages: ['en', 'hi'],
    sourceId: 'src_agricoop_kcc',
    sourceUrl: 'https://agriwelfare.gov.in',
    sourceName: 'Kisan Credit Card / Agriwelfare Portal',
    sourceAuthority: 'Ministry of Agriculture & Farmers Welfare and RBI',
    notificationOrGuideline: 'RBI Master Circular - Kisan Credit Card Scheme',
    effectiveFrom: '1998-08-01',
    details: {
      introduction:
        'Introduced by NABARD and RBI in 1998 and later extended to fisheries and animal husbandry farmers in 2019, KCC ensures farmers do not rely on informal moneylenders for seasonal cultivation funds.',
      whyIntroduced:
        'Small and marginal farmers require timely capital before sowing for seeds, fertilizers, labor, and equipment maintenance without burdensome banking procedures.',
      objectives: [
        'Deliver single-window revolving credit for crop production, maintenance, and allied farming activities.',
        'Provide subsidized interest rates under the Modified Interest Subvention Scheme (MISS).',
        'Reduce dependence on high-interest informal rural lenders.',
      ],
      background:
        'Under the Modified Interest Subvention Scheme, short-term crop loans up to ₹3 lakh receive 1.5% interest subvention to banks and an extra 3% prompt repayment incentive, bringing effective farmer interest down to 4% per annum.',
      launchDate: '1998-08-01',
      implementingMinistry: 'Ministry of Agriculture and Farmers Welfare',
      implementingDepartment: 'Department of Agriculture and Farmers Welfare',
      classification: SchemeLevel.CENTRAL,
      applicableGeography: 'Pan-India',
      targetBeneficiaries: ['Farmers', 'Tenant Farmers', 'Sharecroppers', 'SHGs / Joint Liability Groups', 'Dairy & Fisheries Farmers'],
      importantConditions: [
        'Revolving cash credit validity is 5 years with annual limit review.',
        'Effective 4% interest rate applies to loans up to ₹3 lakh repaid within the due date.',
      ],
    },
    eligibility: {
      farmerStatus: true,
      rules: [
        {
          ruleId: 'kcc_farmer_status',
          field: 'farmerStatus',
          operator: 'EQUALS',
          value: true,
          explanation: 'Applicant must be an individual/joint cultivator, tenant farmer, oral lessee, or animal husbandry/fisheries farmer.',
          source: { sourceId: 'src_agricoop_kcc', sourceUrl: 'https://agriwelfare.gov.in', section: 'KCC Eligibility' },
        },
      ],
      specialConditions: [
        'PM-KISAN beneficiaries can avail streamlined 1-page KCC sanction through banks.',
        'Joint Liability Groups (JLGs) and SHGs of tenant farmers are eligible.',
      ],
    },
    eligibilityConditions: [
      { criterion: 'Cultivator / Allied Farmer', requirement: 'Owner cultivators, tenant farmers, sharecroppers, dairy/poultry farmers, and inland/marine fishermen.' },
      { criterion: 'Age Requirement', requirement: 'Generally 18 to 75 years (borrower over 60 requires a legal heir co-borrower as per bank norms).' },
    ],
    benefits: [
      {
        benefitType: BenefitType.CREDIT_LOAN,
        amount: 300000,
        frequency: 'ANNUAL',
        unit: 'INR',
        description: 'Short-term crop loans up to ₹3 lakh at 7% nominal interest with 3% Prompt Repayment Incentive (effective 4% p.a.).',
        conditions: ['Collateral-free loan limit up to ₹1.60 lakh (₹2 lakh per RBI revised circular where applicable).'],
      },
    ],
    benefitsDetail: {
      financialBenefits: [
        'Effective 4% p.a. interest rate up to ₹3 lakh on timely repayment.',
        'Collateral-free agricultural credit up to ₹1.60 lakh (extended to ₹3 lakh for tie-up recovery arrangements).',
        'ATM-enabled RuPay Kisan Credit Card for flexible withdrawal.',
      ],
      nonFinancialBenefits: ['Simplified 14-day bank sanction timeline for PM-KISAN verified farmers.'],
      paymentMethod: 'Revolving cash credit account accessed via RuPay Debit Card / bank branch.',
      duration: '5-year card validity subject to annual renewal.',
      limitsAndExceptions: ['Prompt Repayment Incentive (3%) is forfeited if the loan becomes overdue beyond the harvest/repayment due date.'],
    },
    requiredDocuments: [
      { documentName: 'Filled KCC Application Form', documentType: 'OTHER', mandatory: true, description: 'Available at bank branches or PM-KISAN portal.' },
      { documentName: 'Aadhaar Card / Identity Proof', documentType: 'IDENTITY_DOCUMENT', mandatory: true, description: 'Aadhaar, PAN, or Voter ID.' },
      { documentName: 'Land Holding / Tenancy Proof', documentType: 'LAND_RECORD', mandatory: true, description: 'Revenue land records (Khata/Khasra) or certified lease/fisheries license.' },
      { documentName: 'Passport Size Photographs', documentType: 'OTHER', mandatory: true, description: 'Two recent passport-size photographs.' },
    ],
    applicationProcess: [
      'Download the KCC application form from your bank website, pmkisan.gov.in (for PM-KISAN beneficiaries), or obtain it from your nearest bank branch / CSC.',
      'Attach identity proof, address proof, passport photographs, and certified land cultivation / animal husbandry records.',
      'Submit the application to a Scheduled Commercial Bank, Regional Rural Bank (RRB), or District Cooperative Bank branch serving your village.',
      'Bank verifies land records and scale of finance, sanctions the credit limit (typically within 14 days for complete PM-KISAN applications), and issues a RuPay KCC card.',
    ],
    applicationProcessDetail: {
      officialPortalUrl: 'https://agriwelfare.gov.in',
      onlineSteps: [
        'Apply via JanSamarth / participating public sector bank KCC digital journeys or CSC centers.',
      ],
      offlineSteps: [
        'Submit completed KCC form and land records at the nearest Rural/Commercial/Cooperative Bank branch.',
      ],
      verificationProcedure: 'Branch verifies land ownership/cultivation status with revenue records and CIBIL/repayment history.',
      applicationTracking: 'Track via bank branch acknowledgement number or JanSamarth portal if applied digitally.',
      supportChannels: { helpline: '155261 (PM-KISAN / KCC Helpline)' },
    },
    faqs: [
      {
        question: 'Can dairy farmers and fishermen get a Kisan Credit Card?',
        answer: 'Yes. Since 2019, the Government of India extended KCC benefits to animal husbandry, dairy, poultry, and fisheries farmers for working capital up to ₹2 lakh with interest subvention.',
      },
      {
        question: 'Is collateral security required for a small KCC loan?',
        answer: 'No collateral security or margin is required for KCC agricultural loans up to ₹1.60 lakh as per RBI guidelines.',
      },
      {
        question: 'How does the 4% effective interest rate work?',
        answer: 'Banks charge 7% annual interest up to ₹3 lakh; farmers who repay within the prescribed due date receive an additional 3% Prompt Repayment Incentive, making the net rate 4% per annum.',
      },
    ],
    translations: {
      hi: {
        name: 'किसान क्रेडिट कार्ड (KCC) योजना',
        shortName: 'KCC',
        description: 'किसान क्रेडिट कार्ड योजना किसानों, पशुपालकों और मछुआरों को खेती, बीज, उर्वरक और कृषि संबंधी जरूरतों के लिए समय पर और सस्ती ब्याज दर पर संस्थागत ऋण उपलब्ध कराती है।',
        benefitSummary: '₹3 लाख तक का अल्पकालिक कृषि ऋण समय पर चुकाने पर प्रभावी 4% वार्षिक ब्याज दर और ₹1.60 लाख तक बिना गारंटी ऋण।',
      },
    },
  },
  {
    schemeCode: 'SCHEME_PMBJP',
    name: 'Pradhan Mantri Bhartiya Janaushadhi Pariyojana (PMBJP)',
    shortName: 'PMBJP (Jan Aushadhi)',
    sectorBucket: 'HEALTHCARE',
    description:
      'Pradhan Mantri Bhartiya Janaushadhi Pariyojana (PMBJP) provides high-quality, NABL-tested generic medicines and surgical items at 50% to 80% lower prices than branded equivalents through dedicated Jan Aushadhi Kendras across India.',
    ministry: 'Ministry of Chemicals and Fertilizers',
    department: 'Department of Pharmaceuticals',
    level: SchemeLevel.CENTRAL,
    applicableGeography: 'Pan-India (Over 13,000+ Jan Aushadhi Kendras across all districts)',
    category: 'Healthcare',
    subCategory: 'Affordable Medicines',
    benefitSummary:
      'Quality generic medicines at 50%–80% lower prices for all citizens, plus ₹5 lakh–₹7 lakh financial incentive for entrepreneurs opening Jan Aushadhi Kendras.',
    schemeActivityStatus: SchemeActivityStatus.ACTIVE,
    verificationStatus: VerificationStatus.VERIFIED,
    lastVerifiedAt: VERIFIED_DATE,
    languages: ['en', 'hi'],
    sourceId: 'src_janaushadhi_gov',
    sourceUrl: 'https://janaushadhi.gov.in',
    sourceName: 'PMBJP Official Portal',
    sourceAuthority: 'Pharmaceuticals & Medical Devices Bureau of India (PMBI)',
    notificationOrGuideline: 'PMBJP Operational Guidelines - Dept. of Pharmaceuticals',
    effectiveFrom: '2008-11-01',
    details: {
      introduction:
        'Administered by the Pharmaceuticals & Medical Devices Bureau of India (PMBI), PMBJP brings down out-of-pocket medical expenditure by supplying over 2,000+ quality generic medicines and 300+ surgical products at subsidized rates.',
      whyIntroduced:
        'High prices of branded medicines push millions of Indian families into financial hardship during chronic or acute illnesses.',
      objectives: [
        'Ensure universal access to quality generic medicines at 50% to 80% lower cost.',
        'Educate citizens that generic medicines possess identical efficacy and safety as expensive branded counterparts.',
        'Generate sustainable self-employment by enabling pharmacists and entrepreneurs to open Jan Aushadhi Kendras.',
      ],
      background:
        'Rebranded and expanded in 2015–16, every batch of Jan Aushadhi medicines undergoes mandatory quality testing at NABL-accredited laboratories before distribution.',
      launchDate: '2008-11-01',
      implementingMinistry: 'Ministry of Chemicals and Fertilizers',
      implementingDepartment: 'Department of Pharmaceuticals',
      classification: SchemeLevel.CENTRAL,
      applicableGeography: 'Pan-India',
      targetBeneficiaries: ['All Citizens (Buyers)', 'Registered Pharmacists / Entrepreneurs / NGOs (Kendra Operators)'],
      importantConditions: [
        'All citizens can buy medicines directly over the counter or with a valid medical prescription without any income or caste barrier.',
        'Kendra operators require a D.Pharma / B.Pharma registration (or employ a registered pharmacist).',
      ],
    },
    eligibility: {
      rules: [
        {
          ruleId: 'pmbjp_universal_citizen',
          field: 'residency',
          operator: 'EQUALS',
          value: 'Indian',
          explanation: 'Any citizen of India can purchase affordable generic medicines from any Jan Aushadhi Kendra.',
          source: { sourceId: 'src_janaushadhi_gov', sourceUrl: 'https://janaushadhi.gov.in', section: 'Citizen Access' },
        },
      ],
      specialConditions: [
        'No income ceiling or ration card required to purchase medicines at Jan Aushadhi Kendras.',
        'Opening a Jan Aushadhi Kendra requires minimum 120 sq. ft. commercial space and a registered pharmacist.',
      ],
    },
    eligibilityConditions: [
      { criterion: 'Medicine Buyers', requirement: 'Open universally to every resident/patient across India; carry doctor prescription for prescription drugs.' },
      { criterion: 'Kendra Applicants', requirement: 'Individual D.Pharma/B.Pharma holders, NGOs, charitable institutions, or entrepreneurs employing a registered pharmacist.' },
    ],
    benefits: [
      {
        benefitType: BenefitType.SUBSIDY,
        description: '50% to 80% price savings compared to average market prices of branded medicines across over 2,000+ drugs and 300+ surgicals.',
      },
      {
        benefitType: BenefitType.FINANCIAL_ASSISTANCE,
        amount: 500000,
        frequency: 'ONE_TIME',
        unit: 'INR',
        description: 'Up to ₹5 lakh incentive (15% of monthly purchases capped at ₹15,000/month) plus ₹2 lakh one-time IT/furniture grant for SC/ST/Women/Divyang/NER Kendra owners.',
      },
    ],
    benefitsDetail: {
      financialBenefits: [
        '50% to 80% retail discount on essential cardiac, diabetic, oncology, and antibiotic medicines.',
        'Up to ₹5 lakh incentive + ₹2 lakh additional special-category grant for new Kendra operators.',
      ],
      nonFinancialBenefits: ['Jan Aushadhi Suvidha sanitary napkins available at ₹1 per pad.'],
      paymentMethod: 'Over-the-counter purchase for citizens; monthly DBT reimbursement for Kendra incentives.',
      duration: 'Ongoing.',
    },
    requiredDocuments: [
      { documentName: 'Doctor Prescription (for Rx Drugs)', documentType: 'OTHER', mandatory: false, description: 'Required when purchasing Schedule H prescription medicines.' },
      { documentName: 'Aadhaar & PAN Card (Kendra Applicants)', documentType: 'IDENTITY_DOCUMENT', mandatory: true, description: 'Identity documents required for opening a Kendra.' },
      { documentName: 'Pharmacist Registration Certificate', documentType: 'OTHER', mandatory: true, description: 'State Pharmacy Council license required for Kendra applicants.' },
    ],
    applicationProcess: [
      'For Citizens buying medicines: Locate your nearest Kendra via the Jan Aushadhi Sugam mobile app or janaushadhi.gov.in and purchase generic medicines with your doctor prescription.',
      'For Entrepreneurs opening a Kendra: Visit janaushadhi.gov.in -> Apply for Kendra.',
      'Register online with Aadhaar, PAN, shop rent/ownership agreement (120 sq. ft.), and pharmacist certificate.',
      'Pay nominal non-refundable application fee (₹5,000; waived for SC/ST/Women/Divyang/Aspirational districts) and await PMBI approval and drug code issuance.',
    ],
    applicationProcessDetail: {
      officialPortalUrl: 'https://janaushadhi.gov.in',
      onlineSteps: ['Search nearby Kendras or apply for a new franchise online at janaushadhi.gov.in.'],
      offlineSteps: ['Walk into any Pradhan Mantri Bhartiya Janaushadhi Kendra with your prescription.'],
      verificationProcedure: 'PMBI conducts site verification and Pharmacist State Council registration checks before issuing Kendra Drug License.',
      applicationTracking: 'Track Kendra application at janaushadhi.gov.in.',
      supportChannels: { helpline: '1800-180-8080 (Toll Free)' },
    },
    faqs: [
      {
        question: 'Do I need an Aadhaar card or BPL card to buy cheap medicines at a Jan Aushadhi Kendra?',
        answer: 'No. Jan Aushadhi Kendras serve all citizens equally regardless of income or card status. Simply visit the store with your prescription.',
      },
      {
        question: 'Are Jan Aushadhi generic medicines as effective as branded medicines?',
        answer: 'Yes. Every medicine supplied by PMBI is procured only from WHO-GMP certified manufacturers and tested in NABL-accredited labs for safety and potency.',
      },
      {
        question: 'What is the cost of Jan Aushadhi Suvidha sanitary napkins?',
        answer: 'Oxo-biodegradable Jan Aushadhi Suvidha sanitary napkins are sold at ₹1 per pad across all Kendras.',
      },
    ],
    translations: {
      hi: {
        name: 'प्रधानमंत्री भारतीय जनऔषधि परियोजना (PMBJP)',
        shortName: 'जनऔषधि परियोजना',
        description: 'प्रधानमंत्री भारतीय जनऔषधि परियोजना के तहत देश भर के जनऔषधि केंद्रों पर ब्रांडेड दवाओं की तुलना में 50% से 80% कम कीमत पर गुणवत्तापूर्ण जेनेरिक दवाएं उपलब्ध कराई जाती हैं।',
        benefitSummary: 'सभी नागरिकों को 50% से 80% सस्ती गुणवत्तापूर्ण जेनेरिक दवाएं और ₹1 प्रति पैड की दर से सैनिटरी नैपकिन।',
      },
    },
  },
  {
    schemeCode: 'SCHEME_PMAY_GRAMIN',
    name: 'Pradhan Mantri Awaas Yojana - Gramin (PMAY-G)',
    shortName: 'PMAY-Gramin',
    sectorBucket: 'HOUSING_UTILITIES',
    description:
      'Pradhan Mantri Awaas Yojana - Gramin (PMAY-G) is the rural housing flagship mission of the Ministry of Rural Development providing direct financial assistance to houseless rural families and those living in kutcha or dilapidated houses to construct a pucca house with basic amenities.',
    ministry: 'Ministry of Rural Development',
    department: 'Department of Rural Development',
    level: SchemeLevel.CENTRAL,
    applicableGeography: 'Pan-India (Rural Areas excluding Chandigarh and Delhi rural pockets)',
    category: 'Housing',
    subCategory: 'Rural Housing',
    benefitSummary:
      'Direct unit financial assistance of ₹1,20,000 in plain areas and ₹1,30,000 in hilly/difficult/IAP areas, plus ₹12,000 toilet support and 90–95 days MGNREGA wages.',
    schemeActivityStatus: SchemeActivityStatus.ACTIVE,
    verificationStatus: VerificationStatus.VERIFIED,
    lastVerifiedAt: VERIFIED_DATE,
    languages: ['en', 'hi'],
    sourceId: 'src_pmayg_nic',
    sourceUrl: 'https://pmayg.nic.in',
    sourceName: 'PMAY-G AwaasSoft Portal',
    sourceAuthority: 'Ministry of Rural Development, Govt. of India',
    notificationOrGuideline: 'PMAY-G Framework for Implementation',
    effectiveFrom: '2016-04-01',
    details: {
      introduction:
        'Restructured from the former Indira Awaas Yojana in April 2016, PMAY-G targets "Housing for All" in rural India by providing pucca homes of minimum 25 sq. meters including a hygienic cooking space.',
      whyIntroduced:
        'Millions of rural low-income families live in temporary mud/thatch shelters unsafe against monsoons, heatwaves, and health hazards.',
      objectives: [
        'Provide pucca houses with basic sanitation, drinking water, electricity, and LPG convergence to eligible rural households.',
        'Ensure transparent selection using SECC 2011 and Awaas+ surveys ratified by Gram Sabhas.',
        'Empower beneficiaries with mason training and geo-tagged DBT tranche disbursements.',
      ],
      background:
        'Financial assistance is shared 60:40 between Centre and States in plain areas (90:10 in North-Eastern and Himalayan states).',
      launchDate: '2016-04-01',
      implementingMinistry: 'Ministry of Rural Development',
      implementingDepartment: 'Department of Rural Development',
      classification: SchemeLevel.CENTRAL,
      applicableGeography: 'All rural areas across India',
      targetBeneficiaries: ['Houseless Rural Families', 'Kutcha House Occupants (0/1/2 room)', 'SC/ST & Vulnerable Rural Households'],
      importantConditions: [
        'Households already owning a pucca house or owning motorized 2/3/4 wheelers, mechanized farm equipment, or earning over exclusion thresholds under SECC are excluded.',
        'Minimum constructed area must be 25 sq. meters.',
      ],
    },
    eligibility: {
      residency: ['Rural'],
      rules: [
        {
          ruleId: 'pmayg_rural_residency',
          field: 'residency',
          operator: 'EQUALS',
          value: 'Rural',
          explanation: 'Beneficiary family must reside in a rural area and feature on the Gram Sabha verified SECC/Awaas+ priority list.',
          source: { sourceId: 'src_pmayg_nic', sourceUrl: 'https://pmayg.nic.in', section: 'Eligibility & Selection' },
        },
      ],
      specialConditions: [
        'Prioritization verified by Gram Sabha from SECC 2011 / Awaas+ housing deprivation database.',
        'House allotment prioritized in the name of the female head or jointly with husband.',
      ],
    },
    eligibilityConditions: [
      { criterion: 'Rural Residence & Deprivation', requirement: 'Houseless families or households living in 0, 1, or 2-room kutcha wall and kutcha roof houses in rural areas.' },
      { criterion: 'SECC / Awaas+ Inclusion', requirement: 'Must appear in the Gram Sabha-verified SECC 2011 or Awaas+ Permanent Wait List.' },
      { criterion: 'Automatic Exclusion Rules', requirement: 'Must not already own a pucca house, motorized vehicle, or have any family member in government service paying income tax.' },
    ],
    benefits: [
      {
        benefitType: BenefitType.FINANCIAL_ASSISTANCE,
        amount: 120000,
        frequency: 'ONE_TIME',
        unit: 'INR',
        description: '₹1,20,000 unit assistance in plain areas and ₹1,30,000 in hilly/difficult/North-Eastern/IAP areas, released in installments via DBT.',
      },
      {
        benefitType: BenefitType.SUBSIDY,
        amount: 12000,
        frequency: 'ONE_TIME',
        unit: 'INR',
        description: 'Additional ₹12,000 for individual household toilet construction under SBM-G plus 90–95 person-days of unskilled labor wages under MGNREGA.',
      },
    ],
    benefitsDetail: {
      financialBenefits: [
        '₹1,20,000 in plain areas / ₹1,30,000 in hilly & difficult regions.',
        '₹12,000 convergent assistance for toilet construction.',
        '90–95 days of MGNREGA wage payment for house construction.',
        'Optional institutional housing loan up to ₹70,000 at subsidized rate.',
      ],
      paymentMethod: 'Aadhaar-linked DBT via PFMS in 3–4 construction-linked installments verified by AwaasApp geo-tagging.',
      duration: 'One-time house construction cycle (target completion within 12 months).',
    },
    requiredDocuments: [
      { documentName: 'Aadhaar Card & Consent', documentType: 'IDENTITY_DOCUMENT', mandatory: true, description: 'Mandatory for beneficiary verification.' },
      { documentName: 'MGNREGA Job Card', documentType: 'OTHER', mandatory: true, description: 'Required to avail 90–95 person-days wage convergence.' },
      { documentName: 'Bank Passbook Account Details', documentType: 'BANK_DOCUMENT', mandatory: true, description: 'Active Aadhaar-seeded savings account.' },
      { documentName: 'Swachh Bharat Mission (SBM) Number', documentType: 'OTHER', mandatory: false, description: 'Required for ₹12,000 toilet convergence if not already constructed.' },
      { documentName: 'Affidavit / Declaration of Non-Pucca House', documentType: 'OTHER', mandatory: true, description: 'Self-declaration confirming household does not own a pucca house.' },
    ],
    applicationProcess: [
      'Check if your household name appears in the Gram Sabha-verified SECC 2011 or Awaas+ Permanent Wait List via pmayg.nic.in (Stakeholders -> IAY/PMAYG Beneficiary) or at the Gram Panchayat office.',
      'If eligible and omitted, contact your Gram Panchayat Secretary or Block Development Officer (BDO) during Awaas+ survey windows for Gram Sabha inclusion.',
      'Once prioritized, Panchayat/Block officials register your Aadhaar, bank account, and MGNREGA job card on the AwaasSoft portal.',
      'Upload geo-tagged site photographs via AwaasApp at foundation, lintel, roof, and completion stages to trigger DBT installment transfers.',
    ],
    applicationProcessDetail: {
      officialPortalUrl: 'https://pmayg.nic.in',
      onlineSteps: ['Verify beneficiary wait-list inclusion and installment tracking at pmayg.nic.in using Registration Number.'],
      offlineSteps: ['Contact Gram Panchayat Sachiv or Block Development Officer (BDO) for SECC/Awaas+ verification and registration.'],
      verificationProcedure: 'Gram Sabha resolution followed by Block-level geo-tagged inspection through AwaasApp.',
      applicationTracking: 'Track installment release and inspection status on pmayg.nic.in -> AwaasSoft -> FTO Tracking.',
      supportChannels: { helpline: '1800-11-6446 (PMAY-G Toll Free)' },
    },
    faqs: [
      {
        question: 'Can a rural resident apply individually online for PMAY-G?',
        answer: 'No. PMAY-G beneficiaries are not selected via open individual forms; they are identified from the SECC 2011 and Awaas+ surveys and verified by the Gram Sabha.',
      },
      {
        question: 'In whose name is the PMAY-G house sanctioned?',
        answer: 'Allotment is preferably made in the name of the female head of the household or jointly in the names of husband and wife, except where there is no adult female member.',
      },
      {
        question: 'How much assistance is given in plain vs hilly areas?',
        answer: 'Plain areas receive ₹1,20,000, while hilly, North-Eastern, difficult areas, J&K, Ladakh, and IAP districts receive ₹1,30,000.',
      },
    ],
    translations: {
      hi: {
        name: 'प्रधानमंत्री आवास योजना - ग्रामीण (PMAY-G)',
        shortName: 'PMAY-ग्रामीण',
        description: 'प्रधानमंत्री आवास योजना - ग्रामीण के अंतर्गत ग्रामीण क्षेत्रों के बेघर या कच्चे मकानों में रहने वाले गरीब परिवारों को बुनियादी सुविधाओं युक्त पक्का घर बनाने के लिए सीधी आर्थिक सहायता दी जाती है।',
        benefitSummary: 'मैदानी क्षेत्रों में ₹1,20,000 और पहाड़ी क्षेत्रों में ₹1,30,000 की सहायता, साथ में शौचालय के लिए ₹12,000 और मनरेगा मजदूरी।',
      },
    },
  },
  {
    schemeCode: 'SCHEME_PM_UY',
    name: 'Pradhan Mantri Ujjwala Yojana 2.0 (PMUY)',
    shortName: 'Ujjwala Yojana 2.0',
    sectorBucket: 'WOMEN_CHILD',
    description:
      'Pradhan Mantri Ujjwala Yojana 2.0 provides deposit-free LPG cooking gas connections along with a free first refill and hotplate stove to adult women from economically weaker, BPL, SC/ST, and migrant households across India.',
    ministry: 'Ministry of Petroleum and Natural Gas',
    department: 'Ministry of Petroleum and Natural Gas',
    level: SchemeLevel.CENTRAL,
    applicableGeography: 'Pan-India (All States and Union Territories)',
    category: 'Women & Child Welfare',
    subCategory: 'Clean Cooking Fuel',
    benefitSummary:
      'Deposit-free LPG connection with ₹1,600 support, free first LPG cylinder refill and stove, plus ₹300 per 14.2kg cylinder targeted refill subsidy.',
    schemeActivityStatus: SchemeActivityStatus.ACTIVE,
    verificationStatus: VerificationStatus.VERIFIED,
    lastVerifiedAt: VERIFIED_DATE,
    languages: ['en', 'hi'],
    sourceId: 'src_pmuy_gov',
    sourceUrl: 'https://www.pmuy.gov.in',
    sourceName: 'PMUY Official Portal',
    sourceAuthority: 'Ministry of Petroleum and Natural Gas, Govt. of India',
    notificationOrGuideline: 'Ujjwala 2.0 Official Guidelines',
    effectiveFrom: '2021-08-10',
    details: {
      introduction:
        'Originally launched in May 2016 and expanded as Ujjwala 2.0 in August 2021, PMUY eliminates indoor air pollution from firewood and coal by providing clean LPG connections directly in the name of adult women.',
      whyIntroduced:
        'Smoke from traditional chulhas causes severe respiratory and eye diseases among rural women and children while consuming hours in firewood collection.',
      objectives: [
        'Protect women and children health by replacing hazardous solid fuels with clean LPG cooking fuel.',
        'Empower adult women by issuing LPG connections solely in their name.',
        'Allow migrant families to access deposit-free connections using a simplified self-declaration without local address proof.',
      ],
      background:
        'Beneficiaries receive cash assistance of ₹1,600 for a 14.2kg cylinder connection (or ₹1,150 for 5kg), plus free first refill and stove under Ujjwala 2.0.',
      launchDate: '2021-08-10',
      implementingMinistry: 'Ministry of Petroleum and Natural Gas',
      implementingDepartment: 'Oil Marketing Companies (IOCL, BPCL, HPCL)',
      classification: SchemeLevel.CENTRAL,
      applicableGeography: 'Pan-India',
      targetBeneficiaries: ['Adult Women (18+ years) in Poor / BPL / SC / ST / Antyodaya / Migrant Households'],
      importantConditions: [
        'Applicant must be an adult woman aged 18 years or above.',
        'Household must NOT already possess any other LPG connection from any OMC.',
      ],
    },
    eligibility: {
      minAge: 18,
      gender: ['Female'],
      rules: [
        {
          ruleId: 'pmuy_gender',
          field: 'gender',
          operator: 'EQUALS',
          value: 'Female',
          explanation: 'Connection is strictly issued in the name of an adult woman.',
          source: { sourceId: 'src_pmuy_gov', sourceUrl: 'https://www.pmuy.gov.in', section: 'Eligibility Criteria' },
        },
        {
          ruleId: 'pmuy_age',
          field: 'age',
          operator: 'GREATER_THAN_OR_EQUAL',
          value: 18,
          explanation: 'Woman applicant must have attained 18 years of age.',
          source: { sourceId: 'src_pmuy_gov', sourceUrl: 'https://www.pmuy.gov.in', section: 'Eligibility Criteria' },
        },
      ],
      specialConditions: [
        'Must belong to SC, ST, PMAY-G, AAY, Most Backward Classes, Tea Garden Tribes, Forest Dwellers, SECC poor, or 14-point deprivation household.',
        'No existing LPG connection should exist in the same household.',
      ],
    },
    eligibilityConditions: [
      { criterion: 'Age & Gender', requirement: 'Adult woman aged 18 years or above.' },
      { criterion: 'Household Category', requirement: 'Must belong to eligible socio-economic category (AAY, SC/ST, PMAY-G, MBC, Tea/Ex-Tea Garden, Forest Dwellers, Islands/River Islands, or poor household as per 14-point declaration).' },
      { criterion: 'Single Connection Rule', requirement: 'No other member in the household should hold an active LPG connection.' },
    ],
    benefits: [
      {
        benefitType: BenefitType.SUBSIDY,
        amount: 1600,
        frequency: 'ONE_TIME',
        unit: 'INR',
        description: '₹1,600 government assistance for security deposit, pressure regulator, Suraksha hose, and DGCC booklet plus free first refill and hotplate under Ujjwala 2.0.',
      },
      {
        benefitType: BenefitType.SUBSIDY,
        amount: 300,
        frequency: 'PER_REFILL',
        unit: 'INR',
        description: 'Targeted LPG refill subsidy of ₹300 per 14.2 kg cylinder (up to 12 refills/year) credited directly via DBT.',
      },
    ],
    benefitsDetail: {
      financialBenefits: [
        'Zero security deposit for 14.2 kg or 5 kg LPG cylinder.',
        'Free first refill and gas stove under Ujjwala 2.0.',
        '₹300 per cylinder targeted subsidy directly to bank account.',
      ],
      paymentMethod: 'Connection subsidy adjusted directly via OMC distributor; refill subsidy via DBT.',
      duration: 'One-time connection benefit; ongoing annual refill subsidy.',
    },
    requiredDocuments: [
      { documentName: 'Aadhaar Card (e-KYC)', documentType: 'IDENTITY_DOCUMENT', mandatory: true, description: 'Mandatory for woman applicant e-KYC and de-duplication.' },
      { documentName: 'Ration Card / Family Composition Document', documentType: 'RESIDENCE_CERTIFICATE', mandatory: true, description: 'State Ration Card or self-declaration of family members for migrants.' },
      { documentName: 'Bank Account Passbook & IFSC', documentType: 'BANK_DOCUMENT', mandatory: true, description: 'Active savings account of applicant for DBT refill subsidy.' },
      { documentName: 'Category Proof / SECC / 14-Point Declaration', documentType: 'CASTE_CERTIFICATE', mandatory: true, description: 'Documentary proof or signed poor-household declaration.' },
    ],
    applicationProcess: [
      'Visit pmuy.gov.in and click "Apply for New Ujjwala 2.0 Connection" to select Indane, Bharatgas, or HP Gas.',
      'Fill in Aadhaar number, mobile OTP verification, and select your nearby LPG distributor.',
      'Submit Aadhaar, Ration Card (or Migrant Self-Declaration), Bank Passbook, and signed Ujjwala 2.0 KYC form online or directly at the distributor agency.',
      'After de-duplication clearance against OMC databases, the distributor issues and installs your deposit-free LPG connection with free stove and first cylinder.',
    ],
    applicationProcessDetail: {
      officialPortalUrl: 'https://www.pmuy.gov.in',
      onlineSteps: [
        'Go to pmuy.gov.in -> Apply for New Ujjwala 2.0 Connection -> Choose OMC (Indane / HP / Bharatgas) -> Complete e-KYC.',
      ],
      offlineSteps: [
        'Submit filled Ujjwala 2.0 KYC form and copies of Aadhaar, bank passbook, and Ration card at the nearest LPG distributorship.',
      ],
      verificationProcedure: 'Automated de-duplication check across IOCL, BPCL, and HPCL databases to ensure one connection per household.',
      applicationTracking: 'Track KYC application via OMC portal or distributor reference number.',
      supportChannels: { helpline: '1800-266-6696 (Ujjwala Helpline) / 1906 (LPG Emergency)' },
    },
    faqs: [
      {
        question: 'Do migrant families need a local address proof for Ujjwala 2.0?',
        answer: 'No. Under Ujjwala 2.0, migrant applicants do not have to submit ration cards or local address proofs; a self-declaration for both family declaration and proof of address is accepted.',
      },
      {
        question: 'Can an unmarried adult woman apply for Ujjwala Yojana?',
        answer: 'Yes, any adult woman aged 18 years or above meeting the eligible poor household criteria with no existing LPG connection in the household can apply.',
      },
      {
        question: 'Is the gas stove completely free under Ujjwala 2.0?',
        answer: 'Yes. Along with deposit-free cylinder connection, Ujjwala 2.0 provides the first LPG refill and hotplate (stove) free of cost to beneficiaries.',
      },
    ],
    translations: {
      hi: {
        name: 'प्रधानमंत्री उज्ज्वला योजना 2.0 (PMUY)',
        shortName: 'उज्ज्वला योजना 2.0',
        description: 'प्रधानमंत्री उज्ज्वला योजना 2.0 के अंतर्गत गरीब, बीपीएल, एससी/एसटी और प्रवासी परिवारों की वयस्क महिलाओं को बिना सिक्योरिटी डिपॉजिट के मुफ्त एलपीजी गैस कनेक्शन, पहला रिफिल और चूल्हा प्रदान किया जाता है।',
        benefitSummary: 'मुफ्त एलपीजी कनेक्शन, पहला भरा सिलेंडर व चूल्हा निःशुल्क, तथा प्रति सिलेंडर ₹300 सब्सिडी।',
      },
    },
  },
  {
    schemeCode: 'SCHEME_PM_SYM',
    name: 'Pradhan Mantri Shram Yogi Maan-dhan (PM-SYM)',
    shortName: 'PM-SYM Pension',
    sectorBucket: 'SOCIAL_SECURITY',
    description:
      'Pradhan Mantri Shram Yogi Maan-dhan (PM-SYM) is a voluntary, contributory old-age pension scheme implemented by the Ministry of Labour and Employment guaranteeing a minimum monthly pension of ₹3,000 after age 60 for unorganized sector workers.',
    ministry: 'Ministry of Labour and Employment',
    department: 'Directorate General of Labour Welfare / LIC',
    level: SchemeLevel.CENTRAL,
    applicableGeography: 'Pan-India (All States and Union Territories)',
    category: 'Pension',
    subCategory: 'Unorganized Worker Pension',
    benefitSummary:
      'Guaranteed minimum monthly pension of ₹3,000 after attaining age 60 with 50% matching government contribution.',
    schemeActivityStatus: SchemeActivityStatus.ACTIVE,
    verificationStatus: VerificationStatus.VERIFIED,
    lastVerifiedAt: VERIFIED_DATE,
    languages: ['en', 'hi'],
    sourceId: 'src_pmsym_maandhan',
    sourceUrl: 'https://maandhan.in',
    sourceName: 'PM-SYM Maandhan Official Portal',
    sourceAuthority: 'Ministry of Labour and Employment, Govt. of India',
    notificationOrGuideline: 'PM-SYM Gazette Notification & Guidelines',
    effectiveFrom: '2019-02-15',
    details: {
      introduction:
        'Administered by the Ministry of Labour and Employment through LIC as Pension Fund Manager and CSCs for registration, PM-SYM builds old-age income security for domestic helpers, rickshaw pullers, street vendors, construction laborers, and agricultural workers.',
      whyIntroduced:
        'Unorganized workers lack formal provident funds or corporate pensions, leaving them financially vulnerable in old age.',
      objectives: [
        'Guarantee an assured minimum pension of ₹3,000/month upon turning 60.',
        'Match worker monthly contributions (₹55 to ₹200/month based on entry age) on a 1:1 basis by the Central Government.',
      ],
      background:
        'Upon the death of a subscriber during pension receipt, 50% of the pension (₹1,500/month) continues as family pension to the spouse.',
      launchDate: '2019-02-15',
      implementingMinistry: 'Ministry of Labour and Employment',
      implementingDepartment: 'Labour Welfare Division',
      classification: SchemeLevel.CENTRAL,
      applicableGeography: 'Pan-India',
      targetBeneficiaries: ['Unorganized Sector Workers (18–40 years)', 'Monthly Income <= ₹15,000'],
      importantConditions: [
        'Worker must NOT be covered under EPFO, ESIC, or NPS, and must NOT be an income tax payer.',
      ],
    },
    eligibility: {
      minAge: 18,
      maxAge: 40,
      maxIncome: 180000,
      rules: [
        {
          ruleId: 'pmsym_age',
          field: 'age',
          operator: 'BETWEEN',
          value: [18, 40],
          explanation: 'Entry age for joining PM-SYM is strictly between 18 and 40 years.',
          source: { sourceId: 'src_pmsym_maandhan', sourceUrl: 'https://maandhan.in', section: 'Eligibility' },
        },
        {
          ruleId: 'pmsym_income',
          field: 'annualIncome',
          operator: 'LESS_THAN_OR_EQUAL',
          value: 180000,
          explanation: 'Monthly income must be ₹15,000 or less (₹1,80,000/year).',
          source: { sourceId: 'src_pmsym_maandhan', sourceUrl: 'https://maandhan.in', section: 'Income Limit' },
        },
      ],
      specialConditions: [
        'Must be an unorganized worker and not enrolled in NPS, ESIC, or EPFO.',
        'Must not be an income taxpayer.',
      ],
    },
    eligibilityConditions: [
      { criterion: 'Age Group', requirement: '18 to 40 years at the time of enrollment.' },
      { criterion: 'Income Ceiling', requirement: 'Monthly income of ₹15,000 or below.' },
      { criterion: 'Worker Category', requirement: 'Engaged in unorganized occupations (street vendor, domestic helper, construction labor, handloom, cobbler, etc.) and NOT covered under EPFO/ESIC/NPS.' },
    ],
    benefits: [
      {
        benefitType: BenefitType.PENSION,
        amount: 3000,
        frequency: 'MONTHLY',
        unit: 'INR',
        description: 'Assured minimum monthly pension of ₹3,000 starting at age 60; 50% family pension (₹1,500/month) to spouse after subscriber death.',
        conditions: ['Subscriber pays ₹55 (age 18) to ₹200 (age 40) per month; Central Government contributes equal matching amount.'],
      },
    ],
    benefitsDetail: {
      financialBenefits: [
        '₹3,000 monthly guaranteed pension post-60.',
        '100% matching Central Government contribution every month.',
        '50% family pension to spouse on subscriber death.',
      ],
      paymentMethod: 'Auto-debit monthly contribution from bank account; pension credited monthly via LIC DBT.',
      duration: 'Lifelong pension starting at age 60.',
    },
    requiredDocuments: [
      { documentName: 'Aadhaar Card', documentType: 'IDENTITY_DOCUMENT', mandatory: true, description: 'Mandatory for identity and e-KYC.' },
      { documentName: 'Savings Bank / Jan Dhan Account with IFSC', documentType: 'BANK_DOCUMENT', mandatory: true, description: 'Required for setting up auto-debit mandate.' },
      { documentName: 'e-Shram UAN Card (Optional/Recommended)', documentType: 'OTHER', mandatory: false, description: 'Simplifies unorganized worker occupation verification.' },
    ],
    applicationProcess: [
      'Visit maandhan.in (Self-Enrollment) or visit your nearest Common Service Centre (CSC) carrying Aadhaar and bank passbook.',
      'Complete Aadhaar e-KYC and OTP verification, then verify occupation and income <= ₹15,000/month.',
      'Pay the initial first-month contribution in cash (via CSC) or online and sign/e-sign the auto-debit mandate.',
      'Download your generated Shram Yogi Pension Card containing your unique 12-digit Maan-dhan Account Number.',
    ],
    applicationProcessDetail: {
      officialPortalUrl: 'https://maandhan.in',
      onlineSteps: ['Go to maandhan.in -> Click Here to Apply Now -> Select Self Enrollment -> Verify Aadhaar & Bank details.'],
      offlineSteps: ['Visit nearest CSC center with Aadhaar card, bank passbook, and first month contribution amount (₹55–₹200).'],
      verificationProcedure: 'Real-time Aadhaar, EPFO/ESIC exclusion, and bank account verification.',
      applicationTracking: 'Log in to maandhan.in using subscriber mobile number/UIN.',
      supportChannels: { helpline: '1800-267-6888 (Toll Free)' },
    },
    faqs: [
      {
        question: 'How much do I have to pay monthly if I join PM-SYM at age 25?',
        answer: 'A worker joining at age 25 contributes ₹80 per month (matching ₹80 contributed by the Government) until age 60.',
      },
      {
        question: 'What happens if I want to exit PM-SYM before turning 60?',
        answer: 'If exiting within 10 years, only your own share of contribution plus savings bank interest is returned. After 10 years (before 60), your contribution plus accumulated fund interest or savings rate (whichever is higher) is returned.',
      },
      {
        question: 'Can EPF or NPS members also join PM-SYM?',
        answer: 'No. Workers already covered under EPFO, ESIC, or National Pension System (NPS) or who pay income tax are not eligible.',
      },
    ],
    translations: {
      hi: {
        name: 'प्रधानमंत्री श्रम योगी मानधन योजना (PM-SYM)',
        shortName: 'PM-SYM पेंशन',
        description: 'असंगठित क्षेत्र के श्रमिकों के लिए यह एक स्वैच्छिक और अंशदायी पेंशन योजना है जो 60 वर्ष की आयु के बाद न्यूनतम ₹3,000 मासिक पेंशन की गारंटी देती है।',
        benefitSummary: '60 वर्ष की आयु के बाद ₹3,000 प्रति माह सुनिश्चित पेंशन और सरकार द्वारा बराबर 50% अंशदान।',
      },
    },
  },
  {
    schemeCode: 'SCHEME_NMMSS',
    name: 'National Means-cum-Merit Scholarship Scheme (NMMSS)',
    shortName: 'NMMSS Scholarship',
    sectorBucket: 'EDUCATION',
    description:
      'The National Means-cum-Merit Scholarship Scheme (NMMSS) is a Central Sector scholarship by the Ministry of Education awarding ₹12,000 per annum to meritorious Class IX–XII students from economically weaker sections studying in Government and aided schools.',
    ministry: 'Ministry of Education',
    department: 'Department of School Education & Literacy',
    level: SchemeLevel.CENTRAL,
    applicableGeography: 'Pan-India (All States and Union Territories)',
    category: 'Education & Child Welfare',
    subCategory: 'School Scholarship',
    benefitSummary:
      '₹12,000 per year (₹1,000/month) scholarship from Class IX to Class XII for meritorious students with family income up to ₹3.50 lakh/year.',
    schemeActivityStatus: SchemeActivityStatus.ACTIVE,
    verificationStatus: VerificationStatus.VERIFIED,
    lastVerifiedAt: VERIFIED_DATE,
    languages: ['en', 'hi'],
    sourceId: 'src_nmmss_dsel',
    sourceUrl: 'https://dsel.education.gov.in',
    sourceName: 'Department of School Education & Literacy (DoSEL)',
    sourceAuthority: 'Department of School Education & Literacy, Ministry of Education',
    notificationOrGuideline: 'NMMSS Revised Operational Guidelines (₹3.50 Lakh Ceiling)',
    effectiveFrom: '2008-05-01',
    details: {
      introduction:
        'Implemented since 2008, NMMSS awards 1,00,000 fresh scholarships each year across India to curb dropout rates after Class VIII among talented students from low-income households.',
      whyIntroduced:
        'Economic constraints often force academically bright students from rural and low-income backgrounds to leave school after Class VIII.',
      objectives: [
        'Prevent school dropouts at the Class VIII–IX transition.',
        'Provide consistent financial encouragement from Class IX through Class XII.',
      ],
      background:
        'The parental income limit was raised from ₹1.50 lakh to ₹3.50 lakh per annum to expand coverage for deserving families.',
      launchDate: '2008-05-01',
      implementingMinistry: 'Ministry of Education',
      implementingDepartment: 'Department of School Education & Literacy',
      classification: SchemeLevel.CENTRAL,
      applicableGeography: 'Pan-India',
      targetBeneficiaries: ['Meritorious Class VIII–XII Students in Government/Aided Schools', 'Annual Family Income <= ₹3.50 Lakh'],
      importantConditions: [
        'Students studying in private unaided schools, Kendriya Vidyalayas, Jawahar Navodaya Vidyalayas, or Sainik Schools are NOT eligible.',
        'Must clear the State-level NMMS MAT+SAT test.',
      ],
    },
    eligibility: {
      maxIncome: 350000,
      education: ['Class 8', 'Class 9', 'Class 10', 'Class 11', 'Class 12'],
      rules: [
        {
          ruleId: 'nmmss_income_limit',
          field: 'annualIncome',
          operator: 'LESS_THAN_OR_EQUAL',
          value: 350000,
          explanation: 'Parental annual income from all sources must not exceed ₹3,50,000.',
          source: { sourceId: 'src_nmmss_dsel', sourceUrl: 'https://dsel.education.gov.in', section: 'Income Eligibility' },
        },
      ],
      specialConditions: [
        'Minimum 55% marks in Class VII (50% for SC/ST) to appear in the Class VIII NMMS selection test.',
        'Must study as a regular student in a Government, Government-aided, or local body school.',
      ],
    },
    eligibilityConditions: [
      { criterion: 'Parental Income Ceiling', requirement: 'Total annual family income from all sources <= ₹3,50,000.' },
      { criterion: 'School Category', requirement: 'Must study regularly in Government, Government-aided, or Local Body schools (private, KV, JNV excluded).' },
      { criterion: 'Academic & Exam Criteria', requirement: '55% marks in Class VII (50% SC/ST) and passing the State-level NMMS examination; minimum 60% in Class X (55% SC/ST) for Class XI-XII continuation.' },
    ],
    benefits: [
      {
        benefitType: BenefitType.SCHOLARSHIP,
        amount: 12000,
        frequency: 'ANNUAL',
        unit: 'INR',
        description: '₹12,000 per annum (₹1,000/month) scholarship for 4 years from Class IX to Class XII, transferred via DBT.',
        conditions: ['Subject to promotion to next class in first attempt and annual renewal on National Scholarship Portal.'],
      },
    ],
    benefitsDetail: {
      financialBenefits: ['₹12,000 per year directly transferred via PFMS DBT into student bank account.'],
      paymentMethod: 'Electronic DBT via PFMS after school and district verification on NSP.',
      duration: 'Up to 4 years (Classes IX, X, XI, and XII).',
    },
    requiredDocuments: [
      { documentName: 'Income Certificate', documentType: 'INCOME_CERTIFICATE', mandatory: true, description: 'Issued by Tehsildar/Revenue Authority showing family income <= ₹3.50 lakh.' },
      { documentName: 'Class VII / VIII / X Marksheet', documentType: 'OTHER', mandatory: true, description: 'Academic marksheet meeting qualifying percentage criteria.' },
      { documentName: 'Bonafide Student Certificate', documentType: 'OTHER', mandatory: true, description: 'Issued by Government/Aided School Headmaster.' },
      { documentName: 'Aadhaar Card & OTR ID', documentType: 'IDENTITY_DOCUMENT', mandatory: true, description: 'Student Aadhaar and One-Time Registration (OTR) ID on NSP.' },
      { documentName: 'Student Aadhaar-Seeded Bank Account', documentType: 'BANK_DOCUMENT', mandatory: true, description: 'Active savings bank account in student name.' },
      { documentName: 'Caste / Disability Certificate', documentType: 'CASTE_CERTIFICATE', mandatory: false, description: 'Required only if claiming SC/ST/PwD relaxation.' },
    ],
    applicationProcess: [
      'Appear for and qualify the State/UT level NMMS Selection Examination conducted by SCERT/State Education Board during Class VIII.',
      'Once selected, complete One-Time Registration (OTR) on the National Scholarship Portal (scholarships.gov.in) after entering Class IX.',
      'Submit the online NMMSS fresh application on NSP with income certificate, bank details, and school bonafide details.',
      'Obtain two-level verification from your School Head and District Nodal Officer on NSP; renew annually in Classes X, XI, and XII.',
    ],
    applicationProcessDetail: {
      officialPortalUrl: 'https://scholarships.gov.in',
      onlineSteps: ['Register OTR at scholarships.gov.in -> Select Department of School Education & Literacy -> Apply for NMMSS.'],
      offlineSteps: ['Submit printed NMMS exam application through your Class VIII school principal before state exam deadline.'],
      verificationProcedure: 'Two-stage NSP online verification by School Nodal Officer and District Education Officer.',
      applicationTracking: 'Track scholarship status and PFMS DBT payout at scholarships.gov.in.',
    },
    faqs: [
      {
        question: 'Are private school students eligible for NMMSS scholarship?',
        answer: 'No. Only regular students studying in Government, Government-aided, and local body schools are eligible for NMMSS.',
      },
      {
        question: 'Do students have to reapply every year on the National Scholarship Portal?',
        answer: 'Yes. Selected students must submit a Renewal Application on scholarships.gov.in every year from Class X to XII after securing promotion and minimum qualifying marks.',
      },
      {
        question: 'What is the maximum family income limit for NMMSS?',
        answer: 'Parental income from all sources must not exceed ₹3,50,000 per annum.',
      },
    ],
    translations: {
      hi: {
        name: 'राष्ट्रीय साधन-सह-योग्यता छात्रवृत्ति योजना (NMMSS)',
        shortName: 'NMMSS छात्रवृत्ति',
        description: 'शिक्षा मंत्रालय की इस योजना के अंतर्गत सरकारी और सहायता प्राप्त स्कूलों में पढ़ने वाले आर्थिक रूप से कमजोर वर्ग के मेधावी छात्रों को कक्षा 9 से 12 तक ₹12,000 प्रति वर्ष छात्रवृत्ति दी जाती है।',
        benefitSummary: '₹3.50 लाख से कम पारिवारिक आय वाले मेधावी छात्रों को कक्षा 9 से 12 तक ₹12,000 प्रति वर्ष (₹1,000/माह) छात्रवृत्ति।',
      },
    },
  },
  {
    schemeCode: 'SCHEME_DAY_NRLM',
    name: 'Deendayal Antyodaya Yojana - National Rural Livelihoods Mission (DAY-NRLM)',
    shortName: 'DAY-NRLM (Aajeevika)',
    sectorBucket: 'ENTERPRISE_SKILLS',
    description:
      'DAY-NRLM (Aajeevika) organizes rural poor women into Self-Help Groups (SHGs), providing institutional financial inclusion, Revolving Fund grants, Community Investment Funds, interest subvention on bank loans, and livelihood skill training.',
    ministry: 'Ministry of Rural Development',
    department: 'Department of Rural Development',
    level: SchemeLevel.CENTRAL,
    applicableGeography: 'Pan-India (All Rural Blocks across States and UTs)',
    category: 'Entrepreneurship',
    subCategory: 'Women SHGs & Rural Livelihoods',
    benefitSummary:
      'Revolving Fund (₹20,000–₹30,000/SHG), Community Investment Fund (up to ₹2.5 lakh), collateral-free SHG loans up to ₹20 lakh, and interest subvention at 7% (4% in select districts).',
    schemeActivityStatus: SchemeActivityStatus.ACTIVE,
    verificationStatus: VerificationStatus.VERIFIED,
    lastVerifiedAt: VERIFIED_DATE,
    languages: ['en', 'hi'],
    sourceId: 'src_aajeevika_gov',
    sourceUrl: 'https://aajeevika.gov.in',
    sourceName: 'DAY-NRLM Official Portal',
    sourceAuthority: 'Ministry of Rural Development, Govt. of India',
    notificationOrGuideline: 'DAY-NRLM Master Circular & SHG Bank Linkage Guidelines',
    effectiveFrom: '2011-06-03',
    details: {
      introduction:
        'Implemented by the Ministry of Rural Development through State Rural Livelihoods Missions (such as JEEViKA in Bihar and UPSRLM in UP), DAY-NRLM empowers rural women households to build sustainable self-employment and micro-enterprises.',
      whyIntroduced:
        'Rural poor women often lack access to collateral, formal credit, and collective market bargaining power.',
      objectives: [
        'Mobilize at least one woman member from every rural poor household into Self-Help Groups (SHGs) and federations.',
        'Deliver low-interest collateral-free bank credit with interest subvention and Lakhpati Didi enterprise support.',
      ],
      background:
        'Upgraded from SGSY in 2011 and renamed DAY-NRLM in 2015, the mission also supports Lakhpati Didi, Bank Sakhi, Krishi Sakhi, and Pashu Sakhi cadres.',
      launchDate: '2011-06-03',
      implementingMinistry: 'Ministry of Rural Development',
      implementingDepartment: 'Department of Rural Development',
      classification: SchemeLevel.CENTRAL,
      applicableGeography: 'All rural districts in India',
      targetBeneficiaries: ['Rural Poor Women', 'Women Self-Help Groups (SHGs)', 'Small Farmers & Rural Artisans'],
      importantConditions: [
        'Beneficiary must join an active NRLM-verified Self-Help Group following Panchasutra norms.',
      ],
    },
    eligibility: {
      gender: ['Female'],
      residency: ['Rural'],
      rules: [
        {
          ruleId: 'nrlm_rural',
          field: 'residency',
          operator: 'EQUALS',
          value: 'Rural',
          explanation: 'Applicant household must reside in a rural area and participate in an SHG.',
          source: { sourceId: 'src_aajeevika_gov', sourceUrl: 'https://aajeevika.gov.in', section: 'SHG Mobilization' },
        },
      ],
      specialConditions: [
        'Targeted at rural poor households identified via Participatory Identification of Poor (PIP) / SECC 2011.',
        'One woman member per household joins a 10–20 member village SHG.',
      ],
    },
    eligibilityConditions: [
      { criterion: 'Rural Poor Household', requirement: 'Rural families identified via SECC / Participatory Identification of Poor (PIP) verified by Gram Sabha.' },
      { criterion: 'SHG Membership', requirement: 'Must be an active member of a registered NRLM Self-Help Group (typically 10–20 women from the same village/hamlet).' },
    ],
    benefits: [
      {
        benefitType: BenefitType.FINANCIAL_ASSISTANCE,
        amount: 30000,
        frequency: 'ONE_TIME',
        unit: 'INR',
        description: 'Revolving Fund grant of ₹20,000–₹30,000 per SHG and Community Investment Fund (CIF) up to ₹2.50 lakh via Village Organizations.',
      },
      {
        benefitType: BenefitType.CREDIT_LOAN,
        amount: 2000000,
        frequency: 'REVOLVING',
        unit: 'INR',
        description: 'Collateral-free bank credit up to ₹20 lakh per SHG with 7% effective interest rate (plus 3% prompt repayment incentive in select categories).',
      },
    ],
    benefitsDetail: {
      financialBenefits: [
        'Revolving Fund: ₹20,000–₹30,000 per eligible SHG.',
        'Community Investment Fund (CIF): Up to ₹2.5 lakh.',
        'Collateral-free SHG Bank Loans up to ₹20 lakh with interest subvention.',
      ],
      nonFinancialBenefits: ['Livelihood skill training (RSETI), Lakhpati Didi mentoring, and Gramin Bazaar/SARAS market access.'],
      paymentMethod: 'Transferred directly into the SHG group bank account.',
      duration: 'Continuous institutional support across SHG lifecycle.',
    },
    requiredDocuments: [
      { documentName: 'Aadhaar Card of SHG Members', documentType: 'IDENTITY_DOCUMENT', mandatory: true, description: 'Identity verification for all SHG members.' },
      { documentName: 'SHG Formation & Resolution Register', documentType: 'OTHER', mandatory: true, description: 'Group constitution, meeting minutes, and Panchasutra records.' },
      { documentName: 'SHG Joint Bank Account Passbook', documentType: 'BANK_DOCUMENT', mandatory: true, description: 'Opened with three designated office-bearers (President, Secretary, Treasurer).' },
    ],
    applicationProcess: [
      'Contact your village Community Resource Person (CRP), Gram Panchayat office, or Block Mission Management Unit (BMMU) of the State Rural Livelihoods Mission (e.g. JEEViKA, UPSRLM).',
      'Form or join a neighborhood Self-Help Group of 10–20 rural women and maintain regular weekly meetings and savings (Panchasutra).',
      'Open an SHG joint savings account and register on the LokOS / NRLM MIS portal through the Block unit.',
      'After 3–6 months of active grading, apply via the Village Organization for Revolving Fund, CIF, and collateral-free bank linkage.',
    ],
    applicationProcessDetail: {
      officialPortalUrl: 'https://aajeevika.gov.in',
      onlineSteps: ['State SRLM staff digitize SHG records on the LokOS / nrlm.gov.in portal.'],
      offlineSteps: ['Enroll at the village cluster level via Block Mission Management Unit (BMMU) / Community Mobilizer.'],
      verificationProcedure: 'SHG grading based on Panchasutra compliance (regular meetings, savings, inter-loaning, repayment, bookkeeping).',
      applicationTracking: 'Track SHG status and grading via nrlm.gov.in reports.',
    },
    faqs: [
      {
        question: 'Can an individual woman get DAY-NRLM benefits without joining an SHG?',
        answer: 'DAY-NRLM delivers institutional credit and revolving funds primarily through women Self-Help Groups (SHGs) rather than standalone individual grants.',
      },
      {
        question: 'What is the collateral-free bank loan limit for SHGs under DAY-NRLM?',
        answer: 'As per RBI Master Directions, collateral-free bank loans are available to women SHGs under DAY-NRLM up to ₹20 lakh.',
      },
      {
        question: 'What does Panchasutra mean in NRLM?',
        answer: 'Panchasutra refers to five core SHG habits: regular meetings, regular savings, regular internal lending, timely repayment, and up-to-date account books.',
      },
    ],
    translations: {
      hi: {
        name: 'दीनदयाल अंत्योदय योजना - राष्ट्रीय ग्रामीण आजीविका मिशन (DAY-NRLM)',
        shortName: 'आजीविका मिशन (DAY-NRLM)',
        description: 'यह मिशन ग्रामीण गरीब महिलाओं को स्वयं सहायता समूहों (SHG) से जोड़कर परिक्रामी निधि, सामुदायिक निवेश निधि और सस्ते ब्याज पर बिना गारंटी बैंक ऋण उपलब्ध कराता है।',
        benefitSummary: 'प्रति समूह ₹20,000–₹30,000 परिक्रामी निधि, ₹2.5 लाख सामुदायिक निधि और ₹20 लाख तक बिना गारंटी बैंक ऋण।',
      },
    },
  },
  {
    schemeCode: 'SCHEME_PM_SURYA_GHAR',
    name: 'PM Surya Ghar: Muft Bijli Yojana',
    shortName: 'PM Surya Ghar',
    sectorBucket: 'HOUSING_UTILITIES',
    description:
      'PM Surya Ghar: Muft Bijli Yojana is a central subsidy scheme by the Ministry of New and Renewable Energy helping 1 crore Indian residential households install grid-connected rooftop solar systems with up to ₹78,000 direct subsidy and 300 units/month of free electricity savings.',
    ministry: 'Ministry of New and Renewable Energy',
    department: 'Grid Connected Rooftop Solar Division',
    level: SchemeLevel.CENTRAL,
    applicableGeography: 'Pan-India (All States and UTs via local DISCOMs)',
    category: 'Housing',
    subCategory: 'Clean Energy & Utilities',
    benefitSummary:
      'Direct central subsidy of ₹30,000 (1 kW), ₹60,000 (2 kW), and ₹78,000 (3 kW & above), plus collateral-free solar loans around 7% interest.',
    schemeActivityStatus: SchemeActivityStatus.ACTIVE,
    verificationStatus: VerificationStatus.VERIFIED,
    lastVerifiedAt: VERIFIED_DATE,
    languages: ['en', 'hi'],
    sourceId: 'src_pmsuryaghar_gov',
    sourceUrl: 'https://pmsuryaghar.gov.in',
    sourceName: 'PM Surya Ghar National Portal',
    sourceAuthority: 'Ministry of New and Renewable Energy (MNRE), Govt. of India',
    notificationOrGuideline: 'MNRE Operational Guidelines - PM Surya Ghar: Muft Bijli Yojana',
    effectiveFrom: '2024-02-13',
    details: {
      introduction:
        'Launched in February 2024, PM Surya Ghar: Muft Bijli Yojana provides heavy upfront capital subsidy directly to homeowners installing rooftop solar panels connected to the local electricity grid.',
      whyIntroduced:
        'Rising domestic electricity bills and India’s clean-energy transition require accessible residential rooftop solar adoption.',
      objectives: [
        'Enable 1 crore households to obtain up to 300 units of free electricity per month via rooftop solar.',
        'Lower consumer utility bills and enable net-metering surplus sale back to DISCOMs.',
      ],
      background:
        'Subsidy is fixed at ₹30,000 per kW for up to 2 kW and ₹18,000 for additional capacity up to 3 kW, capping central financial assistance at ₹78,000.',
      launchDate: '2024-02-13',
      implementingMinistry: 'Ministry of New and Renewable Energy',
      implementingDepartment: 'MNRE / State DISCOMs',
      classification: SchemeLevel.CENTRAL,
      applicableGeography: 'Pan-India',
      targetBeneficiaries: ['Residential Homeowners with Valid Grid Electricity Connection'],
      importantConditions: [
        'Solar panels must use Domestic Content Requirement (DCR) made-in-India modules installed through DISCOM-empanelled vendors.',
        'Commercial/industrial connections are NOT eligible under this residential scheme.',
      ],
    },
    eligibility: {
      rules: [
        {
          ruleId: 'surya_ghar_residency',
          field: 'residency',
          operator: 'IN',
          value: ['Urban', 'Rural', 'Indian'],
          explanation: 'Applicant must be an Indian citizen residing in a residential house with suitable roof space.',
          source: { sourceId: 'src_pmsuryaghar_gov', sourceUrl: 'https://pmsuryaghar.gov.in', section: 'Eligibility' },
        },
      ],
      specialConditions: [
        'Applicant must own a house with a structurally sound roof and an active domestic electricity connection.',
        'Must not have availed any previous central government rooftop solar subsidy.',
      ],
    },
    eligibilityConditions: [
      { criterion: 'Citizenship & Ownership', requirement: 'Must be an Indian citizen owning a residential home with unshaded roof area.' },
      { criterion: 'Domestic Electricity Meter', requirement: 'Must hold an active domestic/residential electricity connection in applicant/family name.' },
      { criterion: 'No Prior Solar Subsidy', requirement: 'Household must not have previously claimed CFA subsidy for rooftop solar.' },
    ],
    benefits: [
      {
        benefitType: BenefitType.SUBSIDY,
        amount: 78000,
        frequency: 'ONE_TIME',
        unit: 'INR',
        description: '₹30,000 for 1 kW, ₹60,000 for 2 kW, and maximum ₹78,000 central subsidy for 3 kW to 10 kW residential rooftop solar plants.',
      },
    ],
    benefitsDetail: {
      financialBenefits: [
        '1 kW rooftop system: ₹30,000 subsidy.',
        '2 kW rooftop system: ₹60,000 subsidy.',
        '3 kW and above: ₹78,000 capped subsidy.',
        'Low-interest collateral-free bank loans up to ₹2 lakh (up to 3 kW) via JanSamarth.',
      ],
      nonFinancialBenefits: ['Net metering credits and average annual electricity savings of ₹15,000–₹18,000.'],
      paymentMethod: 'Credited directly to beneficiary bank account within 30 days of commissioning report submission.',
      duration: '25-year expected solar plant lifespan; one-time subsidy.',
    },
    requiredDocuments: [
      { documentName: 'Recent Residential Electricity Bill', documentType: 'RESIDENCE_CERTIFICATE', mandatory: true, description: 'Showing Consumer Account Number and DISCOM.' },
      { documentName: 'Aadhaar Card / Identity Proof', documentType: 'IDENTITY_DOCUMENT', mandatory: true, description: 'Identity proof of consumer.' },
      { documentName: 'Bank Passbook / Cancelled Cheque', documentType: 'BANK_DOCUMENT', mandatory: true, description: 'Active bank account for receiving DBT subsidy.' },
      { documentName: 'Roof Ownership / House Property Proof', documentType: 'LAND_RECORD', mandatory: false, description: 'Required by select DISCOMs during feasibility check.' },
    ],
    applicationProcess: [
      'Register on pmsuryaghar.gov.in by selecting your State, Electricity Distribution Company (DISCOM), Consumer Account Number, Mobile, and Email.',
      'Log in with your consumer number and submit the online Rooftop Solar application form.',
      'Await DISCOM technical feasibility approval on the portal, then select an empanelled vendor to install DCR solar panels.',
      'Submit installation details and apply for Net Meter installation; once DISCOM inspects and generates the Commissioning Certificate, enter bank details on the portal to receive DBT subsidy within ~30 days.',
    ],
    applicationProcessDetail: {
      officialPortalUrl: 'https://pmsuryaghar.gov.in',
      onlineSteps: [
        'Register at pmsuryaghar.gov.in -> Apply for Rooftop Solar -> Select Empanelled Vendor -> Submit Net Meter Commissioning.',
      ],
      offlineSteps: [
        'Assistance available via your nearest Post Office / CSC operator or DISCOM helpdesk.',
      ],
      verificationProcedure: 'DISCOM conducts feasibility check and physical net-meter inspection prior to commissioning certificate upload.',
      applicationTracking: 'Track step-by-step approval and subsidy release on pmsuryaghar.gov.in dashboard.',
      supportChannels: { helpline: '15555 (PM Surya Ghar Toll Free)' },
    },
    faqs: [
      {
        question: 'Can I install a 5 kW rooftop solar plant and get higher subsidy?',
        answer: 'Yes, you can install systems above 3 kW (up to 10 kW), but the Central Financial Assistance subsidy is capped at ₹78,000 for 3 kW and above.',
      },
      {
        question: 'Do I have to buy solar panels only from approved vendors?',
        answer: 'Yes. To qualify for the government subsidy, installation must be executed by a vendor registered/empanelled with your DISCOM on the National Portal using made-in-India DCR solar modules.',
      },
      {
        question: 'How long does it take to get the subsidy after installation?',
        answer: 'Once net metering is completed and your DISCOM uploads the Commissioning Certificate, the subsidy is typically credited to your bank account within 30 days.',
      },
    ],
    translations: {
      hi: {
        name: 'पीएम सूर्य घर: मुफ्त बिजली योजना',
        shortName: 'पीएम सूर्य घर',
        description: 'नवीन और नवीकरणीय ऊर्जा मंत्रालय की इस योजना के तहत घरों की छत पर सोलर पैनल लगाने के लिए 3 किलोवाट तक अधिकतम ₹78,000 की सीधी सरकारी सब्सिडी दी जाती है।',
        benefitSummary: '1 kW पर ₹30,000, 2 kW पर ₹60,000 और 3 kW से अधिक पर ₹78,000 सब्सिडी तथा 300 यूनिट तक मुफ्त बिजली बचत।',
      },
    },
  },
  {
    schemeCode: 'SCHEME_BIHAR_SCC',
    name: 'Bihar Student Credit Card (BSCC) Scheme',
    shortName: 'Bihar Student Credit Card',
    sectorBucket: 'STATE_BIHAR',
    description:
      'Implemented by the Government of Bihar under the Saat Nischay programme, the Bihar Student Credit Card (BSCC) Scheme provides education loans up to ₹4 lakh to 12th-pass Bihar students pursuing recognized technical, professional, or general higher education.',
    ministry: 'Education Department, Government of Bihar',
    department: 'Bihar State Education Finance Corporation (BSEFC)',
    level: SchemeLevel.STATE,
    state: 'Bihar',
    applicableGeography: 'Bihar (Valid for Bihar residents studying anywhere in recognized Indian institutions)',
    category: 'Education & Child Welfare',
    subCategory: 'Higher Education Loan',
    benefitSummary:
      'Education loan up to ₹4,00,000 covering tuition fees, hostel, and study equipment; interest-free (0%) for all eligible students under updated Bihar policy.',
    schemeActivityStatus: SchemeActivityStatus.ACTIVE,
    verificationStatus: VerificationStatus.VERIFIED,
    lastVerifiedAt: VERIFIED_DATE,
    languages: ['en', 'hi'],
    sourceId: 'src_bihar_7nischay',
    sourceUrl: 'https://www.7nishchay-yuvaupmission.bihar.gov.in',
    sourceName: 'Bihar Saat Nischay Youth Mission Portal',
    sourceAuthority: 'Planning & Development and Education Department, Govt. of Bihar',
    notificationOrGuideline: 'Bihar Student Credit Card Scheme Operational Guidelines',
    effectiveFrom: '2016-10-02',
    details: {
      introduction:
        'Launched under Bihar’s Saat Nischay initiative ("Aarthik Hal, Yuvaon Ko Bal") on October 2, 2016, BSCC bridges the financial gap preventing talented students of Bihar from joining B.Tech, MBBS, MBA, BA/B.Sc, Polytechnic, or Law courses.',
      whyIntroduced:
        'Economically disadvantaged students in Bihar often struggled to secure traditional bank education loans due to collateral requirements.',
      objectives: [
        'Ensure no student of Bihar abandons higher education after Class 12 due to lack of finances.',
        'Provide up to ₹4 lakh collateral-free education financing covering tuition, books, laptop, and living costs.',
      ],
      background:
        'Administered directly through the Bihar State Education Finance Corporation (BSEFC) with District Registration and Counseling Centres (DRCC) in every district; repayment begins 1 year after course completion or 6 months after getting a job.',
      launchDate: '2016-10-02',
      implementingMinistry: 'Education Department, Government of Bihar',
      implementingDepartment: 'Bihar State Education Finance Corporation',
      classification: SchemeLevel.STATE,
      applicableGeography: 'Bihar State Residents',
      targetBeneficiaries: ['12th-Pass Students Domiciled in Bihar', 'Up to Age 25 (30 for PG)'],
      importantConditions: [
        'Institution must hold NAAC "A", NIRF ranking, NBA accreditation, or State approval as listed on the MNSSBY portal.',
        'Student must physically verify original documents at their home district DRCC.',
      ],
    },
    eligibility: {
      maxAge: 25,
      state: ['Bihar'],
      education: ['Class 12', 'Intermediate', 'Undergraduate', 'Polytechnic', 'Postgraduate'],
      rules: [
        {
          ruleId: 'bscc_state',
          field: 'state',
          operator: 'EQUALS',
          value: 'Bihar',
          explanation: 'Applicant must be a permanent domicile resident of Bihar.',
          source: { sourceId: 'src_bihar_7nischay', sourceUrl: 'https://www.7nishchay-yuvaupmission.bihar.gov.in', section: 'Eligibility' },
        },
        {
          ruleId: 'bscc_age',
          field: 'age',
          operator: 'LESS_THAN_OR_EQUAL',
          value: 25,
          explanation: 'Applicant age must generally not exceed 25 years (30 years for eligible postgraduate programs).',
          source: { sourceId: 'src_bihar_7nischay', sourceUrl: 'https://www.7nishchay-yuvaupmission.bihar.gov.in', section: 'Age Criteria' },
        },
      ],
      specialConditions: [
        'Must have passed Class 12 / Intermediate (or Class 10 for recognized Polytechnic diploma courses) from a Bihar-situated or recognized institution.',
        'Must hold a valid admission offer in an approved course/institution.',
      ],
    },
    eligibilityConditions: [
      { criterion: 'Bihar Domicile', requirement: 'Permanent resident of Bihar.' },
      { criterion: 'Academic Qualification', requirement: 'Passed Class 12 / Intermediate (or Class 10 for approved Polytechnic Diploma).' },
      { criterion: 'Age Limit', requirement: 'Up to 25 years (up to 30 years for specified Postgraduate courses).' },
      { criterion: 'Approved Institution', requirement: 'Enrolled in a UGC/AICTE/NAAC/NBA approved college or university.' },
    ],
    benefits: [
      {
        benefitType: BenefitType.CREDIT_LOAN,
        amount: 400000,
        frequency: 'ONE_TIME',
        unit: 'INR',
        description: 'Up to ₹4,00,000 collateral-free education loan disbursed semester-wise toward tuition, hostel, books, and laptop; interest-free (0%) under revised policy.',
      },
    ],
    benefitsDetail: {
      financialBenefits: [
        'Up to ₹4,00,000 total course loan coverage.',
        '0% interest rate (interest-free) under revised Bihar policy.',
        'Moratorium until 1 year post course completion or 6 months post employment.',
      ],
      paymentMethod: 'Tuition paid directly to college/university bank account; living/book allowance transferred to student account.',
      duration: 'Covers full approved duration of Degree / Diploma course.',
    },
    requiredDocuments: [
      { documentName: 'Aadhaar Card & PAN Card (Student + Co-applicant)', documentType: 'IDENTITY_DOCUMENT', mandatory: true, description: 'Both student and parent/guardian Aadhaar required.' },
      { documentName: 'Class 10th & 12th Marksheet and Certificate', documentType: 'OTHER', mandatory: true, description: 'Academic eligibility proof.' },
      { documentName: 'Bihar Domicile / Residence Certificate', documentType: 'RESIDENCE_CERTIFICATE', mandatory: true, description: 'Issued by Circle Officer / RTPS Bihar.' },
      { documentName: 'College Admission Letter & Fee Structure', documentType: 'OTHER', mandatory: true, description: 'Official admission bonafide and year-wise fee breakdown.' },
      { documentName: 'Bank Passbook & Income Certificate', documentType: 'BANK_DOCUMENT', mandatory: true, description: 'Student active bank passbook and family income details.' },
    ],
    applicationProcess: [
      'Register on the official MNSSBY portal at 7nishchay-yuvaupmission.bihar.gov.in using mobile number, email, and Aadhaar.',
      'Select "Bihar Student Credit Card Scheme" from the three Saat Nischay options, enter academic and college fee details, and upload scanned PDF documents.',
      'Download the acknowledgement slip and schedule your DRCC appointment.',
      'Visit your District Registration and Counseling Centre (DRCC) with all original documents and your guardian/co-applicant for biometric and document verification.',
      'Upon BSEFC approval, sign the education loan agreement at DRCC to initiate semester-wise fee disbursement.',
    ],
    applicationProcessDetail: {
      officialPortalUrl: 'https://www.7nishchay-yuvaupmission.bihar.gov.in',
      onlineSteps: ['Register on 7nishchay-yuvaupmission.bihar.gov.in -> Fill BSCC Application -> Upload Documents -> Book DRCC Slot.'],
      offlineSteps: ['Mandatory physical verification with original documents at home district DRCC office.'],
      verificationProcedure: 'DRCC officer verifies originals and third-party agency confirms college accreditation and fee schedule.',
      applicationTracking: 'Track application and sanction status via MNSSBY student dashboard using Registration ID.',
      supportChannels: { helpline: '1800-345-6444 (MNSSBY Bihar Toll Free)' },
    },
    faqs: [
      {
        question: 'Can Bihar students studying in colleges outside Bihar (like Delhi, Bengaluru, or Pune) apply for BSCC?',
        answer: 'Yes, provided the college or university meets Bihar government accreditation norms (such as NAAC Grade A, NIRF rank, or NBA accreditation for that course).',
      },
      {
        question: 'Does the student need to mortgage land or property for the ₹4 lakh BSCC loan?',
        answer: 'No. The Bihar Student Credit Card loan is completely collateral-free; only a parent/guardian signs as co-applicant.',
      },
      {
        question: 'When does repayment start after completing college?',
        answer: 'Repayment begins 1 year after completion of the course or 6 months after securing employment, whichever is earlier.',
      },
    ],
    translations: {
      hi: {
        name: 'बिहार स्टूडेंट क्रेडिट कार्ड योजना (BSCC)',
        shortName: 'बिहार स्टूडेंट क्रेडिट कार्ड',
        description: 'बिहार सरकार की सात निश्चय योजना के अंतर्गत 12वीं पास छात्र-छात्राओं को उच्च शिक्षा (बी.टेक, मेडिकल, स्नातक, पॉलिटेक्निक आदि) के लिए ₹4 लाख तक का शिक्षा ऋण दिया जाता है।',
        benefitSummary: 'उच्च शिक्षा के लिए ₹4,00,000 तक बिना गारंटी शिक्षा ऋण और अद्यतन नीति के अनुसार 0% ब्याज दर।',
      },
    },
  },
];
