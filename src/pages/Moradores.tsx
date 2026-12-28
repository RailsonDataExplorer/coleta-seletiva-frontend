import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, Plus, Edit2, Trash2, X, Home, Phone, Mail, User, MapPin, Loader2, AlertCircle, CheckCircle, Eye } from 'lucide-react';
import api from '../api/client';

interface Endereco {
  id?: number;
  logradouro: string;
  numero: string;
  bairro: string;
  municipio: string;
  uf: string;
  cep: string;
  complemento?: string;
}

interface Morador {
  id: number;
  nome: string;
  email: string;
  telefone: string;
  ativo: boolean;
  dataCadastro: string;
  enderecos: Endereco[];
}

export default function Moradores() {
  const [moradores, setMoradores] = useState<Morador[]>([]);
  const [loading, setLoading] = useState(true);
  const [busca, setBusca] = useState('');
  const [modalAberto, setModalAberto] = useState(false);
  const [moradorEditando, setMoradorEditando] = useState<Morador | null>(null);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState('');
  const [sucesso, setSucesso] = useState('');

  // Form state
  const [form, setForm] = useState({
    nome: '',
    email: '',
    telefone: '',
    ativo: true,
  });
  const [enderecos, setEnderecos] = useState<Endereco[]>([]);

  useEffect(() => {
    carregarMoradores();
  }, []);

  const carregarMoradores = async () => {
    setLoading(true);
    try {
      const res = await api.get('/moradores?size=100');
      setMoradores(res.data.content || res.data);
    } catch (err) {
      console.error('Erro ao carregar moradores:', err);
    } finally {
      setLoading(false);
    }
  };

  const abrirModalCadastro = () => {
    setMoradorEditando(null);
    setForm({ nome: '', email: '', telefone: '', ativo: true });
    setEnderecos([{ logradouro: '', numero: '', bairro: '', municipio: '', uf: '', cep: '', complemento: '' }]);
    setErro('');
    setSucesso('');
    setModalAberto(true);
  };

  const abrirModalEdicao = (morador: Morador) => {
    setMoradorEditando(morador);
    setForm({
      nome: morador.nome,
      email: morador.email,
      telefone: morador.telefone || '',
      ativo: morador.ativo,
    });
    setEnderecos(
      morador.enderecos && morador.enderecos.length > 0
        ? morador.enderecos
        : [{ logradouro: '', numero: '', bairro: '', municipio: '', uf: '', cep: '', complemento: '' }]
    );
    setErro('');
    setSucesso('');
    setModalAberto(true);
  };

  const fecharModal = () => {
    setModalAberto(false);
    setMoradorEditando(null);
  };

  const adicionarEndereco = () => {
    setEnderecos([...enderecos, { logradouro: '', numero: '', bairro: '', municipio: '', uf: '', cep: '', complemento: '' }]);
  };

  const removerEndereco = (idx: number) => {
    setEnderecos(enderecos.filter((_, i) => i !== idx));
  };

  const atualizarEndereco = (idx: number, campo: keyof Endereco, valor: string) => {
    const novos = [...enderecos];
    novos[idx] = { ...novos[idx], [campo]: valor };
    setEnderecos(novos);
  };

  const salvar = async () => {
    if (!form.nome.trim()) { setErro('Nome é obrigatório'); return; }
    if (!form.email.trim()) { setErro('Email é obrigatório'); return; }
    if (enderecos.length === 0) { setErro('Adicione pelo menos um endereço'); return; }
    for (let i = 0; i < enderecos.length; i++) {
      const e = enderecos[i];
      if (!e.logradouro.trim() || !e.numero.trim() || !e.bairro.trim() || !e.municipio.trim() || !e.uf.trim() || !e.cep.trim()) {
        setErro(`Endereço ${i + 1}: preencha todos os campos obrigatórios`);
        return;
      }
    }

    setSalvando(true);
    setErro('');
    try {
      const body = {
        nome: form.nome,
        email: form.email,
        telefone: form.telefone || undefined,
        ativo: form.ativo,
        enderecos: enderecos.map((e) => ({
          ...e,
          complemento: e.complemento || undefined,
        })),
      };

      if (moradorEditando) {
        await api.put(`/moradores/${moradorEditando.id}`, body);
        setSucesso('Morador atualizado com sucesso!');
      } else {
        await api.post('/moradores', body);
        setSucesso('Morador cadastrado com sucesso!');
      }

      setTimeout(() => {
        fecharModal();
        carregarMoradores();
      }, 1000);
    } catch (err: any) {
      setErro(err.response?.data?.erro || err.response?.data?.message || 'Erro ao salvar morador');
    } finally {
      setSalvando(false);
    }
  };

  const inativarMorador = async (morador: Morador) => {
    if (!confirm(`Deseja ${morador.ativo ? 'inativar' : 'reativar'} o morador ${morador.nome}?`)) return;
    try {
      await api.put(`/moradores/${morador.id}`, {
        ...morador,
        ativo: !morador.ativo,
      });
      carregarMoradores();
    } catch (err: any) {
      alert(err.response?.data?.erro || 'Erro ao alterar status');
    }
  };

  const moradoresFiltrados = moradores.filter((m) =>
    m.nome.toLowerCase().includes(busca.toLowerCase()) ||
    m.email.toLowerCase().includes(busca.toLowerCase()) ||
    (m.telefone && m.telefone.includes(busca))
  );

  const formatarData = (d: string) => {
    if (!d) return '—';
    try {
      return new Date(d).toLocaleDateString('pt-BR');
    } catch {
      return '—';
    }
  };

  return (
    <div className="space-y-6">
      {/* Cabeçalho */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-800">Moradores</h2>
          <p className="text-slate-600">{moradoresFiltrados.length} moradores cadastrados</p>
        </div>
        <button
          onClick={abrirModalCadastro}
          className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-lg font-medium transition-colors"
        >
          <Plus className="w-4 h-4" />
          Novo Morador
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
            placeholder="Buscar por nome, email ou telefone..."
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
        ) : moradoresFiltrados.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-64 text-slate-500">
            <User className="w-12 h-12 mb-3 opacity-50" />
            <p className="font-medium">Nenhum morador encontrado</p>
            <p className="text-sm">Tente ajustar a busca ou cadastre um novo</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-slate-600 bg-slate-50">
                  <th className="text-left py-3 px-4 font-semibold">Nome</th>
                  <th className="text-left py-3 px-4 font-semibold">Contato</th>
                  <th className="text-left py-3 px-4 font-semibold">Endereços</th>
                  <th className="text-left py-3 px-4 font-semibold">Cadastro</th>
                  <th className="text-left py-3 px-4 font-semibold">Status</th>
                  <th className="text-right py-3 px-4 font-semibold">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {moradoresFiltrados.map((m) => (
                  <tr key={m.id} className="hover:bg-slate-50 transition-colors">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center font-semibold text-xs">
                          {m.nome.split(' ').map((n) => n[0]).slice(0, 2).join('').toUpperCase()}
                        </div>
                        <div>
                          <p className="font-medium text-slate-800">{m.nome}</p>
                          <p className="text-xs text-slate-500">ID: {m.id}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="space-y-1">
                        <div className="flex items-center gap-1 text-slate-700">
                          <Mail className="w-3.5 h-3.5 text-slate-400" />
                          <span className="text-xs">{m.email}</span>
                        </div>
                        {m.telefone && (
                          <div className="flex items-center gap-1 text-slate-700">
                            <Phone className="w-3.5 h-3.5 text-slate-400" />
                            <span className="text-xs">{m.telefone}</span>
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-1">
                        <MapPin className="w-4 h-4 text-slate-400" />
                        <span className="text-slate-700">{m.enderecos?.length || 0}</span>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-slate-600">{formatarData(m.dataCadastro)}</td>
                    <td className="py-3 px-4">
                      <span className={`px-2 py-1 rounded-full text-xs font-medium border ${
                        m.ativo
                          ? 'bg-emerald-100 text-emerald-700 border-emerald-200'
                          : 'bg-slate-100 text-slate-600 border-slate-200'
                      }`}>
                        {m.ativo ? 'Ativo' : 'Inativo'}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center justify-end gap-1">
                        <Link
                          to={`/solicitacoes?moradorId=${m.id}`}
                          title="Ver solicitações"
                          className="p-2 text-slate-600 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors"
                        >
                          <Eye className="w-4 h-4" />
                        </Link>
                        <button
                          onClick={() => abrirModalEdicao(m)}
                          title="Editar"
                          className="p-2 text-slate-600 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => inativarMorador(m)}
                          title={m.ativo ? 'Inativar' : 'Reativar'}
                          className="p-2 text-slate-600 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                        >
                          {m.ativo ? <X className="w-4 h-4" /> : <CheckCircle className="w-4 h-4" />}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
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
                  {moradorEditando ? 'Editar Morador' : 'Novo Morador'}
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

              {/* Dados Pessoais */}
              <div>
                <h4 className="font-semibold text-slate-800 mb-3 flex items-center gap-2">
                  <User className="w-4 h-4 text-emerald-600" />
                  Dados Pessoais
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-slate-700 mb-1">Nome *</label>
                    <input
                      type="text"
                      value={form.nome}
                      onChange={(e) => setForm({ ...form, nome: e.target.value })}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500"
                      placeholder="Nome completo"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Email *</label>
                    <input
                      type="email"
                      value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500"
                      placeholder="email@exemplo.com"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Telefone</label>
                    <input
                      type="tel"
                      value={form.telefone}
                      onChange={(e) => setForm({ ...form, telefone: e.target.value })}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500"
                      placeholder="(79) 99999-9999"
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={form.ativo}
                        onChange={(e) => setForm({ ...form, ativo: e.target.checked })}
                        className="w-4 h-4 text-emerald-600 rounded"
                      />
                      <span className="text-sm text-slate-700">Morador ativo</span>
                    </label>
                  </div>
                </div>
              </div>

              {/* Endereços */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <h4 className="font-semibold text-slate-800 flex items-center gap-2">
                    <Home className="w-4 h-4 text-emerald-600" />
                    Endereços
                  </h4>
                  <button
                    type="button"
                    onClick={adicionarEndereco}
                    className="flex items-center gap-1 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-sm font-medium transition-colors"
                  >
                    <Plus className="w-4 h-4" />
                    Adicionar
                  </button>
                </div>

                <div className="space-y-4">
                  {enderecos.map((end, idx) => (
                    <div key={idx} className="border border-slate-200 rounded-lg p-4 bg-slate-50">
                      <div className="flex items-center justify-between mb-3">
                        <span className="text-sm font-medium text-slate-700">Endereço {idx + 1}</span>
                        {enderecos.length > 1 && (
                          <button
                            type="button"
                            onClick={() => removerEndereco(idx)}
                            className="text-red-600 hover:text-red-700 text-sm flex items-center gap-1"
                          >
                            <Trash2 className="w-4 h-4" />
                            Remover
                          </button>
                        )}
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <div className="md:col-span-2">
                          <label className="block text-xs font-medium text-slate-600 mb-1">Logradouro *</label>
                          <input
                            type="text"
                            value={end.logradouro}
                            onChange={(e) => atualizarEndereco(idx, 'logradouro', e.target.value)}
                            className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 bg-white"
                            placeholder="Rua, Avenida..."
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-slate-600 mb-1">Número *</label>
                          <input
                            type="text"
                            value={end.numero}
                            onChange={(e) => atualizarEndereco(idx, 'numero', e.target.value)}
                            className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 bg-white"
                            placeholder="123"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-slate-600 mb-1">Complemento</label>
                          <input
                            type="text"
                            value={end.complemento || ''}
                            onChange={(e) => atualizarEndereco(idx, 'complemento', e.target.value)}
                            className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 bg-white"
                            placeholder="Apto, Bloco..."
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-slate-600 mb-1">Bairro *</label>
                          <input
                            type="text"
                            value={end.bairro}
                            onChange={(e) => atualizarEndereco(idx, 'bairro', e.target.value)}
                            className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 bg-white"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-slate-600 mb-1">Município *</label>
                          <input
                            type="text"
                            value={end.municipio}
                            onChange={(e) => atualizarEndereco(idx, 'municipio', e.target.value)}
                            className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 bg-white"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-slate-600 mb-1">UF *</label>
                          <input
                            type="text"
                            value={end.uf}
                            onChange={(e) => atualizarEndereco(idx, 'uf', e.target.value.toUpperCase())}
                            maxLength={2}
                            className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 bg-white"
                            placeholder="SE"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-slate-600 mb-1">CEP *</label>
                          <input
                            type="text"
                            value={end.cep}
                            onChange={(e) => atualizarEndereco(idx, 'cep', e.target.value)}
                            className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 bg-white"
                            placeholder="49000000"
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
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