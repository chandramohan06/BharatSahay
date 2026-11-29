import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import { AuthProvider } from '../app/providers/AuthProvider';
import { LanguageProvider } from '../context/LanguageContext';
import { AppRouter } from '../app/router';

describe('BharatSahay Web Application Rendering', () => {
  it('renders citizen-first landing page hero and navigation successfully', () => {
    render(
      <AuthProvider>
        <LanguageProvider>
          <AppRouter />
        </LanguageProvider>
      </AuthProvider>
    );

    // Verify citizen-first headline
    expect(
      screen.getByText(/Find the Government Schemes You Deserve/i)
    ).toBeInTheDocument();

    // Verify primary and secondary CTAs
    expect(screen.getAllByText(/Explore Schemes/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Check Eligibility/i).length).toBeGreaterThan(0);

    // Verify search input placeholder
    expect(
      screen.getByPlaceholderText(/Search schemes, benefits or eligibility/i)
    ).toBeInTheDocument();
  });
});
