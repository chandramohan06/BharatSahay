import { Phase2SourceInput, SourceStatus, SourceType, VerificationStatus } from '../types';

const VERIFIED_DATE = '2026-12-03';

const mkSrc = (
  sourceId: string,
  name: string,
  organization: string,
  officialUrl: string,
  description: string,
  opts: {
    department?: string;
    state?: string;
    sourceAuthority?: string;
    officialNotificationRef?: string;
  } = {}
): Phase2SourceInput => ({
  sourceId,
  name,
  organization,
  department: opts.department || organization,
  state: opts.state,
  sourceType: SourceType.OFFICIAL_PORTAL,
  officialUrl,
  description,
  language: 'en',
  status: SourceStatus.VERIFIED_OFFICIAL,
  sourceAuthority: opts.sourceAuthority || organization,
  verificationStatus: VerificationStatus.VERIFIED,
  lastVerifiedAt: VERIFIED_DATE,
  officialNotificationRef: opts.officialNotificationRef,
});

export const phase2VerifiedSources: Phase2SourceInput[] = [
  // ==========================================
  // CENTRAL AGRICULTURE & ALLIED PORTALS
  // ==========================================
  mkSrc('src_pmfby_gov', 'Pradhan Mantri Fasal Bima Yojana (PMFBY) Official Portal', 'Ministry of Agriculture and Farmers Welfare', 'https://pmfby.gov.in', 'Official national crop insurance portal.', { officialNotificationRef: 'PMFBY Revised Operational Guidelines' }),
  mkSrc('src_agricoop_kcc', 'Ministry of Agriculture & Farmers Welfare Portal', 'Ministry of Agriculture and Farmers Welfare', 'https://agriwelfare.gov.in', 'Official portal covering KCC, FPOs, NMSA, and farmer welfare initiatives.', { officialNotificationRef: 'MoAFW Official Guidelines' }),
  mkSrc('src_soilhealth_gov', 'Soil Health Card Official Portal', 'Ministry of Agriculture and Farmers Welfare', 'https://soilhealth.dac.gov.in', 'National portal for Soil Health Card testing and nutrient recommendations.'),
  mkSrc('src_agriinfra_gov', 'Agriculture Infrastructure Fund (AIF) Portal', 'Ministry of Agriculture and Farmers Welfare', 'https://agriinfra.dac.gov.in', 'Official portal for medium/long-term post-harvest infrastructure credit subvention.'),
  mkSrc('src_pmmsy_gov', 'Pradhan Mantri Matsya Sampada Yojana Portal', 'Ministry of Fisheries, Animal Husbandry & Dairying', 'https://pmmsy.dof.gov.in', 'Department of Fisheries official portal for aquaculture and fisheries welfare.'),
  mkSrc('src_dahd_nlm', 'National Livestock Mission & DAHD Portal', 'Ministry of Fisheries, Animal Husbandry & Dairying', 'https://dahd.nic.in', 'Department of Animal Husbandry and Dairying schemes including NLM and RGM.'),
  mkSrc('src_pkvy_pgs', 'PGS-India Organic Certification & PKVY Portal', 'Ministry of Agriculture and Farmers Welfare', 'https://pgsindia-ncof.gov.in', 'National Centre for Organic and Natural Farming (PKVY) official portal.'),
  mkSrc('src_pmksy_gov', 'Pradhan Mantri Krishi Sinchayee Yojana Portal', 'Ministry of Jal Shakti / MoAFW', 'https://pmksy.gov.in', 'Official portal for micro-irrigation (Per Drop More Crop) and watershed development.'),
  mkSrc('src_enam_gov', 'e-NAM National Agriculture Market Portal', 'Ministry of Agriculture and Farmers Welfare (SFAC)', 'https://www.enam.gov.in', 'Pan-India electronic agricultural trading mandi portal.'),
  mkSrc('src_agrimachinery_nic', 'Sub-Mission on Agricultural Mechanization Portal', 'Ministry of Agriculture and Farmers Welfare', 'https://agrimachinery.nic.in', 'Official Direct Benefit Transfer portal for farm machinery and Custom Hiring Centres.'),
  mkSrc('src_rkvy_nic', 'Rashtriya Krishi Vikas Yojana (RKVY) Portal', 'Ministry of Agriculture and Farmers Welfare', 'https://rkvy.nic.in', 'Official portal for RKVY-RAFTAAR state agricultural infrastructure and agri-startups.'),
  mkSrc('src_midh_gov', 'Mission for Integrated Development of Horticulture Portal', 'Ministry of Agriculture and Farmers Welfare', 'https://midh.gov.in', 'Central portal for horticulture, protected cultivation, cold storage, and bamboo schemes.'),
  mkSrc('src_nfsm_gov', 'National Food Security & Nutrition Mission Portal', 'Ministry of Agriculture and Farmers Welfare', 'https://www.nfsm.gov.in', 'Official portal for pulses, oilseeds, millets (Shree Anna), and rice productivity.'),
  mkSrc('src_pmkusum_gov', 'PM-KUSUM Solar Agriculture Portal', 'Ministry of New and Renewable Energy', 'https://pmkusum.mnre.gov.in', 'Official portal for solar water pumps and feeder-level agricultural solarization.'),
  mkSrc('src_nmsa_gov', 'National Mission for Sustainable Agriculture Portal', 'Ministry of Agriculture and Farmers Welfare', 'https://nmsa.dac.gov.in', 'Official portal for rainfed area development and climate-resilient agriculture.'),
  mkSrc('src_gobardhan_gov', 'Unified GOBARdhan Registration Portal', 'Ministry of Jal Shakti', 'https://gobardhan.sbm.gov.in', 'Official portal for rural biogas and organic waste-to-wealth plants.'),
  mkSrc('src_nabard_org', 'NABARD Agricultural & Rural Refinance Schemes', 'National Bank for Agriculture and Rural Development', 'https://www.nabard.org', 'Statutory development bank portal for Watershed, WADI, Dairy, and Rural Infrastructure.'),
  mkSrc('src_jaivikkheti_in', 'Jaivik Kheti National Organic Marketplace', 'Ministry of Agriculture and Farmers Welfare', 'https://www.jaivikkheti.in', 'Official government platform linking organic farmers with markets.'),
  mkSrc('src_nmnf_gov', 'National Mission on Natural Farming Portal', 'Ministry of Agriculture and Farmers Welfare', 'https://naturalfarming.dac.gov.in', 'Official portal for Bhartiya Prakritik Krishi Paddhati and NMNF clusters.'),
  mkSrc('src_pmfme_mofpi', 'PMFME Micro Food Processing Portal', 'Ministry of Food Processing Industries', 'https://pmfme.mofpi.gov.in', 'Official portal for 35% food processing subsidies and SHG seed capital.'),
  mkSrc('src_mofpi_gov', 'Ministry of Food Processing Industries (Operation Greens)', 'Ministry of Food Processing Industries', 'https://www.mofpi.gov.in', 'Official portal for Operation Greens, Cold Chain, and PMKSY Food Parks.'),
  mkSrc('src_atma_ems', 'ATMA Agricultural Extension Reforms Portal', 'Ministry of Agriculture and Farmers Welfare', 'https://extensionreforms.dac.gov.in', 'Official Extension Reforms portal for Kisan Melas, Farm Schools, and farmer training.'),
  mkSrc('src_wdcpmksy_gov', 'WDC-PMKSY 2.0 Watershed Development Portal', 'Ministry of Rural Development (DoLR)', 'https://wdcpmksy.dolr.gov.in', 'Department of Land Resources official portal for watershed and drought-proofing works.'),
  mkSrc('src_coconutboard_gov', 'Coconut Development Board Official Portal', 'Ministry of Agriculture and Farmers Welfare', 'https://www.coconutboard.gov.in', 'Official portal for coconut area expansion, Kera Suraksha insurance, and Neera units.'),
  mkSrc('src_teaboard_gov', 'Tea Board India Official Portal', 'Ministry of Commerce and Industry', 'https://www.teaboard.gov.in', 'Official portal for small tea grower subsidies, replantation, and SHG support.'),
  mkSrc('src_texmin_silk', 'Ministry of Textiles / Silk Samagra-2', 'Ministry of Textiles', 'https://texmin.gov.in', 'Official portal for Silk Samagra-2 sericulture farmer and reeler subsidies.'),
  mkSrc('src_commerce_gov', 'Ministry of Commerce & Industry (Plantation & Spices Boards)', 'Ministry of Commerce and Industry', 'https://commerce.gov.in', 'Official portal governing Spices Board, Coffee Board, and Rubber Board grower subsidies.'),
  mkSrc('src_fert_gov', 'Department of Fertilizers Official Portal', 'Ministry of Chemicals and Fertilizers', 'https://www.fert.gov.in', 'Official portal for PM Kisan Samriddhi Kendras (PMKSK), One Nation One Fertilizer, and PM-PRANAM.'),
  mkSrc('src_dfpd_gov', 'Department of Food and Public Distribution (WDRA / CGS-NPF)', 'Ministry of Consumer Affairs, Food and Public Distribution', 'https://dfpd.gov.in', 'Official portal for e-NWR Pledge Financing Guarantee (CGS-NPF) and public food distribution.'),
  mkSrc('src_ncdc_in', 'National Cooperative Development Corporation (NCDC)', 'Ministry of Cooperation', 'https://www.ncdc.in', 'Official statutory portal for PACS financing, Yuva Sahakar, Nandini Sahakar, and grain storage.'),

  // ==========================================
  // CENTRAL HEALTHCARE & WELLNESS PORTALS
  // ==========================================
  mkSrc('src_janaushadhi_gov', 'PMBJP Jan Aushadhi Official Portal', 'Ministry of Chemicals and Fertilizers', 'https://janaushadhi.gov.in', 'Official portal for affordable generic medicines and Jan Aushadhi Kendras.'),
  mkSrc('src_nhm_gov', 'National Health Mission (NHM) Portal', 'Ministry of Health and Family Welfare', 'https://nhm.gov.in', 'Central umbrella portal for JSY, JSSK, Mission Indradhanush, NPCDCS, and national health programmes.'),
  mkSrc('src_abdm_gov', 'Ayushman Bharat Digital Mission (ABDM) Portal', 'National Health Authority (MoHFW)', 'https://abdm.gov.in', 'Official portal for ABHA Health ID and digital health records.'),
  mkSrc('src_nha_beneficiary', 'National Health Authority Beneficiary Portal', 'National Health Authority (MoHFW)', 'https://beneficiary.nha.gov.in', 'Official portal for Ayushman Card and Ayushman Vay Vandana senior citizen 70+ enrollment.'),
  mkSrc('src_rbsk_gov', 'Rashtriya Bal Swasthya Karyakram (RBSK) Portal', 'Ministry of Health and Family Welfare', 'https://rbsk.mohfw.gov.in', 'Child health screening and early intervention services portal.'),
  mkSrc('src_pmsma_gov', 'Pradhan Mantri Surakshit Matritva Abhiyan Portal', 'Ministry of Health and Family Welfare', 'https://pmsma.mohfw.gov.in', 'Official portal for free 9th-of-month specialist antenatal checkups.'),
  mkSrc('src_suman_gov', 'SUMAN Surakshit Matritva Aashwasan Portal', 'Ministry of Health and Family Welfare', 'https://suman.nhp.gov.in', 'Zero-denial maternal and newborn health guarantee portal.'),
  mkSrc('src_nikshay_in', 'Ni-kshay TB Elimination & Poshan Portal', 'Ministry of Health and Family Welfare (NTEP)', 'https://www.nikshay.in', 'Official national portal for TB treatment tracking and ₹1,000/month Ni-kshay Poshan Yojana DBT.'),
  mkSrc('src_telemanas_gov', 'Tele-MANAS National Tele Mental Health Portal', 'Ministry of Health and Family Welfare', 'https://telemanas.mohfw.gov.in', '24x7 free national tele-mental health counseling portal.'),
  mkSrc('src_pmndp_gov', 'Pradhan Mantri National Dialysis Programme Portal', 'Ministry of Health and Family Welfare', 'https://pmndp.mohfw.gov.in', 'Official portal for free district-hospital hemodialysis and peritoneal dialysis.'),
  mkSrc('src_rarediseases_gov', 'National Policy for Rare Diseases Portal', 'Ministry of Health and Family Welfare', 'https://rarediseases.mohfw.gov.in', 'Official portal for financial assistance up to ₹50 lakh at Centres of Excellence for rare diseases.'),
  mkSrc('src_mohfw_gov', 'Ministry of Health and Family Welfare Main Portal', 'Ministry of Health and Family Welfare', 'https://mohfw.gov.in', 'Official portal for RAN, HMDG, UIP, and national disease control programmes.'),
  mkSrc('src_cghs_gov', 'Central Government Health Scheme (CGHS) Portal', 'Ministry of Health and Family Welfare', 'https://cghs.gov.in', 'Official portal for comprehensive healthcare for central government employees and pensioners.'),
  mkSrc('src_esic_gov', 'Employees State Insurance Corporation (ESIC) Portal', 'Ministry of Labour and Employment', 'https://www.esic.gov.in', 'Official portal for insured workers medical, maternity, sickness, and disability benefits.'),
  mkSrc('src_ayush_gov', 'Ministry of AYUSH / National AYUSH Mission Portal', 'Ministry of Ayush', 'https://ayush.gov.in', 'Official portal for National AYUSH Mission, AYUSH Wellness Centres, and medicinal plants subsidies.'),

  // ==========================================
  // EDUCATION, SCHOLARSHIPS, FELLOWSHIPS & YOUTH
  // ==========================================
  mkSrc('src_nmmss_dsel', 'Department of School Education & Literacy Portal', 'Ministry of Education', 'https://dsel.education.gov.in', 'Official portal for NMMSS, Samagra Shiksha, PM SHRI, and Vidyanjali.'),
  mkSrc('src_education_gov', 'Ministry of Education (Higher Education) Portal', 'Ministry of Education', 'https://www.education.gov.in', 'Official portal for PM-USP, PMRF, NEP initiatives, and SWAYAM.'),
  mkSrc('src_aicte_org', 'All India Council for Technical Education (AICTE) Portal', 'Ministry of Education / AICTE', 'https://www.aicte-india.org', 'Official portal for Pragati, Saksham, Swanath, and technical scholarships.'),
  mkSrc('src_inspire_gov', 'DST INSPIRE Scholarship & Fellowship Portal', 'Department of Science and Technology', 'https://www.online-inspire.gov.in', 'Official portal for INSPIRE-SHE, INSPIRE Fellowship, and MANAK awards.'),
  mkSrc('src_pminternship_gov', 'PM Internship Scheme Official Portal', 'Ministry of Corporate Affairs', 'https://pminternship.mca.gov.in', 'Official national portal for 12-month paid corporate internships for youth.'),
  mkSrc('src_mybharat_gov', 'MY Bharat Youth Volunteering & Internship Portal', 'Ministry of Youth Affairs and Sports', 'https://mybharat.gov.in', 'Official platform for youth leadership, NSS, NYKS, and experiential learning.'),
  mkSrc('src_nats_gov', 'National Apprenticeship Training Scheme (NATS 2.0)', 'Ministry of Education', 'https://nats.education.gov.in', 'Official portal for paid graduate and diploma engineering/general apprenticeships.'),
  mkSrc('src_dosje_gov', 'Ministry of Social Justice & Empowerment Portal', 'Ministry of Social Justice and Empowerment', 'https://socialjustice.gov.in', 'Official portal for PM-YASASVI, SHRESHTA, National Overseas Scholarship SC, and Free Coaching.'),
  mkSrc('src_tribal_gov', 'Ministry of Tribal Affairs Portal', 'Ministry of Tribal Affairs', 'https://tribal.gov.in', 'Official portal for ST Pre/Post-Matric, Top Class, National Fellowship, and EMRS.'),
  mkSrc('src_minority_gov', 'Ministry of Minority Affairs Scholarship Portal', 'Ministry of Minority Affairs', 'https://www.minorityaffairs.gov.in', 'Official portal for Maulana Azad, Naya Savera, and Begum Hazrat Mahal schemes.'),
  mkSrc('src_ugc_gov', 'University Grants Commission (UGC) Portal', 'Ministry of Education / UGC', 'https://www.ugc.gov.in', 'Official portal for UGC JRF, Single Girl Child PG Scholarship, and Ishan Uday NER.'),
  mkSrc('src_meity_gov', 'MeitY Digital India Internship Portal', 'Ministry of Electronics and Information Technology', 'https://www.meity.gov.in', 'Official portal for paid MeitY Digital India Student Internships and FutureSkills PRIME.'),
  mkSrc('src_niti_gov', 'NITI Aayog Internship Official Portal', 'NITI Aayog', 'https://www.niti.gov.in', 'Official portal for NITI Aayog undergraduate, postgraduate, and research internships.'),
  mkSrc('src_pmrf_in', 'Prime Minister Research Fellows (PMRF) / Higher Ed', 'Ministry of Education', 'https://www.education.gov.in', 'Official guidelines for PMRF doctoral fellowships at IITs/IISc/NITs.'),
  mkSrc('src_scholarships_nsp', 'National Scholarship Portal (NSP)', 'MeitY / Participating Central Ministries', 'https://scholarships.gov.in', 'Unified National Scholarship Portal for Central, UGC, AICTE, and State scholarships.'),
  mkSrc('src_nbcfdc_gov', 'National Backward Classes Finance & Development Corporation', 'Ministry of Social Justice and Empowerment', 'https://nbcfdc.gov.in', 'Nodal agency for NFOBC fellowships and OBC/EBC/DNT credit schemes.'),
  mkSrc('src_dst_gov', 'Department of Science and Technology (DST)', 'Ministry of Science and Technology', 'https://dst.gov.in', 'Official portal for DST INSPIRE, WISE-KIRAN, and Vigyan Jyoti research schemes.'),
  mkSrc('src_csir_res', 'CSIR Human Resource Development Group (NET/JRF)', 'Council of Scientific and Industrial Research', 'https://csirhrdg.res.in', 'Official portal for CSIR-UGC NET JRF/SRF doctoral fellowships.'),
  mkSrc('src_pmgsy_gov', 'Pradhan Mantri Gram Sadak Yojana (PMGSY / OMMS)', 'Ministry of Rural Development', 'https://omms.nic.in', 'Official Online Management, Monitoring & Accounting portal for rural road connectivity.'),
  mkSrc('src_pb_gov', 'Government of Punjab Citizen Portal', 'Government of Punjab', 'https://punjab.gov.in', 'Official Punjab state portal for Ashirwad, Atta-Dal, and state welfare schemes.', { state: 'Punjab' }),

  // ==========================================
  // WOMEN, CHILD & MATERNAL WELFARE PORTALS
  // ==========================================
  mkSrc('src_wcd_gov', 'Ministry of Women and Child Development Portal', 'Ministry of Women and Child Development', 'https://wcd.gov.in', 'Official portal for Mission Shakti, Poshan 2.0, One Stop Centres, Sakhi Niwas, and Palna.'),
  mkSrc('src_pmuy_gov', 'Pradhan Mantri Ujjwala Yojana 2.0 Portal', 'Ministry of Petroleum and Natural Gas', 'https://www.pmuy.gov.in', 'Official portal for deposit-free LPG connections for women.'),
  mkSrc('src_mission_vatsalya', 'Mission Vatsalya Child Protection Portal', 'Ministry of Women and Child Development', 'https://missionvatsalya.wcd.gov.in', 'Official portal for sponsorship, foster care, and institutional care for vulnerable children.'),
  mkSrc('src_pmcares_children', 'PM CARES for Children Official Portal', 'Ministry of Women and Child Development', 'https://pmcaresforchildren.in', 'Official support portal for children orphaned due to COVID-19.'),
  mkSrc('src_indiapost_savings', 'India Post Small Savings & Mahila Samman Portal', 'Ministry of Finance / Department of Posts', 'https://www.indiapost.gov.in', 'Official portal for Sukanya Samriddhi, Mahila Samman Savings Certificate, and SCSS.'),
  mkSrc('src_lakhpatididi_gov', 'Lakhpati Didi Official Portal', 'Ministry of Rural Development', 'https://lakhpatididi.gov.in', 'Official portal tracking SHG women earning ₹1 lakh+ annually.'),

  // ==========================================
  // MICRO-ENTERPRISE, CREDIT, SKILLS & LIVELIHOOD
  // ==========================================
  mkSrc('src_aajeevika_gov', 'DAY-NRLM Aajeevika Official Portal', 'Ministry of Rural Development', 'https://aajeevika.gov.in', 'National Rural Livelihoods Mission portal for women SHGs and rural self-employment.'),
  mkSrc('src_nulm_gov', 'DAY-NULM National Urban Livelihoods Portal', 'Ministry of Housing and Urban Affairs', 'https://nulm.gov.in', 'Official portal for urban self-employment loans, skill training, and urban shelters.'),
  mkSrc('src_skillindia_gov', 'Skill India Digital Hub (PMKVY 4.0)', 'Ministry of Skill Development and Entrepreneurship', 'https://www.skillindiadigital.gov.in', 'Official platform for PMKVY 4.0, Jan Shikshan Sansthan, and digital skilling.'),
  mkSrc('src_ddugky_gov', 'DDU-GKY Rural Youth Placement Portal', 'Ministry of Rural Development', 'https://ddugky.gov.in', 'Official portal for Deen Dayal Upadhyaya Grameen Kaushalya Yojana.'),
  mkSrc('src_nirdpr_rseti', 'NIRDPR RSETI Rural Entrepreneurship Portal', 'Ministry of Rural Development', 'https://nirdpr.org.in', 'Official portal for Rural Self Employment Training Institutes.'),
  mkSrc('src_apprenticeship_gov', 'National Apprenticeship Promotion Scheme (NAPS)', 'Ministry of Skill Development and Entrepreneurship', 'https://www.apprenticeshipindia.gov.in', 'Official portal for industry apprenticeship stipend subsidy and enrollment.'),
  mkSrc('src_startupindia_gov', 'Startup India Seed Fund & DPIIT Portal', 'Ministry of Commerce and Industry (DPIIT)', 'https://www.startupindia.gov.in', 'Official portal for DPIIT Startup Recognition, Seed Fund Scheme, and Tax Exemptions.'),
  mkSrc('src_cgtmse_org', 'CGTMSE Collateral-Free Credit Guarantee Portal', 'Ministry of MSME / SIDBI', 'https://www.cgtmse.org.in', 'Official portal for credit guarantee coverage up to ₹5 crore for micro and small enterprises.'),
  mkSrc('src_msme_gov', 'Ministry of MSME Schemes Portal', 'Ministry of Micro, Small and Medium Enterprises', 'https://msme.gov.in', 'Official portal for Udyam, ZED, SFURTI, ASPIRE, MSE-CDP, and Coir schemes.'),
  mkSrc('src_zed_msme', 'MSME Sustainable (ZED) Certification Portal', 'Ministry of MSME', 'https://zed.msme.gov.in', 'Official portal for Zero Defect Zero Effect certification subsidies.'),
  mkSrc('src_sfurti_msme', 'SFURTI Traditional Artisan Clusters Portal', 'Ministry of MSME', 'https://sfurti.msme.gov.in', 'Official portal for regenerating khadi, coir, and village industry clusters.'),
  mkSrc('src_udyam_gov', 'Udyam MSME Registration Portal', 'Ministry of MSME', 'https://udyamregistration.gov.in', 'Zero-cost official online portal for MSME Udyam registration.'),
  mkSrc('src_ncs_gov', 'National Career Service (NCS) Portal', 'Ministry of Labour and Employment', 'https://www.ncs.gov.in', 'Official portal for job matching, career counseling, and skill linkages.'),
  mkSrc('src_pmdaksh_gov', 'PM-DAKSH Skill Development Portal', 'Ministry of Social Justice and Empowerment', 'https://pmdaksh.dosje.gov.in', 'Official portal for free upskilling of SC, OBC, EBC, DNT, and sanitation workers.'),
  mkSrc('src_jansamarth_in', 'JanSamarth National Credit-Linked Subsidy Portal', 'Ministry of Finance', 'https://www.jansamarth.in', 'Unified government portal linking 15+ credit-linked subsidy schemes directly with banks.'),

  // ==========================================
  // HOUSING, SANITATION & UTILITIES PORTALS
  // ==========================================
  mkSrc('src_pmayg_nic', 'Pradhan Mantri Awaas Yojana - Gramin Portal', 'Ministry of Rural Development', 'https://pmayg.nic.in', 'Official rural housing portal (AwaasSoft).'),
  mkSrc('src_pmsuryaghar_gov', 'PM Surya Ghar: Muft Bijli Yojana Portal', 'Ministry of New and Renewable Energy', 'https://pmsuryaghar.gov.in', 'Official rooftop solar installation subsidy portal.'),
  mkSrc('src_jjm_gov', 'Jal Jeevan Mission (Har Ghar Jal) Portal', 'Ministry of Jal Shakti', 'https://jaljeevanmission.gov.in', 'Official portal for functional household tap water connections in rural India.'),
  mkSrc('src_sbm_gov', 'Swachh Bharat Mission - Gramin Portal', 'Ministry of Jal Shakti', 'https://sbm.gov.in', 'Official portal for rural household toilet incentives and ODF+ sustainability.'),
  mkSrc('src_sbm_urban', 'Swachh Bharat Mission - Urban Portal', 'Ministry of Housing and Urban Affairs', 'https://swachhbharaturban.gov.in', 'Official portal for urban sanitation and individual household latrines.'),
  mkSrc('src_saubhagya_gov', 'Saubhagya Rural Household Electrification Portal', 'Ministry of Power', 'https://saubhagya.gov.in', 'Official portal for last-mile electricity connections.'),
  mkSrc('src_ujala_gov', 'UJALA Energy Efficient Appliances Portal', 'Ministry of Power / EESL', 'https://ujala.gov.in', 'Official portal for subsidized LED lighting and energy-efficient fans/tubelights.'),
  mkSrc('src_mohua_gov', 'Ministry of Housing and Urban Affairs Portal', 'Ministry of Housing and Urban Affairs', 'https://mohua.gov.in', 'Official portal for AMRUT 2.0, PMAY-U 2.0, and Smart Cities.'),
  mkSrc('src_svamitva_nic', 'SVAMITVA Rural Property Card Portal', 'Ministry of Panchayati Raj', 'https://svamitva.nic.in', 'Official portal for drone-surveyed village abadi property ownership cards.'),

  // ==========================================
  // SOCIAL SECURITY, PENSION & DIVYANGJAN
  // ==========================================
  mkSrc('src_pmsym_maandhan', 'Maandhan Unorganized Worker & Trader Pension Portal', 'Ministry of Labour and Employment', 'https://maandhan.in', 'Official portal for PM-SYM and National Pension Scheme for Traders (NPS-Traders).'),
  mkSrc('src_jansuraksha_in', 'JanSuraksha Insurance Portals (PMSBY & PMJJBY)', 'Ministry of Finance (DFS)', 'https://www.jansuraksha.in', 'Official portal for PM Suraksha Bima and PM Jeevan Jyoti Bima.'),
  mkSrc('src_nsap_dord', 'National Social Assistance Programme (NSAP) Portal', 'Ministry of Rural Development', 'https://nsap.dord.gov.in', 'Official portal for IGNOAPS, IGNWPS, IGNDPS, and NFBS.'),
  mkSrc('src_depwd_gov', 'Dept. of Empowerment of Persons with Disabilities Portal', 'Ministry of Social Justice and Empowerment', 'https://depwd.gov.in', 'Official portal for UDID, ADIP, Sugamya Bharat, and Divyang scholarships.'),
  mkSrc('src_udid_gov', 'Unique Disability ID (UDID) National Portal', 'Ministry of Social Justice and Empowerment', 'https://www.swavlambancard.gov.in', 'Official national portal for Universal ID card for Persons with Disabilities.'),
  mkSrc('src_epfindia_gov', 'Employees Provident Fund Organisation (EPFO) Portal', 'Ministry of Labour and Employment', 'https://www.epfindia.gov.in', 'Official portal for EPF, EPS-95 Pension, and EDLI Insurance.'),
  mkSrc('src_eshram_gov', 'e-Shram National Unorganized Workers Database', 'Ministry of Labour and Employment', 'https://eshram.gov.in', 'Official portal for UAN registration of unorganized workers and welfare delivery.'),
  mkSrc('src_seniorcitizens_gov', 'National Senior Citizen Welfare & Vayoshri Portal', 'Ministry of Social Justice and Empowerment', 'https://socialjustice.gov.in', 'Official guidelines for Rashtriya Vayoshri Yojana and Elderline (14567).'),

  // ==========================================
  // BIHAR STATE GOVERNMENT PORTALS
  // ==========================================
  mkSrc('src_bihar_7nischay', 'Bihar Saat Nischay Youth Mission Portal', 'Government of Bihar', 'https://www.7nishchay-yuvaupmission.bihar.gov.in', 'Official portal for Bihar Student Credit Card, Swayam Sahayata Bhatta, and Kushal Yuva.', { state: 'Bihar' }),
  mkSrc('src_bihar_medhasoft', 'Bihar MedhaSoft Scholarship & Utthan Portal', 'Education Department, Government of Bihar', 'https://medhasoft.bihar.gov.in', 'Official Bihar portal for Mukhyamantri Kanya Utthan, Balika Cycle, and Metric/Inter Protsahan.', { state: 'Bihar' }),
  mkSrc('src_bihar_udyami', 'Bihar Udyami Yojana Official Portal', 'Department of Industries, Government of Bihar', 'https://udyami.bihar.gov.in', 'Official portal for Mukhyamantri Udyami Yojana and Bihar Laghu Udyami Yojana.', { state: 'Bihar' }),
  mkSrc('src_bihar_agri', 'Bihar Agriculture DBT Portal', 'Department of Agriculture, Government of Bihar', 'https://dbtagriculture.bihar.gov.in', 'Official portal for Krishi Input Anudan, Diesel Anudan, and Bihar agricultural subsidies.', { state: 'Bihar' }),
  mkSrc('src_bihar_sspmis', 'Bihar Social Security Pension (SSPMIS) Portal', 'Social Welfare Department, Government of Bihar', 'https://www.sspmis.bihar.gov.in', 'Official portal for Laxmi Bai Widow Pension, MVPY Old Age Pension, and Bihar Disability Pension.', { state: 'Bihar' }),
  mkSrc('src_bihar_serviceplus', 'Bihar RTPS / ServicePlus Citizen Portal', 'Government of Bihar', 'https://serviceonline.bihar.gov.in', 'Official Bihar service portal for Kanya Vivah, Parvarish, Kabir Antyeshti, and certificates.', { state: 'Bihar' }),
  mkSrc('src_bihar_pms', 'Bihar Post-Matric Scholarship Portal', 'Education Department, Government of Bihar', 'https://pmsonline.bih.nic.in', 'Official Bihar state scholarship portal for SC, ST, BC, and EBC post-matric students.', { state: 'Bihar' }),
  mkSrc('src_bihar_jeevika', 'Bihar Rural Livelihoods & Rural Development Portal', 'Rural Development Dept., Government of Bihar', 'https://state.bihar.gov.in/ruraldev', 'Official Bihar Rural Development portal covering JEEViKA women SHG livelihoods and rural welfare.', { state: 'Bihar' }),

  // ==========================================
  // UTTAR PRADESH STATE GOVERNMENT PORTALS
  // ==========================================
  mkSrc('src_up_mksy', 'UP Mukhyamantri Kanya Sumangala Yojana Portal', 'Women & Child Development Dept., Govt. of UP', 'https://mksy.up.gov.in', 'Official portal for conditional cash transfer across 6 girl child milestones in UP.', { state: 'Uttar Pradesh' }),
  mkSrc('src_up_sspy', 'UP Integrated Social Pension Portal (SSPY)', 'Social Welfare Department, Government of UP', 'https://sspy-up.gov.in', 'Official UP portal for Vridhavastha, Nirashrit Mahila, and Divyangjan pensions.', { state: 'Uttar Pradesh' }),
  mkSrc('src_up_scholarship', 'UP Scholarship & Fee Reimbursement Portal', 'Social Welfare Department, Government of UP', 'https://scholarship.up.gov.in', 'Official Pre-Matric and Post-Matric UP Scholarship portal.', { state: 'Uttar Pradesh' }),
  mkSrc('src_up_shadianudan', 'UP Shadi Anudan & Samuhik Vivah Portal', 'Social Welfare Department, Government of UP', 'https://shadianudan.upsdc.gov.in', 'Official portal for marriage assistance for daughters from low-income UP families.', { state: 'Uttar Pradesh' }),
  mkSrc('src_up_msme', 'UP MSME One-Connect (ODOP & Vishwakarma Samman)', 'MSME & Export Promotion Dept., Govt. of UP', 'https://diupmsme.upsdc.gov.in', 'Official UP portal for ODOP, Vishwakarma Shram Samman, and Mukhyamantri Yuva Swarozgar.', { state: 'Uttar Pradesh' }),
  mkSrc('src_up_agri', 'UP Agriculture & Farmer Welfare DBT Portal', 'Department of Agriculture, Government of UP', 'https://agriculture.up.gov.in', 'Official portal for UP farmer subsidies, farm machinery, and Kisan Kalyan.', { state: 'Uttar Pradesh' }),
  mkSrc('src_up_gov', 'Government of Uttar Pradesh Official Portal', 'Government of Uttar Pradesh', 'https://up.gov.in', 'Official UP state portal for Mukhyamantri Abhyudaya, Bal Seva, and state welfare schemes.', { state: 'Uttar Pradesh' }),

  // ==========================================
  // OTHER STATE GOVERNMENT PORTALS
  // ==========================================
  mkSrc('src_mh_ladkibahin', 'Maharashtra Mukhyamantri Majhi Ladki Bahin Portal', 'Women & Child Dev. Dept., Govt. of Maharashtra', 'https://ladakibahin.maharashtra.gov.in', 'Official portal for Maharashtra women monthly financial assistance.', { state: 'Maharashtra' }),
  mkSrc('src_mh_mahadbt', 'Maharashtra MahaDBT Scholarship & Farmer Portal', 'Government of Maharashtra', 'https://mahadbt.maharashtra.gov.in', 'Unified Maharashtra DBT portal for scholarships, agriculture, and social welfare.', { state: 'Maharashtra' }),
  mkSrc('src_ka_sevasindhu', 'Karnataka Seva Sindhu Guarantee Schemes Portal', 'Government of Karnataka', 'https://sevasindhugs.karnataka.gov.in', 'Official portal for Gruha Lakshmi, Gruha Jyothi, Yuva Nidhi, and Anna Bhagya.', { state: 'Karnataka' }),
  mkSrc('src_tn_portal', 'Tamil Nadu Government & Scholarship Portals', 'Government of Tamil Nadu', 'https://www.tn.gov.in', 'Official portal for Kalaignar Magalir Urimai, Pudhumai Penn, and Tamil Pudhalvan.', { state: 'Tamil Nadu' }),
  mkSrc('src_od_krushak', 'Odisha Krushak Assistance (KALIA / CM-Kisan) Portal', 'Dept. of Agriculture & FE, Govt. of Odisha', 'https://krushak.odisha.gov.in', 'Official portal for Odisha farmer financial assistance and Subhadra welfare.', { state: 'Odisha' }),
  mkSrc('src_od_portal', 'Government of Odisha Welfare Portals', 'Government of Odisha', 'https://www.odisha.gov.in', 'Official Odisha portal for Subhadra Yojana, BSKY/Gopabandhu Jan Arogya, and Madhu Babu Pension.', { state: 'Odisha' }),
  mkSrc('src_rj_maay', 'Rajasthan Mukhyamantri Ayushman Arogya & Welfare', 'Government of Rajasthan', 'https://maayojana.rajasthan.gov.in', 'Official portal for Rajasthan universal health coverage, Palanhar, and state welfare.', { state: 'Rajasthan' }),
  mkSrc('src_rj_portal', 'Government of Rajasthan Jan Kalyan Portal', 'Government of Rajasthan', 'https://rajasthan.gov.in', 'Official portal for Indira Gandhi Smartphone, Anuprati Coaching, and Kali Bai Scooty.', { state: 'Rajasthan' }),
  mkSrc('src_mp_ladli', 'Madhya Pradesh Ladli Behna & Ladli Laxmi Portal', 'Women & Child Dev. Dept., Govt. of MP', 'https://cmladlibahna.mp.gov.in', 'Official MP portal for Mukhyamantri Ladli Behna Yojana.', { state: 'Madhya Pradesh' }),
  mkSrc('src_mp_portal', 'Madhya Pradesh Samagra & Scholarship Portal', 'Government of Madhya Pradesh', 'https://mp.gov.in', 'Official MP portal for Sambal Yojana, Medhavi Vidyarthi, and Ladli Laxmi.', { state: 'Madhya Pradesh' }),
  mkSrc('src_wb_kanyashree', 'West Bengal Kanyashree & Lakshmir Bhandar Portals', 'Government of West Bengal', 'https://wbkanyashree.gov.in', 'Official WB portal for Kanyashree Prakalpa, Rupashree, and Lakshmir Bhandar.', { state: 'West Bengal' }),
  mkSrc('src_wb_portal', 'Government of West Bengal Egiye Bangla Portal', 'Government of West Bengal', 'https://wb.gov.in', 'Official portal for Swasthya Sathi, Krishak Bandhu, and Student Credit Card.', { state: 'West Bengal' }),
  mkSrc('src_jh_mmmsy', 'Jharkhand Mukhyamantri Maiya Samman Portal', 'Women & Child Dev. Dept., Govt. of Jharkhand', 'https://mmmsy.jharkhand.gov.in', 'Official portal for Jharkhand women financial assistance and Savitribai Phule Kishori.', { state: 'Jharkhand' }),
  mkSrc('src_cg_mahtari', 'Chhattisgarh Mahtari Vandan Yojana Portal', 'Women & Child Dev. Dept., Govt. of Chhattisgarh', 'https://mahtarivandan.cgstate.gov.in', 'Official portal for Chhattisgarh married women monthly financial support.', { state: 'Chhattisgarh' }),
  mkSrc('src_tg_portal', 'Telangana Praja Palana & State Welfare Portal', 'Government of Telangana', 'https://www.telangana.gov.in', 'Official portal for Mahalakshmi, Gruha Jyothi, Rythu Bharosa, and Kalyana Lakshmi.', { state: 'Telangana' }),
  mkSrc('src_ap_portal', 'Andhra Pradesh State Welfare Portal', 'Government of Andhra Pradesh', 'https://www.ap.gov.in', 'Official portal for Talliki Vandanam, Annadata Sukhibhava, and NTR Bharosa Pensions.', { state: 'Andhra Pradesh' }),
  mkSrc('src_gj_portal', 'Gujarat Digital Gujarat Welfare Portal', 'Government of Gujarat', 'https://www.digitalgujarat.gov.in', 'Official portal for Namo Lakshmi, Vahli Dikri, and Gujarat state scholarships.', { state: 'Gujarat' }),
  mkSrc('src_hr_saral', 'Haryana Antyodaya SARAL Citizen Portal', 'Government of Haryana', 'https://saralharyana.gov.in', 'Official portal for Lado Lakshmi, Old Age Samman Allowance, and Chirayu Haryana.', { state: 'Haryana' }),
  mkSrc('src_kl_portal', 'Government of Kerala Welfare & Pension Portal', 'Government of Kerala', 'https://kerala.gov.in', 'Official portal for Karunya Health, Life Mission Housing, and Social Security Pensions.', { state: 'Kerala' }),
  mkSrc('src_as_portal', 'Government of Assam Orunodoi & Welfare Portal', 'Government of Assam', 'https://assam.gov.in', 'Official portal for Orunodoi 2.0/3.0, Nijut Moina, and Arundhati Gold Scheme.', { state: 'Assam' }),
  mkSrc('src_dl_portal', 'Delhi e-District & Social Welfare Portal', 'Government of NCT of Delhi', 'https://edistrict.delhigovt.nic.in', 'Official portal for Delhi Ladli, Jai Bhim Mukhyamantri Pratibha Vikas, and Old Age Pension.', { state: 'Delhi' }),
];
