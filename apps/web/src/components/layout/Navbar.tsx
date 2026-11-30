import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../app/providers/AuthProvider';
import { useLanguage } from '../../context/LanguageContext';
import { Button } from '../ui/Button';
import {
  Shield,
  User,
  LogOut,
  LayoutDashboard,
  CheckCircle2,
  FileText,
  Search,
  Sparkles,
  Menu,
  X,
  Languages,
  ShieldAlert,
} from 'lucide-react';
import { UserRole } from '@bharatsahay/shared';

export const Navbar: React.FC = () => {
  const { user, isAuthenticated, logout } = useAuth();
  const { language, toggleLanguage, t } = useLanguage();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    setMobileMenuOpen(false);
    navigate('/login', { replace: true });
  };

  const isActive = (path: string) => {
    if (path === '/' && location.pathname === '/') return true;
    if (path !== '/' && location.pathname.startsWith(path)) return true;
    return false;
  };

  const closeMobile = () => setMobileMenuOpen(false);

  return (
    <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-slate-200/80 shadow-xs">
      {/* Top Subtle National Accent Bar */}
      <div className="h-1 bg-gradient-to-r from-orange-500 via-white to-emerald-600 w-full shrink-0" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16 md:h-20">
          {/* Brand Logo */}
          <Link
            to="/"
            onClick={closeMobile}
            className="flex items-center space-x-3 group focus:outline-hidden focus:ring-2 focus:ring-blue-500 rounded-xl p-1"
          >
            <div className="w-10 h-10 md:w-11 md:h-11 rounded-2xl bg-gradient-to-tr from-blue-700 to-blue-500 flex items-center justify-center text-white shadow-md shadow-blue-500/20 group-hover:scale-105 transition-all">
              <Shield className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-xl md:text-2xl font-black tracking-tight text-slate-900">
                  Bharat<span className="text-blue-600">Sahay</span>
                </span>
                <span className="hidden sm:inline-block text-[10px] bg-blue-100 text-blue-800 font-bold px-1.5 py-0.5 rounded uppercase tracking-wider">
                  Official
                </span>
              </div>
              <span className="block text-[11px] font-semibold tracking-wider text-slate-500 uppercase -mt-1">
                {t('brandSubtitle')}
              </span>
            </div>
          </Link>

          {/* Desktop Navigation Links */}
          <nav className="hidden lg:flex items-center space-x-1.5" aria-label="Main Navigation">
            <Link
              to="/"
              className={`text-sm font-semibold px-3 py-2 rounded-xl transition-all ${
                isActive('/')
                  ? 'text-blue-700 bg-blue-50/80 font-bold'
                  : 'text-slate-700 hover:text-blue-600 hover:bg-slate-50'
              }`}
            >
              {t('navHome')}
            </Link>

            <Link
              to="/search"
              className={`inline-flex items-center space-x-1.5 text-sm font-semibold px-3 py-2 rounded-xl transition-all ${
                isActive('/search')
                  ? 'text-blue-700 bg-blue-50 font-bold'
                  : 'text-slate-700 hover:text-blue-600 hover:bg-slate-50'
              }`}
            >
              <Search className="w-4 h-4 text-blue-600" />
              <span>{t('navExplore')}</span>
            </Link>

            <Link
              to="/eligibility"
              className={`inline-flex items-center space-x-1.5 text-sm font-semibold px-3 py-2 rounded-xl transition-all ${
                isActive('/eligibility')
                  ? 'text-emerald-800 bg-emerald-50 border border-emerald-200 font-bold'
                  : 'text-emerald-700 hover:text-emerald-900 hover:bg-emerald-50/60'
              }`}
            >
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>{t('navEligibility')}</span>
            </Link>

            <Link
              to="/documents"
              className={`inline-flex items-center space-x-1.5 text-sm font-semibold px-3 py-2 rounded-xl transition-all ${
                isActive('/documents')
                  ? 'text-purple-700 bg-purple-50 font-bold'
                  : 'text-slate-700 hover:text-purple-700 hover:bg-slate-50'
              }`}
            >
              <FileText className="w-4 h-4 text-purple-600" />
              <span>{t('navDocuments')}</span>
            </Link>

            <Link
              to="/search?mode=ai"
              className="inline-flex items-center space-x-1 text-sm font-semibold px-3 py-2 rounded-xl text-blue-700 bg-blue-50/60 hover:bg-blue-100/80 border border-blue-200/60 transition-all"
            >
              <Sparkles className="w-3.5 h-3.5 text-blue-600" />
              <span>{t('navAiAssistant')}</span>
            </Link>
          </nav>

          {/* Right Action Controls */}
          <div className="hidden lg:flex items-center space-x-3">
            {/* Language Switcher Button */}
            <button
              type="button"
              onClick={toggleLanguage}
              title="Toggle Hindi/English"
              aria-label="Switch Language"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 hover:border-blue-400 text-xs font-bold text-slate-700 bg-slate-50 hover:bg-white shadow-2xs transition-all cursor-pointer"
            >
              <Languages className="w-4 h-4 text-blue-600" />
              <span>{language === 'en' ? 'हिन्दी' : 'English'}</span>
            </button>

            {isAuthenticated ? (
              <div className="flex items-center space-x-2 pl-2 border-l border-slate-200">
                <Link to="/dashboard">
                  <Button variant="outline" size="sm" className="font-semibold text-slate-700">
                    <LayoutDashboard className="w-3.5 h-3.5 mr-1.5 text-blue-600" />
                    <span>{t('navDashboard')}</span>
                  </Button>
                </Link>

                {user?.role === UserRole.ADMIN && (
                  <Link to="/admin">
                    <Button
                      variant="outline"
                      size="sm"
                      className="text-purple-700 border-purple-200 hover:bg-purple-50"
                    >
                      <ShieldAlert className="w-3.5 h-3.5 mr-1" />
                      <span>{t('navAdmin')}</span>
                    </Button>
                  </Link>
                )}

                <div className="flex items-center gap-1.5 pl-2 text-xs font-semibold text-slate-700">
                  <div className="w-7 h-7 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center font-bold">
                    {user?.fullName?.charAt(0).toUpperCase() || 'C'}
                  </div>
                  <span className="max-w-[100px] truncate">{user?.fullName}</span>
                </div>

                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleLogout}
                  className="text-slate-500 hover:text-rose-600 p-2"
                  title="Logout"
                >
                  <LogOut className="w-4 h-4" />
                </Button>
              </div>
            ) : (
              <div className="flex items-center space-x-2.5 pl-2 border-l border-slate-200">
                <Link to="/login">
                  <Button variant="outline" size="sm" className="font-semibold px-3.5">
                    {t('navLogin')}
                  </Button>
                </Link>
                <Link to="/register">
                  <Button
                    variant="primary"
                    size="sm"
                    className="font-bold bg-blue-600 hover:bg-blue-700 shadow-sm px-4"
                  >
                    {t('navRegister')}
                  </Button>
                </Link>
              </div>
            )}
          </div>

          {/* Mobile Right Controls: Language Button + Hamburger */}
          <div className="flex lg:hidden items-center space-x-2">
            <button
              type="button"
              onClick={toggleLanguage}
              aria-label="Toggle language"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-bold text-slate-700 bg-slate-50 cursor-pointer"
            >
              <Languages className="w-3.5 h-3.5 text-blue-600" />
              <span>{language === 'en' ? 'हिन्दी' : 'EN'}</span>
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              aria-expanded={mobileMenuOpen}
              aria-label="Toggle navigation menu"
              className="p-2 rounded-xl text-slate-700 hover:text-blue-600 hover:bg-slate-100 transition-colors focus:outline-hidden focus:ring-2 focus:ring-blue-500 cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Accessible Navigation Menu */}
      {mobileMenuOpen && (
        <div
          role="navigation"
          aria-label="Mobile Navigation"
          className="lg:hidden border-t border-slate-200 bg-white px-4 pt-3 pb-6 shadow-xl animate-in slide-in-from-top-2 duration-200"
        >
          <div className="space-y-1">
            <Link
              to="/"
              onClick={closeMobile}
              className={`flex items-center space-x-3 px-3 py-3 rounded-xl text-sm font-bold ${
                isActive('/') ? 'bg-blue-50 text-blue-700' : 'text-slate-800 hover:bg-slate-50'
              }`}
            >
              <Shield className="w-5 h-5 text-blue-600" />
              <span>{t('navHome')}</span>
            </Link>

            <Link
              to="/search"
              onClick={closeMobile}
              className={`flex items-center space-x-3 px-3 py-3 rounded-xl text-sm font-bold ${
                isActive('/search') ? 'bg-blue-50 text-blue-700' : 'text-slate-800 hover:bg-slate-50'
              }`}
            >
              <Search className="w-5 h-5 text-blue-600" />
              <span>{t('navExplore')}</span>
            </Link>

            <Link
              to="/eligibility"
              onClick={closeMobile}
              className={`flex items-center space-x-3 px-3 py-3 rounded-xl text-sm font-bold ${
                isActive('/eligibility')
                  ? 'bg-emerald-50 text-emerald-800'
                  : 'text-emerald-700 hover:bg-emerald-50/50'
              }`}
            >
              <CheckCircle2 className="w-5 h-5 text-emerald-600" />
              <span>{t('navEligibility')}</span>
            </Link>

            <Link
              to="/documents"
              onClick={closeMobile}
              className={`flex items-center space-x-3 px-3 py-3 rounded-xl text-sm font-bold ${
                isActive('/documents')
                  ? 'bg-purple-50 text-purple-700'
                  : 'text-slate-800 hover:bg-slate-50'
              }`}
            >
              <FileText className="w-5 h-5 text-purple-600" />
              <span>{t('navDocuments')}</span>
            </Link>

            <Link
              to="/search?mode=ai"
              onClick={closeMobile}
              className="flex items-center space-x-3 px-3 py-3 rounded-xl text-sm font-bold text-blue-700 bg-blue-50/60"
            >
              <Sparkles className="w-5 h-5 text-blue-600" />
              <span>{t('navAiAssistant')}</span>
            </Link>
          </div>

          <div className="pt-4 mt-3 border-t border-slate-100">
            {isAuthenticated ? (
              <div className="space-y-2">
                <div className="flex items-center gap-2 p-2 bg-slate-50 rounded-xl text-xs text-slate-700">
                  <User className="w-4 h-4 text-blue-600" />
                  <span className="font-bold">{user?.fullName}</span>
                  <span className="text-[10px] bg-slate-200 px-1.5 py-0.5 rounded ml-auto font-mono">
                    {user?.role}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <Link to="/dashboard" onClick={closeMobile}>
                    <Button variant="outline" size="sm" className="w-full justify-center">
                      <LayoutDashboard className="w-4 h-4 mr-1.5 text-blue-600" />
                      <span>{t('navDashboard')}</span>
                    </Button>
                  </Link>

                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleLogout}
                    className="w-full justify-center text-rose-600 hover:bg-rose-50"
                  >
                    <LogOut className="w-4 h-4 mr-1.5" />
                    <span>{t('navLogout')}</span>
                  </Button>
                </div>

                {user?.role === UserRole.ADMIN && (
                  <Link to="/admin" onClick={closeMobile} className="block">
                    <Button
                      variant="outline"
                      size="sm"
                      className="w-full justify-center text-purple-700 border-purple-200"
                    >
                      <ShieldAlert className="w-4 h-4 mr-1.5" />
                      <span>{t('navAdmin')}</span>
                    </Button>
                  </Link>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2.5">
                <Link to="/login" onClick={closeMobile}>
                  <Button variant="outline" size="md" className="w-full justify-center font-bold">
                    {t('navLogin')}
                  </Button>
                </Link>
                <Link to="/register" onClick={closeMobile}>
                  <Button
                    variant="primary"
                    size="md"
                    className="w-full justify-center font-bold bg-blue-600"
                  >
                    {t('navRegister')}
                  </Button>
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
};
