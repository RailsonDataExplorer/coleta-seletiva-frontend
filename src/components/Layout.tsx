import { ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Recycle, Home, ClipboardList, Users, MapPin } from 'lucide-react';

export default function Layout({ children }: { children: ReactNode }) {
  const location = useLocation();
  const links = [
    { to: '/', label: 'Dashboard', icon: Home },
    { to: '/solicitacoes', label: 'Solicitações', icon: ClipboardList },
    { to: '/moradores', label: 'Moradores', icon: Users },
    { to: '/pontos', label: 'Pontos de Coleta', icon: MapPin },
  ];

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="bg-white border-b border-slate-200 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between h-16">
          <div className="flex items-center gap-3">
            <div className="bg-emerald-600 p-2 rounded-lg"><Recycle className="w-6 h-6 text-white" /></div>
            <div><h1 className="text-xl font-bold text-slate-800">Coleta Seletiva</h1><p className="text-xs text-slate-500">Sistema de Gestão</p></div>
          </div>
        </div>
      </header>
      <nav className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex gap-1">
          {links.map((link) => {
            const Icon = link.icon;
            const isActive = location.pathname === link.to;
            return (
              <Link key={link.to} to={link.to} className={`flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition-colors ${isActive ? 'border-emerald-600 text-emerald-600' : 'border-transparent text-slate-600 hover:text-slate-900'}`}>
                <Icon className="w-4 h-4" /> {link.label}
              </Link>
            );
          })}
        </div>
      </nav>
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">{children}</main>
    </div>
  );
}