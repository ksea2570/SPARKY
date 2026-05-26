import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { getAccessToken, apiGetProfile, apiGetCoins, clearTokens } from './api';

const AuthContext = createContext();

export function useAuth() {
    return useContext(AuthContext);
}

export function AuthProvider({ children }) {
    const [currentUser, setCurrentUser] = useState(null);
    const [coins, setCoins]             = useState(0);
    const [loading, setLoading]         = useState(true);

    useEffect(() => {
        const token = getAccessToken();
        if (token) {
            apiGetProfile()
                .then(data => {
                    setCurrentUser(data);
                    setCoins(data.coins ?? 0);
                })
                .catch(() => { clearTokens(); setCurrentUser(null); })
                .finally(() => setLoading(false));
        } else {
            setLoading(false);
        }
    }, []);

    const login = (userData) => {
        setCurrentUser(userData);
        setCoins(userData.coins ?? 0);
    };

    const logout = () => {
        clearTokens();
        setCurrentUser(null);
        setCoins(0);
    };

    const refreshCoins = useCallback(async () => {
        try {
            const data = await apiGetCoins();
            setCoins(data.coins);
        } catch (_) {}
    }, []);

    return (
        <AuthContext.Provider value={{ currentUser, coins, login, logout, refreshCoins }}>
            {!loading && children}
        </AuthContext.Provider>
    );
}
