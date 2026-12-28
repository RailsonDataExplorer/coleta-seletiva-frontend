import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import Solicitacoes from './pages/Solicitacoes';
import SolicitacaoDetalhes from './pages/SolicitacaoDetalhes';
import NovaSolicitacao from './pages/NovaSolicitacao';
import Moradores from './pages/Moradores';
import PontosColeta from './pages/PontosColeta';

function App() {
  return (
    <BrowserRouter>
      <Layout>
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/solicitacoes" element={<Solicitacoes />} />
          <Route path="/solicitacoes/nova" element={<NovaSolicitacao />} />
          <Route path="/solicitacoes/:id" element={<SolicitacaoDetalhes />} />
          <Route path="/moradores" element={<Moradores />} />
          <Route path="/pontos" element={<PontosColeta />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  );
}

export default App;