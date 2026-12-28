import { useEffect, useState } from 'react';
import { Search, Plus, Edit2, Trash2, X, MapPin, Phone, Clock, Home, Loader2, AlertCircle, CheckCircle, Package, Link2, Unlink } from 'lucide-react';
import api from '../api/client';

interface MaterialAceito {
  id?: number;
  materialId: number;
  materialNome: string;
  observacoes: string;
  limitePorSolicitacao: number;
}

interface PontoColeta {
  id: number;
  nome: string;
  endereco: string;
  contato: string;
  horarios: string;
  ativo: boolean;
  recolhimentoDomiciliar: boolean;
  materiaisAceitos: MaterialAceito[];
}

interface Material {
  id: number;
  nome: string;
  unidade: string;
}

export default function PontosColeta() {
  const [pontos, setPontos] = useState<PontoColeta[]>([]);
  const [materiais, setMateriais] = useState<Material[]>([]);
  const [loading, setLoading] = useState(true);
  const [busca, setBusca] = useState('');
  const [modalAberto, setModalAberto] = useState(false);
  const [pontoEditando, setPontoEditando] = useState<PontoColeta | null>(null);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState('');
  const [sucesso, setSucesso] = useState('');

  // Form state
  const [form, setForm] = useState({
    nome: '',
    endereco: '',
    contato: '',
    horarios: '',
    ativo: true,
    recolhimentoDomiciliar: true,
  });
  const [materiaisAceitos, setMateriaisAceitos] = useState<MaterialAceito[]>([]);

  useEffect(() => {
    carregarDados();
  }, []);

  const carregarDados = async () => {
    setLoading(true);
    try {
      const [ponRes, matRes] = await Promise.all([
        api.get('/pontos-coleta?size=100'),
        api.get('/materiais?size=100'),
      ]);
      setPontos(ponRes.data.content || ponRes.data);
      setMateriais(matRes.data);
    } catch (err) {
      console.error('Erro ao carregar dados:', err);
    } finally {
      setLoading(false);
    }
  };

  const abrirModalCadastro = () => {
    setPontoEditando(null);
    setForm({ nome: '', endereco: '', contato: '', horarios: '', ativo: true, recolhimentoDomiciliar: true });
    setMateriaisAceitos([]);
    setErro('');
    setSucesso('');
    setModalAberto(true);
  };

  const abrirModalEdicao = (ponto: PontoColeta) => {
    setPontoEditando(ponto);
    setForm({
      nome: ponto.nome,
      endereco: ponto.endereco || '',
      contato: ponto.contato || '',
      horarios: ponto.horarios || '',
      ativo: ponto.ativo,
      recolhimentoDomiciliar: ponto.recolhimentoDomiciliar,
    });
    setMateriaisAceitos(ponto.materiaisAceitos || []);
    setErro('');
    setSucesso('');
    setModalAberto(true);
  };

  const fecharModal = () => {
    setModalAberto(false);
    setPontoEditando(null);
  };

  const adicionarMaterial = (materialId: number) => {
    const mat = materiais.find((m) => m.id === materialId);
    if (!mat) return;
    if (materiaisAceitos.some((ma) => ma.materialId === materialId)) {
      setErro('Este material já foi adicionado');
      return;
    }
    setMateriaisAceitos([
      ...materiaisAceitos,
      { materialId: mat.id, materialNome: mat.nome, observacoes: '', limitePorSolicitacao: 50 },
    ]);
    setErro('');
  };

  const removerMaterial = (idx: number) => {
    setMateriaisAceitos(materiaisAceitos.filter((_, i) => i !== idx));
  };

  const atualizarMaterialAceito = (idx: number, campo: keyof MaterialAceito, valor: any) => {
    const novos = [...materiaisAceitos];
    novos[idx] = { ...novos[idx], [campo]: valor };
    setMateriaisAceitos(novos);
  };

  const salvar = async () => {
    if (!form.nome.trim()) { setErro('Nome é obrigatório'); return; }
    if (!form.endereco.trim()) { setErro('Endereço é obrigatório'); return; }

    setSalvando(true);
    setErro('');
    try {
      const body = {
        ...form,
        materiaisAceitos: materiaisAceitos.map((ma) => ({
          materialId: ma.materialId,
          observacoes: ma.observacoes || undefined,
          limitePorSolicitacao: ma.limitePorSolicitacao,
        })),
      };

      if (pontoEditando) {
        await api.put(`/pontos-coleta/${pontoEditando.id}`, body);
        setSucesso('Ponto de coleta atualizado com sucesso!');
      } else {
        await api.post('/pontos-coleta', body);
        setSucesso('Ponto de coleta cadastrado com sucesso!');
      }

      setTimeout(() => {
        fecharModal();
        carregarDados();
      }, 1000);
    } catch (err: any) {
      setErro(err.response?.data?.erro || err.response?.data?.message || 'Erro ao salvar ponto de coleta');
    } finally {
      setSalvando(false);
    }
  };

  const inativarPonto = async (ponto: PontoColeta) => {
    if (!confirm(`Deseja ${ponto.ativo ? 'inativar' : 'reativar'} o ponto ${ponto.nome}?`)) return;
    try {
      await api.put(`/pontos-coleta/${ponto.id}`, {
        ...ponto,
        ativo: !ponto.ativo,
      });
      carregarDados();
    } catch (err: any) {
      alert(err.response?.data?.erro || 'Erro ao alterar status');
    }
  };

  const pontosFiltrados = pontos.filter((p) =>
    p.nome.toLowerCase().includes(busca.toLowerCase()) ||
    p.endereco.toLowerCase().includes(busca.toLowerCase())
  );

  const materiaisDisponiveis = materiais.filter(
    (m) => !materiaisAceitos.some((ma) => ma.materialId === m.id)
  );

  return (
    <div className="space-y-6">
      {/* Cabeçalho */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-800">Pontos de Coleta</h2>
          <p className="text-slate-600">{pontosFiltrados.length} pontos cadastrados</p>
        </div>
        <button
          onClick={abrirModalCadastro}
          className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-lg font-medium transition-colors"
        >
          <Plus className="w-4 h-4" />
          Novo Ponto
        </button>
      </div>

      {/* Busca */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
          <input
            type="text"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Buscar por nome ou endereço..."
            className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
          />
        </div>
      </div>

      {/* Lista */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm">
        {loading ? (
          <div className="flex justify-center items-center h-64">
            <Loader2 className="w-12 h-12 animate-spin text-emerald-600" />
          </div>
        ) : pontosFiltrados.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-64 text-slate-500">
            <MapPin className="w-12 h-12 mb-3 opacity-50" />
            <p className="font-medium">Nenhum ponto de coleta encontrado</p>
            <p className="text-sm">Tente ajustar a busca ou cadastre um novo</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 p-4">
            {pontosFiltrados.map((p) => (
              <div key={p.id} className="border border-slate-200 rounded-xl p-5 hover:shadow-md transition-shadow bg-white">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <div className="w-10 h-10 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center">
                      <MapPin className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-slate-800">{p.nome}</h3>
                      <span className={`inline-block px-2 py-0.5 rounded-full text-xs font-medium border ${
                        p.ativo
                          ? 'bg-emerald-100 text-emerald-700 border-emerald-200'
                          : 'bg-slate-100 text-slate-600 border-slate-200'
                      }`}>
                        {p.ativo ? 'Ativo' : 'Inativo'}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="space-y-2 text-sm mb-4">
                  <div className="flex items-start gap-2 text-slate-600">
                    <Home className="w-4 h-4 text-slate-400 flex-shrink-0 mt-0.5" />
                    <span className="flex-1">{p.endereco}</span>
                  </div>
                  {p.contato && (
                    <div className="flex items-center gap-2 text-slate-600">
                      <Phone className="w-4 h-4 text-slate-400 flex-shrink-0" />
                      <span>{p.contato}</span>
                    </div>
                  )}
                  {p.horarios && (
                    <div className="flex items-start gap-2 text-slate-600">
                      <Clock className="w-4 h-4 text-slate-400 flex-shrink-0 mt-0.5" />
                      <span className="flex-1">{p.horarios}</span>
                    </div>
                  )}
                  {p.recolhimentoDomiciliar && (
                    <div className="flex items-center gap-2 text-emerald-700">
                      <CheckCircle className="w-4 h-4" />
                      <span className="text-xs font-medium">Recolhimento domiciliar</span>
                    </div>
                  )}
                </div>

                {/* Materiais Aceitos */}
                {p.materiaisAceitos && p.materiaisAceitos.length > 0 && (
                  <div className="mb-4">
                    <p className="text-xs font-medium text-slate-500 mb-2 flex items-center gap-1">
                      <Package className="w-3 h-3" />
                      Materiais aceitos ({p.materiaisAceitos.length})
                    </p>
                    <div className="flex flex-wrap gap-1">
                      {p.materiaisAceitos.map((ma) => (
                        <span
                          key={ma.materialId}
                          className="px-2 py-1 bg-slate-100 text-slate-700 rounded text-xs border border-slate-200"
                          title={`Limite: ${ma.limitePorSolicitacao}`}
                        >
                          {ma.materialNome}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Ações */}
                <div className="flex items-center justify-end gap-1 pt-3 border-t border-slate-100">
                  <button
                    onClick={() => abrirModalEdicao(p)}
                    title="Editar"
                    className="p-2 text-slate-600 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => inativarPonto(p)}
                    title={p.ativo ? 'Inativar' : 'Reativar'}
                    className="p-2 text-slate-600 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                  >
                    {p.ativo ? <X className="w-4 h-4" /> : <CheckCircle className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Modal de Cadastro/Edição */}
      {modalAberto && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto">
            {/* Header */}
            <div className="sticky top-0 bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold text-slate-800">
                  {pontoEditando ? 'Editar Ponto de Coleta' : 'Novo Ponto de Coleta'}
                </h3>
                <p className="text-sm text-slate-500">Preencha os dados abaixo</p>
              </div>
              <button
                onClick={fecharModal}
                className="p-2 hover:bg-slate-100 rounded-lg transition-colors"
              >
                <X className="w-5 h-5 text-slate-600" />
              </button>
            </div>

            <div className="p-6 space-y-6">
              {/* Mensagens */}
              {erro && (
                <div className="bg-red-50 border border-red-200 rounded-lg p-3 flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0 mt-0.5" />
                  <p className="text-sm text-red-700">{erro}</p>
                </div>
              )}
              {sucesso && (
                <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-3 flex items-start gap-2">
                  <CheckCircle className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
                  <p className="text-sm text-emerald-700">{sucesso}</p>
                </div>
              )}

              {/* Dados do Ponto */}
              <div>
                <h4 className="font-semibold text-slate-800 mb-3 flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-emerald-600" />
                  Dados do Ponto
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-slate-700 mb-1">Nome *</label>
                    <input
                      type="text"
                      value={form.nome}
                      onChange={(e) => setForm({ ...form, nome: e.target.value })}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500"
                      placeholder="Ex: Ecoponto Centro"
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-slate-700 mb-1">Endereço *</label>
                    <input
                      type="text"
                      value={form.endereco}
                      onChange={(e) => setForm({ ...form, endereco: e.target.value })}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500"
                      placeholder="Rua, número, bairro, cidade/UF"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Contato</label>
                    <input
                      type="text"
                      value={form.contato}
                      onChange={(e) => setForm({ ...form, contato: e.target.value })}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500"
                      placeholder="(79) 99999-9999"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Horários</label>
                    <input
                      type="text"
                      value={form.horarios}
                      onChange={(e) => setForm({ ...form, horarios: e.target.value })}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500"
                      placeholder="Seg-Sex 08:00-17:00"
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={form.recolhimentoDomiciliar}
                        onChange={(e) => setForm({ ...form, recolhimentoDomiciliar: e.target.checked })}
                        className="w-4 h-4 text-emerald-600 rounded"
                      />
                      <span className="text-sm text-slate-700">Realiza recolhimento domiciliar</span>
                    </label>
                  </div>
                  <div className="md:col-span-2">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={form.ativo}
                        onChange={(e) => setForm({ ...form, ativo: e.target.checked })}
                        className="w-4 h-4 text-emerald-600 rounded"
                      />
                      <span className="text-sm text-slate-700">Ponto ativo</span>
                    </label>
                  </div>
                </div>
              </div>

              {/* Materiais Aceitos */}
              <div>
                <h4 className="font-semibold text-slate-800 mb-3 flex items-center gap-2">
                  <Package className="w-4 h-4 text-emerald-600" />
                  Materiais Aceitos
                </h4>

                {/* Adicionar Material */}
                <div className="mb-4">
                  <label className="block text-sm font-medium text-slate-700 mb-1">Adicionar material</label>
                  <select
                    onChange={(e) => {
                      if (e.target.value) {
                        adicionarMaterial(Number(e.target.value));
                        e.target.value = '';
                      }
                    }}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 bg-white"
                    defaultValue=""
                  >
                    <option value="" disabled>Selecione um material...</option>
                    {materiaisDisponiveis.map((m) => (
                      <option key={m.id} value={m.id}>{m.nome} ({m.unidade})</option>
                    ))}
                  </select>
                  {materiaisDisponiveis.length === 0 && materiaisAceitos.length > 0 && (
                    <p className="text-xs text-slate-500 mt-1">Todos os materiais já foram adicionados</p>
                  )}
                </div>

                {/* Lista de Materiais */}
                {materiaisAceitos.length === 0 ? (
                  <div className="text-center py-8 text-slate-500 border-2 border-dashed border-slate-200 rounded-lg">
                    <Package className="w-10 h-10 mx-auto mb-2 opacity-50" />
                    <p className="text-sm">Nenhum material adicionado</p>
                    <p className="text-xs">Use o seletor acima para adicionar materiais</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {materiaisAceitos.map((ma, idx) => (
                      <div key={idx} className="border border-slate-200 rounded-lg p-4 bg-slate-50">
                        <div className="flex items-center justify-between mb-3">
                          <div className="flex items-center gap-2">
                            <Link2 className="w-4 h-4 text-emerald-600" />
                            <span className="font-medium text-slate-800">{ma.materialNome}</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => removerMaterial(idx)}
                            className="text-red-600 hover:text-red-700 text-sm flex items-center gap-1"
                          >
                            <Unlink className="w-4 h-4" />
                            Remover
                          </button>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          <div>
                            <label className="block text-xs font-medium text-slate-600 mb-1">Limite por solicitação</label>
                            <input
                              type="number"
                              step="0.1"
                              min="0"
                              value={ma.limitePorSolicitacao || ''}
                              onChange={(e) => atualizarMaterialAceito(idx, 'limitePorSolicitacao', parseFloat(e.target.value) || 0)}
                              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 bg-white"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-medium text-slate-600 mb-1">Observações</label>
                            <input
                              type="text"
                              value={ma.observacoes || ''}
                              onChange={(e) => atualizarMaterialAceito(idx, 'observacoes', e.target.value)}
                              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 bg-white"
                              placeholder="Ex: Apenas limpo e seco"
                            />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Footer */}
            <div className="sticky bottom-0 bg-white border-t border-slate-200 px-6 py-4 flex justify-end gap-2">
              <button
                onClick={fecharModal}
                disabled={salvando}
                className="px-4 py-2 border border-slate-300 rounded-lg font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
              >
                Cancelar
              </button>
              <button
                onClick={salvar}
                disabled={salvando}
                className="flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-medium transition-colors disabled:opacity-50"
              >
                {salvando ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle className="w-4 h-4" />}
                {salvando ? 'Salvando...' : 'Salvar'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}