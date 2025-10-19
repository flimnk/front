import React, { createContext, useContext, useState, useEffect } from 'react';
import { fetchJsonWithAuth } from '@/lib/api';
import { toast } from 'sonner';

export type UserRole = 'admin' | 'professor';

// Interface do usuário no frontend
export interface User {
    id: string;
    name: string;
    email: string;
    role: UserRole;
    professorId?: string;
    escolaId?: number; // 👈 NOVO CAMPO
}

// Interface da resposta da API de login
interface LoginResponseData {
    token: string;
    role: string; // "ADMIN" ou "PROFESSOR"
    professorResponse: {
        id: string;
        nome: string;
        registro: string;
        escolas: { id: number; categoriaEscola: string }[]; // 👈 agora vem do backend
    } | null;
}

interface AuthContextType {
    user: User | null;
    login: (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
    logout: () => void;
    isLoading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
    const [user, setUser] = useState<User | null>(null);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        const savedUser = localStorage.getItem('user');
        const token = localStorage.getItem('authToken');
        if (savedUser && token) {
            setUser(JSON.parse(savedUser));
        }
        setIsLoading(false);
    }, []);

    const login = async (email: string, password: string) => {
        setIsLoading(true);
        try {
            const response = await fetch('http://localhost:8080/auth/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, password }),
            });

            if (!response.ok) {
                let errorMsg = 'Email ou senha incorretos';
                try {
                    const errorData = await response.json();
                    errorMsg = errorData.message || errorMsg;
                } catch (e) { /* ignora */ }
                return { success: false, error: errorMsg };
            }

            const data: LoginResponseData = await response.json();

            // 👇 Pega o ID da primeira escola do professor, se existir
            const escolaId = data.professorResponse?.escolas?.[0]?.id;

            const loggedUser: User = {
                id: data.professorResponse?.id || `admin_${email}`,
                name: data.professorResponse?.nome || email,
                email: email,
                role: data.role.toLowerCase() as UserRole,
                professorId: data.professorResponse?.id,
                escolaId: escolaId, // 👈 salva o id da escola
            };

            setUser(loggedUser);
            localStorage.setItem('user', JSON.stringify(loggedUser));
            localStorage.setItem('authToken', data.token);

            return { success: true };

        } catch (error) {
            console.error("Erro ao fazer login:", error);
            toast.error(error instanceof Error ? error.message : 'Erro de conexão com a API');
            return { success: false, error: 'Erro ao conectar com o servidor.' };
        } finally {
            setIsLoading(false);
        }
    };

    const logout = () => {
        setUser(null);
        localStorage.removeItem('user');
        localStorage.removeItem('authToken');
    };

    return (
        <AuthContext.Provider value={{ user, login, logout, isLoading }}>
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    const context = useContext(AuthContext);
    if (context === undefined) {
        throw new Error('useAuth deve ser usado dentro de um AuthProvider');
    }
    return context;
}
