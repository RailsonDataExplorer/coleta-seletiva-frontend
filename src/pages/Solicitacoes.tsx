import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, Filter, ChevronLeft, ChevronRight, Plus, Calendar, MapPin, Package } from 'lucide-react';
import api from '../api/client';

interface Solicitacao {
  id: number;
  protocolo: string;
  situacao: string;
  enderecoCopia: string;
  dataCriacao: string;
  observacoes: string;
  itens: any[];
  historico: any[];
}

interface Page<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
}

interface PontoColeta {
  id: number;
  nome: string;
}

export default function Solicitacoes() {
  const [solicitacoes, setSolicitacoes] = useState<Solicitacao[]>([]);
  const [pontos, setPontos] = useState<PontoColeta[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState<Page<Solicitacao> | null>(null);

  // Filtros
  const [situacao, setSituacao] = useState('');
  const [pontoId, setPontoId] = useState('');
  const [dataInicio, setDataInicio] = useState('');
  const [dataFim, setDataFim] = useState('');
  const [paginaAtual, setPaginaAtual] = useState(0);
  const [tamanhoPagina] = useState(10);

  const statusConfig: Record<string, { color: string; label: string }> = {
    SOLICITADA: { color: 'bg-blue-100 text-blue-700 border-blue-200', label: 'Solicitada' },
    AGENDADA: { color: 'bg-purple-100 text-purple-700 border-purple-200', label: 'Agendada' },
    EM_RECOLHIMENTO: { color: 'bg-amber-100 text-amber-700 border-amber-200', label: 'Em Recolhimento' },
    'CONCLUÍDA': { color: 'bg-emerald-100 text-emerald-700 border-emerald-200', label: 'Concluída' },
    CANCELADA: { color: 'bg-red-100 text-red-700 border-red-200', label: 'Cancelada' },
    RECUSADA: { color: 'bg-slate-100 text-slate-700 border-slate-200', label: 'Recusada' },
  };

  useEffect(() => {
    async function loadPontos() {
      try {
        const res = await api.get('/pontos-coleta?size=100');
        setPontos(res.data.content);
      } catch (error) {
        console.error('Erro ao carregar pontos:', error);
      }
    }
    loadPontos();
  }, []);

  useEffect(() => {
    async function loadSolicitacoes() {
      setLoading(true);
      try {
        const params: any = { page: paginaAtual, size: tamanhoPagina };
        if (situacao) params.situacao = situacao;
        if (pontoId) params.pontoId = pontoId;
        if (dataInicio) params.dataInicio = `${dataInicio}T00:00:00`;
        if (dataFim) params.dataFim = `${dataFim}T23:59:59`;

        const res = await api.get<Page<Solicitacao>>('/solicitacoes', { params });
        setSolicitacoes(res.data.content);
        setPage(res.data);
      } catch (error) {
        console.error('Erro ao carregar solicitações:', error);
      } finally {
        setLoading(false);
      }
    }
    loadSolicitacoes();
  }, [situacao, pontoId, dataInicio, dataFim, paginaAtual]);

  const limparFiltros = () => {
    setSituacao('');
    setPontoId('');
    setDataInicio('');
    setDataFim('');
    setPaginaAtual(0);
  };

  const temFiltrosAtivos = situacao || pontoId || dataInicio || dataFim;

  return (
    <div className="space-y-6">
      {/* Cabeçalho */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-800">Solicitações</h2>
          <p className="text-slate-600">
            {page ? `${page.totalElements} solicitações encontradas` : 'Carregando...'}
          </p>
        </div>
        <Link
          to="/solicitacoes/nova"
          className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-lg font-medium transition-colors"
        >
          <Plus className="w-4 h-4" />
          Nova Solicitação
        </Link>
      </div>

      {/* Filtros */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
        <div className="flex items-center gap-2 mb-4">
          <Filter className="w-5 h-5 text-slate-600" />
          <h3 className="font-semibold text-slate-800">Filtros</h3>
          {temFiltrosAtivos && (
            <button
              onClick={limparFiltros}
              className="ml-auto text-sm text-emerald-600 hover:text-emerald-700 font-medium"
            >
              Limpar filtros
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Situação */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Situação</label>
            <select
              value={situacao}
              onChange={(e) => { setSituacao(e.target.value); setPaginaAtual(0); }}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
            >
              <option value="">Todas</option>
              <option value="SOLICITADA">Solicitada</option>
              <option value="AGENDADA">Agendada</option>
              <option value="EM_RECOLHIMENTO">Em Recolhimento</option>
              <option value="CONCLUÍDA">Concluída</option>
              <option value="CANCELADA">Cancelada</option>
              <option value="RECUSADA">Recusada</option>
            </select>
          </div>

          {/* Ponto de Coleta */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Ponto de Coleta</label>
            <select
              value={pontoId}
              onChange={(e) => { setPontoId(e.target.value); setPaginaAtual(0); }}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
            >
              <option value="">Todos</option>
              {pontos.map((p) => (
                <option key={p.id} value={p.id}>{p.nome}</option>
              ))}
            </select>
          </div>

          {/* Data Início */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Data Início</label>
            <input
              type="date"
              value={dataInicio}
              onChange={(e) => { setDataInicio(e.target.value); setPaginaAtual(0); }}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
            />
          </div>

          {/* Data Fim */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Data Fim</label>
            <input
              type="date"
              value={dataFim}
              onChange={(e) => { setDataFim(e.target.value); setPaginaAtual(0); }}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
            />
          </div>
        </div>
      </div>

      {/* Lista de Solicitações */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm">
        {loading ? (
          <div className="flex justify-center items-center h-64">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-600"></div>
          </div>
        ) : solicitacoes.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-64 text-slate-500">
            <Search className="w-12 h-12 mb-3 opacity-50" />
            <p className="font-medium">Nenhuma solicitação encontrada</p>
            <p className="text-sm">Tente ajustar os filtros</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {solicitacoes.map((sol) => {
              const config = statusConfig[sol.situacao] || statusConfig.SOLICITADA;
              return (
                <Link
                  key={sol.id}
                  to={`/solicitacoes/${sol.id}`}
                  className="block p-4 hover:bg-slate-50 transition-colors"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-3 mb-2">
                        <span className="font-mono text-sm font-semibold text-slate-700">
                          {sol.protocolo}
                        </span>
                        <span className={`px-2.5 py-1 rounded-full text-xs font-medium border ${config.color}`}>
                          {config.label}
                        </span>
                      </div>
                      <div className="flex items-center gap-4 text-sm text-slate-600">
                        <span className="flex items-center gap-1">
                          <MapPin className="w-4 h-4" />
                          {sol.enderecoCopia}
                        </span>
                      </div>
                      {sol.observacoes && (
                        <p className="text-sm text-slate-500 mt-2 italic">"{sol.observacoes}"</p>
                      )}
                      <div className="flex items-center gap-3 mt-2 text-xs text-slate-500">
                        <span className="flex items-center gap-1">
                          <Calendar className="w-3.5 h-3.5" />
                          {new Date(sol.dataCriacao).toLocaleDateString('pt-BR')} às{' '}
                          {new Date(sol.dataCriacao).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                        </span>
                        <span className="flex items-center gap-1">
                          <Package className="w-3.5 h-3.5" />
                          {sol.itens?.length || 0} {sol.itens?.length === 1 ? 'item' : 'itens'}
                        </span>
                      </div>
                    </div>
                    <ChevronRight className="w-5 h-5 text-slate-400 flex-shrink-0" />
                  </div>
                </Link>
              );
            })}
          </div>
        )}

        {/* Paginação */}
        {page && page.totalPages > 1 && (
          <div className="flex items-center justify-between px-6 py-4 border-t border-slate-200">
            <div className="text-sm text-slate-600">
              Página <span className="font-medium">{page.number + 1}</span> de{' '}
              <span className="font-medium">{page.totalPages}</span>
              <span className="ml-2">({page.totalElements} total)</span>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => setPaginaAtual((p) => Math.max(0, p - 1))}
                disabled={page.number === 0}
                className="flex items-center gap-1 px-3 py-2 border border-slate-300 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <ChevronLeft className="w-4 h-4" />
                Anterior
              </button>
              <button
                onClick={() => setPaginaAtual((p) => Math.min(page.totalPages - 1, p + 1))}
                disabled={page.number >= page.totalPages - 1}
                className="flex items-center gap-1 px-3 py-2 border border-slate-300 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Próxima
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}