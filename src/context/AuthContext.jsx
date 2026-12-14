
import {
  createContext,
  useContext,
  useEffect,
  useState,
} from 'react';

import api from '../api/client';
import {
  setAccessToken,
  clearAccessToken,
} from '../api/authToken';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Restore the login session when the application starts.
  useEffect(() => {
    const restoreSession = async () => {
      try {
        const response = await api.post('/auth/refresh');

        setAccessToken(response.data.accessToken);

        const profile = await api.get('/auth/profile');

        setUser(profile.data.user ?? profile.data);
      } catch (error) {
        clearAccessToken();
        setUser(null);
      } finally {
        setLoading(false);
      }
    };

    restoreSession();
  }, []);

  // Login
  const login = async (email, password) => {
    const response = await api.post('/auth/login', {
      email,
      password,
    });

    setAccessToken(response.data.accessToken);

    const profile = await api.get('/auth/profile');

    setUser(profile.data.user ?? profile.data);

    return profile.data;
  };

  // Register
  const register = async (email, password) => {
    return api.post('/auth/register', {
      email,
      password,
    });
  };

  // Logout
  const logout = async () => {
    try {
      await api.post('/auth/logout');
    } finally {
      clearAccessToken();
      setUser(null);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        register,
        logout,
        isAuthenticated: Boolean(user),
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
