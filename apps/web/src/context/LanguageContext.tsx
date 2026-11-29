import React, { createContext, useContext, useState } from 'react';

export type Language = 'en' | 'hi';

export interface Translations {
  [key: string]: {
    en: string;
    hi: string;
  };
}

export const translations: Translations = {
  // Brand
  brandName: { en: 'BharatSahay', hi: 'भारतसहाय' },
  brandSubtitle: { en: 'Citizen Scheme Discovery', hi: 'नागरिक योजना सेवा' },

  // Navigation
  navHome: { en: 'Home', hi: 'होम' },
  navExplore: { en: 'Explore Schemes', hi: 'योजनाएं खोजें' },
  navEligibility: { en: 'Check Eligibility', hi: 'पात्रता जांचें' },
  navDocuments: { en: 'Required Documents', hi: 'आवश्यक दस्तावेज' },
  navAiAssistant: { en: 'AI Assistant', hi: 'एआई सहायक' },
  navDashboard: { en: 'My Dashboard', hi: 'मेरा डैशबोर्ड' },
  navAdmin: { en: 'Admin Portal', hi: 'एडमिन पोर्टल' },
  navLogin: { en: 'Log in', hi: 'लॉग इन' },
  navRegister: { en: 'Citizen Register', hi: 'पंजीकरण' },
  navLogout: { en: 'Logout', hi: 'लॉगआउट' },

  // Hero
  heroEyebrow: {
    en: 'GOVERNMENT BENEFITS, MADE SIMPLER',
    hi: 'सरकारी लाभ और कल्याण योजनाएं, अब सरल',
  },
  heroHeading: {
    en: 'Find the Government Schemes You Deserve.',
    hi: 'अपने हक़ की सरकारी योजनाएं खोजें और लाभ पाएं।',
  },
  heroSubtext: {
    en: 'Discover relevant schemes, understand eligibility and prepare the right documents with clear, step-by-step guidance.',
    hi: 'अपनी पात्रता समझें, आवश्यक प्रमाण-पत्र तैयार करें और आधिकारिक सरकारी योजनाओं की पूरी जानकारी प्राप्त करें।',
  },
  heroSearchPlaceholder: {
    en: 'Search schemes, benefits or eligibility (e.g. Kisan, scholarship, pension)...',
    hi: 'योजनाओं, लाभ या पात्रता की खोज करें (उदा. किसान, छात्रवृत्ति, पेंशन)...',
  },
  heroPrimaryCta: { en: 'Explore Schemes', hi: 'योजनाएं देखें' },
  heroSecondaryCta: { en: 'Check Eligibility', hi: 'पात्रता जांचें' },
  heroQuickPillsLabel: { en: 'Trending searches:', hi: 'लोकप्रिय खोजें:' },

  // Categories
  categoriesEyebrow: { en: 'EXPLORE BY SECTOR', hi: 'श्रेणी अनुसार खोजें' },
  categoriesTitle: { en: 'Schemes for Every Citizen', hi: 'हर नागरिक के लिए कल्याणकारी योजनाएं' },
  categoriesSub: {
    en: 'Browse government welfare programs across key life and livelihood sectors.',
    hi: 'प्रमुख क्षेत्रों के अनुसार केंद्र एवं राज्य सरकार की सत्यापित योजनाएं खोजें।',
  },

  // Featured
  featuredEyebrow: { en: 'OFFICIAL KNOWLEDGE BASE', hi: 'आधिकारिक योजनाएं' },
  featuredTitle: { en: 'Featured Government Schemes', hi: 'प्रमुख सरकारी योजनाएं' },
  featuredSub: {
    en: 'Verified schemes backed by official ministry notifications and direct benefits.',
    hi: 'मंत्रालयों की आधिकारिक अधिसूचनाओं द्वारा सत्यापित एवं सक्रिय योजनाएं।',
  },
  viewDetails: { en: 'View Details', hi: 'पूरा विवरण देखें' },
  filterAll: { en: 'All Categories', hi: 'सभी श्रेणियां' },
  noSchemesFound: { en: 'No schemes match the selected filter', hi: 'चुने गए फ़िल्टर के अनुसार कोई योजना नहीं मिली' },

  // How it works
  howTitle: { en: 'How BharatSahay Works', hi: 'भारतसहाय कैसे काम करता है' },
  howSub: {
    en: 'Three transparent steps to discover, verify and prepare for government assistance.',
    hi: 'सरकारी सहायता खोजने, पात्रता जांचने और आवेदन करने के तीन सरल कदम।',
  },
  step1Title: { en: '1. Discover Schemes', hi: '1. संबंधित योजना खोजें' },
  step1Desc: {
    en: 'Search by sector, keyword, or your background in English, Hindi, or Hinglish.',
    hi: 'कृषि, शिक्षा, स्वास्थ्य या व्यवसाय में से अपने लिए उपयुक्त योजनाएं खोजें।',
  },
  step2Title: { en: '2. Check Deterministic Eligibility', hi: '2. पात्रता का सटीक आकलन' },
  step2Desc: {
    en: 'Verify your eligibility instantly against published statutory guidelines with transparent rules.',
    hi: 'आधिकारिक नियमों के अनुसार अपनी पात्रता का बिना किसी असमंजस के त्वरित सत्यापन करें।',
  },
  step3Title: { en: '3. Prepare Documents & Apply', hi: '3. दस्तावेज तैयार कर आवेदन' },
  step3Desc: {
    en: 'Review required certificate specifications, issuing authorities, and apply directly on official portals.',
    hi: 'आवश्यक प्रमाण पत्रों की सूची जांचें और संबंधित आधिकारिक पोर्टल पर सीधे आवेदन करें।',
  },

  // Trust & Guidance
  trustTitle: {
    en: 'Reliable, Citizen-First Digital Governance',
    hi: 'नागरिक-हितैषी, पारदर्शी एवं आधिकारिक मंच',
  },
  trustSub: {
    en: 'BharatSahay bridges the information gap between government welfare programs and everyday citizens with verified accuracy.',
    hi: 'भारतसहाय सरकारी कल्याणकारी योजनाओं और आम नागरिकों के बीच प्रामाणिक जानकारी का सेतु है।',
  },
  trust1Title: { en: 'Official Portals Only', hi: 'केवल आधिकारिक स्रोत' },
  trust1Desc: {
    en: 'Information is sourced and cited directly from official .gov.in and .nic.in records.',
    hi: 'सभी विवरण आधिकारिक सरकारी वेबसाइटों (.gov.in / .nic.in) से सत्यापित हैं।',
  },
  trust2Title: { en: 'Deterministic Rules', hi: 'पारदर्शी नियम' },
  trust2Desc: {
    en: 'Transparent rule evaluations show exactly which criteria you meet and what is missing.',
    hi: 'पात्रता नियम स्पष्ट रूप से दर्शाते हैं कि आप कौन-सी शर्तें पूरी करते हैं।',
  },
  trust3Title: { en: 'No Login Required to Search', hi: 'बिना लॉगिन खुली खोज' },
  trust3Desc: {
    en: 'Citizens can freely search, read scheme details and document checklists without an account.',
    hi: 'कोई भी नागरिक बिना किसी खाते या शुल्क के सभी योजनाओं की जानकारी प्राप्त कर सकता है।',
  },

  // Footer
  footerMission: {
    en: 'BharatSahay is a citizen-first digital initiative dedicated to simplifying government welfare discovery, eligibility guidance, and document readiness across India.',
    hi: 'भारतसहाय एक नागरिक-हितैषी डिजिटल पहल है जो भारत भर में सरकारी योजनाओं की खोज, पात्रता मार्गदर्शन और आवश्यक दस्तावेजों की तैयारी को सरल बनाती है।',
  },
  footerDisclaimer: {
    en: 'BharatSahay is an informational scheme discovery platform. Official applications and final welfare disbursements are processed exclusively by respective government ministries.',
    hi: 'भारतसहाय एक सूचनात्मक योजना खोज मंच है। अंतिम आवेदन और लाभ वितरण केवल संबंधित सरकारी विभागों द्वारा ही किए जाते हैं।',
  },
  quickLinks: { en: 'Quick Links', hi: 'त्वरित लिंक' },
  helpResources: { en: 'Citizen Resources', hi: 'नागरिक संसाधन' },
  officialNotice: { en: 'Public Information Notice', hi: 'सार्वजनिक सूचना' },
};

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  toggleLanguage: () => void;
  t: (key: string) => string;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [language, setLanguageState] = useState<Language>(() => {
    try {
      const saved = localStorage.getItem('bharatsahay_lang');
      return saved === 'hi' ? 'hi' : 'en';
    } catch {
      return 'en';
    }
  });

  const setLanguage = (lang: Language) => {
    setLanguageState(lang);
    try {
      localStorage.setItem('bharatsahay_lang', lang);
    } catch {
      // ignore
    }
  };

  const toggleLanguage = () => {
    setLanguage(language === 'en' ? 'hi' : 'en');
  };

  const t = (key: string): string => {
    const item = translations[key];
    if (!item) return key;
    return item[language] || item.en || key;
  };

  return (
    <LanguageContext.Provider value={{ language, setLanguage, toggleLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = (): LanguageContextType => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
};
