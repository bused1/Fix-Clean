// src/context/AuthContext.js
import React, { createContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

export const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [loading, setLoading] = useState(true); // AsyncStorage'dan okuma süreci için

  useEffect(() => {
    // AsyncStorage'dan giriş durumunu oku
    const checkLoginStatus = async () => {
      try {
        const storedStatus = await AsyncStorage.getItem('isLoggedIn');
        if (storedStatus === 'true') {
          setIsLoggedIn(true);
        } else {
          setIsLoggedIn(false);
        }
      } catch (e) {
        console.log('AsyncStorage hatası:', e);
      } finally {
        setLoading(false);
      }
    };

    checkLoginStatus();
  }, []);

  // isLoggedIn ve setIsLoggedIn'i diğer componentlere veriyoruz
  return (
    <AuthContext.Provider value={{ isLoggedIn, setIsLoggedIn, loading }}>
      {children}
    </AuthContext.Provider>
  );
};
