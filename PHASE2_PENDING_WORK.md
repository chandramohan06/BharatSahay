# Phase 2 Pending Work Tracker

> **Created during Phase 3 setup on branch `feature/phase3-scheme-details-ui`** (branched from `feature/phase2-progress` commit `3083773`).
> **Safety Note:** Production MongoDB Atlas, `main`, and Render deployments remain completely untouched.

---

## 1. Completed Phase 2 Baseline (Carried on `feature/phase2-progress` @ `3083773`)
- **Total Staging Records (`bharatsahay_staging`):** `127` (`126` verified genuine citizen schemes + `1` preserved excluded synthetic test record `SCHEME_E2E_1790260368725`).
- **Completed Verified Batches:**
  - Baseline preserved untouched: `16` records (`15` genuine + `1` E2E test record)
  - Pilot Batch (`batch00_pilot.ts`): `10` schemes
  - Agriculture & Allied (`batch01_agriculture.ts` + `batch01_agriculture_part2.ts`): `53` deduplicated schemes (`57` total incl. baseline & pilot; `7` overlapping sub-components pruned & documented in `masterRegistry.ts`)
  - Healthcare & Wellness (`batch02_healthcare.ts`): `48` schemes (`50` total incl. baseline & pilot)
- **8-Section Data Schema & RBAC:** Upgraded `SchemeVersion` & `Scheme` models across all 8 required tabs + Hindi/English translations + isolated `scheme_feedback` collection with strict `ADMIN`-only read RBAC (`9/9` API tests passing).

---

## 2. Remaining Phase 2 Ingestion Batches (Minimum `174` Additional Verified Schemes Needed for `300+` Target)
1. **Education, Scholarships, Fellowships & Internships (`batch03_education.ts`):** `~38` additional schemes (`2` existing -> `40` total). Covers PM-Vidyalaxmi, PM-USP CSSS/CSIS, PM Internship Scheme, AICTE Pragati/Saksham/Swanath, DST INSPIRE, PMRF, NATS 2.0, PM-YASASVI, SHRESHTA, SC/ST/OBC Pre/Post-Matric & National Overseas/Fellowships, EMRS, PM SHRI, KGBV, UGC Ishan Uday/SJSGC, MeitY & NCDC Internships.
2. **Women, Child & Maternal Welfare (`batch04_women_child.ts`):** `~27` additional schemes (`3` existing -> `30` total). Covers Mission Shakti (Sambal/Samarthya: One Stop Centre, Shakti Sadan, Sakhi Niwas, Palna, BBBP, Nari Adalat), Mission Vatsalya, PM CARES for Children, Poshan 2.0 / Saksham Anganwadi, Lakhpati Didi, WISE-KIRAN/Vigyan Jyoti, LIC Bima Sakhi.
3. **Enterprise, Business, MSME & Skills (`batch05_enterprise_skills.ts`):** `~28` additional schemes (`7` existing -> `35` total). Covers PMKVY 4.0, DDU-GKY, RSETI, NAPS, CGTMSE, MSE-CDP, ZED Certification, SFURTI, ASPIRE, Udyam Assist, TReDS, GeM MSME, DAY-NULM, Startup India Seed Fund, JanSamarth, PM-DAKSH.
4. **Housing, Sanitation & Utilities (`batch06_housing_utilities.ts`):** `~22` additional schemes (`3` existing -> `25` total). Covers PMAY-U 2.0, Jal Jeevan Mission, AMRUT 2.0, SBM-G & SBM-U 2.0, Saubhagya, UJALA, SVAMITVA, PM-JANMAN PVTG Housing, PMGSY, PM-WANI, BharatNet, SUH Urban Shelters.
5. **Social Security, Pensions & Divyangjan (`batch07_social_security.ts`):** `~27` additional schemes (`3` existing -> `30` total). Covers PMJJBY, PMSBY, IGNWPS, IGNDPS, NFBS (₹20,000), EPFO EPS-95 & EDLI, e-Shram, NPS-Traders (PM-LVM), NPS Vatsalya, UDID, ADIP, Rashtriya Vayoshri Yojana, Sugamya Bharat, Senior Citizens Savings Scheme (SCSS).
6. **Bihar State Flagships (`batch08_state_bihar.ts`):** `~19` additional schemes (`1` existing -> `20` total). Covers Bihar Laghu Udyami Yojana, Mukhyamantri Udyami Yojana, Kanya Utthan Yojana, Balika Cycle/Poshak, Kushal Yuva Program, Swayam Sahayata Bhatta, SSPMIS Old Age/Widow/Disability Pensions, Bihar Post-Matric Scholarship, Har Ghar Nal Ka Jal.
7. **Uttar Pradesh State Flagships (`batch09_state_up.ts`):** `~15` additional schemes (`15` total). Covers Mukhyamantri Kanya Sumangala (₹25k), SSPY Old Age/Widow/Divyang Pensions, UP Scholarship, Mukhyamantri Abhyudaya, Vishwakarma Shram Samman, Samuhik Vivah, ODOP, Yuva Swarozgar, Bal Seva Yojana.
8. **Other State Flagships (`batch10_state_other.ts`):** `~25–35` verified schemes across MH, KA, TN, OD, RJ, MP, WB, GJ, TG, AP, KL, HR, AS, JH, CG, DL (Majhi Ladki Bahin, Gruha Lakshmi, Subhadra, Ladli Behna, Lakshmir Bhandar, Kanyashree, Maiya Samman, Mahtari Vandan, Orunodoi 3.0, Pudhumai Penn, etc.).

---

## 3. Pending Legacy Enrichment & Verification Gates
- **15 Genuine Baseline Schemes Enrichment:** Upgrade `SCHEME_PM_KISAN`, `SCHEME_MGNREGA`, `SCHEME_PM_JAY`, `SCHEME_PM_MUDRA`, `SCHEME_SUKANYA_SAMRIDDHI`, `SCHEME_ATAL_PENSION`, `SCHEME_PMAY_URBAN`, `SCHEME_PM_SVANIDHI`, `SCHEME_IGNOAPS`, `SCHEME_PM_POSHAN`, `SCHEME_STANDUP_INDIA`, `SCHEME_PM_VISHWAKARMA`, `SCHEME_PMEGP`, `SCHEME_PM_KMY`, `SCHEME_PMMVY` with complete 8-section fields + Hindi translations via additive `SchemeVersion` v2 in `bharatsahay_staging` while keeping `SCHEME_E2E_1790260368725` unchanged and excluded.
- **Direct HTTP `.gov.in` Reachability Check:** Workstation corporate proxy (Sophos) blocks outbound direct HTTP fetches to `.gov.in` portals; final production URL health check remains to be verified from an unrestricted environment prior to production Atlas write approval.
- **Production Safety Gate:** Final staging-to-production migration remains gated pending full 300+ staging validation and explicit owner approval.
