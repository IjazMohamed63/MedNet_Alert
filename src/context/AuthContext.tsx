import React, { createContext, useContext, useState, useEffect } from 'react';
import axios from 'axios';

interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
}

interface AuthContextType {
  user: User | null;
  pharmacy: User | null;
  userToken: string | null;
  pharmacyToken: string | null;
  loginUser: (email: string, password: string) => Promise<void>;
  loginPharmacy: (email: string, password: string) => Promise<void>;
  registerUser: (userData: any) => Promise<void>;
  registerPharmacy: (pharmacyData: any) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [pharmacy, setPharmacy] = useState<User | null>(null);
  const [userToken, setUserToken] = useState<string | null>(localStorage.getItem('userToken'));
  const [pharmacyToken, setPharmacyToken] = useState<string | null>(localStorage.getItem('pharmacyToken'));

  useEffect(() => {
    if (userToken) {
      axios.defaults.headers.common['Authorization'] = `Bearer ${userToken}`;
    }
    if (pharmacyToken) {
      axios.defaults.headers.common['Authorization'] = `Bearer ${pharmacyToken}`;
    }
  }, [userToken, pharmacyToken]);

  const loginUser = async (email: string, password: string) => {
    try {
      const response = await axios.post('http://localhost:5035/api/user/login', {
        email,
        password
      });
      
      const { token, user: userData } = response.data;
      setUser(userData);
      setUserToken(token);
      localStorage.setItem('userToken', token);
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
    } catch (error: any) {
      throw new Error(error.response?.data?.message || 'Login failed');
    }
  };

  const loginPharmacy = async (email: string, password: string) => {
    try {
      const response = await axios.post('http://localhost:5035/api/pharmacy/login', {
        email,
        password
      });
      
      const { token, pharmacy: pharmacyData } = response.data;
      setPharmacy(pharmacyData);
      setPharmacyToken(token);
      localStorage.setItem('pharmacyToken', token);
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
    } catch (error: any) {
      throw new Error(error.response?.data?.message || 'Login failed');
    }
  };

  const registerUser = async (userData: any) => {
    try {
      const response = await axios.post('http://localhost:5035/api/user/register', userData);
      
      const { token, user: newUser } = response.data;
      setUser(newUser);
      setUserToken(token);
      localStorage.setItem('userToken', token);
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
    } catch (error: any) {
      throw new Error(error.response?.data?.message || 'Registration failed');
    }
  };

  const registerPharmacy = async (pharmacyData: any) => {
    try {
      const response = await axios.post('http://localhost:5035/api/pharmacy/register', pharmacyData);
      
      const { token, pharmacy: newPharmacy } = response.data;
      setPharmacy(newPharmacy);
      setPharmacyToken(token);
      localStorage.setItem('pharmacyToken', token);
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
    } catch (error: any) {
      throw new Error(error.response?.data?.message || 'Registration failed');
    }
  };

  const logout = () => {
    setUser(null);
    setPharmacy(null);
    setUserToken(null);
    setPharmacyToken(null);
    localStorage.removeItem('userToken');
    localStorage.removeItem('pharmacyToken');
    delete axios.defaults.headers.common['Authorization'];
  };

  const value = {
    user,
    pharmacy,
    userToken,
    pharmacyToken,
    loginUser,
    loginPharmacy,
    registerUser,
    registerPharmacy,
    logout
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};