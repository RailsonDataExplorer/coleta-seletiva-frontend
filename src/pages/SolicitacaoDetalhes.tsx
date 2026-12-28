import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Clock, CheckCircle, XCircle, Truck, AlertCircle, Calendar, MapPin, User, Package, MessageSquare, Loader2, UserCheck } from 'lucide-react';
import api from '../api/client';

interface ItemSolicitacao {
  id: number;
  materialId: number;
  materialNome: string;
  unidadeCopia: string;
  quantidadeEstimada: number;
  quantidadeEfetiva?: number;
}

interface Historico {
  id: number;
  situacaoAnterior: string | null;
  novaSituacao: string;
  dataAlteracao: string;
  responsavel: string | null;
  motivo: string | null;
}

interface Solicitacao {
  id: number;
  protocolo: string;
  situacao: string;
  enderecoCopia: string;
  dataCriacao: string;
  observacoes: string;
  morador?: { id: number; nome: string; email: string; telefone?: string };
  pontoColeta?: { id: number; nome: string; endereco: string; horarios?: string };
  itens: ItemSolicitacao[];
  historico: Historico[];
}

const statusConfig: Record<string, { color: string; bg: string; label: string; icon: any }> = {
  SOLICITADA: { color: 'text-blue-700', bg: 'bg-blue-100 border-blue-300', label: 'Solicitada', icon: AlertCircle },
  AGENDADA: { color: 'text-purple-700', bg: 'bg-purple-100 border-purple-300', label: 'Agendada', icon: Clock },
  EM_RECOLHIMENTO: { color: 'text-amber-700', bg: 'bg-amber-100 border-amber-300', label: 'Em Recolhimento', icon: Truck },
  'CONCLUÍDA': { color: 'text-emerald-700', bg: 'bg-emerald-100 border-emerald-300', label: 'Concluída', icon: CheckCircle },
  CANCELADA: { color: 'text-red-700', bg: 'bg-red-100 border-red-300', label: 'Cancelada', icon: XCircle },
  RECUSADA: { color: 'text-slate-700', bg: 'bg-slate-100 border-slate-300', label: 'Recusada', icon: XCircle },
};

const transicoesPermitidas: Record<string, string[]> = {
  SOLICITADA: ['AGENDADA', 'RECUSADA', 'CANCELADA'],
  AGENDADA: ['EM_RECOLHIMENTO', 'CANCELADA'],
  EM_RECOLHIMENTO: ['CONCLUÍDA', 'CANCELADA'],
};

function formatarData(dataStr: string | undefined | null): string {
  if (!dataStr) return 'Data não disponível';
  try {
    const d = new Date(dataStr);
    if (isNaN(d.getTime())) return 'Data inválida';
    return d.toLocaleString('pt-BR');
  } catch {
    return 'Data inválida';
  }
}

export default function SolicitacaoDetalhes() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [solicitacao, setSolicitacao] = useState<Solicitacao | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionLoading, setActionLoading] = useState('');

  useEffect(() => {
    async function loadSolicitacao() {
      setLoading(true);
      setError('');
      try {
        const res = await api.get<Solicitacao>(`/solicitacoes/${id}`);
        setSolicitacao(res.data);
      } catch (err: any) {
        setError(err.response?.data?.erro || 'Erro ao carregar solicitação');
      } finally {
        setLoading(false);
      }
    }
    loadSolicitacao();
  }, [id]);

  const executarAcao = async (acao: string) => {
    if (!solicitacao) return;
    setActionLoading(acao);
    try {
      let endpoint = '';
      let body: any = undefined;

      switch (acao) {
        case 'AGENDADA':
          endpoint = `/solicitacoes/${id}/agendar`;
          body = { data: new Date(Date.now() + 86400000 * 2).toISOString() };
          break;
        case 'EM_RECOLHIMENTO':
          endpoint = `/solicitacoes/${id}/iniciar`;
          break;
        case 'CONCLUÍDA':
          endpoint = `/solicitacoes/${id}/concluir`;
          body = {
            itens: solicitacao.itens.map((item) => ({
              itemId: item.id,
              quantidadeEfetiva: item.quantidadeEstimada,
            })),
          };
          break;
        case 'CANCELADA':
          endpoint = `/solicitacoes/${id}/cancelar`;
          body = { motivo: 'Cancelada via sistema' };
          break;
        case 'RECUSADA':
          endpoint = `/solicitacoes/${id}/recusar`;
          body = { motivo: 'Recusada via sistema' };
          break;
      }

      await api.post(endpoint, body);
      const res = await api.get<Solicitacao>(`/solicitacoes/${id}`);
      setSolicitacao(res.data);
    } catch (err: any) {
      alert(err.response?.data?.erro || 'Erro ao executar ação');
    } finally {
      setActionLoading('');
    }
  };

  const acoesDisponiveis = transicoesPermitidas[solicitacao?.situacao || ''] || [];

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <Loader2 className="w-12 h-12 animate-spin text-emerald-600" />
      </div>
    );
  }

  if (error || !solicitacao) {
    return (
      <div className="text-center py-12">
        <AlertCircle className="w-16 h-16 text-red-500 mx-auto mb-4" />
        <h2 className="text-xl font-semibold text-slate-800 mb-2">Erro ao carregar</h2>
        <p className="text-slate-600 mb-4">{error || 'Solicitação não encontrada'}</p>
        <button onClick={() => navigate('/solicitacoes')} className="text-emerald-600 hover:text-emerald-700 font-medium">
          ← Voltar para lista
        </button>
      </div>
    );
  }

  const configAtual = statusConfig[solicitacao.situacao] || statusConfig.SOLICITADA;

  return (
    <div className="space-y-6">
      {/* Cabeçalho */}
      <div>
        <button onClick={() => navigate('/solicitacoes')} className="flex items-center gap-2 text-slate-600 hover:text-slate-800 mb-4">
          <ArrowLeft className="w-4 h-4" />
          Voltar para solicitações
        </button>
        <div className="flex items-start justify-between flex-wrap gap-4">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <h2 className="text-2xl font-bold text-slate-800">{solicitacao.protocolo}</h2>
              <span className={`px-3 py-1 rounded-full text-sm font-medium border ${configAtual.bg} ${configAtual.color}`}>
                {configAtual.label}
              </span>
            </div>
            <p className="text-slate-600 flex items-center gap-2">
              <Calendar className="w-4 h-4" />
              Criada em {formatarData(solicitacao.dataCriacao)}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {acoesDisponiveis.map((acao) => {
              const cfg = statusConfig[acao];
              const label = acao === 'EM_RECOLHIMENTO' ? 'Iniciar Recolhimento' : cfg.label;
              return (
                <button
                  key={acao}
                  onClick={() => executarAcao(acao)}
                  disabled={actionLoading !== ''}
                  className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium text-sm transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${cfg.bg} ${cfg.color} hover:opacity-80`}
                >
                  {actionLoading === acao ? <Loader2 className="w-4 h-4 animate-spin" /> : <cfg.icon className="w-4 h-4" />}
                  {label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Grid de Informações */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="space-y-6">
          {/* Morador */}
          {solicitacao.morador && (
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
              <h3 className="font-semibold text-slate-800 mb-4 flex items-center gap-2">
                <User className="w-5 h-5 text-emerald-600" />
                Morador
              </h3>
              <div className="space-y-3 text-sm">
                <div>
                  <p className="text-slate-500 text-xs">Nome</p>
                  <p className="font-medium text-slate-800">{solicitacao.morador.nome || '—'}</p>
                </div>
                <div>
                  <p className="text-slate-500 text-xs">Email</p>
                  <p className="font-medium text-slate-800">{solicitacao.morador.email || '—'}</p>
                </div>
                {solicitacao.morador.telefone && (
                  <div>
                    <p className="text-slate-500 text-xs">Telefone</p>
                    <p className="font-medium text-slate-800">{solicitacao.morador.telefone}</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Ponto de Coleta */}
          {solicitacao.pontoColeta && (
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
              <h3 className="font-semibold text-slate-800 mb-4 flex items-center gap-2">
                <MapPin className="w-5 h-5 text-emerald-600" />
                Ponto de Coleta
              </h3>
              <div className="space-y-3 text-sm">
                <div>
                  <p className="text-slate-500 text-xs">Nome</p>
                  <p className="font-medium text-slate-800">{solicitacao.pontoColeta.nome || '—'}</p>
                </div>
                <div>
                  <p className="text-slate-500 text-xs">Endereço</p>
                  <p className="font-medium text-slate-800">{solicitacao.pontoColeta.endereco || '—'}</p>
                </div>
                {solicitacao.pontoColeta.horarios && (
                  <div>
                    <p className="text-slate-500 text-xs">Horários</p>
                    <p className="font-medium text-slate-800">{solicitacao.pontoColeta.horarios}</p>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        <div className="lg:col-span-2 space-y-6">
          {/* Endereço */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
            <h3 className="font-semibold text-slate-800 mb-3 flex items-center gap-2">
              <MapPin className="w-5 h-5 text-emerald-600" />
              Endereço de Coleta
            </h3>
            <p className="text-slate-700">{solicitacao.enderecoCopia}</p>
          </div>

          {/* Itens */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
            <h3 className="font-semibold text-slate-800 mb-4 flex items-center gap-2">
              <Package className="w-5 h-5 text-emerald-600" />
              Itens ({solicitacao.itens.length})
            </h3>
            {solicitacao.itens.length === 0 ? (
              <p className="text-slate-500 text-sm">Nenhum item nesta solicitação</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-600">
                      <th className="text-left py-2 pr-4">Material</th>
                      <th className="text-right py-2 px-4">Qtd. Estimada</th>
                      <th className="text-right py-2 pl-4">Qtd. Efetiva</th>
                    </tr>
                  </thead>
                  <tbody>
                    {solicitacao.itens.map((item) => (
                      <tr key={item.id} className="border-b border-slate-100 last:border-0">
                        <td className="py-3 pr-4 font-medium text-slate-800">{item.materialNome}</td>
                        <td className="py-3 px-4 text-right text-slate-700">
                          {item.quantidadeEstimada} {item.unidadeCopia}
                        </td>
                        <td className="py-3 pl-4 text-right">
                          {item.quantidadeEfetiva !== undefined && item.quantidadeEfetiva !== null ? (
                            <span className="font-semibold text-emerald-700">
                              {item.quantidadeEfetiva} {item.unidadeCopia}
                            </span>
                          ) : (
                            <span className="text-slate-400">—</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Observações */}
          {solicitacao.observacoes && (
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
              <h3 className="font-semibold text-slate-800 mb-3 flex items-center gap-2">
                <MessageSquare className="w-5 h-5 text-emerald-600" />
                Observações
              </h3>
              <p className="text-slate-700 italic">"{solicitacao.observacoes}"</p>
            </div>
          )}
        </div>
      </div>

      {/* Timeline do Histórico */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
        <h3 className="font-semibold text-slate-800 mb-6 flex items-center gap-2">
          <Clock className="w-5 h-5 text-emerald-600" />
          Histórico de Transições
        </h3>
        {solicitacao.historico.length === 0 ? (
          <p className="text-slate-500 text-sm">Nenhum registro no histórico</p>
        ) : (
          <div className="relative">
            <div className="absolute left-4 top-2 bottom-2 w-0.5 bg-slate-200"></div>
            <div className="space-y-4">
              {solicitacao.historico.map((h, idx) => {
                const cfg = statusConfig[h.novaSituacao] || statusConfig.SOLICITADA;
                const Icone = cfg.icon;
                const isUltimo = idx === solicitacao.historico.length - 1;
                return (
                  <div key={h.id} className="relative flex gap-4">
                    <div className={`relative z-10 flex-shrink-0 w-8 h-8 rounded-full border-2 flex items-center justify-center ${cfg.bg} ${cfg.color}`}>
                      <Icone className="w-4 h-4" />
                    </div>
                    <div className={`flex-1 pb-4 ${isUltimo ? 'pb-0' : ''}`}>
                      <div className="flex items-baseline justify-between flex-wrap gap-2">
                        <div className="flex items-center gap-2">
                          <p className={`font-semibold ${cfg.color}`}>{cfg.label}</p>
                          {h.situacaoAnterior && (
                            <span className="text-xs text-slate-500">
                              (de {statusConfig[h.situacaoAnterior]?.label || h.situacaoAnterior})
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-500">
                          {formatarData(h.dataAlteracao)}
                        </p>
                      </div>
                      {h.motivo && (
                        <p className="text-sm text-slate-600 mt-1">{h.motivo}</p>
                      )}
                      {h.responsavel && (
                        <p className="text-xs text-slate-500 mt-1 flex items-center gap-1">
                          <UserCheck className="w-3 h-3" />
                          Responsável: {h.responsavel}
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}