import { API_BASE_URL, TOKEN_STORAGE_KEY } from '../constants/config';
import { IApiResponse } from '@bharatsahay/shared';

export class ApiService {
  private static getHeaders(): HeadersInit {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };

    const token = localStorage.getItem(TOKEN_STORAGE_KEY);
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    return headers;
  }

  private static async parseResponse<T>(response: Response): Promise<IApiResponse<T>> {
    const contentType = response.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
      return response.json();
    }
    const text = await response.text();
    const message = response.ok
      ? 'Unexpected response format from server'
      : `Server unavailable (HTTP ${response.status}). Please try again in a moment.`;
    return {
      success: false,
      message,
      error: {
        code: `HTTP_${response.status}`,
        message: text.slice(0, 200) || message,
      },
    };
  }

  public static async get<T>(endpoint: string, params?: Record<string, unknown>): Promise<IApiResponse<T>> {
    let url = `${API_BASE_URL}${endpoint}`;
    if (params) {
      const searchParams = new URLSearchParams();
      Object.entries(params).forEach(([key, val]) => {
        if (val !== undefined && val !== null && val !== '') {
          searchParams.append(key, String(val));
        }
      });
      const queryString = searchParams.toString();
      if (queryString) {
        url += `?${queryString}`;
      }
    }
    const response = await fetch(url, {
      method: 'GET',
      headers: this.getHeaders(),
    });
    return this.parseResponse<T>(response);
  }

  public static async post<T>(endpoint: string, data?: unknown): Promise<IApiResponse<T>> {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      method: 'POST',
      headers: this.getHeaders(),
      body: data !== undefined ? JSON.stringify(data) : undefined,
    });
    return this.parseResponse<T>(response);
  }

  public static async patch<T>(endpoint: string, data: unknown): Promise<IApiResponse<T>> {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      method: 'PATCH',
      headers: this.getHeaders(),
      body: JSON.stringify(data),
    });
    return this.parseResponse<T>(response);
  }

  public static async upload<T>(endpoint: string, formData: FormData): Promise<IApiResponse<T>> {
    const token = localStorage.getItem(TOKEN_STORAGE_KEY);
    const headers: Record<string, string> = {};
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      method: 'POST',
      headers,
      body: formData,
    });
    return this.parseResponse<T>(response);
  }

  public static async delete<T>(endpoint: string): Promise<IApiResponse<T>> {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      method: 'DELETE',
      headers: this.getHeaders(),
    });
    return this.parseResponse<T>(response);
  }
}

