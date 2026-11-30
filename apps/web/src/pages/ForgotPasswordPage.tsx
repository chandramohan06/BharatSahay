import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ApiService } from '../services/api.service';
import {
  Shield,
  Mail,
  AlertCircle,
  CheckCircle2,
  ArrowLeft,
  ShieldCheck,
  Database,
  KeyRound,
} from 'lucide-react';

export const ForgotPasswordPage: React.FC = () => {
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const validateEmail = (): boolean => {
    if (!email.trim()) {
      setFieldError('Email address is required');
      return false;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setFieldError('Please enter a valid email address');
      return false;
    }
    setFieldError(null);
    return true;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!validateEmail()) return;

    setIsLoading(true);
    try {
      const response = await ApiService.post<{ message: string }>('/auth/forgot-password', {
        email: email.trim(),
      });

      if (!response.success && response.error) {
        setError(response.error.message || 'Unable to process your request. Please try again.');
      } else {
        setIsSubmitted(true);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to connect to service');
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
              Secure Account<br />
              <span className="text-[#FF9933]">Recovery Portal</span>
            </h1>
            <p className="text-blue-100/80 text-base leading-relaxed max-w-md mb-12">
              Forgot your credentials? Enter your registered email address and we will provide
              secure verification instructions to reset your password.
            </p>

            <div className="space-y-4">
              {[
                { icon: ShieldCheck, label: 'Identity Protection', desc: 'Secure one-time verification tokens' },
                { icon: Database, label: 'Government Verified', desc: 'Protected under national IT guidelines' },
                { icon: KeyRound, label: 'Session Invalidation', desc: 'Existing unauthorized sessions terminated' },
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

            <div className="bg-white rounded-2xl shadow-xl shadow-slate-200/50 border border-slate-100 p-8">
              {!isSubmitted ? (
                <>
                  <div className="mb-7">
                    <h2 className="text-2xl font-bold text-[#14213D]">Reset Password</h2>
                    <p className="text-sm text-[#64748B] mt-1.5">
                      Enter your registered email address and we'll send you instructions to reset your password.
                    </p>
                  </div>

                  {error && (
                    <div className="mb-5 p-3.5 rounded-xl bg-red-50 border border-red-200/80 flex items-start gap-2.5">
                      <AlertCircle className="w-5 h-5 text-red-500 shrink-0 mt-0.5" />
                      <p className="text-sm text-red-700 font-medium">{error}</p>
                    </div>
                  )}

                  <form onSubmit={handleSubmit} className="space-y-5" noValidate>
                    <div>
                      <label htmlFor="forgot-email" className="block text-sm font-semibold text-[#14213D] mb-1.5">
                        Registered Email Address
                      </label>
                      <div className="relative">
                        <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-slate-400 pointer-events-none" />
                        <input
                          id="forgot-email"
                          type="email"
                          autoComplete="email"
                          placeholder="citizen@example.com"
                          value={email}
                          onChange={(e) => { setEmail(e.target.value); setFieldError(null); }}
                          className={`w-full pl-11 pr-4 py-3 rounded-xl border text-sm transition-all focus:outline-none focus:ring-2 focus:ring-[#2457E6]/30 focus:border-[#2457E6] ${
                            fieldError
                              ? 'border-red-400 bg-red-50/50'
                              : 'border-slate-200 hover:border-slate-300 bg-slate-50/50'
                          }`}
                        />
                      </div>
                      {fieldError && <p className="mt-1.5 text-xs text-red-600 font-medium">{fieldError}</p>}
                    </div>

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
                          Sending Instructions...
                        </span>
                      ) : (
                        'Send Reset Instructions'
                      )}
                    </button>
                  </form>
                </>
              ) : (
                <div className="text-center py-4">
                  <div className="w-14 h-14 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto mb-5 border border-emerald-200">
                    <CheckCircle2 className="w-8 h-8" />
                  </div>
                  <h3 className="text-xl font-bold text-[#14213D] mb-2">Instructions Sent</h3>
                  <p className="text-sm text-[#64748B] leading-relaxed mb-6">
                    If an account is associated with <span className="font-semibold text-slate-800">{email}</span>,
                    you will receive password reset instructions shortly.
                  </p>
                  <p className="text-xs text-slate-500 mb-6 bg-slate-50 p-3 rounded-xl border border-slate-200">
                    Please check your inbox as well as your spam folder. The reset link expires in 60 minutes.
                  </p>
                </div>
              )}

              <div className="mt-6 pt-5 border-t border-slate-100 text-center">
                <Link
                  to="/login"
                  className="inline-flex items-center gap-2 text-sm font-bold text-[#2457E6] hover:text-blue-700 transition-colors"
                >
                  <ArrowLeft className="w-4 h-4" />
                  Back to Sign In
                </Link>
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
