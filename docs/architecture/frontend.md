# BharatSahay — Frontend Architecture (`apps/web`)

## Technology Stack
- **Framework**: React 18 + TypeScript
- **Build Tool**: Vite
- **Styling**: Tailwind CSS v3
- **Routing**: React Router v6
- **Icons**: Lucide React
- **Testing**: Vitest + React Testing Library

## Directory Structure
```text
apps/web/src/
├── app/
│   ├── router/          # Route declarations & ProtectedRoute guards
│   ├── providers/       # AuthProvider context & state management
│   └── config/          # Application environment constants
├── components/
│   ├── ui/              # Reusable UI design system elements (Button, Input, Card, Badge)
│   └── layout/          # Page layout shell, Header Navbar, and Footer
├── features/            # Feature-specific logic & components
├── pages/               # Top-level page views (HomePage, LoginPage, RegisterPage, DashboardPage, AdminPage)
├── hooks/               # Custom React hooks
├── services/            # API fetch gateway service wrapper
├── types/               # Type aliases and re-exports from @bharatsahay/shared
├── utils/               # Formatting and DOM utility functions
├── constants/           # Storage keys and API endpoint configuration
└── main.tsx             # Application bootstrap & mount
```

## Route Definitions
| Path | Access Level | Description |
| --- | --- | --- |
| `/` | Public | Public landing page with platform overview & status |
| `/login` | Public | Citizen authentication portal |
| `/register` | Public | User account registration |
| `/dashboard` | Protected (Citizen/Admin) | Citizen portal dashboard shell |
| `/admin` | Protected (Admin Only) | System management console |

## State & Auth Strategy
- Auth state is managed globally using React Context (`AuthProvider`).
- Access tokens (JWT) are saved in `localStorage` and sent via `Authorization: Bearer <token>` HTTP headers.
