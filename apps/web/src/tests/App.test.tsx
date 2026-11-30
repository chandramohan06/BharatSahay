import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { AuthProvider } from '../app/providers/AuthProvider';
import { LanguageProvider } from '../context/LanguageContext';
import { AppRouter } from '../app/router';
import { TOKEN_STORAGE_KEY, USER_STORAGE_KEY } from '../constants/config';
import { UserRole } from '@bharatsahay/shared';

describe('BharatSahay Web — Phase 1 Route Protection & Authentication Tests', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    vi.restoreAllMocks();
  });

  afterEach(() => {
    localStorage.clear();
    sessionStorage.clear();
  });

  it('redirects unauthenticated visitors to /login on initial site entry', async () => {
    render(
      <AuthProvider>
        <LanguageProvider>
          <AppRouter />
        </LanguageProvider>
      </AuthProvider>
    );

    // Verify Login experience is displayed as the very first screen
    expect(screen.getByText(/Welcome Back/i)).toBeInTheDocument();
    expect(
      screen.getByText(/Sign in to access your government scheme benefits/i)
    ).toBeInTheDocument();

    // Verify essential inputs and buttons exist
    expect(screen.getByLabelText(/Email Address/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/^Password$/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Sign In/i })).toBeInTheDocument();

    // Verify recovery and registration links exist
    expect(screen.getByText(/Forgot Password\?/i)).toBeInTheDocument();
    expect(screen.getByText(/Create Account/i)).toBeInTheDocument();

    // Verify protected content (e.g. Explore Schemes hero) is NOT visible
    expect(
      screen.queryByText(/Find the Government Schemes You Deserve/i)
    ).not.toBeInTheDocument();
  });

  it('renders trusted government branding and security badges on login page', () => {
    render(
      <AuthProvider>
        <LanguageProvider>
          <AppRouter />
        </LanguageProvider>
      </AuthProvider>
    );

    expect(screen.getAllByText(/Bharat/i).length).toBeGreaterThan(0);
    expect(screen.getByText(/256-bit Encryption/i)).toBeInTheDocument();
    expect(screen.getByText(/Government Verified/i)).toBeInTheDocument();
    expect(screen.getByText(/Data Protected/i)).toBeInTheDocument();
  });

  it('renders registration page when navigating to /register and enforces Citizen role', async () => {
    window.history.pushState({}, 'Register', '/register');

    render(
      <AuthProvider>
        <LanguageProvider>
          <AppRouter />
        </LanguageProvider>
      </AuthProvider>
    );

    expect(screen.getByRole('heading', { name: /Create Account/i })).toBeInTheDocument();
    expect(screen.getByLabelText(/Full Name/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Email Address/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/^Password$/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Confirm Password/i)).toBeInTheDocument();
    expect(screen.getByText(/Terms of Service/i)).toBeInTheDocument();

    // Verify public registration does NOT provide an Admin role option
    expect(screen.queryByText(/Administrator/i)).not.toBeInTheDocument();
    expect(screen.queryByRole('combobox')).not.toBeInTheDocument();
  });

  it('renders forgot password recovery page at /forgot-password', async () => {
    window.history.pushState({}, 'Forgot Password', '/forgot-password');

    render(
      <AuthProvider>
        <LanguageProvider>
          <AppRouter />
        </LanguageProvider>
      </AuthProvider>
    );

    expect(screen.getByRole('heading', { name: /Reset Password/i })).toBeInTheDocument();
    expect(screen.getByLabelText(/Registered Email Address/i)).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /Send Reset Instructions/i })
    ).toBeInTheDocument();
    expect(screen.getByText(/Back to Sign In/i)).toBeInTheDocument();
  });

  it('renders protected home application for authenticated citizen session', async () => {
    const mockUser = {
      id: 'mock_citizen_123',
      fullName: 'Suresh Patel',
      email: 'suresh@example.com',
      role: UserRole.CITIZEN,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    const mockToken = 'mock.valid.token';

    localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(mockUser));
    localStorage.setItem(TOKEN_STORAGE_KEY, mockToken);

    // Mock API /auth/me to return valid user profile
    vi.spyOn(global, 'fetch').mockImplementation((url) => {
      if (String(url).includes('/auth/me')) {
        return Promise.resolve({
          ok: true,
          status: 200,
          headers: new Headers({ 'content-type': 'application/json' }),
          json: () => Promise.resolve({ success: true, data: mockUser }),
        } as Response);
      }
      return Promise.resolve({
        ok: true,
        status: 200,
        headers: new Headers({ 'content-type': 'application/json' }),
        json: () => Promise.resolve({ success: true, data: [] }),
      } as Response);
    });

    window.history.pushState({}, 'Home', '/');

    render(
      <AuthProvider>
        <LanguageProvider>
          <AppRouter />
        </LanguageProvider>
      </AuthProvider>
    );

    // Authenticated user should see protected Home page and navigation
    await waitFor(() => {
      expect(
        screen.getByText(/Find the Government Schemes You Deserve/i)
      ).toBeInTheDocument();
    });

    expect(screen.getAllByText(/Explore Schemes/i).length).toBeGreaterThan(0);
    expect(screen.getByText(/Suresh Patel/i)).toBeInTheDocument();
  });

  it('terminates session and protects routes after logout', async () => {
    const mockUser = {
      id: 'mock_citizen_456',
      fullName: 'Anita Devi',
      email: 'anita@example.com',
      role: UserRole.CITIZEN,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    const mockToken = 'mock.valid.token';

    localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(mockUser));
    localStorage.setItem(TOKEN_STORAGE_KEY, mockToken);

    vi.spyOn(global, 'fetch').mockImplementation(() =>
      Promise.resolve({
        ok: true,
        status: 200,
        headers: new Headers({ 'content-type': 'application/json' }),
        json: () => Promise.resolve({ success: true, data: mockUser }),
      } as Response)
    );

    window.history.pushState({}, 'Home', '/');

    render(
      <AuthProvider>
        <LanguageProvider>
          <AppRouter />
        </LanguageProvider>
      </AuthProvider>
    );

    await waitFor(() => {
      expect(screen.getByText(/Anita Devi/i)).toBeInTheDocument();
    });

    // Click logout button
    const logoutBtn = screen.getByTitle(/Logout/i);
    fireEvent.click(logoutBtn);

    // Verify state and storage are cleared and user redirected to login
    await waitFor(() => {
      expect(screen.getByText(/Welcome Back/i)).toBeInTheDocument();
    });

    expect(localStorage.getItem(TOKEN_STORAGE_KEY)).toBeNull();
    expect(localStorage.getItem(USER_STORAGE_KEY)).toBeNull();
  });
});
