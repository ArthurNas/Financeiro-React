import { useCallback, useEffect, useState } from 'react';
import aporteService from '../../service/aporteService';
import objetivoService from '../../service/objetivoService';
import {
  Trash2, TrendingUp, PiggyBank, Building2, Home, HelpCircle,
  X, Wallet, Plus, Target, Landmark, ShieldCheck, Layers,
  PieChart, History, Edit2, Calendar, Sparkles, RefreshCw, ArrowUpRight
} from 'lucide-react';
import ConfirmModal from '../../components/confirmModal';
import MessageModal from '../../components/messageModal';
import AporteFormModal from '../../components/AporteFormModal';
import EspeculacaoProventosTab from '../../components/EspeculacaoProventosTab';
import {
  TIPOS_ATIVO,
  getTipoAtivoMeta,
  isRendaFixa,
  formatarMoeda,
  formatarData,
  formatarRentabilidade,
} from '../../utils/aporteHelpers';
import { getHojeLocalIso } from '../../utils/dateHelpers';

const TIPO_ICONS = {
  ACAO: Building2,
  FII: Home,
  CDB: Landmark,
  LCI_LCA: ShieldCheck,
  TESOURO_DIRETO: Layers,
  OUTROS: HelpCircle,
};

function TipoAtivoIcon({ tipoAtivo, size = 14 }) {
  const Icon = TIPO_ICONS[tipoAtivo] || HelpCircle;
  return <Icon size={size} className="inline-block shrink-0" />;
}

function ConsumirModal({ objetivo, onClose, onConsumir }) {
  const [valor, setValor] = useState('');
  const [justificativa, setJustificativa] = useState('');
  const [marcarConcluido, setMarcarConcluido] = useState(false);
  const [saving, setSaving] = useState(false);

  const valorNum = parseFloat(valor.replace(',', '.')) || 0;
  const saldo = Number(objetivo.saldoAtual);

  const handleConfirm = async () => {
    if (valorNum <= 0 || valorNum > saldo) return;
    setSaving(true);
    try {
      await onConsumir({
        objetivoId: objetivo.id,
        valorConsumido: valorNum,
        justificativa,
        marcarConcluido: marcarConcluido || undefined,
      });
      onClose();
    } catch {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-md p-6 relative animate-in zoom-in duration-200">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 transition-colors cursor-pointer"
        >
          <X size={20} />
        </button>

        <h2 className="text-lg font-bold text-gray-800 mb-1">Usar Dinheiro</h2>
        <p className="text-sm text-gray-500 mb-5">{objetivo.nome}</p>

        <div className="space-y-4 mb-6">
          <div>
            <label className="block text-xs font-semibold text-gray-500 uppercase mb-1">Saldo Disponível</label>
            <p className="text-lg font-bold text-green-600">
              {formatarMoeda(saldo)}
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Valor a Usar</label>
            <input
              type="number"
              inputMode="decimal"
              step="0.01"
              value={valor}
              onChange={(e) => setValor(e.target.value)}
              min="0.01"
              max={saldo}
              placeholder="0,00"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
            />
            {valorNum > saldo && (
              <p className="text-xs text-red-500 mt-1">Valor excede o saldo disponível</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Justificativa</label>
            <input
              type="text"
              value={justificativa}
              onChange={(e) => setJustificativa(e.target.value)}
              placeholder="Ex: Comprei um celular novo"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
            />
          </div>

          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={marcarConcluido}
              onChange={(e) => setMarcarConcluido(e.target.checked)}
              className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
            />
            <span className="text-sm text-gray-600">Marcar objetivo como concluído</span>
          </label>
        </div>

        <div className="flex gap-3">
          <button
            onClick={onClose}
            className="flex-1 py-2.5 rounded-lg font-semibold text-gray-700 bg-gray-100 hover:bg-gray-200 transition-all cursor-pointer"
          >
            Cancelar
          </button>
          <button
            onClick={handleConfirm}
            disabled={saving || valorNum <= 0 || valorNum > saldo}
            className="flex-1 py-2.5 rounded-lg font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 transition-all flex items-center justify-center gap-2 cursor-pointer"
          >
            <Wallet size={18} /> {saving ? 'Consumindo...' : 'Confirmar'}
          </button>
        </div>
      </div>
    </div>
  );
}

function CriarObjetivoModal({ onClose, onCriar }) {
  const [nome, setNome] = useState('');
  const [valorAlvo, setValorAlvo] = useState('');
  const [saving, setSaving] = useState(false);

  const handleConfirm = async () => {
    if (!nome.trim() || !valorAlvo) return;
    setSaving(true);
    try {
      await onCriar({ nome: nome.trim(), valorAlvo: parseFloat(valorAlvo.replace(',', '.')) });
      onClose();
    } catch {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-md p-6 relative animate-in zoom-in duration-200">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 transition-colors cursor-pointer"
        >
          <X size={20} />
        </button>

        <h2 className="text-lg font-bold text-gray-800 mb-5">Novo Objetivo</h2>

        <div className="space-y-4 mb-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Nome</label>
            <input
              type="text"
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              placeholder="Ex: Celular Novo, Reserva de Emergência"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Valor Alvo</label>
            <input
              type="number"
              inputMode="decimal"
              step="0.01"
              value={valorAlvo}
              onChange={(e) => setValorAlvo(e.target.value)}
              placeholder="0,00"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
            />
          </div>
        </div>

        <div className="flex gap-3">
          <button
            onClick={onClose}
            className="flex-1 py-2.5 rounded-lg font-semibold text-gray-700 bg-gray-100 hover:bg-gray-200 transition-all cursor-pointer"
          >
            Cancelar
          </button>
          <button
            onClick={handleConfirm}
            disabled={saving || !nome.trim() || !valorAlvo}
            className="flex-1 py-2.5 rounded-lg font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 transition-all flex items-center justify-center gap-2 cursor-pointer"
          >
            <Target size={18} /> {saving ? 'Criando...' : 'Criar'}
          </button>
        </div>
      </div>
    </div>
  );
}

function Aportes() {
  const [abaAtiva, setAbaAtiva] = useState('carteira');
  const [dashboard, setDashboard] = useState(null);
  const [carteira, setCarteira] = useState(null);
  const [especulacao, setEspeculacao] = useState(null);
  const [aportes, setAportes] = useState([]);
  const [objetivos, setObjetivos] = useState([]);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);
  const [pageSize, setPageSize] = useState(10);
  const [filtroTipoAtivo, setFiltroTipoAtivo] = useState('');
  const [loading, setLoading] = useState(true);
  const [sincronizandoCotacoes, setSincronizandoCotacoes] = useState(false);

  const [confirmModal, setConfirmModal] = useState({ open: false, idParaExcluir: null });
  const [erroExclusao, setErroExclusao] = useState('');
  const [formModal, setFormModal] = useState({ open: false, aporte: null });
  const [consumirModal, setConsumirModal] = useState({ open: false, objetivo: null });
  const [criarObjetivoModal, setCriarObjetivoModal] = useState(false);

  const carregarDados = useCallback(async (pagina = 0, tipoFiltro = filtroTipoAtivo, tamanho = pageSize) => {
    try {
      setLoading(true);
      const params = {
        page: pagina,
        size: tamanho,
        ...(tipoFiltro ? { tipoAtivo: tipoFiltro } : {}),
      };

      const [resLista, resDash, resCarteira, resEspeculacao, resObjetivos] = await Promise.all([
        aporteService.listar(params),
        aporteService.dashboard(),
        aporteService.carteira(),
        aporteService.especulacao(),
        objetivoService.listarAtivos(),
      ]);

      setAportes(resLista.data.content || []);
      setTotalPages(resLista.data.totalPages || 0);
      setTotalElements(resLista.data.totalElements || 0);
      setPage(resLista.data.number || 0);
      setDashboard(resDash.data);
      setCarteira(resCarteira.data);
      setEspeculacao(resEspeculacao.data);
      setObjetivos(resObjetivos.data || []);
    } catch (err) {
      console.error('Erro ao carregar dados:', err);
    } finally {
      setLoading(false);
    }
  }, [filtroTipoAtivo, pageSize]);

  useEffect(() => {
    carregarDados(0, filtroTipoAtivo, pageSize);
  }, [carregarDados, filtroTipoAtivo, pageSize]);

  const handleAbrirConfirmacao = (id) => {
    setConfirmModal({ open: true, idParaExcluir: id });
  };

  const confirmarExclusao = () => {
    const id = confirmModal.idParaExcluir;
    if (!id) return;
    aporteService
      .excluir(id)
      .then(() => carregarDados(page))
      .catch((err) => {
        const mensagem = err.response?.data;
        setErroExclusao(typeof mensagem === 'string' ? mensagem : 'Não foi possível excluir a movimentação.');
      });
  };

  const handleConsumir = async (payload) => {
    await objetivoService.consumir(payload);
    carregarDados(page);
  };

  const handleCriarObjetivo = async (payload) => {
    await objetivoService.criar(payload);
    carregarDados(page);
  };

  const abrirEdicaoPorId = async (id) => {
    try {
      const res = await aporteService.buscarPorId(id);
      setFormModal({ open: true, aporte: res.data });
    } catch (err) {
      console.error('Erro ao buscar aporte:', err);
    }
  };

  const handleSincronizarCotacoes = async () => {
    setSincronizandoCotacoes(true);
    try {
      const res = await aporteService.sincronizarMercado();
      if (res.data?.carteira) setCarteira(res.data.carteira);
      if (res.data?.especulacao) setEspeculacao(res.data.especulacao);
    } catch (err) {
      console.error('Erro ao sincronizar cotações:', err);
    } finally {
      setSincronizandoCotacoes(false);
    }
  };

  const renderBadgeAtivo = (aporte) => {
    const meta = getTipoAtivoMeta(aporte.tipoAtivo);
    const labelPrincipal = aporte.ticker || meta.label;

    return (
      <span
        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ${meta.badgeClass} ${
          aporte.ticker ? 'font-mono' : ''
        }`}
      >
        <TipoAtivoIcon tipoAtivo={aporte.tipoAtivo} size={12} />
        {labelPrincipal}
      </span>
    );
  };

  const hojeIso = getHojeLocalIso();

  return (
    <div className="min-h-screen bg-gray-100 p-4 sm:p-5 text-gray-800">
      <div className="max-w-7xl mx-auto">
        {/* Cabeçalho */}
        <header className="bg-white p-5 sm:p-6 rounded-xl shadow-sm border border-gray-100 mb-4">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-green-100 rounded-xl">
                <TrendingUp className="text-green-600" size={24} />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-gray-800">Aportes & Carteira</h1>
                <p className="text-sm text-gray-500">
                  Ações, FIIs, Renda Fixa (CDB, LCI/LCA, Tesouro) e objetivos
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setFormModal({ open: true, aporte: null, registrarVenda: true })}
                className="inline-flex items-center gap-2 rounded-lg border border-blue-200 bg-white px-4 py-2.5 text-sm font-semibold text-blue-700 transition hover:bg-blue-50"
              >
                <ArrowUpRight size={18} /> Registrar venda
              </button>
              <button
                type="button"
                onClick={() => setFormModal({ open: true, aporte: null })}
                className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-md shadow-blue-100 transition hover:bg-blue-700 active:scale-95 cursor-pointer"
              >
                <Plus size={18} strokeWidth={2.5} /> Novo Aporte
              </button>
            </div>
          </div>

          {/* Navegação por abas */}
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 pt-4">
            <div className="inline-flex rounded-lg bg-gray-100 p-1">
              <button
                type="button"
                onClick={() => setAbaAtiva('carteira')}
                className={`inline-flex items-center gap-2 rounded-md px-4 py-1.5 text-sm font-semibold transition cursor-pointer ${
                  abaAtiva === 'carteira'
                    ? 'bg-white text-blue-600 shadow-sm'
                    : 'text-gray-600 hover:text-gray-800'
                }`}
              >
                <PieChart size={16} /> Carteira
              </button>
              <button
                type="button"
                onClick={() => setAbaAtiva('especulacao')}
                className={`inline-flex items-center gap-2 rounded-md px-4 py-1.5 text-sm font-semibold transition cursor-pointer ${
                  abaAtiva === 'especulacao'
                    ? 'bg-white text-blue-600 shadow-sm'
                    : 'text-gray-600 hover:text-gray-800'
                }`}
              >
                <Sparkles size={16} /> Proventos
              </button>
              <button
                type="button"
                onClick={() => setAbaAtiva('historico')}
                className={`inline-flex items-center gap-2 rounded-md px-4 py-1.5 text-sm font-semibold transition cursor-pointer ${
                  abaAtiva === 'historico'
                    ? 'bg-white text-blue-600 shadow-sm'
                    : 'text-gray-600 hover:text-gray-800'
                }`}
              >
                <History size={16} /> Histórico ({totalElements})
              </button>
            </div>

            {abaAtiva === 'historico' && (
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={filtroTipoAtivo}
                  onChange={(e) => setFiltroTipoAtivo(e.target.value)}
                  className="rounded-lg border border-gray-200 bg-gray-50 px-3 py-1.5 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer"
                >
                  <option value="">Todos os tipos</option>
                  {TIPOS_ATIVO.map((t) => (
                    <option key={t.value} value={t.value}>
                      {t.plural}
                    </option>
                  ))}
                </select>

                <select
                  value={pageSize}
                  onChange={(e) => setPageSize(Number(e.target.value))}
                  className="rounded-lg border border-gray-200 bg-gray-50 px-3 py-1.5 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer"
                >
                  <option value={10}>10 / pág</option>
                  <option value={30}>30 / pág</option>
                  <option value={50}>50 / pág</option>
                  <option value={100}>100 / pág</option>
                </select>
              </div>
            )}
          </div>
        </header>

        <div className="grid grid-cols-12 gap-4">
          {/* Coluna principal */}
          <div className="col-span-12 lg:col-span-8 space-y-4">
            {loading ? (
              <div className="bg-white rounded-xl shadow-sm border border-gray-100 flex items-center justify-center h-64">
                <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-600" />
              </div>
            ) : abaAtiva === 'carteira' ? (
              <>
                {/* Distribuição por Classe */}
                <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                    <div>
                      <h2 className="text-sm font-semibold text-gray-500 uppercase">
                        Distribuição por Classe
                      </h2>
                      <p className="text-xs text-gray-400">
                        Clique em uma classe para filtrar no histórico
                      </p>
                    </div>
                    <span className="text-lg font-bold text-gray-800">
                      {formatarMoeda(carteira?.totalInvestido || 0)}
                    </span>
                  </div>

                  {carteira?.resumoPorClasse?.length > 0 ? (
                    <>
                      <div className="flex h-3 w-full overflow-hidden rounded-full bg-gray-100 mb-4">
                        {carteira.resumoPorClasse.map((classe) => {
                          const meta = getTipoAtivoMeta(classe.tipoAtivo);
                          return (
                            <div
                              key={classe.tipoAtivo}
                              className={`h-full transition-all ${meta.barClass}`}
                              style={{ width: `${Number(classe.percentual || 0)}%` }}
                              title={`${meta.plural}: ${formatarMoeda(classe.totalInvestido)} (${Number(classe.percentual).toFixed(1)}%)`}
                            />
                          );
                        })}
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                        {carteira.resumoPorClasse.map((classe) => {
                          const meta = getTipoAtivoMeta(classe.tipoAtivo);
                          return (
                            <button
                              key={classe.tipoAtivo}
                              type="button"
                              onClick={() => {
                                setFiltroTipoAtivo(classe.tipoAtivo);
                                setAbaAtiva('historico');
                              }}
                              className="flex flex-col items-start rounded-xl border border-gray-100 bg-gray-50/70 p-3 text-left transition hover:border-blue-200 hover:bg-white hover:shadow-sm cursor-pointer"
                            >
                              <div className="flex w-full items-center justify-between gap-2">
                                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-600">
                                  <span className={`h-2.5 w-2.5 rounded-full ${meta.dotClass}`} />
                                  {meta.plural}
                                </span>
                                <span className="text-xs font-bold text-gray-500">
                                  {Number(classe.percentual || 0).toFixed(1)}%
                                </span>
                              </div>
                              <p className="mt-1.5 text-sm font-bold text-gray-800">
                                {formatarMoeda(classe.totalInvestido)}
                              </p>
                              <p className="text-[11px] text-gray-400">
                                {classe.quantidadeRegistros}{' '}
                                {classe.quantidadeRegistros === 1 ? 'aporte' : 'aportes'}
                              </p>
                            </button>
                          );
                        })}
                      </div>
                    </>
                  ) : (
                    <div className="rounded-xl border border-dashed border-gray-200 p-6 text-center text-sm text-gray-400">
                      Nenhum investimento cadastrado ainda. Clique em <strong>Novo Aporte</strong> para começar.
                    </div>
                  )}
                </div>

                {/* Posição Consolidada — Renda Variável (Ações e FIIs) */}
                <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
                  <div className="p-4 border-b border-gray-100 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Building2 size={16} className="text-blue-600" />
                      <h2 className="text-sm font-semibold text-gray-600 uppercase">
                        Renda Variável (Ações e FIIs)
                      </h2>
                    </div>
                    <div className="flex items-center gap-2">
                      {carteira?.posicoesRendaVariavel?.length > 0 && (
                        <button
                          type="button"
                          disabled={sincronizandoCotacoes}
                          onClick={handleSincronizarCotacoes}
                          className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700 transition hover:bg-blue-100 disabled:opacity-50"
                        >
                          <RefreshCw size={12} className={sincronizandoCotacoes ? 'animate-spin' : ''} />
                          {sincronizandoCotacoes ? 'Atualizando...' : 'Atualizar cotações'}
                        </button>
                      )}
                      <span className="text-xs text-gray-400">
                        {carteira?.posicoesRendaVariavel?.length || 0} ativo(s)
                      </span>
                    </div>
                  </div>

                  {carteira?.posicoesRendaVariavel?.length > 0 ? (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left">
                        <thead className="bg-gray-50 border-b border-gray-100">
                          <tr>
                            <th className="p-3 font-semibold text-xs uppercase text-gray-500">Ativo</th>
                            <th className="p-3 font-semibold text-xs uppercase text-gray-500">Classe</th>
                            <th className="p-3 font-semibold text-xs uppercase text-gray-500 text-right">Cotas</th>
                            <th className="p-3 font-semibold text-xs uppercase text-gray-500 text-right">Preço Médio</th>
                            <th className="p-3 font-semibold text-xs uppercase text-gray-500 text-right">Cotação</th>
                            <th className="p-3 font-semibold text-xs uppercase text-gray-500 text-right">Investido</th>
                            <th className="p-3 font-semibold text-xs uppercase text-gray-500 text-right">Resultado</th>
                          </tr>
                        </thead>
                        <tbody>
                          {carteira.posicoesRendaVariavel.map((pos) => {
                            const meta = getTipoAtivoMeta(pos.tipoAtivo);
                            const qtd = Number(pos.quantidadeTotal || 0);
                            const lucro = pos.lucroPrejuizo != null ? Number(pos.lucroPrejuizo) : null;
                            const rentPct = pos.rentabilidadePercent != null ? Number(pos.rentabilidadePercent) : null;
                            return (
                              <tr
                                key={`${pos.tipoAtivo}-${pos.ticker}`}
                                className="border-b border-gray-50 hover:bg-gray-50/80 transition-colors"
                              >
                                <td className="p-3">
                                  <span className="font-mono text-sm font-bold text-gray-800">
                                    {pos.ticker}
                                  </span>
                                  <span className="block text-[11px] text-gray-400">
                                    {pos.quantidadeAportes}{' '}
                                    {pos.quantidadeAportes === 1 ? 'registro' : 'registros'} •{' '}
                                    {Number(pos.percentualCarteira || 0).toFixed(1)}%
                                  </span>
                                </td>
                                <td className="p-3">
                                  <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ${meta.badgeClass}`}>
                                    <TipoAtivoIcon tipoAtivo={pos.tipoAtivo} size={12} />
                                    {meta.label}
                                  </span>
                                </td>
                                <td className="p-3 text-sm text-gray-700 text-right font-medium">
                                  {qtd > 0
                                    ? qtd.toLocaleString('pt-BR', { maximumFractionDigits: 4 })
                                    : '—'}
                                </td>
                                <td className="p-3 text-sm text-gray-700 text-right whitespace-nowrap">
                                  {pos.precoMedio != null ? formatarMoeda(pos.precoMedio) : '—'}
                                </td>
                                <td className="p-3 text-sm font-medium text-gray-800 text-right whitespace-nowrap">
                                  {pos.precoAtual != null ? formatarMoeda(pos.precoAtual) : '—'}
                                </td>
                                <td className="p-3 text-sm font-bold text-gray-800 text-right whitespace-nowrap">
                                  {formatarMoeda(pos.totalInvestido)}
                                  {pos.valorAtualMercado != null && (
                                    <span className="block text-[11px] font-normal text-gray-400">
                                      Atual {formatarMoeda(pos.valorAtualMercado)}
                                    </span>
                                  )}
                                </td>
                                <td className="p-3 text-right whitespace-nowrap">
                                  {lucro != null ? (
                                    <div className={lucro >= 0 ? 'text-green-600' : 'text-red-600'}>
                                      <span className="text-sm font-bold">
                                        {lucro >= 0 ? '+' : '-'}
                                        {formatarMoeda(Math.abs(lucro))}
                                      </span>
                                      {rentPct != null && (
                                        <span className="block text-[11px] font-semibold">
                                          {rentPct >= 0 ? '+' : ''}
                                          {rentPct.toFixed(2)}%
                                        </span>
                                      )}
                                    </div>
                                  ) : (
                                    <span className="text-xs text-gray-400">—</span>
                                  )}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <div className="p-6 text-center text-sm text-gray-400">
                      Nenhuma posição em Ações ou FIIs registrada ainda.
                    </div>
                  )}
                </div>

                {/* Renda Fixa (CDB, LCI/LCA, Tesouro Direto) */}
                <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
                  <div className="p-4 border-b border-gray-100 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Landmark size={16} className="text-emerald-600" />
                      <h2 className="text-sm font-semibold text-gray-600 uppercase">
                        Renda Fixa (CDB, LCI/LCA e Tesouro)
                      </h2>
                    </div>
                    <span className="text-xs text-gray-400">
                      {carteira?.posicoesRendaFixa?.length || 0} aplicação(ões)
                    </span>
                  </div>

                  {carteira?.posicoesRendaFixa?.length > 0 ? (
                    <div className="divide-y divide-gray-100">
                      {carteira.posicoesRendaFixa.map((rf) => {
                        const meta = getTipoAtivoMeta(rf.tipoAtivo);
                        const rentabilidade = formatarRentabilidade(rf.indexador, rf.taxaRendimento);
                        const vencido = rf.dataVencimento && rf.dataVencimento < hojeIso;

                        return (
                          <div
                            key={rf.id}
                            onClick={() => abrirEdicaoPorId(rf.id)}
                            className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 hover:bg-emerald-50/30 transition-colors cursor-pointer"
                          >
                            <div className="min-w-0 space-y-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${meta.badgeClass}`}>
                                  <TipoAtivoIcon tipoAtivo={rf.tipoAtivo} size={12} />
                                  {meta.label}
                                </span>
                                <span className="text-sm font-semibold text-gray-800 truncate">
                                  {rf.descricao}
                                </span>
                              </div>

                              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-gray-500">
                                {rf.instituicao && (
                                  <span className="font-medium text-gray-700">{rf.instituicao}</span>
                                )}
                                {rentabilidade && (
                                  <span className="rounded bg-emerald-50 px-1.5 py-0.5 font-semibold text-emerald-700">
                                    {rentabilidade}
                                  </span>
                                )}
                                <span>Aplicado em {formatarData(rf.data)}</span>
                                <span
                                  className={`inline-flex items-center gap-1 ${
                                    vencido ? 'font-semibold text-red-600' : 'text-gray-500'
                                  }`}
                                >
                                  <Calendar size={12} />
                                  {rf.dataVencimento
                                    ? `${vencido ? 'Vencido em' : 'Vence em'} ${formatarData(rf.dataVencimento)}`
                                    : 'Liquidez diária'}
                                </span>
                              </div>
                            </div>

                            <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                              <div className="text-right">
                                <p className="text-sm font-bold text-green-600">
                                  {formatarMoeda(rf.valor)}
                                </p>
                                {rf.objetivoNome && (
                                  <span className="inline-flex items-center gap-1 text-[11px] font-medium text-purple-700">
                                    <Target size={11} /> {rf.objetivoNome}
                                  </span>
                                )}
                              </div>
                              <Edit2 size={15} className="text-gray-300" />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="p-6 text-center text-sm text-gray-400">
                      Nenhuma aplicação de Renda Fixa registrada ainda.
                    </div>
                  )}
                </div>
              </>
            ) : abaAtiva === 'especulacao' ? (
              <EspeculacaoProventosTab
                especulacao={especulacao}
                onAtualizar={(dadosAtualizados) => setEspeculacao(dadosAtualizados)}
                onSincronizarMercadoSucesso={(novaCarteira, novaEspeculacao) => {
                  setCarteira(novaCarteira);
                  setEspeculacao(novaEspeculacao);
                }}
              />
            ) : (
              /* Aba Histórico */
              <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
                <div className="p-4 border-b border-gray-100 flex justify-between items-center">
                  <h2 className="text-sm font-semibold text-gray-500 uppercase">
                    Histórico de Aportes
                  </h2>
                  {totalElements > 0 && (
                    <span className="text-xs text-gray-400">
                      {page * pageSize + 1}–{Math.min((page + 1) * pageSize, totalElements)} de {totalElements}
                    </span>
                  )}
                </div>

                {aportes.length === 0 ? (
                  <div className="flex flex-col items-center justify-center h-48 text-gray-400 gap-2">
                    <span>Nenhum aporte encontrado</span>
                    {filtroTipoAtivo && (
                      <button
                        type="button"
                        onClick={() => setFiltroTipoAtivo('')}
                        className="text-xs font-semibold text-blue-600 hover:underline cursor-pointer"
                      >
                        Limpar filtro
                      </button>
                    )}
                  </div>
                ) : (
                  <>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left">
                        <thead className="bg-gray-50 border-b border-gray-100">
                          <tr>
                            <th className="p-3 font-semibold text-xs uppercase text-gray-500">Data</th>
                            <th className="p-3 font-semibold text-xs uppercase text-gray-500">Descrição</th>
                            <th className="p-3 font-semibold text-xs uppercase text-gray-500">Ativo</th>
                            <th className="p-3 font-semibold text-xs uppercase text-gray-500">Objetivo</th>
                            <th className="p-3 font-semibold text-xs uppercase text-gray-500 text-right">Valor</th>
                            <th className="p-3 font-semibold text-xs uppercase text-gray-500 text-right w-16">Ações</th>
                          </tr>
                        </thead>
                        <tbody>
                          {aportes.map((a) => {
                            const rentabilidade = formatarRentabilidade(a.indexador, a.taxaRendimento);
                            return (
                              <tr
                                key={a.id}
                                onClick={() => setFormModal({ open: true, aporte: a })}
                                className="border-b border-gray-50 hover:bg-blue-50/50 transition-colors cursor-pointer"
                              >
                                <td className="p-3 text-sm text-gray-500 whitespace-nowrap">
                                  {formatarData(a.data)}
                                </td>
                                <td className="p-3">
                                  <div className="flex flex-wrap items-center gap-1.5">
                                    <span className="text-sm font-medium text-gray-800">{a.descricao}</span>
                                    {a.operacao ? (
                                      <span className="rounded bg-blue-50 px-1.5 py-0.5 text-xs font-semibold text-blue-700">
                                        {a.operacao === 'VENDA' ? 'Venda' : 'Bonificação'}
                                      </span>
                                    ) : !a.despesaOrigemId && Number(a.valor) > 0 && (
                                      <span className="rounded bg-gray-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-gray-500">
                                        Avulso
                                      </span>
                                    )}
                                  </div>
                                  <div className="mt-0.5 text-xs text-gray-400">
                                    {isRendaFixa(a.tipoAtivo) ? (
                                      <span>
                                        {[a.instituicao, rentabilidade].filter(Boolean).join(' • ') ||
                                          (a.dataVencimento ? `Vence em ${formatarData(a.dataVencimento)}` : 'Liquidez diária')}
                                      </span>
                                    ) : a.quantidade && a.precoUnitario ? (
                                      <span>
                                        {Number(a.quantidade).toLocaleString('pt-BR')} × {formatarMoeda(a.precoUnitario)}
                                      </span>
                                    ) : a.operacao === 'BONIFICACAO' ? (
                                      <span>{Number(a.quantidade).toLocaleString('pt-BR')} un.</span>
                                    ) : null}
                                  </div>
                                </td>
                                <td className="p-3 whitespace-nowrap">{renderBadgeAtivo(a)}</td>
                                <td className="p-3 whitespace-nowrap">
                                  {a.objetivoNome ? (
                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-purple-50 text-purple-700">
                                      <Target size={12} /> {a.objetivoNome}
                                    </span>
                                  ) : (
                                    <span className="text-xs text-gray-400">—</span>
                                  )}
                                </td>
                                <td
                                  className={`p-3 text-sm font-semibold text-right whitespace-nowrap ${
                                    Number(a.valor) < 0 ? 'text-red-500' : 'text-green-600'
                                  }`}
                                >
                                  {Number(a.valor) < 0 ? '-' : ''}
                                  {formatarMoeda(Math.abs(Number(a.valor)))}
                                </td>
                                <td className="p-3 text-right">
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleAbrirConfirmacao(a.id);
                                    }}
                                    className="text-gray-400 hover:text-red-600 transition-colors p-1 cursor-pointer"
                                  >
                                    <Trash2 size={16} />
                                  </button>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>

                    {totalPages > 1 && (
                      <div className="flex justify-center items-center gap-2 p-4 border-t border-gray-100">
                        <button
                          disabled={page === 0}
                          onClick={() => carregarDados(page - 1)}
                          className="px-3 py-1.5 text-sm font-medium rounded-lg bg-gray-100 hover:bg-gray-200 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                        >
                          Anterior
                        </button>
                        <span className="text-sm text-gray-500">
                          Página {page + 1} de {totalPages}
                        </span>
                        <button
                          disabled={page >= totalPages - 1}
                          onClick={() => carregarDados(page + 1)}
                          className="px-3 py-1.5 text-sm font-medium rounded-lg bg-gray-100 hover:bg-gray-200 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                        >
                          Próxima
                        </button>
                      </div>
                    )}
                  </>
                )}
              </div>
            )}
          </div>

          {/* Barra lateral: KPIs + Objetivos */}
          <div className="col-span-12 lg:col-span-4 space-y-4">
            {dashboard && (
              <>
                <div className="bg-white p-5 rounded-xl shadow-sm border border-gray-100">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs font-semibold text-gray-500 uppercase">Total no Mês</p>
                      <p className="text-xl font-bold text-green-600 mt-1">
                        {formatarMoeda(dashboard.totalMesAtual)}
                      </p>
                    </div>
                    <div className="p-3 bg-green-50 rounded-lg">
                      <TrendingUp className="text-green-500" size={22} />
                    </div>
                  </div>
                </div>

                <div className="bg-white p-5 rounded-xl shadow-sm border border-gray-100">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs font-semibold text-gray-500 uppercase">Total Histórico</p>
                      <p className="text-xl font-bold text-blue-600 mt-1">
                        {formatarMoeda(dashboard.totalHistorico)}
                      </p>
                    </div>
                    <div className="p-3 bg-blue-50 rounded-lg">
                      <PiggyBank className="text-blue-500" size={22} />
                    </div>
                  </div>
                </div>

                {especulacao && (
                  <button
                    type="button"
                    onClick={() => setAbaAtiva('especulacao')}
                    className="w-full text-left bg-white p-5 rounded-xl shadow-sm border border-gray-100 hover:border-amber-300 hover:shadow-md transition-all cursor-pointer"
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-xs font-semibold text-gray-500 uppercase">
                          Provento Mensal Estimado
                        </p>
                        <p className="text-xl font-bold text-amber-600 mt-1">
                          {formatarMoeda(especulacao.totalMensalEstimado)}
                        </p>
                        <p className="text-xs text-gray-400 mt-0.5">
                          {formatarMoeda(especulacao.totalAnualEstimado)}/ano • Simular
                        </p>
                      </div>
                      <div className="p-3 bg-amber-50 rounded-lg">
                        <Sparkles className="text-amber-500" size={22} />
                      </div>
                    </div>
                  </button>
                )}
              </>
            )}

            <div className="bg-white rounded-xl shadow-sm border border-gray-100">
              <div className="p-4 border-b border-gray-100 flex items-center justify-between">
                <h2 className="text-sm font-semibold text-gray-500 uppercase">Meus Objetivos</h2>
                <button
                  onClick={() => setCriarObjetivoModal(true)}
                  className="text-xs text-blue-600 hover:text-blue-800 font-medium flex items-center gap-1 transition-colors cursor-pointer"
                >
                  <Plus size={14} /> Criar Novo
                </button>
              </div>
              {objetivos.length > 0 ? (
                <div className="divide-y divide-gray-50 max-h-[420px] overflow-y-auto">
                  {objetivos.map((obj) => {
                    const saldo = Number(obj.saldoAtual);
                    const alvo = Number(obj.valorAlvo);
                    const percentual = alvo > 0 ? Math.min((saldo / alvo) * 100, 100) : 0;
                    return (
                      <div key={obj.id} className="px-4 py-3 hover:bg-gray-50 transition-colors">
                        <div className="flex items-center justify-between mb-1.5">
                          <span className="text-sm font-medium text-gray-800 truncate mr-2">
                            {obj.nome}
                          </span>
                          <button
                            onClick={() => setConsumirModal({ open: true, objetivo: obj })}
                            className="text-gray-400 hover:text-blue-600 transition-colors p-1 shrink-0 cursor-pointer"
                            title="Usar dinheiro deste objetivo"
                          >
                            <Wallet size={16} />
                          </button>
                        </div>
                        <div className="w-full bg-gray-200 rounded-full h-2 mb-1">
                          <div
                            className="bg-gradient-to-r from-blue-500 to-purple-500 h-2 rounded-full transition-all"
                            style={{ width: `${percentual}%` }}
                          />
                        </div>
                        <div className="flex justify-between text-xs text-gray-500">
                          <span>{formatarMoeda(saldo)}</span>
                          <span>de {formatarMoeda(alvo)}</span>
                          <span className="font-medium text-gray-700">{percentual.toFixed(0)}%</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center h-[180px] text-gray-400 text-sm gap-2">
                  <Target size={28} className="text-gray-300" />
                  <span>Nenhum objetivo ativo</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {formModal.open && (
        <AporteFormModal
          aporte={formModal.aporte}
          registrarVenda={formModal.registrarVenda}
          posicoes={carteira?.posicoesRendaVariavel}
          onClose={() => setFormModal({ open: false, aporte: null })}
          onSave={() => {
            setFormModal({ open: false, aporte: null });
            carregarDados(page);
          }}
        />
      )}

      {consumirModal.open && (
        <ConsumirModal
          objetivo={consumirModal.objetivo}
          onClose={() => setConsumirModal({ open: false, objetivo: null })}
          onConsumir={handleConsumir}
        />
      )}

      {criarObjetivoModal && (
        <CriarObjetivoModal
          onClose={() => setCriarObjetivoModal(false)}
          onCriar={handleCriarObjetivo}
        />
      )}

      <ConfirmModal
        isOpen={confirmModal.open}
        title="Excluir movimentação"
        message="Você tem certeza que deseja excluir esta movimentação?"
        onClose={() => setConfirmModal({ open: false, idParaExcluir: null })}
        onConfirm={confirmarExclusao}
      />
      <MessageModal isOpen={Boolean(erroExclusao)} type="error" message={erroExclusao}
        onClose={() => setErroExclusao('')} />
    </div>
  );
}

export default Aportes;
