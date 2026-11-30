import React, { createContext, useContext, useState, useEffect } from 'react';
import { IUser, IAuthResponse, UserRole } from '@bharatsahay/shared';
import { TOKEN_STORAGE_KEY, USER_STORAGE_KEY } from '../../constants/config';
import { ApiService } from '../../services/api.service';

interface AuthContextType {
  user: IUser | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (fullName: string, email: string, password: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<IUser | null>(() => {
    try {
      const saved = localStorage.getItem(USER_STORAGE_KEY);
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const [token, setToken] = useState<string | null>(() => {
    try {
      return localStorage.getItem(TOKEN_STORAGE_KEY);
    } catch {
      return null;
    }
  });

  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    let isMounted = true;

    const verifyAuth = async () => {
      if (token) {
        try {
          const res = await ApiService.get<IUser>('/auth/me');
          if (isMounted) {
            if (res.success && res.data) {
              setUser(res.data);
              localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(res.data));
            } else {
              // Token is invalid or expired
              logout();
            }
          }
        } catch (_error) {
          if (isMounted) {
            logout();
          }
        }
      } else {
        if (isMounted) {
          setUser(null);
        }
      }

      if (isMounted) {
        setIsLoading(false);
      }
    };

    verifyAuth();

    return () => {
      isMounted = false;
    };
  }, [token]);

  const setAuthData = (data: IAuthResponse) => {
    setUser(data.user);
    setToken(data.token);
    try {
      localStorage.setItem(TOKEN_STORAGE_KEY, data.token);
      localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(data.user));
    } catch {
      // Storage unavailable fallback
    }
  };

  const login = async (email: string, password: string) => {
    const response = await ApiService.post<IAuthResponse>('/auth/login', { email, password });
    if (!response.success || !response.data) {
      throw new Error(response.error?.message || 'Login failed');
    }
    setAuthData(response.data);
  };

  const register = async (fullName: string, email: string, password: string) => {
    const response = await ApiService.post<IAuthResponse>('/auth/register', {
      fullName,
      email,
      password,
      role: UserRole.CITIZEN,
    });
    if (!response.success || !response.data) {
      throw new Error(response.error?.message || 'Registration failed');
    }
    setAuthData(response.data);
  };

  const logout = () => {
    setUser(null);
    setToken(null);
    try {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
      localStorage.removeItem(USER_STORAGE_KEY);
    } catch {
      // Storage unavailable
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: !!user && !!token,
        isLoading,
        login,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
