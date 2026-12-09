import { createContext, useState, useContext, useEffect } from 'react';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  // Read the saved login straight away, except when hydrating a pre-rendered
  // page: that HTML was built logged-out, so match it first and read the
  // saved login right after (effect below).
  const readSaved = () => {
    try {
      const savedUser = localStorage.getItem('user');
      return savedUser ? JSON.parse(savedUser) : null;
    } catch (err) {
      return null;
    }
  };
  const [user, setUser] = useState(() =>
    typeof window !== 'undefined' && !window.__JU_HYDRATING ? readSaved() : null
  );

  useEffect(() => {
    if (window.__JU_HYDRATING) setUser(readSaved());
  }, []);

  // This effect ensures that if localStorage changes in another tab, 
  // or via a separate script, our state stays updated.
  useEffect(() => {
    const handleStorageChange = () => {
      const savedUser = localStorage.getItem('user');
      setUser(savedUser ? JSON.parse(savedUser) : null);
    };

    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  return (
    <AuthContext.Provider value={{ user, setUser }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);