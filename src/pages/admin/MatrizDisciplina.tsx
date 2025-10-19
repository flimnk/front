
import { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Plus, Pencil, BookOpen, Trash } from 'lucide-react';
import { toast } from 'sonner';
import { fetchJsonWithAuth, fetchWithAuth } from '@/lib/api';

// Enum para obrigatoriedade
enum Obrigatoriedade {
  OBRIGATORIA = 'OBRIGATORIA',
  OPTATIVA = 'OPTATIVA'
}

// Interface para CursoResponseSimples
interface CursoResponseSimples {
  id: number;
  nome: string;
  duracaoEmSemestre: number;
}

// Interface para MatrizResponse
interface MatrizResponse {
  id: number;
  nome: string;
  anoVigencia: string; // Year do backend vem como string no JSON
  curso: CursoResponseSimples;
}

// Interface para DisciplinaResponse
interface DisciplinaResponse {
  id: number;
  nome: string;
  descricao: string;
  ativo: boolean;
}

// Interface para MatrizDisciplina como vem da API
interface MatrizDisciplina {
  id: number;
  matrizResponse: MatrizResponse;
  disciplinaResponse: DisciplinaResponse;
  cargaHoraria: number;
  semestre: number;
  obrigatoria: Obrigatoriedade;
}

// Interface simplificada para Matriz (para o Select)
interface MatrizSimples {
  id: number;
  nome: string;
}

// Interface simplificada para Disciplina (para o Select)
interface DisciplinaSimples {
  id: number;
  nome: string;
  descricao: string;
}

const MatrizDisciplinaPage = () => {
  const [matrizDisciplinas, setMatrizDisciplinas] = useState<MatrizDisciplina[]>([]);
  const [matrizes, setMatrizes] = useState<MatrizSimples[]>([]);
  const [disciplinas, setDisciplinas] = useState<DisciplinaSimples[]>([]);
  const [loading, setLoading] = useState(true);

  // Função para buscar dados
  const fetchData = useCallback(async () => {
    setLoading(true);
      try {
      const [mdData, matrizData, discData] = await Promise.all([
        fetchJsonWithAuth<MatrizDisciplina[]>('http://localhost:8080/api/matriz-disciplinas'),
        fetchJsonWithAuth<MatrizSimples[]>('http://localhost:8080/admin/api/matrizes'),
        fetchJsonWithAuth<DisciplinaSimples[]>('http://localhost:8080/admin/api/disciplinas/ativas')
      ]);

      setMatrizDisciplinas(mdData || []);
      setMatrizes(matrizData || []);
      setDisciplinas(discData || []);
    } catch (error) {
      console.error("Erro ao carregar dados:", error);
      toast.error("Erro ao carregar dados");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Estados para o formulário do modal
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editing, setEditing] = useState<MatrizDisciplina | null>(null);
  const [matrizId, setMatrizId] = useState('');
  const [disciplinaId, setDisciplinaId] = useState('');
  const [cargaHoraria, setCargaHoraria] = useState('');
  const [semestre, setSemestre] = useState('');
  const [obrigatoria, setObrigatoria] = useState<Obrigatoriedade>(Obrigatoriedade.OBRIGATORIA);

  // Função para salvar (criar ou editar)
  const handleSave = async () => {
    if (!matrizId || !disciplinaId || !cargaHoraria || !semestre) {
      toast.error('Todos os campos são obrigatórios');
      return;
    }

    const cargaNum = parseInt(cargaHoraria);
    const semestreNum = parseInt(semestre);

    if (cargaNum <= 0) {
      toast.error('Carga horária deve ser maior que zero');
      return;
    }

    if (semestreNum <= 0) {
      toast.error('Semestre deve ser maior que zero');
      return;
    }

    let url: string;
    let method: string;
    let requestData: any;

    if (editing) {
      // ATUALIZAÇÃO (PATCH)
      url = `http://localhost:8080/api/matriz-disciplinas/${editing.id}`;
      method = 'PATCH';
      requestData = {
        matrizId: parseInt(matrizId),
        disciplinaId: parseInt(disciplinaId),
        cargaHoraria: cargaNum,
        semestre: semestreNum,
        obrigatoria
      };
    } else {
      // CRIAÇÃO (POST)
      url = 'http://localhost:8080/api/matriz-disciplinas';
      method = 'POST';
      requestData = {
        matrizId: parseInt(matrizId),
        disciplinaId: parseInt(disciplinaId),
        cargaHoraria: cargaNum,
        semestre: semestreNum,
        obrigatoria
      };
    }

    try {
      const saved = await fetchJsonWithAuth<MatrizDisciplina>(url, {
        method,
        body: JSON.stringify(requestData),
      });

      if (editing) {
        setMatrizDisciplinas(matrizDisciplinas.map(md => (md.id === editing.id ? saved : md)));
        toast.success('Matriz-Disciplina atualizada com sucesso');
      } else {
        setMatrizDisciplinas([...matrizDisciplinas, saved]);
        toast.success('Matriz-Disciplina cadastrada com sucesso');
      }
      closeDialog();
    } catch (error) {
      console.error('Erro ao salvar:', error);
      toast.error('Erro ao salvar Matriz-Disciplina');
    }
  };

  // Função para DELETAR
  const handleDelete = async (id: number) => {
    if (!window.confirm("Tem certeza que deseja excluir esta relação? Esta ação não pode ser desfeita.")) {
      return;
    }
    try {
      await fetchWithAuth(`http://localhost:8080/api/matriz-disciplinas/${id}`, { method: 'DELETE' });
      setMatrizDisciplinas(matrizDisciplinas.filter(md => md.id !== id));
      toast.success('Matriz-Disciplina excluída com sucesso');
    } catch (error) {
      console.error('Erro ao excluir:', error);
      toast.error('Erro ao excluir Matriz-Disciplina');
    }
  };

  // Limpa o formulário e fecha o modal
  const closeDialog = () => {
    setIsDialogOpen(false);
    setEditing(null);
    setMatrizId('');
    setDisciplinaId('');
    setCargaHoraria('');
    setSemestre('');
    setObrigatoria(Obrigatoriedade.OBRIGATORIA);
  };

  // Preenche o formulário do modal para edição
  const openEdit = (md: MatrizDisciplina) => {
    setEditing(md);
    setMatrizId(md.matrizResponse.id.toString());
    setDisciplinaId(md.disciplinaResponse.id.toString());
    setCargaHoraria(md.cargaHoraria.toString());
    setSemestre(md.semestre.toString());
    setObrigatoria(md.obrigatoria);
    setIsDialogOpen(true);
  };

  // Abre o modal limpo para criar
  const openNew = () => {
    closeDialog();
    setIsDialogOpen(true);
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">Gerenciar Matriz-Disciplina</h1>
          <p className="text-muted-foreground">Vincule disciplinas às matrizes curriculares</p>
        </div>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={openNew}>
              <Plus className="h-4 w-4 mr-2" />
              Nova Relação
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{editing ? 'Editar Matriz-Disciplina' : 'Nova Matriz-Disciplina'}</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4 max-h-[70vh] overflow-y-auto pr-2">
              <div className="space-y-2">
                <Label htmlFor="matriz">Matriz</Label>
                <Select value={matrizId} onValueChange={setMatrizId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione a matriz" />
                  </SelectTrigger>
                  <SelectContent>
                    {matrizes.map((m) => (
                      <SelectItem key={m.id} value={m.id.toString()}>{m.nome}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="disciplina">Disciplina</Label>
                <Select value={disciplinaId} onValueChange={setDisciplinaId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione a disciplina" />
                  </SelectTrigger>
                  <SelectContent>
                    {disciplinas.map((d) => (
                      <SelectItem key={d.id} value={d.id.toString()}>
                        {d.nome}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="cargaHoraria">Carga Horária (horas)</Label>
                <Input
                  id="cargaHoraria"
                  type="number"
                  min="1"
                  value={cargaHoraria}
                  onChange={(e) => setCargaHoraria(e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="semestre">Semestre</Label>
                <Input
                  id="semestre"
                  type="number"
                  min="1"
                  value={semestre}
                  onChange={(e) => setSemestre(e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="obrigatoria">Tipo</Label>
                <Select value={obrigatoria} onValueChange={(val) => setObrigatoria(val as Obrigatoriedade)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={Obrigatoriedade.OBRIGATORIA}>Obrigatória</SelectItem>
                    <SelectItem value={Obrigatoriedade.OPTATIVA}>Optativa</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={closeDialog}>Cancelar</Button>
              <Button onClick={handleSave}>{editing ? 'Atualizar' : 'Salvar'}</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {loading ? (
        <p>Carregando...</p>
      ) : (
        <div className="grid gap-4">
          {matrizDisciplinas.map((md) => (
            <Card key={md.id}>
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-primary/10 rounded-full">
                      <BookOpen className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                      <CardTitle>{md.disciplinaResponse.nome}</CardTitle>
                      <CardDescription>
                        Matriz: {md.matrizResponse.nome} • Semestre: {md.semestre} • CH: {md.cargaHoraria}h
                      </CardDescription>
                    </div>
                  </div>
                  <Badge variant={md.obrigatoria === Obrigatoriedade.OBRIGATORIA ? 'default' : 'secondary'}>
                    {md.obrigatoria === Obrigatoriedade.OBRIGATORIA ? 'Obrigatória' : 'Optativa'}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" onClick={() => openEdit(md)}>
                    <Pencil className="h-4 w-4 mr-2" />
                    Editar
                  </Button>
                  <Button variant="destructive" size="sm" onClick={() => handleDelete(md.id)}>
                    <Trash className="h-4 w-4 mr-2" />
                    Excluir
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
          {matrizDisciplinas.length === 0 && <p>Nenhuma relação encontrada.</p>}
        </div>
      )}
    </div>
  );
};

export default MatrizDisciplinaPage;