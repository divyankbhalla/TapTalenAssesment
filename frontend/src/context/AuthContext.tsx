import {
    createContext,
    useContext,
    useEffect,
    useState,
    type ReactNode,
} from "react";

import api from "../services/api";

interface User {
    id: string;
    email: string;
}

interface AuthContextType {
    user: User | null;
    loading: boolean;
    login: (
        email: string,
        password: string
    ) => Promise<void>;
    register: (
        email: string,
        password: string
    ) => Promise<void>;
    logout: () => void;
}

const AuthContext =createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({children,}: {children: ReactNode;}) => {
    const [user, setUser] =
        useState<User | null>(null);

    const [loading, setLoading] =
        useState(true);

    useEffect(() => {
        const token = localStorage.getItem("token");

        if (!token) {
            setLoading(false);
            return;
        }

        api.get("/api/auth/me")
        .then((response) => {
            setUser(response.data.user);
        })
        .catch(() => {
            localStorage.removeItem("token");
            setUser(null);
        })
        .finally(() => {
            setLoading(false);
        });
    }, []);

    const login = async (
        email: string,
        password: string
    ) => {
        const response = await api.post(
            "/api/auth/login",
            {
                email,
                password,
            }
        );

        localStorage.setItem(
            "token",
            response.data.token
        );

        setUser(response.data.user);
    };

    const register = async (
        email: string,
        password: string
    ) => {
        const response = await api.post(
            "/api/auth/register",
            {
                email,
                password,
            }
        );

        localStorage.setItem(
            "token",
            response.data.token
        );

        setUser(response.data.user);
    };

    const logout = () => {
        localStorage.removeItem("token");
        setUser(null);
    };

    return (
        <AuthContext.Provider
            value={{
                user,
                loading,
                login,
                register,
                logout,
            }}
        >
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => {
    const context = useContext(AuthContext);

    if (!context) {
        throw new Error(
            "useAuth must be used inside AuthProvider"
        );
    }

    return context;
};