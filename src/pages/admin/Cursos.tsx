import React, { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Plus, Pencil, Trash, GraduationCap } from 'lucide-react';
import { toast } from 'sonner';
import { fetchJsonWithAuth, fetchWithAuth } from '@/lib/api';

// --- Interfaces Atualizadas ---
interface EscolaResponseSimples {
    id: string;
    categoriaEscola: string;
}

interface CursoResponse {
    id: string;
    nome: string;
    duracaoEmSemestre: number;
    escola: EscolaResponseSimples | null;
    ativo: boolean;
}

interface Page<T> {
    content: T[];
    totalElements: number;
}
// -----------------------------------------------------------

const Cursos = () => {
    const [cursos, setCursos] = useState<CursoResponse[]>([]);
    const [escolasAtivas, setEscolasAtivas] = useState<EscolaResponseSimples[]>([]);
    const [loading, setLoading] = useState(true);
    const [loadingModalData, setLoadingModalData] = useState(false);
    const [fetchError, setFetchError] = useState<string | null>(null);

    // --- Estados Modal/Form ---
    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const [editingCurso, setEditingCurso] = useState<CursoResponse | null>(null);
    const [nome, setNome] = useState('');
    const [escolaId, setEscolaId] = useState('');
    const [duracao, setDuracao] = useState('');

    const closeDialog = () => {
        setIsDialogOpen(false); setEditingCurso(null);
        setNome(''); setEscolaId(''); setDuracao('');
    };

    // --- Buscar Cursos ---
    const fetchCursos = useCallback(async () => {
        setLoading(true);
        setFetchError(null);
        try {
            const cursosPage = await fetchJsonWithAuth<Page<CursoResponse>>('/admin/api/cursos?sort=nome&size=100');
            setCursos(cursosPage?.content || []);
        } catch (error) {
            console.error("Erro ao carregar cursos:", error);
            setFetchError("Falha ao carregar cursos.");
            toast.error("Erro ao buscar cursos.");
        } finally {
            setLoading(false);
        }
    }, []);

    // --- Buscar Escolas ---
    const fetchEscolasAtivas = async () => {
        if (escolasAtivas.length > 0) return;
        setLoadingModalData(true);
        try {
            const escolasData = await fetchJsonWithAuth<EscolaResponseSimples[]>('/admin/api/escolas/ativas');
            setEscolasAtivas(escolasData || []);
        } catch (error) {
            console.error("Erro ao carregar escolas:", error);
            toast.error("Falha ao carregar escolas.");
        } finally {
            setLoadingModalData(false);
        }
    };

    useEffect(() => { fetchCursos(); }, [fetchCursos]);
    useEffect(() => {
        if (isDialogOpen && escolasAtivas.length === 0) fetchEscolasAtivas();
    }, [isDialogOpen, escolasAtivas.length]);

    // --- Salvar (Criar/Editar) ---
    const handleSave = async () => {
        if (!nome.trim() || !escolaId || !duracao.trim()) {
            toast.error('Preencha todos os campos');
            return;
        }

        const duracaoNum = parseInt(duracao);
        if (isNaN(duracaoNum) || duracaoNum <= 0) {
            toast.error('Duração inválida.');
            return;
        }

        const cursoData = { nome: nome.trim(), escolaId, duracaoEmSemestre: duracaoNum };
        const url = editingCurso ? `/admin/api/cursos/${editingCurso.id}` : '/admin/api/cursos';
        const method = editingCurso ? 'PATCH' : 'POST';

        try {
            const savedCurso = await fetchJsonWithAuth<CursoResponse>(url, { method, body: JSON.stringify(cursoData) });
            setCursos(prev => editingCurso ? prev.map(c => c.id === savedCurso.id ? savedCurso : c) : [savedCurso, ...prev]);
            toast.success(`Curso ${editingCurso ? 'atualizado' : 'cadastrado'} com sucesso`);
            closeDialog();
        } catch (error) {
            console.error('Erro ao salvar curso:', error);
        }
    };

    // --- Deletar ---
    const handleDelete = async (id: string) => {
        if (!window.confirm("Deseja excluir este curso?")) return;
        try {
            await fetchWithAuth(`/admin/api/cursos/${id}`, { method: 'DELETE' });
            
            setCursos(prev => prev.filter(c => c.id !== id));
            toast.success("Curso excluído");
        } catch (error) {
            console.error('Erro ao excluir curso:', error);
        }
    };

    // --- Editar ---
    const openEdit = (curso: CursoResponse) => {
        setEditingCurso(curso);
        setNome(curso.nome);
        setEscolaId(String(curso.escola?.id || ''));
        setDuracao(curso.duracaoEmSemestre.toString());
        setIsDialogOpen(true);
    };

    // --- Novo ---
    const openNew = () => { closeDialog(); setIsDialogOpen(true); };

    return (
        <div className="p-6 space-y-6">
            <div className="flex justify-between items-center">
                <div>
                    <h1 className="text-3xl font-bold">Gerenciar Cursos</h1>
                    <p className="text-muted-foreground">Cadastre os cursos oferecidos.</p>
                </div>

                {/* Modal */}
                <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                    <DialogTrigger asChild>
                        <Button onClick={openNew}><Plus className="h-4 w-4 mr-2" /> Novo Curso</Button>
                    </DialogTrigger>
                    <DialogContent>
                        <DialogHeader>
                            <DialogTitle>{editingCurso ? 'Editar Curso' : 'Novo Curso'}</DialogTitle>
                        </DialogHeader>

                        <div className="space-y-4 py-4">
                            <div className="space-y-2">
                                <Label>Nome</Label>
                                <Input value={nome} onChange={(e) => setNome(e.target.value)} />
                            </div>

                            <div className="space-y-2">
                                <Label>Duração (Semestres)</Label>
                                <Input type="number" value={duracao} onChange={(e) => setDuracao(e.target.value)} />
                            </div>

                            <div className="space-y-2">
                                <Label>Escola</Label>
                                <Select value={escolaId} onValueChange={setEscolaId} disabled={loadingModalData}>
                                    <SelectTrigger>
                                        <SelectValue placeholder="Selecione..." />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {escolasAtivas.map(e => (
                                            <SelectItem key={e.id} value={String(e.id)}>
                                                {e.categoriaEscola.replace(/_/g, ' ')}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>

                        <DialogFooter>
                            <Button variant="outline" onClick={closeDialog}>Cancelar</Button>
                            <Button onClick={handleSave}>Salvar</Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>
            </div>

            {/* Lista */}
            {loading ? (
                <p>Carregando...</p>
            ) : fetchError ? (
                <p className="text-destructive text-center">{fetchError}</p>
            ) : (
                <div className="grid gap-4 md:grid-cols-2">
                    {cursos.map((curso) => (
                        <Card key={curso.id}>
                            <CardHeader>
                                <div className="flex items-start justify-between">
                                    <div className="flex items-center gap-3">
                                        <div className="p-2 bg-primary/10 rounded-full">
                                            <GraduationCap className="h-5 w-5 text-primary" />
                                        </div>
                                        <div>
                                            <CardTitle>{curso.nome}</CardTitle>
                                            <CardDescription>
                                                {curso.escola?.categoriaEscola.replace(/_/g, ' ') || 'Escola não vinculada'}
                                            </CardDescription>
                                        </div>
                                    </div>
                                </div>
                            </CardHeader>

                            <CardContent>
                                <p className="text-sm text-muted-foreground mb-3">
                                    Duração: {curso.duracaoEmSemestre} semestres
                                </p>
                                <div className="flex gap-2">
                                    <Button variant="outline" size="sm" onClick={() => openEdit(curso)}>
                                        <Pencil className="h-4 w-4 mr-2" /> Editar
                                    </Button>
                                    <Button variant="destructive" size="sm" onClick={() => handleDelete(String(curso.id))}>
                                        <Trash className="h-4 w-4 mr-2" /> Excluir
                                    </Button>
                                </div>
                            </CardContent>
                        </Card>
                    ))}

                    {cursos.length === 0 && (
                        <p className="text-center text-muted-foreground">Nenhum curso cadastrado.</p>
                    )}
                </div>
            )}
        </div>
    );
};

export default Cursos;
