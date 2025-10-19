import { useAuth } from '@/contexts/AuthContext';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
    Building2,
    Users,
    BookOpen,
    Calendar,
    Clock,
    Star,
    GraduationCap,
    Landmark,
    LayoutGrid, // Novo ícone para Matriz
    ListOrdered, // Novo ícone para MatrizDisciplina
    BookA, // Novo ícone para Curso
    Hourglass, // Novo ícone para LimiteTurno
    Clock8, // Novo ícone para Horarios
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';

// 1. Crie a interface para definir o "formato" dos seus dados
interface AdminStats {
    escolas: number;
    professores: number;
    disciplinas: number;
    alocacoes: number;
    turmas: number;
    // Novos campos adicionados
    matriz: number;
    matrizDiciplina: number;
    curso: number;
    limiteTurno: number;
    horarios: number;
}

const Dashboard = () => {
    const { user } = useAuth();
    // 2. Use a interface no useState e defina um estado inicial completo
    const [stats, setStats] = useState<AdminStats>({
        escolas: 0,
        professores: 0,
        disciplinas: 0,
        alocacoes: 0,
        turmas: 0,
        
        matriz: 0,
        matrizDiciplina: 0,
        curso: 0,
        limiteTurno: 0,
        horarios: 0,
    });
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchAdminData = async () => {
            try {
                const headers = { 'Authorization': `Bearer ${localStorage.getItem('authToken')}` };

                // 3. Adicione as novas chamadas fetch
                const [
                    escolasRes,
                    profsRes,
                    discRes,
                    alocRes,
                    turmRes,
                    matrizRes,
                    matrizDiscRes,
                    cursoRes,
                    limiteTurnoRes,
                    horariosRes,
                ] = await Promise.all([
                    fetch('http://localhost:8080/admin/api/escolas', { headers }),
                    fetch('http://localhost:8080/api/professores', { headers }),
                    fetch('http://localhost:8080/admin/api/disciplinas', { headers }),
                    fetch('http://localhost:8080/admin/alocacoes', { headers }),
                    fetch('http://localhost:8080/api/turmas', { headers }),
                    fetch('http://localhost:8080/admin/api/matrizes', { headers }), 
                    fetch('http://localhost:8080/api/matriz-disciplinas', { headers }), 
                    fetch('http://localhost:8080/admin/api/cursos', { headers }), 
                    fetch('http://localhost:8080/admin/api/limites-turno', { headers }), 
                    fetch('http://localhost:8080/api/horarios', { headers }), 
                ]);

                // Verificação de sucesso simplificada (você pode querer mais detalhada)
                if (!escolasRes.ok || !profsRes.ok || !discRes.ok || !alocRes.ok || !turmRes.ok ||
                    !matrizRes.ok || !matrizDiscRes.ok || !cursoRes.ok || !limiteTurnoRes.ok || !horariosRes.ok) {
                    throw new Error("Uma ou mais requisições falharam.");
                }
    

                // 4. Extraia e use os novos dados (assumindo que a maioria retorna um array .length)
                const escolasData = await escolasRes.json();
                const profsData = await profsRes.json();
                const discData = await discRes.json();
                const alocData = await alocRes.json();
                const turData = await turmRes.json();
                const matrizData = await matrizRes.json(); // Novo
                const matrizDiscData = await matrizDiscRes.json(); // Novo
                const cursoData = await cursoRes.json(); // Novo
                const limiteTurnoData = await limiteTurnoRes.json(); // Novo
                const horariosData = await horariosRes.json(); // Novo

                setStats({
                    escolas: escolasData.totalElements, 
                    professores: profsData.length,
                    disciplinas: discData.length,
                    alocacoes: alocData.length,
                    turmas: turData.length,
                    matriz: matrizData.length,
                    matrizDiciplina: matrizDiscData.length,
                    curso: cursoData.totalElements,
                    limiteTurno: limiteTurnoData.length,
                    horarios: horariosData.length,
                });
            } catch (error) {
                console.error("Erro ao carregar dados do dashboard:", error);
                toast.error("Erro ao carregar dados do dashboard.");
            } finally {
                setLoading(false);
            }
        };

        if (user?.role === 'admin') {
            fetchAdminData();
        } else {
            setLoading(false);
        }
    }, [user]);

    if (loading) {
        return <div className="p-6">Carregando...</div>
    }

    if (user?.role === 'admin') {
        return (
            <div className="p-6 space-y-6">
                <div>
                    <h1 className="text-3xl font-bold">Dashboard Administrativo</h1>
                    <p className="text-muted-foreground">Visão geral do sistema</p>
                </div>

                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                    {/* Cards Existentes */}
                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">Escolas</CardTitle>
                            <Building2 className="h-4 w-4 text-muted-foreground" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">{stats.escolas}</div>
                        </CardContent>
                    </Card>
                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">Professores</CardTitle>
                            <Users className="h-4 w-4 text-muted-foreground" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">{stats.professores}</div>
                        </CardContent>
                    </Card>
                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">Disciplinas</CardTitle>
                            <BookOpen className="h-4 w-4 text-muted-foreground" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">{stats.disciplinas}</div>
                        </CardContent>
                    </Card>
                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">Alocações</CardTitle>
                            <Calendar className="h-4 w-4 text-muted-foreground" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">{stats.alocacoes}</div>
                        </CardContent>
                    </Card>
                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">Turmas</CardTitle>
                            <Landmark className="h-4 w-4 text-muted-foreground" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">{stats.turmas}</div>
                        </CardContent>
                    </Card>

                    {/* 5. Novos Cards Adicionados */}
                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">Matrizes</CardTitle>
                            <LayoutGrid className="h-4 w-4 text-muted-foreground" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">{stats.matriz}</div>
                        </CardContent>
                    </Card>
                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">Matriz Disciplinas</CardTitle>
                            <ListOrdered className="h-4 w-4 text-muted-foreground" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">{stats.matrizDiciplina}</div>
                        </CardContent>
                    </Card>
                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">Cursos</CardTitle>
                            <BookA className="h-4 w-4 text-muted-foreground" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">{stats.curso}</div>
                        </CardContent>
                    </Card>
                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">Limite Turnos</CardTitle>
                            <Hourglass className="h-4 w-4 text-muted-foreground" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">{stats.limiteTurno}</div>
                        </CardContent>
                    </Card>
                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">Horários</CardTitle>
                            <Clock8 className="h-4 w-4 text-muted-foreground" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">{stats.horarios}</div>
                        </CardContent>
                    </Card>
                </div>
            </div>
        );
    }

    return (
        <div className="p-6 space-y-6">
            <div>
                <h1 className="text-3xl font-bold">Bem-vindo, {user?.name}!</h1>
                <p className="text-muted-foreground">Gerencie suas informações acadêmicas</p>
            </div>

            <div className="grid gap-4 md:grid-cols-3">
                <Card>
                    <CardHeader>
                        <CardTitle className="text-lg">Disponibilidade</CardTitle>
                        <CardDescription>Horários que você pode lecionar.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <Clock className="h-8 w-8 text-primary" />
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader>
                        <CardTitle className="text-lg">Interesses</CardTitle>
                        <CardDescription>Disciplinas que você tem interesse.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <Star className="h-8 w-8 text-primary" />
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader>
                        <CardTitle className="text-lg">Formação</CardTitle>
                        <CardDescription>Suas informações acadêmicas.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <GraduationCap className="h-8 w-8 text-primary" />
                    </CardContent>
                </Card>
            </div>
        </div>
    );
};

export default Dashboard;