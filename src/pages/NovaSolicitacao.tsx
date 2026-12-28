import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Check, Plus, Trash2, Loader2, AlertCircle, User, MapPin, Package, FileText } from 'lucide-react';
import api from '../api/client';

interface Morador { id: number; nome: string; email: string; }
interface PontoColeta { id: number; nome: string; endereco: string; }
interface MaterialAceito { materialId: number; materialNome: string; limitePorSolicitacao: number; }
interface Material { id: number; nome: string; unidade: string; }

interface ItemForm {
  materialId: number;
  materialNome: string;
  unidade: string;
  quantidade: number;
}

export default function NovaSolicitacao() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Dados dos selects
  const [moradores, setMoradores] = useState<Morador[]>([]);
  const [pontos, setPontos] = useState<PontoColeta[]>([]);
  const [materiaisAceitos, setMateriaisAceitos] = useState<MaterialAceito[]>([]);
  const [materiais, setMateriais] = useState<Material[]>([]);

  // Form state
  const [moradorId, setMoradorId] = useState('');
  const [pontoId, setPontoId] = useState('');
  const [observacoes, setObservacoes] = useState('');
  const [itens, setItens] = useState<ItemForm[]>([]);

  useEffect(() => {
    async function loadData() {
      try {
        const [morRes, ponRes, matRes] = await Promise.all([
          api.get('/moradores?size=100'),
          api.get('/pontos-coleta?size=100'),
          api.get('/materiais?size=100'),
        ]);
        setMoradores(morRes.data.content || morRes.data);
        setPontos(ponRes.data.content || ponRes.data);
        setMateriais(matRes.data);
      } catch (err) {
        console.error('Erro ao carregar dados:', err);
      }
    }
    loadData();
  }, []);

  // Quando mudar o ponto, carrega materiais aceitos
  useEffect(() => {
    async function loadMateriaisAceitos() {
      if (!pontoId) {
        setMateriaisAceitos([]);
        return;
      }
      try {
        const res = await api.get(`/materiais-aceitos/ponto/${pontoId}`);
        setMateriaisAceitos(res.data);
      } catch (err) {
        console.error('Erro ao carregar materiais aceitos:', err);
      }
    }
    loadMateriaisAceitos();
  }, [pontoId]);

  const adicionarItem = () => {
    setItens([...itens, { materialId: 0, materialNome: '', unidade: '', quantidade: 0 }]);
  };

  const removerItem = (idx: number) => {
    setItens(itens.filter((_, i) => i !== idx));
  };

  const atualizarItem = (idx: number, campo: keyof ItemForm, valor: any) => {
    const novosItens = [...itens];
    novosItens[idx] = { ...novosItens[idx], [campo]: valor };

    // Se mudou o material, preenche nome e unidade
    if (campo === 'materialId') {
      const mat = materiais.find((m) => m.id === Number(valor));
      if (mat) {
        novosItens[idx].materialNome = mat.nome;
        novosItens[idx].unidade = mat.unidade;
      }
    }
    setItens(novosItens);
  };

  const validarStep1 = () => {
    if (!moradorId) return 'Selecione um morador';
    if (!pontoId) return 'Selecione um ponto de coleta';
    return '';
  };

  const validarStep2 = () => {
    if (itens.length === 0) return 'Adicione pelo menos um item';
    for (let i = 0; i < itens.length; i++) {
      const item = itens[i];
      if (!item.materialId) return `Item ${i + 1}: selecione um material`;
      if (!item.quantidade || item.quantidade <= 0) return `Item ${i + 1}: quantidade inválida`;
      const aceito = materiaisAceitos.find((a) => a.materialId === item.materialId);
      if (!aceito) return `Item ${i + 1}: material não aceito neste ponto`;
      if (item.quantidade > aceito.limitePorSolicitacao) {
        return `Item ${i + 1}: quantidade excede o limite de ${aceito.limitePorSolicitacao} ${item.unidade}`;
      }
    }
    return '';
  };

  const avancar = () => {
    if (step === 1) {
      const err = validarStep1();
      if (err) { setError(err); return; }
    } else if (step === 2) {
      const err = validarStep2();
      if (err) { setError(err); return; }
    }
    setError('');
    setStep(step + 1);
  };

  const voltar = () => {
    setError('');
    if (step > 1) setStep(step - 1);
    else navigate('/solicitacoes');
  };

  const criarSolicitacao = async () => {
    setLoading(true);
    setError('');
    try {
      const body = {
        moradorId: Number(moradorId),
        pontoColetaId: Number(pontoId),
        observacoes: observacoes || undefined,
        itens: itens.map((item) => ({
          materialId: item.materialId,
          quantidadeEstimada: item.quantidade,
        })),
      };
      const res = await api.post('/solicitacoes', body);
      navigate(`/solicitacoes/${res.data.id}`);
    } catch (err: any) {
      setError(err.response?.data?.erro || err.response?.data?.message || 'Erro ao criar solicitação');
    } finally {
      setLoading(false);
    }
  };

  const moradorSelecionado = moradores.find((m) => m.id === Number(moradorId));
  const pontoSelecionado = pontos.find((p) => p.id === Number(pontoId));

  return (
    <div className="space-y-6">
      {/* Cabeçalho */}
      <div>
        <button onClick={voltar} className="flex items-center gap-2 text-slate-600 hover:text-slate-800 mb-4">
          <ArrowLeft className="w-4 h-4" />
          {step === 1 ? 'Voltar para solicitações' : 'Voltar'}
        </button>
        <h2 className="text-2xl font-bold text-slate-800">Nova Solicitação</h2>
        <p className="text-slate-600">Etapa {step} de 3</p>
      </div>

      {/* Barra de Progresso */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4">
        <div className="flex items-center justify-between">
          {[1, 2, 3].map((n) => (
            <div key={n} className="flex items-center flex-1">
              <div className={`w-10 h-10 rounded-full flex items-center justify-center font-semibold border-2 transition-colors ${
                step >= n ? 'bg-emerald-600 border-emerald-600 text-white' : 'bg-white border-slate-300 text-slate-400'
              }`}>
                {step > n ? <Check className="w-5 h-5" /> : n}
              </div>
              {n < 3 && <div className={`flex-1 h-1 mx-2 ${step > n ? 'bg-emerald-600' : 'bg-slate-200'}`}></div>}
            </div>
          ))}
        </div>
        <div className="flex justify-between mt-2 text-xs text-slate-600">
          <span className="flex-1 text-center">Dados Básicos</span>
          <span className="flex-1 text-center">Itens</span>
          <span className="flex-1 text-center">Confirmação</span>
        </div>
      </div>

      {/* Erro */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
          <p className="text-sm text-red-700">{error}</p>
        </div>
      )}

      {/* Conteúdo do Step */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
        {/* STEP 1: Dados Básicos */}
        {step === 1 && (
          <div className="space-y-6">
            <div className="flex items-center gap-2 mb-4">
              <User className="w-5 h-5 text-emerald-600" />
              <h3 className="font-semibold text-slate-800">Dados Básicos</h3>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Morador */}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Morador *</label>
                <select
                  value={moradorId}
                  onChange={(e) => setMoradorId(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                >
                  <option value="">Selecione um morador...</option>
                  {moradores.map((m) => (
                    <option key={m.id} value={m.id}>{m.nome} ({m.email})</option>
                  ))}
                </select>
              </div>

              {/* Ponto de Coleta */}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Ponto de Coleta *</label>
                <select
                  value={pontoId}
                  onChange={(e) => setPontoId(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                >
                  <option value="">Selecione um ponto...</option>
                  {pontos.map((p) => (
                    <option key={p.id} value={p.id}>{p.nome}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Observações */}
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">Observações (opcional)</label>
              <textarea
                value={observacoes}
                onChange={(e) => setObservacoes(e.target.value)}
                rows={4}
                placeholder="Ex: Caixas desmontadas, material separado..."
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
              />
            </div>

            {/* Resumo rápido */}
            {moradorSelecionado && pontoSelecionado && (
              <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-4 text-sm">
                <p className="font-medium text-emerald-800 mb-1">✓ Dados preenchidos:</p>
                <p className="text-emerald-700">Morador: <strong>{moradorSelecionado.nome}</strong></p>
                <p className="text-emerald-700">Ponto: <strong>{pontoSelecionado.nome}</strong> — {pontoSelecionado.endereco}</p>
              </div>
            )}
          </div>
        )}

        {/* STEP 2: Itens */}
        {step === 2 && (
          <div className="space-y-6">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Package className="w-5 h-5 text-emerald-600" />
                <h3 className="font-semibold text-slate-800">Itens da Solicitação</h3>
              </div>
              <button
                type="button"
                onClick={adicionarItem}
                className="flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-medium text-sm transition-colors"
              >
                <Plus className="w-4 h-4" />
                Adicionar Item
              </button>
            </div>

            {itens.length === 0 ? (
              <div className="text-center py-12 text-slate-500">
                <Package className="w-12 h-12 mx-auto mb-3 opacity-50" />
                <p className="font-medium">Nenhum item adicionado</p>
                <p className="text-sm">Clique em "Adicionar Item" para começar</p>
              </div>
            ) : (
              <div className="space-y-3">
                {itens.map((item, idx) => (
                  <div key={idx} className="border border-slate-200 rounded-lg p-4 bg-slate-50">
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-sm font-medium text-slate-700">Item {idx + 1}</span>
                      <button
                        type="button"
                        onClick={() => removerItem(idx)}
                        className="text-red-600 hover:text-red-700 text-sm flex items-center gap-1"
                      >
                        <Trash2 className="w-4 h-4" />
                        Remover
                      </button>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      <div className="md:col-span-2">
                        <label className="block text-xs font-medium text-slate-600 mb-1">Material *</label>
                        <select
                          value={item.materialId}
                          onChange={(e) => atualizarItem(idx, 'materialId', Number(e.target.value))}
                          className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 bg-white"
                        >
                          <option value={0}>Selecione...</option>
                          {materiaisAceitos.map((ma) => (
                            <option key={ma.materialId} value={ma.materialId}>
                              {ma.materialNome} (limite: {ma.limitePorSolicitacao})
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-600 mb-1">Quantidade *</label>
                        <input
                          type="number"
                          step="0.1"
                          min="0"
                          value={item.quantidade || ''}
                          onChange={(e) => atualizarItem(idx, 'quantidade', parseFloat(e.target.value) || 0)}
                          placeholder="0.0"
                          className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500"
                        />
                        {item.unidade && (
                          <p className="text-xs text-slate-500 mt-1">Unidade: {item.unidade}</p>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {materiaisAceitos.length === 0 && pontoId && (
              <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 text-sm text-amber-800">
                Este ponto de coleta não possui materiais aceitos cadastrados.
              </div>
            )}
          </div>
        )}

        {/* STEP 3: Confirmação */}
        {step === 3 && (
          <div className="space-y-6">
            <div className="flex items-center gap-2 mb-4">
              <FileText className="w-5 h-5 text-emerald-600" />
              <h3 className="font-semibold text-slate-800">Confirme os Dados</h3>
            </div>

            {/* Resumo Morador e Ponto */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-slate-50 rounded-lg p-4">
                <p className="text-xs text-slate-500 mb-1">Morador</p>
                <p className="font-semibold text-slate-800">{moradorSelecionado?.nome}</p>
                <p className="text-sm text-slate-600">{moradorSelecionado?.email}</p>
              </div>
              <div className="bg-slate-50 rounded-lg p-4">
                <p className="text-xs text-slate-500 mb-1">Ponto de Coleta</p>
                <p className="font-semibold text-slate-800">{pontoSelecionado?.nome}</p>
                <p className="text-sm text-slate-600">{pontoSelecionado?.endereco}</p>
              </div>
            </div>

            {/* Observações */}
            {observacoes && (
              <div className="bg-slate-50 rounded-lg p-4">
                <p className="text-xs text-slate-500 mb-1">Observações</p>
                <p className="text-slate-700 italic">"{observacoes}"</p>
              </div>
            )}

            {/* Itens */}
            <div className="bg-slate-50 rounded-lg p-4">
              <p className="text-xs text-slate-500 mb-3">Itens ({itens.length})</p>
              <div className="space-y-2">
                {itens.map((item, idx) => (
                  <div key={idx} className="flex items-center justify-between bg-white rounded px-3 py-2 border border-slate-200">
                    <span className="font-medium text-slate-800">{item.materialNome}</span>
                    <span className="text-slate-700">{item.quantidade} {item.unidade}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Aviso */}
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 text-sm text-blue-800 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
              <p>Ao confirmar, a solicitação será criada com status <strong>SOLICITADA</strong> e um protocolo será gerado automaticamente.</p>
            </div>
          </div>
        )}
      </div>

      {/* Botões de Navegação */}
      <div className="flex justify-between">
        <button
          onClick={voltar}
          disabled={loading}
          className="flex items-center gap-2 px-6 py-2 border border-slate-300 rounded-lg font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
        >
          <ArrowLeft className="w-4 h-4" />
          {step === 1 ? 'Cancelar' : 'Voltar'}
        </button>

        {step < 3 ? (
          <button
            onClick={avancar}
            className="flex items-center gap-2 px-6 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-medium transition-colors"
          >
            Próximo
            <ArrowRight className="w-4 h-4" />
          </button>
        ) : (
          <button
            onClick={criarSolicitacao}
            disabled={loading}
            className="flex items-center gap-2 px-6 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-medium transition-colors disabled:opacity-50"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
            {loading ? 'Criando...' : 'Criar Solicitação'}
          </button>
        )}
      </div>
    </div>
  );
}