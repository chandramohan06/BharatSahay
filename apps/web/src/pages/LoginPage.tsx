import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../app/providers/AuthProvider';
import {
  Shield,
  Eye,
  EyeOff,
  Lock,
  Mail,
  AlertCircle,
  ShieldCheck,
  Database,
  KeyRound,
} from 'lucide-react';

export const LoginPage: React.FC = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<{ email?: string; password?: string }>({});
  const [isLoading, setIsLoading] = useState(false);

  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const from = (location.state as any)?.from?.pathname || '/';

  const validateForm = (): boolean => {
    const errors: { email?: string; password?: string } = {};
    if (!email.trim()) {
      errors.email = 'Email address is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      errors.email = 'Please enter a valid email address';
    }
    if (!password) {
      errors.password = 'Password is required';
    }
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!validateForm()) return;

    setIsLoading(true);
    try {
      await login(email, password);
      navigate(from, { replace: true });
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Invalid email or password');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F5F8FF]">
      {/* National Tricolour Accent */}
      <div className="h-1 w-full bg-gradient-to-r from-[#FF9933] via-white to-[#138A5B] shrink-0" />

      <div className="flex-1 flex flex-col lg:flex-row">
        {/* Left Branding Panel */}
        <div className="hidden lg:flex lg:w-[45%] xl:w-[42%] relative overflow-hidden flex-col justify-between"
          style={{ background: 'linear-gradient(135deg, #101B35 0%, #1a2d5a 50%, #2457E6 100%)' }}
        >
          {/* Subtle pattern overlay */}
          <div className="absolute inset-0 opacity-[0.04]"
            style={{
              backgroundImage: `radial-gradient(circle at 1px 1px, white 1px, transparent 0)`,
              backgroundSize: '32px 32px',
            }}
          />

          <div className="relative z-10 flex flex-col justify-center flex-1 px-12 xl:px-16">
            {/* Logo */}
            <div className="flex items-center gap-3 mb-10">
              <div className="w-12 h-12 rounded-2xl bg-white/10 backdrop-blur-sm flex items-center justify-center border border-white/20">
                <Shield className="w-7 h-7 text-white" />
              </div>
              <div>
                <span className="text-2xl font-black text-white tracking-tight">
                  Bharat<span className="text-[#FF9933]">Sahay</span>
                </span>
                <span className="block text-[11px] font-semibold tracking-wider text-blue-200/70 uppercase -mt-0.5">
                  Government Scheme Discovery
                </span>
              </div>
            </div>

            {/* Headline */}
            <h1 className="text-3xl xl:text-4xl font-extrabold text-white leading-tight mb-4">
              Your Gateway to<br />
              <span className="text-[#FF9933]">Government Schemes</span>
            </h1>
            <p className="text-blue-100/80 text-base leading-relaxed max-w-md mb-12">
              Access verified information about central and state government welfare schemes.
              Check eligibility, track applications, and get AI-powered guidance.
            </p>

            {/* Trust Indicators */}
            <div className="space-y-4">
              {[
                { icon: ShieldCheck, label: '256-bit Encryption', desc: 'Bank-grade security for your data' },
                { icon: Database, label: 'Government Verified', desc: 'Official sources from gov.in portals' },
                { icon: KeyRound, label: 'Data Protected', desc: 'Your information is never shared' },
              ].map(({ icon: Icon, label, desc }) => (
                <div key={label} className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-xl bg-white/10 flex items-center justify-center shrink-0 mt-0.5">
                    <Icon className="w-4.5 h-4.5 text-blue-200" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-white">{label}</p>
                    <p className="text-xs text-blue-200/60">{desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Footer */}
          <div className="relative z-10 px-12 xl:px-16 pb-8">
            <p className="text-xs text-blue-200/40">
              © 2024 BharatSahay. Secure · Verified · Trusted
            </p>
          </div>
        </div>

        {/* Right Form Panel */}
        <div className="flex-1 flex items-center justify-center px-6 py-10 lg:py-0">
          <div className="w-full max-w-[420px]">
            {/* Mobile logo */}
            <div className="lg:hidden flex items-center justify-center gap-2.5 mb-8">
              <div className="w-10 h-10 rounded-xl bg-[#2457E6] flex items-center justify-center shadow-lg shadow-blue-500/20">
                <Shield className="w-6 h-6 text-white" />
              </div>
              <span className="text-xl font-black text-[#14213D] tracking-tight">
                Bharat<span className="text-[#2457E6]">Sahay</span>
              </span>
            </div>

            {/* Form Card */}
            <div className="bg-white rounded-2xl shadow-xl shadow-slate-200/50 border border-slate-100 p-8">
              <div className="mb-7">
                <h2 className="text-2xl font-bold text-[#14213D]">Welcome Back</h2>
                <p className="text-sm text-[#64748B] mt-1.5">
                  Sign in to access your government scheme benefits
                </p>
              </div>

              {/* Error Banner */}
              {error && (
                <div className="mb-5 p-3.5 rounded-xl bg-red-50 border border-red-200/80 flex items-start gap-2.5">
                  <AlertCircle className="w-5 h-5 text-red-500 shrink-0 mt-0.5" />
                  <p className="text-sm text-red-700 font-medium">{error}</p>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-5" noValidate>
                {/* Email */}
                <div>
                  <label htmlFor="login-email" className="block text-sm font-semibold text-[#14213D] mb-1.5">
                    Email Address
                  </label>
                  <div className="relative">
                    <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-slate-400 pointer-events-none" />
                    <input
                      id="login-email"
                      type="email"
                      autoComplete="email"
                      placeholder="citizen@example.com"
                      value={email}
                      onChange={(e) => { setEmail(e.target.value); setFieldErrors(prev => ({ ...prev, email: undefined })); }}
                      className={`w-full pl-11 pr-4 py-3 rounded-xl border text-sm transition-all focus:outline-none focus:ring-2 focus:ring-[#2457E6]/30 focus:border-[#2457E6] ${
                        fieldErrors.email
                          ? 'border-red-400 bg-red-50/50'
                          : 'border-slate-200 hover:border-slate-300 bg-slate-50/50'
                      }`}
                      aria-invalid={!!fieldErrors.email}
                      aria-describedby={fieldErrors.email ? 'email-error' : undefined}
                    />
                  </div>
                  {fieldErrors.email && (
                    <p id="email-error" className="mt-1.5 text-xs text-red-600 font-medium">{fieldErrors.email}</p>
                  )}
                </div>

                {/* Password */}
                <div>
                  <label htmlFor="login-password" className="block text-sm font-semibold text-[#14213D] mb-1.5">
                    Password
                  </label>
                  <div className="relative">
                    <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-slate-400 pointer-events-none" />
                    <input
                      id="login-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="current-password"
                      placeholder="••••••••"
                      value={password}
                      onChange={(e) => { setPassword(e.target.value); setFieldErrors(prev => ({ ...prev, password: undefined })); }}
                      className={`w-full pl-11 pr-12 py-3 rounded-xl border text-sm transition-all focus:outline-none focus:ring-2 focus:ring-[#2457E6]/30 focus:border-[#2457E6] ${
                        fieldErrors.password
                          ? 'border-red-400 bg-red-50/50'
                          : 'border-slate-200 hover:border-slate-300 bg-slate-50/50'
                      }`}
                      aria-invalid={!!fieldErrors.password}
                      aria-describedby={fieldErrors.password ? 'password-error' : undefined}
                    />
                    <button
                      type="button"
                      tabIndex={-1}
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-lg text-slate-400 hover:text-slate-600 focus:outline-none focus:ring-2 focus:ring-[#2457E6]/30"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? <EyeOff className="w-4.5 h-4.5" /> : <Eye className="w-4.5 h-4.5" />}
                    </button>
                  </div>
                  {fieldErrors.password && (
                    <p id="password-error" className="mt-1.5 text-xs text-red-600 font-medium">{fieldErrors.password}</p>
                  )}
                </div>

                {/* Remember Me / Forgot Password */}
                <div className="flex items-center justify-between">
                  <label className="flex items-center gap-2 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="w-4 h-4 rounded border-slate-300 text-[#2457E6] focus:ring-[#2457E6]/30"
                    />
                    <span className="text-sm text-[#64748B]">Remember me</span>
                  </label>
                  <Link
                    to="/forgot-password"
                    className="text-sm font-semibold text-[#2457E6] hover:text-blue-700 transition-colors"
                  >
                    Forgot Password?
                  </Link>
                </div>

                {/* Submit */}
                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full py-3.5 rounded-xl font-bold text-sm text-white transition-all disabled:opacity-60 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-[#2457E6]/50 focus:ring-offset-2"
                  style={{ background: isLoading ? '#6b8de6' : 'linear-gradient(135deg, #2457E6 0%, #1a45c0 100%)' }}
                >
                  {isLoading ? (
                    <span className="flex items-center justify-center gap-2">
                      <svg className="animate-spin h-4 w-4 text-white fill-none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                      </svg>
                      Signing In...
                    </span>
                  ) : (
                    'Sign In'
                  )}
                </button>
              </form>

              {/* Register Link */}
              <div className="mt-7 pt-6 border-t border-slate-100 text-center">
                <p className="text-sm text-[#64748B]">
                  Don't have an account?{' '}
                  <Link
                    to="/register"
                    className="font-bold text-[#2457E6] hover:text-blue-700 transition-colors"
                  >
                    Create Account
                  </Link>
                </p>
              </div>
            </div>

            {/* Footer for mobile */}
            <p className="text-center text-xs text-slate-400 mt-6 lg:hidden">
              © 2024 BharatSahay. All rights reserved.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
