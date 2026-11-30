import React, { useState, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../app/providers/AuthProvider';
import {
  Shield,
  Eye,
  EyeOff,
  Lock,
  Mail,
  User,
  AlertCircle,
  ShieldCheck,
  Database,
  KeyRound,
  Check,
} from 'lucide-react';

const getPasswordStrength = (pw: string): { score: number; label: string; color: string; barColor: string } => {
  let score = 0;
  if (pw.length >= 8) score++;
  if (/[A-Z]/.test(pw)) score++;
  if (/[a-z]/.test(pw)) score++;
  if (/[0-9]/.test(pw)) score++;
  if (/[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/.test(pw)) score++;

  if (score <= 1) return { score, label: 'Weak', color: 'text-red-600', barColor: 'bg-red-500' };
  if (score <= 3) return { score, label: 'Fair', color: 'text-orange-500', barColor: 'bg-orange-400' };
  if (score === 4) return { score, label: 'Strong', color: 'text-blue-600', barColor: 'bg-blue-500' };
  return { score, label: 'Very Strong', color: 'text-emerald-600', barColor: 'bg-emerald-500' };
};

export const RegisterPage: React.FC = () => {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [isLoading, setIsLoading] = useState(false);

  const { register } = useAuth();
  const navigate = useNavigate();

  const strength = useMemo(() => getPasswordStrength(password), [password]);

  const validateForm = (): boolean => {
    const errors: Record<string, string> = {};
    if (!fullName.trim() || fullName.trim().length < 2) {
      errors.fullName = 'Full name must be at least 2 characters';
    }
    if (!email.trim()) {
      errors.email = 'Email address is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      errors.email = 'Please enter a valid email address';
    }
    if (!password) {
      errors.password = 'Password is required';
    } else {
      if (password.length < 8) errors.password = 'Password must be at least 8 characters';
      else if (!/[A-Z]/.test(password)) errors.password = 'Password must contain an uppercase letter';
      else if (!/[a-z]/.test(password)) errors.password = 'Password must contain a lowercase letter';
      else if (!/[0-9]/.test(password)) errors.password = 'Password must contain a number';
    }
    if (!confirmPassword) {
      errors.confirmPassword = 'Please confirm your password';
    } else if (password !== confirmPassword) {
      errors.confirmPassword = 'Passwords do not match';
    }
    if (!acceptTerms) {
      errors.terms = 'You must accept the Terms and Conditions';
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
      await register(fullName.trim(), email.trim(), password);
      navigate('/', { replace: true });
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Registration failed');
    } finally {
      setIsLoading(false);
    }
  };

  const clearFieldError = (field: string) => {
    setFieldErrors((prev) => {
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F5F8FF]">
      {/* National Tricolour Accent */}
      <div className="h-1 w-full bg-gradient-to-r from-[#FF9933] via-white to-[#138A5B] shrink-0" />

      <div className="flex-1 flex flex-col lg:flex-row">
        {/* Left Branding Panel */}
        <div
          className="hidden lg:flex lg:w-[45%] xl:w-[42%] relative overflow-hidden flex-col justify-between"
          style={{ background: 'linear-gradient(135deg, #101B35 0%, #1a2d5a 50%, #2457E6 100%)' }}
        >
          <div
            className="absolute inset-0 opacity-[0.04]"
            style={{
              backgroundImage: `radial-gradient(circle at 1px 1px, white 1px, transparent 0)`,
              backgroundSize: '32px 32px',
            }}
          />

          <div className="relative z-10 flex flex-col justify-center flex-1 px-12 xl:px-16">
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

            <h1 className="text-3xl xl:text-4xl font-extrabold text-white leading-tight mb-4">
              Join India's Trusted<br />
              <span className="text-[#FF9933]">Scheme Platform</span>
            </h1>
            <p className="text-blue-100/80 text-base leading-relaxed max-w-md mb-12">
              Create your free account to discover eligible schemes, check requirements, and get
              AI-powered guidance — all from verified government sources.
            </p>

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

          <div className="relative z-10 px-12 xl:px-16 pb-8">
            <p className="text-xs text-blue-200/40">© 2024 BharatSahay. Secure · Verified · Trusted</p>
          </div>
        </div>

        {/* Right Form Panel */}
        <div className="flex-1 flex items-center justify-center px-6 py-10 lg:py-0">
          <div className="w-full max-w-[440px]">
            {/* Mobile logo */}
            <div className="lg:hidden flex items-center justify-center gap-2.5 mb-8">
              <div className="w-10 h-10 rounded-xl bg-[#2457E6] flex items-center justify-center shadow-lg shadow-blue-500/20">
                <Shield className="w-6 h-6 text-white" />
              </div>
              <span className="text-xl font-black text-[#14213D] tracking-tight">
                Bharat<span className="text-[#2457E6]">Sahay</span>
              </span>
            </div>

            <div className="bg-white rounded-2xl shadow-xl shadow-slate-200/50 border border-slate-100 p-8">
              <div className="mb-6">
                <h2 className="text-2xl font-bold text-[#14213D]">Create Account</h2>
                <p className="text-sm text-[#64748B] mt-1.5">
                  Register to access government scheme benefits
                </p>
              </div>

              {error && (
                <div className="mb-5 p-3.5 rounded-xl bg-red-50 border border-red-200/80 flex items-start gap-2.5">
                  <AlertCircle className="w-5 h-5 text-red-500 shrink-0 mt-0.5" />
                  <p className="text-sm text-red-700 font-medium">{error}</p>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4" noValidate>
                {/* Full Name */}
                <div>
                  <label htmlFor="reg-name" className="block text-sm font-semibold text-[#14213D] mb-1.5">
                    Full Name
                  </label>
                  <div className="relative">
                    <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-slate-400 pointer-events-none" />
                    <input
                      id="reg-name"
                      type="text"
                      autoComplete="name"
                      placeholder="Ramesh Kumar"
                      value={fullName}
                      onChange={(e) => { setFullName(e.target.value); clearFieldError('fullName'); }}
                      className={`w-full pl-11 pr-4 py-3 rounded-xl border text-sm transition-all focus:outline-none focus:ring-2 focus:ring-[#2457E6]/30 focus:border-[#2457E6] ${
                        fieldErrors.fullName ? 'border-red-400 bg-red-50/50' : 'border-slate-200 hover:border-slate-300 bg-slate-50/50'
                      }`}
                    />
                  </div>
                  {fieldErrors.fullName && <p className="mt-1 text-xs text-red-600 font-medium">{fieldErrors.fullName}</p>}
                </div>

                {/* Email */}
                <div>
                  <label htmlFor="reg-email" className="block text-sm font-semibold text-[#14213D] mb-1.5">
                    Email Address
                  </label>
                  <div className="relative">
                    <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-slate-400 pointer-events-none" />
                    <input
                      id="reg-email"
                      type="email"
                      autoComplete="email"
                      placeholder="ramesh@example.com"
                      value={email}
                      onChange={(e) => { setEmail(e.target.value); clearFieldError('email'); }}
                      className={`w-full pl-11 pr-4 py-3 rounded-xl border text-sm transition-all focus:outline-none focus:ring-2 focus:ring-[#2457E6]/30 focus:border-[#2457E6] ${
                        fieldErrors.email ? 'border-red-400 bg-red-50/50' : 'border-slate-200 hover:border-slate-300 bg-slate-50/50'
                      }`}
                    />
                  </div>
                  {fieldErrors.email && <p className="mt-1 text-xs text-red-600 font-medium">{fieldErrors.email}</p>}
                </div>

                {/* Password */}
                <div>
                  <label htmlFor="reg-password" className="block text-sm font-semibold text-[#14213D] mb-1.5">
                    Password
                  </label>
                  <div className="relative">
                    <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-slate-400 pointer-events-none" />
                    <input
                      id="reg-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      placeholder="Min 8 chars, 1 upper, 1 number"
                      value={password}
                      onChange={(e) => { setPassword(e.target.value); clearFieldError('password'); }}
                      className={`w-full pl-11 pr-12 py-3 rounded-xl border text-sm transition-all focus:outline-none focus:ring-2 focus:ring-[#2457E6]/30 focus:border-[#2457E6] ${
                        fieldErrors.password ? 'border-red-400 bg-red-50/50' : 'border-slate-200 hover:border-slate-300 bg-slate-50/50'
                      }`}
                    />
                    <button
                      type="button"
                      tabIndex={-1}
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-lg text-slate-400 hover:text-slate-600 focus:outline-none"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? <EyeOff className="w-4.5 h-4.5" /> : <Eye className="w-4.5 h-4.5" />}
                    </button>
                  </div>
                  {fieldErrors.password && <p className="mt-1 text-xs text-red-600 font-medium">{fieldErrors.password}</p>}

                  {/* Password Strength Indicator */}
                  {password.length > 0 && (
                    <div className="mt-2.5">
                      <div className="flex gap-1 mb-1.5">
                        {[1, 2, 3, 4, 5].map((i) => (
                          <div
                            key={i}
                            className={`h-1.5 flex-1 rounded-full transition-colors ${
                              i <= strength.score ? strength.barColor : 'bg-slate-200'
                            }`}
                          />
                        ))}
                      </div>
                      <p className={`text-xs font-semibold ${strength.color}`}>
                        Password strength: {strength.label}
                      </p>
                    </div>
                  )}
                </div>

                {/* Confirm Password */}
                <div>
                  <label htmlFor="reg-confirm" className="block text-sm font-semibold text-[#14213D] mb-1.5">
                    Confirm Password
                  </label>
                  <div className="relative">
                    <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-slate-400 pointer-events-none" />
                    <input
                      id="reg-confirm"
                      type={showConfirm ? 'text' : 'password'}
                      autoComplete="new-password"
                      placeholder="Re-enter your password"
                      value={confirmPassword}
                      onChange={(e) => { setConfirmPassword(e.target.value); clearFieldError('confirmPassword'); }}
                      className={`w-full pl-11 pr-12 py-3 rounded-xl border text-sm transition-all focus:outline-none focus:ring-2 focus:ring-[#2457E6]/30 focus:border-[#2457E6] ${
                        fieldErrors.confirmPassword ? 'border-red-400 bg-red-50/50' : 'border-slate-200 hover:border-slate-300 bg-slate-50/50'
                      }`}
                    />
                    <button
                      type="button"
                      tabIndex={-1}
                      onClick={() => setShowConfirm(!showConfirm)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-lg text-slate-400 hover:text-slate-600 focus:outline-none"
                      aria-label={showConfirm ? 'Hide password' : 'Show password'}
                    >
                      {showConfirm ? <EyeOff className="w-4.5 h-4.5" /> : <Eye className="w-4.5 h-4.5" />}
                    </button>
                    {confirmPassword && password === confirmPassword && (
                      <Check className="absolute right-12 top-1/2 -translate-y-1/2 w-4 h-4 text-emerald-500" />
                    )}
                  </div>
                  {fieldErrors.confirmPassword && <p className="mt-1 text-xs text-red-600 font-medium">{fieldErrors.confirmPassword}</p>}
                </div>

                {/* Terms */}
                <div>
                  <label className="flex items-start gap-2.5 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={acceptTerms}
                      onChange={(e) => { setAcceptTerms(e.target.checked); clearFieldError('terms'); }}
                      className="w-4 h-4 rounded border-slate-300 text-[#2457E6] focus:ring-[#2457E6]/30 mt-0.5"
                    />
                    <span className="text-sm text-[#64748B] leading-snug">
                      I agree to the{' '}
                      <span className="font-semibold text-[#2457E6]">Terms of Service</span>
                      {' '}and{' '}
                      <span className="font-semibold text-[#2457E6]">Privacy Policy</span>
                    </span>
                  </label>
                  {fieldErrors.terms && <p className="mt-1 text-xs text-red-600 font-medium">{fieldErrors.terms}</p>}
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
                      Creating Account...
                    </span>
                  ) : (
                    'Create Account'
                  )}
                </button>
              </form>

              <div className="mt-6 pt-5 border-t border-slate-100 text-center">
                <p className="text-sm text-[#64748B]">
                  Already have an account?{' '}
                  <Link to="/login" className="font-bold text-[#2457E6] hover:text-blue-700 transition-colors">
                    Sign In
                  </Link>
                </p>
              </div>
            </div>

            <p className="text-center text-xs text-slate-400 mt-6 lg:hidden">
              © 2024 BharatSahay. All rights reserved.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
