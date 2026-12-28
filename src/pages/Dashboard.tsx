import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ClipboardList, CheckCircle, Clock, XCircle, Truck, AlertCircle } from 'lucide-react';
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

interface Resumo {
  solicitacoesPorSituacao: Record<string, number>;
  totalSolicitacoes: number;
  totalConcluidas: number;
}

export default function Dashboard() {
  const [resumo, setResumo] = useState<Resumo | null>(null);
  const [ultimas, setUltimas] = useState<Solicitacao[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadData() {
      try {
        const [resumoRes, solicitacoesRes] = await Promise.all([
          api.get<Resumo>('/relatorios/resumo'),
          api.get('/solicitacoes?size=5'),
        ]);
        setResumo(resumoRes.data);
        setUltimas(solicitacoesRes.data.content);
      } catch (error) {
        console.error('Erro ao carregar:', error);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  const statusConfig: Record<string, { color: string; icon: any; label: string }> = {
    SOLICITADA: { color: 'bg-blue-100 text-blue-700 border-blue-200', icon: AlertCircle, label: 'Solicitada' },
    AGENDADA: { color: 'bg-purple-100 text-purple-700 border-purple-200', icon: Clock, label: 'Agendada' },
    EM_RECOLHIMENTO: { color: 'bg-amber-100 text-amber-700 border-amber-200', icon: Truck, label: 'Em Recolhimento' },
    'CONCLUÍDA': { color: 'bg-emerald-100 text-emerald-700 border-emerald-200', icon: CheckCircle, label: 'Concluída' },
    CANCELADA: { color: 'bg-red-100 text-red-700 border-red-200', icon: XCircle, label: 'Cancelada' },
  };

  if (loading) {
    return (
      <div className="flex justify-center h-64 items-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-800">Dashboard</h2>
        <p className="text-slate-600">Visão geral do sistema</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {Object.entries(resumo?.solicitacoesPorSituacao || {}).map(([status, count]) => {
          const config = statusConfig[status] || statusConfig.SOLICITADA;
          const Icon = config.icon;
          return (
            <div key={status} className={`p-6 rounded-xl border ${config.color} shadow-sm`}>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium opacity-80">{config.label}</p>
                  <p className="text-3xl font-bold mt-1">{count}</p>
                </div>
                <Icon className="w-10 h-10 opacity-60" />
              </div>
            </div>
          );
        })}

        <div className="p-6 rounded-xl bg-slate-800 text-white shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium opacity-80">Total</p>
              <p className="text-3xl font-bold mt-1">{resumo?.totalSolicitacoes || 0}</p>
            </div>
            <ClipboardList className="w-10 h-10 opacity-60" />
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm">
        <div className="p-6 border-b border-slate-200">
          <h3 className="text-lg font-semibold text-slate-800">Últimas Solicitações</h3>
        </div>
        <div className="divide-y divide-slate-100">
          {ultimas.map((sol) => {
            const config = statusConfig[sol.situacao] || statusConfig.SOLICITADA;
            return (
              <Link key={sol.id} to={`/solicitacoes/${sol.id}`} className="p-4 hover:bg-slate-50 transition-colors flex items-center justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-sm text-slate-600">{sol.protocolo}</span>
                    <span className={`px-2 py-1 rounded-full text-xs font-medium border ${config.color}`}>
                      {config.label}
                    </span>
                  </div>
                  <p className="text-sm text-slate-600 mt-1">{sol.enderecoCopia}</p>
                </div>
                <div className="text-right">
                  <p className="text-xs text-slate-500">
                    {new Date(sol.dataCriacao).toLocaleDateString('pt-BR')}
                  </p>
                  <p className="text-sm text-slate-700 mt-1">{sol.itens?.length || 0} itens</p>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}