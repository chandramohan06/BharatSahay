import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { schemeService } from '../services/schemeService';
import { IScheme } from '@bharatsahay/shared';
import { Button } from '../components/ui/Button';
import { SchemeCard } from '../components/schemes/SchemeCard';
import { SchemeDetailsModal } from '../components/schemes/SchemeDetailsModal';
import { useLanguage } from '../context/LanguageContext';
import {
  Search,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  FileText,
  FileCheck2,
  Lock,
  Building2,
  RefreshCw,
  ChevronRight,
  BookOpen,
  Compass,
  AlertCircle,
} from 'lucide-react';

interface CategoryItem {
  key: string;
  nameEn: string;
  nameHi: string;
  descriptionEn: string;
  descriptionHi: string;
  image: string;
  fallbackColor: string;
  badge: string;
}

const CATEGORIES: CategoryItem[] = [
  {
    key: 'Agriculture',
    nameEn: 'Agriculture & Farmers',
    nameHi: 'कृषि एवं किसान कल्याण',
    descriptionEn: 'Direct income support, crop protection, and social security for farmer families.',
    descriptionHi: 'किसान परिवारों के लिए सीधी आय सहायता, फसल सुरक्षा और सामाजिक पेंशन।',
    image: '/images/category-agriculture.jpg',
    fallbackColor: 'from-emerald-600 to-green-700',
    badge: 'PM-KISAN • PM-KMY',
  },
  {
    key: 'Healthcare',
    nameEn: 'Healthcare & Wellness',
    nameHi: 'स्वास्थ्य एवं परिवार कल्याण',
    descriptionEn: 'Cashless hospital coverage up to ₹5 Lakh per year for vulnerable families.',
    descriptionHi: 'निर्बल परिवारों के लिए प्रति वर्ष ₹5 लाख तक का कैशलेस स्वास्थ्य सुरक्षा कवर।',
    image: '/images/category-healthcare.jpg',
    fallbackColor: 'from-rose-600 to-red-700',
    badge: 'Ayushman Bharat PM-JAY',
  },
  {
    key: 'Education & Child Welfare',
    nameEn: 'Education & Scholarships',
    nameHi: 'शिक्षा एवं छात्रवृत्ति',
    descriptionEn: 'School nutrition, tuition assistance, and higher education financial support.',
    descriptionHi: 'स्कूली पोषण, छात्रवृत्ति और उच्च शिक्षा के लिए सरकारी आर्थिक सहायता।',
    image: '/images/category-education.jpg',
    fallbackColor: 'from-cyan-600 to-blue-700',
    badge: 'PM POSHAN • Scholarships',
  },
  {
    key: 'Women & Child Welfare',
    nameEn: 'Women & Family Welfare',
    nameHi: 'महिला एवं बाल विकास',
    descriptionEn: 'Maternity financial incentives and long-term girl child savings schemes.',
    descriptionHi: 'मातृत्व प्रोत्साहन सहायता और बालिकाओं के लिए उच्च ब्याज बचत योजनाएं।',
    image: '/images/category-women.svg',
    fallbackColor: 'from-pink-600 to-rose-700',
    badge: 'PMMVY • Sukanya Samriddhi',
  },
  {
    key: 'Housing',
    nameEn: 'Housing & Urban Welfare',
    nameHi: 'आवास एवं शहरी विकास',
    descriptionEn: 'Interest subsidies and financial assistance for pucca house construction.',
    descriptionHi: 'पक्के मकान निर्माण और गृह ऋण पर ब्याज अनुदान (सब्सिडी) सहायता।',
    image: '/images/category-housing.jpg',
    fallbackColor: 'from-indigo-600 to-blue-800',
    badge: 'PMAY Housing for All',
  },
  {
    key: 'Employment',
    nameEn: 'Employment & Skills',
    nameHi: 'रोजगार एवं आजीविका',
    descriptionEn: '100 days guaranteed rural employment and micro-enterprise margin support.',
    descriptionHi: '100 दिन का गारंटीड ग्रामीण रोजगार और स्वरोजगार के लिए मार्जिन सब्सिडी।',
    image: '/images/category-employment.jpg',
    fallbackColor: 'from-amber-600 to-orange-700',
    badge: 'MGNREGA • PMEGP',
  },
  {
    key: 'Entrepreneurship',
    nameEn: 'Small Business & MSME',
    nameHi: 'सूक्ष्म व्यवसाय एवं उद्यम',
    descriptionEn: 'Collateral-free business loans, street vendor credit, and artisan toolkits.',
    descriptionHi: 'बिना गारंटी व्यवसाय ऋण, रेहड़ी-पटरी विक्रेताओं और कारीगरों के लिए सहायता।',
    image: '/images/category-business.svg',
    fallbackColor: 'from-yellow-600 to-amber-700',
    badge: 'PM MUDRA • PM SVANidhi',
  },
  {
    key: 'Pension',
    nameEn: 'Senior Citizens & Pension',
    nameHi: 'पेंशन एवं वरिष्ठ नागरिक',
    descriptionEn: 'Guaranteed monthly old-age pensions for financial dignity after 60.',
    descriptionHi: '60 वर्ष की आयु के पश्चात वित्तीय स्वतंत्रता और सम्मानजनक मासिक पेंशन।',
    image: '/images/category-pension.svg',
    fallbackColor: 'from-purple-600 to-indigo-700',
    badge: 'Atal Pension • IGNOAPS',
  },
];

export const HomePage: React.FC = () => {
  const navigate = useNavigate();
  const { language, t } = useLanguage();
  const isHi = language === 'hi';

  const [heroSearch, setHeroSearch] = useState('');
  const [schemes, setSchemes] = useState<IScheme[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [isLoading, setIsLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [selectedScheme, setSelectedScheme] = useState<IScheme | null>(null);

  // Load real verified schemes from schemeService
  const loadSchemes = async () => {
    setIsLoading(true);
    setFetchError(null);
    try {
      const res = await schemeService.getPublicSchemes();
      setSchemes(res.schemes || []);
    } catch (err: any) {
      console.error('Failed to load schemes:', err);
      setFetchError(err.message || 'Unable to connect to scheme database. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadSchemes();
  }, []);

  const handleHeroSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!heroSearch.trim()) {
      navigate('/search');
      return;
    }
    navigate(`/search?q=${encodeURIComponent(heroSearch.trim())}`);
  };

  const handleTrendingClick = (term: string) => {
    navigate(`/search?q=${encodeURIComponent(term)}`);
  };

  const handleCategoryCardClick = (catKey: string) => {
    setSelectedCategory(catKey);
    // Smooth scroll down to featured schemes section
    const elem = document.getElementById('featured-schemes-section');
    if (elem) {
      elem.scrollIntoView({ behavior: 'smooth' });
    }
  };

  // Filter schemes based on active category
  const filteredSchemes =
    selectedCategory === 'All'
      ? schemes
      : schemes.filter((s) => s.category.toLowerCase().includes(selectedCategory.toLowerCase()));

  // Available categories with schemes in database
  const availableCategories = ['All', ...Array.from(new Set(schemes.map((s) => s.category)))];

  return (
    <div className="space-y-16 sm:space-y-24 pb-20 bg-white">
      {/* =========================================================================
          HERO SECTION (Two-column, responsive, citizen-first)
         ========================================================================= */}
      <section className="relative overflow-hidden bg-gradient-to-b from-[#f3f7fc] via-[#f7faff] to-white pt-10 sm:pt-16 pb-16 sm:pb-24 border-b border-slate-200/70">
        {/* Soft background glow circles */}
        <div
          aria-hidden="true"
          className="absolute top-0 right-1/4 -mt-20 w-96 h-96 bg-blue-100/40 rounded-full blur-3xl pointer-events-none"
        />
        <div
          aria-hidden="true"
          className="absolute bottom-0 left-10 w-72 h-72 bg-emerald-100/30 rounded-full blur-2xl pointer-events-none"
        />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 items-center">
            {/* Left Column: Headline, Description, Search Bar, CTAs */}
            <div className="lg:col-span-7 space-y-6 sm:space-y-8 text-left">
              {/* Eyebrow Pill */}
              <div className="inline-flex items-center gap-2 bg-blue-50 border border-blue-200/80 px-3.5 py-1.5 rounded-full shadow-2xs">
                <span className="w-2 h-2 rounded-full bg-blue-600 animate-pulse" />
                <span className="text-xs font-bold uppercase tracking-wider text-blue-900">
                  {t('heroEyebrow')}
                </span>
              </div>

              {/* Main Heading */}
              <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-5xl font-black text-slate-900 tracking-tight leading-[1.15]">
                {t('heroHeading')}
              </h1>

              {/* Supporting Subtext */}
              <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-2xl">
                {t('heroSubtext')}
              </p>

              {/* Prominent Search Bar */}
              <form
                onSubmit={handleHeroSearchSubmit}
                className="relative bg-white p-2 rounded-2xl sm:rounded-3xl shadow-lg shadow-blue-900/5 border border-slate-200/90 focus-within:border-blue-500 focus-within:ring-4 focus-within:ring-blue-100 transition-all max-w-2xl"
              >
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                  <div className="flex items-center flex-1 px-3">
                    <Search className="w-5 h-5 text-blue-600 shrink-0 mr-3" />
                    <input
                      type="text"
                      value={heroSearch}
                      onChange={(e) => setHeroSearch(e.target.value)}
                      placeholder={t('heroSearchPlaceholder')}
                      aria-label="Search government schemes"
                      className="w-full py-2.5 text-sm sm:text-base text-slate-900 placeholder:text-slate-400 bg-transparent focus:outline-hidden"
                    />
                  </div>

                  <Button
                    type="submit"
                    variant="primary"
                    size="md"
                    className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-6 rounded-xl sm:rounded-2xl shadow-sm text-sm"
                  >
                    <span>{isHi ? 'खोजें' : 'Search Schemes'}</span>
                    <ArrowRight className="w-4 h-4 ml-1.5" />
                  </Button>
                </div>
              </form>

              {/* Quick Trending Searches */}
              <div className="flex flex-wrap items-center gap-2 text-xs pt-1">
                <span className="font-semibold text-slate-500">{t('heroQuickPillsLabel')}</span>
                {['PM-KISAN', 'Ayushman Bharat', 'Scholarship', 'Mudra Loan', 'Awas Yojana'].map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => handleTrendingClick(tag)}
                    className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 hover:border-blue-300 text-slate-700 hover:text-blue-700 hover:bg-blue-50/50 transition-colors cursor-pointer font-medium"
                  >
                    {tag}
                  </button>
                ))}
              </div>

              {/* Direct CTA Buttons */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-2">
                <Button
                  size="lg"
                  variant="primary"
                  onClick={() => navigate('/search')}
                  className="bg-blue-600 hover:bg-blue-700 text-white font-bold shadow-md shadow-blue-600/20 px-7"
                >
                  <Compass className="w-5 h-5 mr-2" />
                  <span>{t('heroPrimaryCta')}</span>
                </Button>

                <Button
                  size="lg"
                  variant="outline"
                  onClick={() => navigate('/eligibility')}
                  className="font-bold text-slate-700 border-slate-300 hover:bg-slate-50 hover:text-emerald-700 hover:border-emerald-300 px-7"
                >
                  <CheckCircle2 className="w-5 h-5 mr-2 text-emerald-600" />
                  <span>{t('heroSecondaryCta')}</span>
                </Button>
              </div>

              {/* Civic Trust Marks */}
              <div className="pt-4 flex flex-wrap items-center gap-y-2 gap-x-6 text-xs text-slate-500 font-medium">
                <div className="flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>{isHi ? 'सत्यापित सरकारी पोर्टल' : 'Official Government Portals'}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <FileCheck2 className="w-4 h-4 text-blue-600 shrink-0" />
                  <span>{isHi ? 'नियम-आधारित पात्रता' : 'Deterministic Rules Engine'}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Lock className="w-4 h-4 text-purple-600 shrink-0" />
                  <span>{isHi ? 'बिना लॉगिन खुली खोज' : 'Public Access Without Login'}</span>
                </div>
              </div>
            </div>

            {/* Right Column: Hero Citizen Imagery */}
            <div className="lg:col-span-5 relative">
              <div className="relative mx-auto max-w-md lg:max-w-none">
                {/* Decorative border frame */}
                <div className="absolute -inset-2 rounded-3xl bg-gradient-to-tr from-blue-600 to-emerald-500 opacity-20 blur-lg" />

                <div className="relative rounded-3xl overflow-hidden shadow-2xl border-4 border-white bg-white">
                  <img
                    src="/images/hero-citizens.jpg"
                    alt="Indian citizens including a farmer, student, mother, and senior citizen benefiting from government welfare schemes"
                    loading="eager"
                    className="w-full h-[360px] sm:h-[440px] object-cover object-center"
                    onError={(e) => {
                      // Fallback in case of image load delay
                      (e.target as HTMLImageElement).src = '/images/category-agriculture.jpg';
                    }}
                  />

                  {/* Floating Citizen Overlay Card */}
                  <div className="absolute bottom-4 left-4 right-4 bg-white/95 backdrop-blur-md p-4 rounded-2xl border border-slate-200/80 shadow-lg">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                        <CheckCircle2 className="w-6 h-6" />
                      </div>
                      <div className="text-xs">
                        <span className="font-bold text-slate-900 block text-sm">
                          {isHi ? 'हर नागरिक का सशक्तिकरण' : 'Empowering Indian Citizens'}
                        </span>
                        <span className="text-slate-600 block mt-0.5">
                          {isHi
                            ? 'किसान, विद्यार्थी, महिला एवं बुजुर्गों के लिए सीधी योजनाएं'
                            : 'Farmers, Students, Women & Senior Citizens Schemes'}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =========================================================================
          SCHEME CATEGORIES (Image-led, fully supported categories)
         ========================================================================= */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        <div className="text-center max-w-3xl mx-auto space-y-3">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-blue-50 text-blue-700 border border-blue-200 uppercase tracking-wider">
            <BookOpen className="w-3.5 h-3.5" />
            <span>{t('categoriesEyebrow')}</span>
          </div>
          <h2 className="text-2xl sm:text-3xl md:text-4xl font-black text-slate-900 tracking-tight">
            {t('categoriesTitle')}
          </h2>
          <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
            {t('categoriesSub')}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {CATEGORIES.map((cat) => {
            const isSelected = selectedCategory.toLowerCase() === cat.key.toLowerCase();
            return (
              <div
                key={cat.key}
                onClick={() => handleCategoryCardClick(cat.key)}
                className={`group relative rounded-3xl overflow-hidden border cursor-pointer transition-all duration-300 flex flex-col justify-between ${
                  isSelected
                    ? 'border-blue-600 ring-2 ring-blue-500 shadow-xl'
                    : 'border-slate-200/90 hover:border-blue-300 hover:shadow-xl bg-white'
                }`}
              >
                {/* Image Banner */}
                <div className="relative h-44 w-full overflow-hidden bg-slate-100">
                  <img
                    src={cat.image}
                    alt={isHi ? cat.nameHi : cat.nameEn}
                    loading="lazy"
                    className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500"
                    onError={(e) => {
                      // Fallback to SVG illustration if specific JPG fails
                      (e.target as HTMLImageElement).src = '/images/category-women.svg';
                    }}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-900/80 via-slate-900/20 to-transparent" />

                  {/* Floating Category Badge */}
                  <span className="absolute bottom-3 left-3 text-[11px] font-bold text-white bg-slate-900/80 backdrop-blur-xs px-2.5 py-1 rounded-lg border border-white/20">
                    {cat.badge}
                  </span>
                </div>

                {/* Card Content */}
                <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                  <div className="space-y-1.5">
                    <h3 className="text-base font-bold text-slate-900 group-hover:text-blue-600 transition-colors">
                      {isHi ? cat.nameHi : cat.nameEn}
                    </h3>
                    <p className="text-xs text-slate-600 leading-relaxed line-clamp-2">
                      {isHi ? cat.descriptionHi : cat.descriptionEn}
                    </p>
                  </div>

                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs font-bold text-blue-600">
                    <span>{isHi ? 'योजनाएं देखें' : 'View Schemes'}</span>
                    <ChevronRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* =========================================================================
          FEATURED SCHEMES SECTION (Real verified schemeService data)
         ========================================================================= */}
      <section id="featured-schemes-section" className="bg-slate-50/70 py-16 sm:py-20 border-y border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-800 border border-emerald-200 uppercase tracking-wider">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                <span>{t('featuredEyebrow')}</span>
              </div>
              <h2 className="text-2xl sm:text-3xl md:text-4xl font-black text-slate-900 tracking-tight">
                {t('featuredTitle')}
              </h2>
              <p className="text-sm sm:text-base text-slate-600 max-w-xl">
                {t('featuredSub')}
              </p>
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={() => navigate('/search')}
              className="self-start md:self-auto font-bold text-blue-700 border-blue-200 hover:bg-blue-50"
            >
              <span>{isHi ? 'सभी योजनाएं देखें' : 'View All Schemes'}</span>
              <ArrowRight className="w-4 h-4 ml-1.5" />
            </Button>
          </div>

          {/* Interactive Category Filter Pills */}
          <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
            <button
              type="button"
              onClick={() => setSelectedCategory('All')}
              className={`px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                selectedCategory === 'All'
                  ? 'bg-blue-600 text-white shadow-sm shadow-blue-600/20'
                  : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
              }`}
            >
              {t('filterAll')} ({schemes.length})
            </button>

            {availableCategories
              .filter((c) => c !== 'All')
              .map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                    selectedCategory.toLowerCase() === cat.toLowerCase()
                      ? 'bg-blue-600 text-white shadow-sm shadow-blue-600/20'
                      : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
                  }`}
                >
                  {cat}
                </button>
              ))}
          </div>

          {/* State Handling: Loading, Error, Empty, Real Schemes */}
          {isLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 py-6">
              {[1, 2, 3, 4, 5, 6].map((idx) => (
                <div
                  key={idx}
                  className="bg-white rounded-3xl p-6 border border-slate-200 shadow-xs space-y-4 animate-pulse"
                >
                  <div className="flex justify-between">
                    <div className="h-5 w-24 bg-slate-200 rounded-full" />
                    <div className="h-5 w-16 bg-slate-200 rounded-full" />
                  </div>
                  <div className="h-6 w-3/4 bg-slate-200 rounded-lg" />
                  <div className="h-4 w-1/2 bg-slate-200 rounded-lg" />
                  <div className="space-y-2 pt-2">
                    <div className="h-3 w-full bg-slate-100 rounded" />
                    <div className="h-3 w-5/6 bg-slate-100 rounded" />
                  </div>
                  <div className="h-12 bg-slate-100 rounded-xl mt-4" />
                </div>
              ))}
            </div>
          ) : fetchError ? (
            <div className="p-8 bg-rose-50 border border-rose-200 rounded-3xl text-center space-y-4 max-w-lg mx-auto">
              <AlertCircle className="w-10 h-10 text-rose-600 mx-auto" />
              <div>
                <h3 className="text-base font-bold text-rose-900">Unable to Load Schemes</h3>
                <p className="text-xs text-rose-700 mt-1">{fetchError}</p>
              </div>
              <Button size="sm" variant="outline" onClick={loadSchemes} className="mx-auto">
                <RefreshCw className="w-4 h-4 mr-1.5" />
                Try Again
              </Button>
            </div>
          ) : filteredSchemes.length === 0 ? (
            <div className="p-12 bg-white rounded-3xl border border-slate-200 text-center space-y-3 max-w-md mx-auto">
              <BookOpen className="w-10 h-10 text-slate-300 mx-auto" />
              <h3 className="text-base font-bold text-slate-900">{t('noSchemesFound')}</h3>
              <p className="text-xs text-slate-500">
                Try selecting "All Categories" to view the full directory of verified programs.
              </p>
              <Button size="sm" variant="outline" onClick={() => setSelectedCategory('All')}>
                Reset Filter
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredSchemes.map((scheme) => (
                <SchemeCard
                  key={scheme.id || scheme.schemeCode}
                  scheme={scheme}
                  onViewDetails={(s) =>
                    navigate(`/schemes/${encodeURIComponent(s.schemeCode || s.id)}`)
                  }
                  onCheckEligibility={(s) =>
                    navigate(`/eligibility?scheme=${encodeURIComponent(s.schemeCode || s.id)}`)
                  }
                />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* =========================================================================
          HOW IT WORKS (Three Step Visual Guide)
         ========================================================================= */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        <div className="text-center max-w-3xl mx-auto space-y-3">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-blue-50 text-blue-700 border border-blue-200 uppercase tracking-wider">
            <Compass className="w-3.5 h-3.5" />
            <span>Step-by-Step Guidance</span>
          </div>
          <h2 className="text-2xl sm:text-3xl md:text-4xl font-black text-slate-900 tracking-tight">
            {t('howTitle')}
          </h2>
          <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
            {t('howSub')}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 relative">
          {/* Step 1 */}
          <div className="bg-white rounded-3xl p-8 border border-slate-200/90 shadow-xs hover:shadow-lg transition-all space-y-4 relative">
            <div className="w-14 h-14 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center font-black text-xl border border-blue-100">
              <Search className="w-7 h-7" />
            </div>
            <h3 className="text-lg font-bold text-slate-900">{t('step1Title')}</h3>
            <p className="text-sm text-slate-600 leading-relaxed">{t('step1Desc')}</p>
          </div>

          {/* Step 2 */}
          <div className="bg-white rounded-3xl p-8 border border-slate-200/90 shadow-xs hover:shadow-lg transition-all space-y-4 relative">
            <div className="w-14 h-14 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-black text-xl border border-emerald-100">
              <CheckCircle2 className="w-7 h-7" />
            </div>
            <h3 className="text-lg font-bold text-slate-900">{t('step2Title')}</h3>
            <p className="text-sm text-slate-600 leading-relaxed">{t('step2Desc')}</p>
          </div>

          {/* Step 3 */}
          <div className="bg-white rounded-3xl p-8 border border-slate-200/90 shadow-xs hover:shadow-lg transition-all space-y-4 relative">
            <div className="w-14 h-14 rounded-2xl bg-purple-50 text-purple-600 flex items-center justify-center font-black text-xl border border-purple-100">
              <FileText className="w-7 h-7" />
            </div>
            <h3 className="text-lg font-bold text-slate-900">{t('step3Title')}</h3>
            <p className="text-sm text-slate-600 leading-relaxed">{t('step3Desc')}</p>
          </div>
        </div>
      </section>

      {/* =========================================================================
          TRUST AND GUIDANCE SECTION (Verified, Private, Public)
         ========================================================================= */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-gradient-to-br from-blue-900 via-indigo-950 to-slate-900 rounded-3xl p-8 sm:p-12 text-white shadow-xl relative overflow-hidden">
          <div
            aria-hidden="true"
            className="absolute -top-16 -right-16 w-64 h-64 bg-blue-500/10 rounded-full blur-3xl pointer-events-none"
          />

          <div className="relative z-10 space-y-8">
            <div className="max-w-2xl space-y-3">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-blue-500/20 text-blue-200 border border-blue-400/30 uppercase tracking-wider">
                <ShieldCheck className="w-3.5 h-3.5 text-blue-300" />
                <span>Citizen Trust Guarantee</span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
                {t('trustTitle')}
              </h2>
              <p className="text-sm sm:text-base text-blue-200/90 leading-relaxed">
                {t('trustSub')}
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-4">
              <div className="p-6 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-xs space-y-2">
                <div className="w-10 h-10 rounded-xl bg-blue-500/20 text-blue-300 flex items-center justify-center">
                  <Building2 className="w-5 h-5" />
                </div>
                <h3 className="text-base font-bold text-white">{t('trust1Title')}</h3>
                <p className="text-xs text-blue-200/80 leading-relaxed">{t('trust1Desc')}</p>
              </div>

              <div className="p-6 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-xs space-y-2">
                <div className="w-10 h-10 rounded-xl bg-emerald-500/20 text-emerald-300 flex items-center justify-center">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
                <h3 className="text-base font-bold text-white">{t('trust2Title')}</h3>
                <p className="text-xs text-blue-200/80 leading-relaxed">{t('trust2Desc')}</p>
              </div>

              <div className="p-6 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-xs space-y-2">
                <div className="w-10 h-10 rounded-xl bg-purple-500/20 text-purple-300 flex items-center justify-center">
                  <Lock className="w-5 h-5" />
                </div>
                <h3 className="text-base font-bold text-white">{t('trust3Title')}</h3>
                <p className="text-xs text-blue-200/80 leading-relaxed">{t('trust3Desc')}</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Reusable Scheme Details Modal */}
      {selectedScheme && (
        <SchemeDetailsModal scheme={selectedScheme} onClose={() => setSelectedScheme(null)} />
      )}
    </div>
  );
};
