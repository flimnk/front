

import { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import { Clock, Save, LogOut } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';
import { fetchJsonWithAuth, fetchWithAuth } from '@/lib/api';
import { useNavigate } from 'react-router-dom';

// --- Interfaces para Tipagem ---
interface Horario {
  id: string;
  diaSemana: 'SEGUNDA' | 'TERCA' | 'QUARTA' | 'QUINTA' | 'SEXTA' | 'SABADO';
  turno: 'MANHA' | 'TARDE' | 'NOITE';
  horarioInicio: string;
  horarioFinal: string;
}

interface ProfessorHorario {
  id: string;
  professorResponseSimples: { id: string; nome: string };
  horarioResponse: Horario;
}

// Mapeamentos para exibir nomes amigáveis
const DIAS_MAP: Record<Horario['diaSemana'], string> = {
  SEGUNDA: 'Segunda-feira',
  TERCA: 'Terça-feira',
  QUARTA: 'Quarta-feira',
  QUINTA: 'Quinta-feira',
  SEXTA: 'Sexta-feira',
  SABADO: 'Sábado',
};

const TURNOS_MAP: Record<Horario['turno'], string> = {
  MANHA: 'Manhã',
  TARDE: 'Tarde',
  NOITE: 'Noite',
};

const TURNOS_CORES: Record<Horario['turno'], string> = {
  MANHA: 'bg-warning/10 text-warning border-warning/30',
  TARDE: 'bg-primary/10 text-primary border-primary/30',
  NOITE: 'bg-accent/10 text-accent border-accent/30',
};

const Disponibilidade = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [horariosPossiveis, setHorariosPossiveis] = useState<Horario[]>([]);
  const [profHorariosSalvos, setProfHorariosSalvos] = useState<ProfessorHorario[]>([]);
  const [horariosSelectedUI, setHorariosSelectedUI] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [currentProfessorId, setCurrentProfessorId] = useState<string | null>(null);

  // Limpa completamente o estado quando o professor muda
  useEffect(() => {
    if (user?.professorId && user.professorId !== currentProfessorId) {
      console.log('🔄 Professor mudou. Limpando estado...', { 
        anterior: currentProfessorId, 
        novo: user.professorId 
      });
      
      // Reset completo do estado
      setHorariosSelectedUI(new Set());
      setProfHorariosSalvos([]);
      setCurrentProfessorId(user.professorId);
      setLoading(true);
    }
  }, [user?.professorId, currentProfessorId]);

  // Verificar autenticação
  useEffect(() => {
    if (!user || user.role !== 'professor') {
      navigate('/login');
    }
  }, [user, navigate]);

  const fetchData = useCallback(async () => {
    if (!user || user.role !== 'professor' || !user.professorId) {
      setLoading(false);
      return;
    }

    console.log('📡 Carregando dados para professor:', user.professorId);
    setLoading(true);
    
    try {
      const [horariosData, profHorariosData] = await Promise.all([
        fetchJsonWithAuth<Horario[]>('http://localhost:8080/api/horarios'),
        fetchJsonWithAuth<ProfessorHorario[]>(
          `http://localhost:8080/api/professor-horarios?professorId=${user.professorId}`
        ),
      ]);

      console.log('✅ Dados carregados:', {
        totalHorarios: horariosData?.length || 0,
        horariosProfessor: profHorariosData?.length || 0,
        professorId: user.professorId
      });

      // Normaliza IDs para string para garantir consistência
      const normalizedHorarios = (horariosData || []).map(h => ({
        ...h,
        id: String(h.id)
      }));

      const normalizedProfHorarios = (profHorariosData || []).map(ph => ({
        ...ph,
        id: String(ph.id),
        horarioResponse: {
          ...ph.horarioResponse,
          id: String(ph.horarioResponse.id)
        }
      }));

      setHorariosPossiveis(normalizedHorarios);
      setProfHorariosSalvos(normalizedProfHorarios);

      // Filtra apenas os horários que realmente pertencem ao professor atual
      const selectedHorarioIds = new Set(
        normalizedProfHorarios
          .filter(ph => String(ph.professorResponseSimples.id) === String(user.professorId))
          .map(ph => String(ph.horarioResponse.id))
      );

      console.log('✅ Horários selecionados:', Array.from(selectedHorarioIds));
      setHorariosSelectedUI(selectedHorarioIds);
    } catch (error) {
      console.error('❌ Erro ao carregar dados de disponibilidade:', error);
      toast.error('Erro ao carregar horários. Tente novamente.');
      
      // Limpa o estado em caso de erro
      setHorariosPossiveis([]);
      setProfHorariosSalvos([]);
      setHorariosSelectedUI(new Set());
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (user?.professorId && user.professorId === currentProfessorId) {
      fetchData();
    }
  }, [fetchData, user?.professorId, currentProfessorId]);

  const toggleHorario = (horarioId: string) => {
    const idAsString = String(horarioId);
    const newSelectedSet = new Set(horariosSelectedUI);
    
    if (newSelectedSet.has(idAsString)) {
      newSelectedSet.delete(idAsString);
      console.log('➖ Horário desmarcado:', idAsString);
    } else {
      newSelectedSet.add(idAsString);
      console.log('➕ Horário marcado:', idAsString);
    }
    
    setHorariosSelectedUI(newSelectedSet);
  };

  const handleSave = async () => {
    if (!user || !user.professorId) {
      toast.error('Professor não identificado');
      return;
    }

    console.log('💾 Iniciando salvamento...', {
      professorId: user.professorId,
      horariosAtuais: profHorariosSalvos.length,
      horariosNovos: horariosSelectedUI.size
    });

    // Filtra apenas os registros do professor atual
    const minhasProfHorarios = profHorariosSalvos.filter(
      ph => String(ph.professorResponseSimples.id) === String(user.professorId)
    );

    const originalHorarioIds = new Set(
      minhasProfHorarios.map(ph => String(ph.horarioResponse.id))
    );

    const relacoesParaDeletar = minhasProfHorarios.filter(
      ph => !horariosSelectedUI.has(String(ph.horarioResponse.id))
    );

    const idsHorarioParaAdicionar = Array.from(horariosSelectedUI).filter(
      id => !originalHorarioIds.has(String(id))
    );

    console.log('📋 Operações:', {
      deletar: relacoesParaDeletar.length,
      adicionar: idsHorarioParaAdicionar.length
    });

    if (relacoesParaDeletar.length === 0 && idsHorarioParaAdicionar.length === 0) {
      toast.info('Nenhuma alteração para salvar');
      return;
    }

    setSaving(true);
    try {
      // DELETE
      const deletePromises = relacoesParaDeletar.map(async (ph) => {
        console.log('🗑️ Deletando:', ph.id);
        return fetchWithAuth(`http://localhost:8080/api/professor-horarios/${ph.id}`, {
          method: 'DELETE',
        });
      });

      // POST
      const addPromises = idsHorarioParaAdicionar.map(async (horarioId) => {
        console.log('➕ Adicionando:', { professorId: user.professorId, horarioId });
        return fetchWithAuth('http://localhost:8080/api/professor-horarios', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            professorId: String(user.professorId),
            horarioId: String(horarioId),
          }),
        });
      });

      await Promise.all([...deletePromises, ...addPromises]);
      
      console.log('✅ Salvamento concluído com sucesso');
      toast.success('Disponibilidade atualizada com sucesso!');
      
      // Recarrega os dados do servidor
      await fetchData();
    } catch (error) {
      console.error('❌ Erro ao salvar disponibilidade:', error);
      toast.error('Erro ao salvar. Tente novamente.');
      
      // Recarrega os dados originais em caso de erro
      await fetchData();
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const groupedByDia = horariosPossiveis.reduce((acc, horario) => {
    const diaKey = horario.diaSemana;
    if (!acc[diaKey]) acc[diaKey] = [];
    acc[diaKey].push(horario);
    return acc;
  }, {} as Record<Horario['diaSemana'], Horario[]>);

  const diasOrdenados = Object.keys(DIAS_MAP) as Horario['diaSemana'][];

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center space-y-4">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
          <p className="text-muted-foreground">Carregando horários...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-secondary/20 to-background">
      <div className="container mx-auto p-6 space-y-6 max-w-7xl">
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-card p-6 rounded-xl shadow-card border border-border/50">
          <div className="space-y-1">
            <h1 className="text-3xl font-bold bg-gradient-to-r from-primary to-primary/70 bg-clip-text text-transparent">
              Disponibilidade de Horários
            </h1>
            <p className="text-muted-foreground">
              Olá, <span className="font-medium text-foreground">{user?.name}</span>! Marque os
              horários disponíveis para lecionar
            </p>
          </div>
          <div className="flex gap-3">
            <Button
              onClick={handleSave}
              disabled={saving}
              size="lg"
              className="shadow-md hover:shadow-lg transition-all"
            >
              <Save className="h-4 w-4 mr-2" />
              {saving ? 'Salvando...' : 'Salvar Alterações'}
            </Button>
            <Button
              onClick={handleLogout}
              variant="outline"
              size="lg"
              className="shadow-sm"
            >
              <LogOut className="h-4 w-4 mr-2" />
              Sair
            </Button>
          </div>
        </div>

        {/* Resumo */}
        <Card className="bg-gradient-to-r from-primary/5 to-accent/5 border-primary/20 shadow-card">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-xl">
              <Clock className="h-5 w-5 text-primary" />
              Semestre Vigente
            </CardTitle>
            <CardDescription className="text-base">
              Você selecionou{' '}
              <span className="font-bold text-primary">{horariosSelectedUI.size}</span> horários
              disponíveis
            </CardDescription>
          </CardHeader>
        </Card>

        {/* Grade de Horários */}
        <div className="space-y-5">
          {diasOrdenados.map((diaKey) => {
            const horariosDoDia = groupedByDia[diaKey];
            if (!horariosDoDia || horariosDoDia.length === 0) return null;

            return (
              <Card key={diaKey} className="shadow-card border border-border/50 overflow-hidden">
                <CardHeader className="bg-gradient-to-r from-secondary/50 to-background">
                  <CardTitle className="text-xl font-semibold">{DIAS_MAP[diaKey]}</CardTitle>
                  <CardDescription>
                    {horariosDoDia.length} {horariosDoDia.length === 1 ? 'horário' : 'horários'}{' '}
                    disponíveis
                  </CardDescription>
                </CardHeader>
                <CardContent className="pt-6">
                  <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                    {horariosDoDia
                      .sort((a, b) => a.horarioInicio.localeCompare(b.horarioInicio))
                      .map((horario) => {
                        const horarioIdStr = String(horario.id);
                        const isSelected = horariosSelectedUI.has(horarioIdStr);
                        return (
                          <div
                            key={horarioIdStr}
                            onClick={() => toggleHorario(horarioIdStr)}
                            className={`
                              group p-4 border-2 rounded-xl cursor-pointer transition-all duration-200
                              ${
                                isSelected
                                  ? 'bg-accent/10 border-accent shadow-md hover:shadow-lg scale-[1.02]'
                                  : 'bg-card border-border/50 hover:border-border hover:bg-muted/30 hover:shadow-sm'
                              }
                            `}
                          >
                            <div className="flex items-start gap-3">
                              <Checkbox
                                checked={isSelected}
                                className={`mt-1 transition-all ${
                                  isSelected ? 'data-[state=checked]:bg-accent' : ''
                                }`}
                              />
                              <div className="flex-1 space-y-2">
                                <div className="flex items-center justify-between gap-2">
                                  <p className="font-semibold text-foreground">
                                    {horario.horarioInicio} - {horario.horarioFinal}
                                  </p>
                                  <Badge
                                    variant="outline"
                                    className={`text-xs font-medium ${TURNOS_CORES[horario.turno]}`}
                                  >
                                    {TURNOS_MAP[horario.turno]}
                                  </Badge>
                                </div>
                                {isSelected && (
                                  <p className="text-xs text-accent font-medium">✓ Selecionado</p>
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                  </div>
                </CardContent>
              </Card>
            );
          })}
          {horariosPossiveis.length === 0 && (
            <Card className="shadow-card">
              <CardContent className="py-12 text-center">
                <Clock className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <p className="text-muted-foreground text-lg">
                  Nenhum horário cadastrado no sistema para seleção.
                </p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
};

export default Disponibilidade;