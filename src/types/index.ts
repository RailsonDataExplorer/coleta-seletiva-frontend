export interface Material {
  id: number;
  nome: string;
  descricao: string;
  unidade: string;
  ativo: boolean;
}

export interface Endereco {
  id: number;
  logradouro: string;
  numero: string;
  bairro: string;
  municipio: string;
  uf: string;
  cep: string;
  complemento?: string;
}

export interface Morador {
  id: number;
  nome: string;
  email: string;
  telefone: string;
  ativo: boolean;
  dataCadastro: string;
  enderecos: Endereco[];
}

export interface MaterialAceito {
  id: number;
  pontoId: number;
  pontoNome: string;
  materialId: number;
  materialNome: string;
  observacoes: string;
  limitePorSolicitacao: number;
}

export interface PontoColeta {
  id: number;
  nome: string;
  endereco: string;
  contato: string;
  horarios: string;
  ativo: boolean;
  recolhimentoDomiciliar: boolean;
  materiaisAceitos: MaterialAceito[];
}

export interface ItemSolicitacao {
  id: number;
  materialId: number;
  materialNome: string;
  unidadeCopia: string;
  quantidadeEstimada: number;
  quantidadeEfetiva?: number;
}

export interface Historico {
  id: number;
  situacao: string;
  data: string;
  observacao?: string;
}

export interface Solicitacao {
  id: number;
  protocolo: string;
  situacao: string;
  enderecoCopia: string;
  dataCriacao: string;
  observacoes: string;
  morador?: Morador;
  pontoColeta?: PontoColeta;
  itens: ItemSolicitacao[];
  historico: Historico[];
}

export interface Page<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
}