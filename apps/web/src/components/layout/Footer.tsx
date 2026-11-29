import React from 'react';
import { Link } from 'react-router-dom';
import { Shield, ExternalLink, FileCheck, CheckCircle2, Lock } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';

export const Footer: React.FC = () => {
  const { language, setLanguage, t } = useLanguage();

  return (
    <footer className="bg-slate-900 text-slate-300 border-t border-slate-800 mt-auto">
      {/* Subtle National Accent Line */}
      <div className="h-1 bg-gradient-to-r from-orange-500 via-white to-emerald-600 w-full" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16 pb-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10 lg:gap-8">
          {/* Brand & Mission (2 cols) */}
          <div className="lg:col-span-2 space-y-4">
            <Link to="/" className="inline-flex items-center space-x-3 group">
              <div className="w-10 h-10 rounded-2xl bg-blue-600 flex items-center justify-center text-white shadow-md group-hover:bg-blue-500 transition-colors">
                <Shield className="w-6 h-6" />
              </div>
              <div>
                <span className="text-xl font-black tracking-tight text-white">
                  Bharat<span className="text-blue-400">Sahay</span>
                </span>
                <span className="block text-[11px] font-semibold tracking-wider text-slate-400 uppercase -mt-1">
                  {t('brandSubtitle')}
                </span>
              </div>
            </Link>

            <p className="text-sm text-slate-400 leading-relaxed max-w-sm">
              {t('footerMission')}
            </p>

            <div className="flex items-center gap-3 pt-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-slate-800 text-emerald-400 border border-slate-700">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>100% Open Civic Architecture</span>
              </span>

              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-slate-800 text-blue-400 border border-slate-700">
                <Lock className="w-3.5 h-3.5" />
                <span>Zero Private Tracking</span>
              </span>
            </div>
          </div>

          {/* Quick Links */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-white">
              {t('quickLinks')}
            </h4>
            <ul className="space-y-2 text-sm">
              <li>
                <Link to="/" className="text-slate-400 hover:text-white transition-colors">
                  {t('navHome')}
                </Link>
              </li>
              <li>
                <Link to="/search" className="text-slate-400 hover:text-white transition-colors">
                  {t('navExplore')}
                </Link>
              </li>
              <li>
                <Link to="/eligibility" className="text-slate-400 hover:text-white transition-colors">
                  {t('navEligibility')}
                </Link>
              </li>
              <li>
                <Link to="/documents" className="text-slate-400 hover:text-white transition-colors">
                  {t('navDocuments')}
                </Link>
              </li>
              <li>
                <Link to="/search?mode=ai" className="text-slate-400 hover:text-white transition-colors">
                  {t('navAiAssistant')}
                </Link>
              </li>
            </ul>
          </div>

          {/* Citizen Portals & Accounts */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-white">
              {t('helpResources')}
            </h4>
            <ul className="space-y-2 text-sm">
              <li>
                <Link to="/login" className="text-slate-400 hover:text-white transition-colors">
                  {t('navLogin')}
                </Link>
              </li>
              <li>
                <Link to="/register" className="text-slate-400 hover:text-white transition-colors">
                  {t('navRegister')}
                </Link>
              </li>
              <li>
                <Link to="/dashboard" className="text-slate-400 hover:text-white transition-colors">
                  {t('navDashboard')}
                </Link>
              </li>
              <li>
                <a
                  href="https://data.gov.in"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center text-slate-400 hover:text-white transition-colors"
                >
                  <span>Open Government Data</span>
                  <ExternalLink className="w-3.5 h-3.5 ml-1 text-slate-500" />
                </a>
              </li>
            </ul>
          </div>

          {/* Language and Accessibility */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-white">
              Language / भाषा
            </h4>
            <p className="text-xs text-slate-400 leading-relaxed">
              Select your preferred language for navigating BharatSahay:
            </p>

            <div className="flex flex-col gap-2 pt-1">
              <button
                type="button"
                onClick={() => setLanguage('en')}
                className={`text-left px-3 py-2 rounded-xl text-xs font-bold transition-all flex items-center justify-between cursor-pointer ${
                  language === 'en'
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                }`}
              >
                <span>English</span>
                {language === 'en' && <CheckCircle2 className="w-4 h-4" />}
              </button>

              <button
                type="button"
                onClick={() => setLanguage('hi')}
                className={`text-left px-3 py-2 rounded-xl text-xs font-bold transition-all flex items-center justify-between cursor-pointer ${
                  language === 'hi'
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                }`}
              >
                <span>हिन्दी (Hindi)</span>
                {language === 'hi' && <CheckCircle2 className="w-4 h-4" />}
              </button>
            </div>
          </div>
        </div>

        {/* Public Disclaimer & Transparency Notice */}
        <div className="mt-12 pt-8 border-t border-slate-800/80">
          <div className="p-4 rounded-2xl bg-slate-800/50 border border-slate-800 text-xs text-slate-400 leading-relaxed">
            <p className="font-semibold text-slate-300 mb-1 flex items-center gap-1.5">
              <FileCheck className="w-4 h-4 text-blue-400 shrink-0" />
              <span>{t('officialNotice')}</span>
            </p>
            <p>{t('footerDisclaimer')}</p>
          </div>

          <div className="mt-6 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500 gap-3">
            <p>&copy; {new Date().getFullYear()} BharatSahay Platform. Built for Indian Citizen Welfare Discovery.</p>
            <div className="flex items-center space-x-4">
              <span className="flex items-center gap-1 text-slate-400">
                Crafted for Citizens across Bharat
              </span>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
};
