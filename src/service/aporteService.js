import api from '../lib/api';

const aporteService = {
  criar: (dados) => api.post('/aporte', dados),
  listar: (params) => api.get('/aporte', { params }),
  carteira: () => api.get('/aporte/carteira'),
  especulacao: () => api.get('/aporte/especulacao'),
  salvarEstimativaAtivo: (dados) => api.put('/aporte/especulacao/ativo', dados),
  salvarParametrosRendaFixa: (dados) => api.put('/aporte/especulacao/parametros', dados),
  sincronizarBcb: () => api.post('/aporte/especulacao/sincronizar-bcb', null, { timeout: 60000 }),
  sincronizarMercado: () => api.post('/aporte/especulacao/sincronizar-mercado', null, { timeout: 60000 }),
  dashboard: () => api.get('/aporte/dashboard'),
  evolucaoDetalhada: () => api.get('/aporte/evolucao-detalhada'),
  evolucaoSemTicker: () => api.get('/aporte/evolucao-sem-ticker'),
  agrupado: () => api.get('/aporte/agrupado'),
  buscarPorId: (id) => api.get(`/aporte/${id}`),
  atualizar: (id, dados) => api.put(`/aporte/${id}`, dados),
  excluir: (id) => api.delete(`/aporte/${id}`)
};

export default aporteService;
