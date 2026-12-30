import { useEffect, useMemo, useState } from 'react';
import {
  Sparkles, Building2, Landmark, Save, Check, Calculator,
  SlidersHorizontal, Percent, RefreshCw
} from 'lucide-react';
import aporteService from '../service/aporteService';
import InputMoeda from './InputMoeda';
import {
  getTipoAtivoMeta,
  formatarMoeda,
  formatarRentabilidade,
} from '../utils/aporteHelpers';

function calcularPreviewRv(item, draft) {
  const modo = draft?.modoCalculo || item.modoCalculo || 'DY_ANUAL';
  const qtd = Number(item.quantidadeTotal || 0);
  const investido = Number(item.totalInvestido || 0);

  if (modo === 'POR_COTA') {
    const divCota = parseFloat(String(draft?.dividendoMensalPorCota ?? '').replace(',', '.')) || 0;
    const mensal = qtd > 0 && divCota > 0 ? qtd * divCota : 0;
    return { mensal, anual: mensal * 12 };
  }

  const dy = parseFloat(String(draft?.dyAnualEstimado ?? '').replace(',', '.')) || 0;
  const anual = investido > 0 && dy > 0 ? (investido * dy) / 100 : 0;
  return { mensal: anual / 12, anual };
}

export default function EspeculacaoProventosTab({
  especulacao,
  onAtualizar,
  onSincronizarMercadoSucesso,
}) {
  const [draftsRv, setDraftsRv] = useState({});
  const [salvandoTicker, setSalvandoTicker] = useState(null);
  const [salvoTicker, setSalvoTicker] = useState(null);
  const [sincronizandoMercado, setSincronizandoMercado] = useState(false);
  const [feedbackMercado, setFeedbackMercado] = useState(null);

  const [paramsForm, setParamsForm] = useState({
    taxaCdiAnual: '10.50',
    taxaIpcaAnual: '4.50',
    taxaSelicAnual: '10.75',
    descontarIrEstimado: true,
  });
  const [salvandoParams, setSalvandoParams] = useState(false);
  const [paramsSalvos, setParamsSalvos] = useState(false);
  const [sincronizandoBcb, setSincronizandoBcb] = useState(false);
  const [feedbackBcb, setFeedbackBcb] = useState(null);

  // Simulador "E se eu aportar mais?"
  const [simAlvo, setSimAlvo] = useState('TAXA_LIVRE');
  const [simValor, setSimValor] = useState(1000);
  const [simTaxaLivre, setSimTaxaLivre] = useState('10');

  useEffect(() => {
    if (!especulacao) return;

    const novosDrafts = {};
    (especulacao.rendaVariavel || []).forEach((item) => {
      novosDrafts[item.ticker] = {
        modoCalculo: item.modoCalculo || 'DY_ANUAL',
        dividendoMensalPorCota:
          item.dividendoMensalPorCota != null ? String(item.dividendoMensalPorCota) : '',
        dyAnualEstimado:
          item.dyAnualEstimado != null ? String(item.dyAnualEstimado) : '',
      };
    });
    setDraftsRv(novosDrafts);

    if (especulacao.parametrosRendaFixa) {
      setParamsForm({
        taxaCdiAnual: String(especulacao.parametrosRendaFixa.taxaCdiAnual ?? '10.50'),
        taxaIpcaAnual: String(especulacao.parametrosRendaFixa.taxaIpcaAnual ?? '4.50'),
        taxaSelicAnual: String(especulacao.parametrosRendaFixa.taxaSelicAnual ?? '10.75'),
        descontarIrEstimado: Boolean(especulacao.parametrosRendaFixa.descontarIrEstimado),
      });
    }
  }, [especulacao]);

  const handleDraftChange = (ticker, campo, valor) => {
    setDraftsRv((prev) => ({
      ...prev,
      [ticker]: {
        ...prev[ticker],
        [campo]: valor,
      },
    }));
  };

  const salvarAtivo = async (item) => {
    const draft = draftsRv[item.ticker];
    if (!draft) return;

    setSalvandoTicker(item.ticker);
    try {
      const divParsed =
        draft.dividendoMensalPorCota !== ''
          ? parseFloat(String(draft.dividendoMensalPorCota).replace(',', '.'))
          : null;
      const dyParsed =
        draft.dyAnualEstimado !== ''
          ? parseFloat(String(draft.dyAnualEstimado).replace(',', '.'))
          : null;

      const res = await aporteService.salvarEstimativaAtivo({
        ticker: item.ticker,
        modoCalculo: draft.modoCalculo,
        dividendoMensalPorCota: divParsed !== null && !Number.isNaN(divParsed) ? divParsed : null,
        dyAnualEstimado: dyParsed !== null && !Number.isNaN(dyParsed) ? dyParsed : null,
      });

      onAtualizar(res.data);
      setSalvoTicker(item.ticker);
      setTimeout(() => setSalvoTicker((atual) => (atual === item.ticker ? null : atual)), 1800);
    } catch (err) {
      console.error('Erro ao salvar estimativa do ativo:', err);
    } finally {
      setSalvandoTicker(null);
    }
  };

  const salvarParametros = async (e) => {
    e.preventDefault();
    setSalvandoParams(true);
    setFeedbackBcb(null);
    try {
      const res = await aporteService.salvarParametrosRendaFixa({
        taxaCdiAnual: parseFloat(String(paramsForm.taxaCdiAnual).replace(',', '.')) || 0,
        taxaIpcaAnual: parseFloat(String(paramsForm.taxaIpcaAnual).replace(',', '.')) || 0,
        taxaSelicAnual: parseFloat(String(paramsForm.taxaSelicAnual).replace(',', '.')) || 0,
        descontarIrEstimado: paramsForm.descontarIrEstimado,
      });
      onAtualizar(res.data);
      setParamsSalvos(true);
      setTimeout(() => setParamsSalvos(false), 1800);
    } catch (err) {
      console.error('Erro ao salvar parâmetros de renda fixa:', err);
    } finally {
      setSalvandoParams(false);
    }
  };

  const handleSincronizarBcb = async () => {
    setSincronizandoBcb(true);
    setFeedbackBcb(null);
    try {
      const res = await aporteService.sincronizarBcb();
      onAtualizar(res.data);
      setFeedbackBcb({
        tipo: 'ok',
        texto: 'Taxas CDI, IPCA (12m) e Selic atualizadas pelo Banco Central!',
      });
    } catch (err) {
      const msg = err?.response?.data;
      setFeedbackBcb({
        tipo: 'erro',
        texto: typeof msg === 'string' && msg.trim() ? msg : 'Erro ao consultar o Banco Central.',
      });
    } finally {
      setSincronizandoBcb(false);
    }
  };

  const handleSincronizarMercado = async () => {
    setSincronizandoMercado(true);
    setFeedbackMercado(null);
    try {
      const res = await aporteService.sincronizarMercado();
      const { atualizados, falhas, especulacao: novaEspeculacao, carteira: novaCarteira } = res.data;
      onAtualizar(novaEspeculacao);
      if (onSincronizarMercadoSucesso && novaCarteira) {
        onSincronizarMercadoSucesso(novaCarteira, novaEspeculacao);
      }
      const textoFalhas =
        falhas?.length > 0 ? ` Não encontrados: ${falhas.join(', ')}.` : '';
      setFeedbackMercado({
        tipo: falhas?.length > 0 && atualizados === 0 ? 'erro' : 'ok',
        texto: `${atualizados} ativo(s) atualizado(s) via Yahoo Finance.${textoFalhas}`,
      });
    } catch (err) {
      const msg = err?.response?.data;
      setFeedbackMercado({
        tipo: 'erro',
        texto: typeof msg === 'string' && msg.trim() ? msg : 'Erro ao consultar o Yahoo Finance.',
      });
    } finally {
      setSincronizandoMercado(false);
    }
  };

  const aplicarReferenciaMercado = (ticker, modoCalculo, campo, valor) => {
    if (valor == null) return;
    setDraftsRv((prev) => ({
      ...prev,
      [ticker]: {
        ...prev[ticker],
        modoCalculo,
        [campo]: String(valor),
      },
    }));
  };

  const opcoesSimulador = useMemo(() => {
    const opcoes = [
      { key: 'TAXA_LIVRE', label: 'Taxa anual livre (% a.a.)', tipo: 'LIVRE' },
    ];

    (especulacao?.rendaVariavel || []).forEach((item) => {
      const draft = draftsRv[item.ticker];
      const { anual } = calcularPreviewRv(item, draft);
      const investido = Number(item.totalInvestido || 0);
      const taxaEfetiva = investido > 0 ? (anual / investido) * 100 : 0;
      if (taxaEfetiva > 0) {
        opcoes.push({
          key: `RV::${item.ticker}`,
          label: `${item.ticker} (${taxaEfetiva.toFixed(2)}% a.a. estimado)`,
          tipo: 'RV',
          taxaAnual: taxaEfetiva,
          precoMedio: Number(item.precoMedio || 0),
          modoCalculo: draft?.modoCalculo || item.modoCalculo,
          divPorCota: parseFloat(String(draft?.dividendoMensalPorCota ?? '').replace(',', '.')) || 0,
        });
      }
    });

    (especulacao?.rendaFixa || []).forEach((rf) => {
      const taxaAnualBruta = Number(rf.taxaAnualEfetiva || 0);
      const ir = Number(rf.aliquotaIr || 0);
      const taxaLiquida = taxaAnualBruta * (1 - ir / 100);
      if (taxaLiquida > 0) {
        opcoes.push({
          key: `RF::${rf.id}`,
          label: `${rf.descricao} (${taxaLiquida.toFixed(2)}% a.a. líq.)`,
          tipo: 'RF',
          taxaAnual: taxaLiquida,
        });
      }
    });

    return opcoes;
  }, [especulacao, draftsRv]);

  const resultadoSimulacao = useMemo(() => {
    const valorExtra = Number(simValor) || 0;
    const atualMensal = Number(especulacao?.totalMensalEstimado || 0);
    const atualAnual = Number(especulacao?.totalAnualEstimado || 0);

    if (valorExtra <= 0) {
      return {
        extraMensal: 0,
        extraAnual: 0,
        novoMensal: atualMensal,
        novoAnual: atualAnual,
        cotasExtras: null,
      };
    }

    const selecionada = opcoesSimulador.find((o) => o.key === simAlvo) || opcoesSimulador[0];
    let extraMensal = 0;
    let extraAnual = 0;
    let cotasExtras = null;

    if (selecionada.tipo === 'LIVRE') {
      const taxa = parseFloat(String(simTaxaLivre).replace(',', '.')) || 0;
      extraAnual = (valorExtra * taxa) / 100;
      extraMensal = extraAnual / 12;
    } else if (
      selecionada.tipo === 'RV' &&
      selecionada.modoCalculo === 'POR_COTA' &&
      selecionada.precoMedio > 0 &&
      selecionada.divPorCota > 0
    ) {
      cotasExtras = Math.floor(valorExtra / selecionada.precoMedio);
      extraMensal = cotasExtras * selecionada.divPorCota;
      extraAnual = extraMensal * 12;
    } else if (selecionada.tipo === 'RF') {
      const taxaDec = selecionada.taxaAnual / 100;
      const taxaMensal = Math.pow(1 + taxaDec, 1 / 12) - 1;
      extraMensal = valorExtra * taxaMensal;
      extraAnual = valorExtra * taxaDec;
    } else {
      extraAnual = (valorExtra * selecionada.taxaAnual) / 100;
      extraMensal = extraAnual / 12;
    }

    return {
      extraMensal,
      extraAnual,
      novoMensal: atualMensal + extraMensal,
      novoAnual: atualAnual + extraAnual,
      cotasExtras,
    };
  }, [simAlvo, simValor, simTaxaLivre, opcoesSimulador, especulacao]);

  if (!especulacao) {
    return (
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-8 text-center text-sm text-gray-400">
        Carregando especulação de proventos...
      </div>
    );
  }

  const mensalTotal = Number(especulacao.totalMensalEstimado || 0);
  const anualTotal = Number(especulacao.totalAnualEstimado || 0);
  const mensalRv = Number(especulacao.totalMensalRendaVariavel || 0);
  const mensalRf = Number(especulacao.totalMensalRendaFixa || 0);
  const pctRv = mensalTotal > 0 ? (mensalRv / mensalTotal) * 100 : 0;
  const pctRf = mensalTotal > 0 ? (mensalRf / mensalTotal) * 100 : 0;

  return (
    <div className="space-y-4">
      {/* Resumo de Renda Passiva Estimada */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
        <div className="flex items-center gap-2 mb-4">
          <Sparkles size={18} className="text-amber-500" />
          <div>
            <h2 className="text-sm font-bold text-gray-700 uppercase">
              Especulação de Renda Passiva
            </h2>
            <p className="text-xs text-gray-400">
              Estimativa mensal e anual com base nas taxas e dividendos informados
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="rounded-xl border border-green-100 bg-green-50/50 p-4">
            <p className="text-xs font-semibold uppercase text-green-700">Estimativa Mensal</p>
            <p className="mt-1 text-2xl font-bold text-green-700">{formatarMoeda(mensalTotal)}</p>
            <p className="mt-1 text-[11px] text-green-600">
              RV {formatarMoeda(mensalRv)} • RF {formatarMoeda(mensalRf)}
            </p>
          </div>

          <div className="rounded-xl border border-blue-100 bg-blue-50/50 p-4">
            <p className="text-xs font-semibold uppercase text-blue-700">Estimativa Anual</p>
            <p className="mt-1 text-2xl font-bold text-blue-700">{formatarMoeda(anualTotal)}</p>
            <p className="mt-1 text-[11px] text-blue-600">
              Base: {formatarMoeda(especulacao.totalInvestidoElegivel)}
            </p>
          </div>

          <div className="rounded-xl border border-purple-100 bg-purple-50/50 p-4">
            <p className="text-xs font-semibold uppercase text-purple-700 flex items-center gap-1">
              <Percent size={12} /> Yield Médio Anual
            </p>
            <p className="mt-1 text-2xl font-bold text-purple-700">
              {Number(especulacao.yieldMedioAnual || 0).toLocaleString('pt-BR', {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}
              %
            </p>
            <p className="mt-1 text-[11px] text-purple-600">
              ~{(Number(especulacao.yieldMedioAnual || 0) / 12).toLocaleString('pt-BR', {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}
              % ao mês
            </p>
          </div>
        </div>

        {mensalTotal > 0 && (
          <div className="mt-4">
            <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-gray-100">
              {pctRv > 0 && (
                <div
                  className="h-full bg-blue-500 transition-all"
                  style={{ width: `${pctRv}%` }}
                  title={`Renda Variável: ${pctRv.toFixed(1)}%`}
                />
              )}
              {pctRf > 0 && (
                <div
                  className="h-full bg-emerald-500 transition-all"
                  style={{ width: `${pctRf}%` }}
                  title={`Renda Fixa: ${pctRf.toFixed(1)}%`}
                />
              )}
            </div>
            <div className="mt-1.5 flex flex-wrap justify-between text-[11px] text-gray-500">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-blue-500" />
                Renda Variável ({pctRv.toFixed(1)}%)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                Renda Fixa ({pctRf.toFixed(1)}%)
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Simulador "E se eu aportar mais?" */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
        <div className="flex items-center gap-2 mb-3">
          <Calculator size={16} className="text-blue-600" />
          <h3 className="text-sm font-semibold text-gray-700 uppercase">
            Simulador: E se eu aportar mais?
          </h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
          <div className="sm:col-span-5">
            <label className="mb-1 block text-xs font-medium text-gray-600">
              Onde simular o aporte
            </label>
            <select
              value={simAlvo}
              onChange={(e) => setSimAlvo(e.target.value)}
              className="w-full cursor-pointer rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              {opcoesSimulador.map((op) => (
                <option key={op.key} value={op.key}>
                  {op.label}
                </option>
              ))}
            </select>
          </div>

          <div className={simAlvo === 'TAXA_LIVRE' ? 'sm:col-span-4' : 'sm:col-span-7'}>
            <label className="mb-1 block text-xs font-medium text-gray-600">
              Valor hipotético do aporte
            </label>
            <InputMoeda
              name="simValor"
              value={simValor}
              onChange={(e) => setSimValor(e.target.value ?? 0)}
            />
          </div>

          {simAlvo === 'TAXA_LIVRE' && (
            <div className="sm:col-span-3">
              <label className="mb-1 block text-xs font-medium text-gray-600">
                Yield (% a.a.)
              </label>
              <input
                type="number"
                step="any"
                min="0"
                value={simTaxaLivre}
                onChange={(e) => setSimTaxaLivre(e.target.value)}
                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          )}
        </div>

        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {[500, 1000, 5000, 10000].map((v) => (
            <button
              key={v}
              type="button"
              onClick={() => setSimValor(v)}
              className="cursor-pointer rounded-full border border-gray-200 bg-gray-50 px-2.5 py-0.5 text-xs font-medium text-gray-600 transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700"
            >
              +{formatarMoeda(v)}
            </button>
          ))}
        </div>

        <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-3 rounded-xl border border-blue-100 bg-blue-50/40 p-3.5">
          <div>
            <p className="text-[11px] font-semibold uppercase text-gray-500">Ganho Mensal Extra</p>
            <p className="text-lg font-bold text-green-600">
              +{formatarMoeda(resultadoSimulacao.extraMensal)}
            </p>
            {resultadoSimulacao.cotasExtras !== null && (
              <p className="text-[11px] text-gray-500">
                ~{resultadoSimulacao.cotasExtras} cota(s) pelo preço médio
              </p>
            )}
          </div>
          <div>
            <p className="text-[11px] font-semibold uppercase text-gray-500">Nova Renda Mensal</p>
            <p className="text-lg font-bold text-blue-700">
              {formatarMoeda(resultadoSimulacao.novoMensal)}
            </p>
          </div>
          <div>
            <p className="text-[11px] font-semibold uppercase text-gray-500">Nova Renda Anual</p>
            <p className="text-lg font-bold text-gray-800">
              {formatarMoeda(resultadoSimulacao.novoAnual)}
            </p>
          </div>
        </div>
      </div>

      {/* Seção 1: Renda Variável (Ações e FIIs) */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="p-4 border-b border-gray-100 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Building2 size={16} className="text-blue-600" />
            <div>
              <h3 className="text-sm font-semibold text-gray-700 uppercase">
                Renda Variável (Ações e FIIs)
              </h3>
              <p className="text-xs text-gray-400">
                Informe R$/cota mensal (ideal para FIIs) ou DY % anual (ideal para Ações)
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {especulacao.rendaVariavel?.length > 0 && (
              <button
                type="button"
                disabled={sincronizandoMercado}
                onClick={handleSincronizarMercado}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700 transition hover:bg-blue-100 disabled:opacity-50"
              >
                <RefreshCw size={13} className={sincronizandoMercado ? 'animate-spin' : ''} />
                {sincronizandoMercado ? 'Buscando B3...' : 'Sincronizar B3 (Yahoo)'}
              </button>
            )}
            <span className="text-sm font-bold text-blue-600">
              {formatarMoeda(mensalRv)}/mês
            </span>
          </div>
        </div>

        {feedbackMercado && (
          <div
            className={`border-b px-4 py-2 text-xs font-medium ${
              feedbackMercado.tipo === 'erro'
                ? 'border-red-100 bg-red-50 text-red-700'
                : 'border-blue-100 bg-blue-50/70 text-blue-800'
            }`}
          >
            {feedbackMercado.texto}
          </div>
        )}

        {especulacao.rendaVariavel?.length > 0 ? (
          <div className="divide-y divide-gray-100">
            {especulacao.rendaVariavel.map((item) => {
              const meta = getTipoAtivoMeta(item.tipoAtivo);
              const draft = draftsRv[item.ticker] || {
                modoCalculo: item.modoCalculo || 'DY_ANUAL',
                dividendoMensalPorCota: '',
                dyAnualEstimado: '',
              };
              const preview = calcularPreviewRv(item, draft);
              const qtd = Number(item.quantidadeTotal || 0);
              const semCotasParaModoCota = draft.modoCalculo === 'POR_COTA' && qtd <= 0;

              return (
                <div
                  key={item.ticker}
                  className="p-4 flex flex-col gap-3 hover:bg-gray-50/50 transition-colors"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-sm font-bold text-gray-800">
                        {item.ticker}
                      </span>
                      <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${meta.badgeClass}`}>
                        {meta.label}
                      </span>
                      <span className="text-xs text-gray-500">
                        {qtd > 0
                          ? `${qtd.toLocaleString('pt-BR', { maximumFractionDigits: 4 })} cotas • `
                          : ''}
                        {formatarMoeda(item.totalInvestido)}
                      </span>
                    </div>

                    <div className="text-right">
                      <span className="text-sm font-bold text-green-600">
                        {formatarMoeda(preview.mensal)}/mês
                      </span>
                      <span className="ml-2 text-xs text-gray-400">
                        ({formatarMoeda(preview.anual)}/ano)
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      value={draft.modoCalculo}
                      onChange={(e) => handleDraftChange(item.ticker, 'modoCalculo', e.target.value)}
                      className="cursor-pointer rounded-lg border border-gray-300 bg-white px-2.5 py-1.5 text-xs font-medium text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="POR_COTA">R$ / cota (mês)</option>
                      <option value="DY_ANUAL">DY anual (% a.a.)</option>
                    </select>

                    {draft.modoCalculo === 'POR_COTA' ? (
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        value={draft.dividendoMensalPorCota}
                        onChange={(e) =>
                          handleDraftChange(item.ticker, 'dividendoMensalPorCota', e.target.value)
                        }
                        placeholder="Ex: 0.10"
                        className="w-32 rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    ) : (
                      <input
                        type="number"
                        step="0.1"
                        min="0"
                        value={draft.dyAnualEstimado}
                        onChange={(e) =>
                          handleDraftChange(item.ticker, 'dyAnualEstimado', e.target.value)
                        }
                        placeholder="Ex: 8.5"
                        className="w-32 rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    )}

                    <button
                      type="button"
                      disabled={salvandoTicker === item.ticker}
                      onClick={() => salvarAtivo(item)}
                      className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                        salvoTicker === item.ticker
                          ? 'bg-emerald-600 text-white'
                          : 'bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50'
                      }`}
                    >
                      {salvoTicker === item.ticker ? (
                        <>
                          <Check size={14} /> Salvo
                        </>
                      ) : (
                        <>
                          <Save size={14} /> {salvandoTicker === item.ticker ? 'Salvando...' : 'Salvar'}
                        </>
                      )}
                    </button>

                    {semCotasParaModoCota && (
                      <span className="text-xs text-amber-600">
                        Sem quantidade cadastrada — use DY anual (%) ou informe cotas no aporte.
                      </span>
                    )}
                  </div>

                  {(item.precoAtual != null || item.ultimoDividendoMercado != null || item.dy12mMercado != null) && (
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-gray-50 px-3 py-2 text-xs text-gray-600">
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                        {item.precoAtual != null && (
                          <span>
                            Cotação: <strong className="text-gray-800">{formatarMoeda(item.precoAtual)}</strong>
                          </span>
                        )}
                        {item.ultimoDividendoMercado != null && Number(item.ultimoDividendoMercado) > 0 && (
                          <span>
                            Último div.:{' '}
                            <strong className="text-gray-800">
                              R$ {Number(item.ultimoDividendoMercado).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 4 })}
                            </strong>
                          </span>
                        )}
                        {item.mediaMensalMercado != null && Number(item.mediaMensalMercado) > 0 && (
                          <span>
                            Média 12m:{' '}
                            <strong className="text-gray-800">
                              R$ {Number(item.mediaMensalMercado).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 4 })}
                            </strong>
                          </span>
                        )}
                        {item.dy12mMercado != null && Number(item.dy12mMercado) > 0 && (
                          <span>
                            DY 12m:{' '}
                            <strong className="text-emerald-700">
                              {Number(item.dy12mMercado).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%
                            </strong>
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        {item.ultimoDividendoMercado != null && Number(item.ultimoDividendoMercado) > 0 && (
                          <button
                            type="button"
                            onClick={() =>
                              aplicarReferenciaMercado(
                                item.ticker,
                                'POR_COTA',
                                'dividendoMensalPorCota',
                                item.ultimoDividendoMercado
                              )
                            }
                            className="cursor-pointer rounded border border-blue-200 bg-white px-2 py-0.5 text-[11px] font-semibold text-blue-700 hover:bg-blue-50"
                          >
                            Usar último
                          </button>
                        )}
                        {item.mediaMensalMercado != null && Number(item.mediaMensalMercado) > 0 && (
                          <button
                            type="button"
                            onClick={() =>
                              aplicarReferenciaMercado(
                                item.ticker,
                                'POR_COTA',
                                'dividendoMensalPorCota',
                                item.mediaMensalMercado
                              )
                            }
                            className="cursor-pointer rounded border border-blue-200 bg-white px-2 py-0.5 text-[11px] font-semibold text-blue-700 hover:bg-blue-50"
                          >
                            Usar média 12m
                          </button>
                        )}
                        {item.dy12mMercado != null && Number(item.dy12mMercado) > 0 && (
                          <button
                            type="button"
                            onClick={() =>
                              aplicarReferenciaMercado(
                                item.ticker,
                                'DY_ANUAL',
                                'dyAnualEstimado',
                                item.dy12mMercado
                              )
                            }
                            className="cursor-pointer rounded border border-emerald-200 bg-white px-2 py-0.5 text-[11px] font-semibold text-emerald-700 hover:bg-emerald-50"
                          >
                            Usar DY 12m
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          <div className="p-6 text-center text-sm text-gray-400">
            Cadastre aportes de Ações ou FIIs para estimar dividendos.
          </div>
        )}
      </div>

      {/* Seção 2: Renda Fixa + Parâmetros Macro */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="p-4 border-b border-gray-100 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Landmark size={16} className="text-emerald-600" />
            <div>
              <h3 className="text-sm font-semibold text-gray-700 uppercase">
                Renda Fixa (CDB, LCI/LCA e Tesouro)
              </h3>
              <p className="text-xs text-gray-400">
                Calculado automaticamente pela taxa de cada aplicação e pelos indexadores abaixo
              </p>
            </div>
          </div>
          <span className="text-sm font-bold text-emerald-600">
            {formatarMoeda(mensalRf)}/mês
          </span>
        </div>

        {/* Parâmetros macro editáveis */}
        <form
          onSubmit={salvarParametros}
          className="border-b border-gray-100 bg-gray-50/70 p-4 space-y-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs font-semibold uppercase text-gray-500">
              <SlidersHorizontal size={13} /> Taxas Base para Simulação (% a.a.)
            </div>

            <button
              type="button"
              disabled={sincronizandoBcb}
              onClick={handleSincronizarBcb}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-100 disabled:opacity-50"
            >
              <RefreshCw size={13} className={sincronizandoBcb ? 'animate-spin' : ''} />
              {sincronizandoBcb ? 'Consultando BCB...' : 'Atualizar taxas (BCB)'}
            </button>
          </div>

          {feedbackBcb && (
            <div
              className={`rounded-lg px-3 py-2 text-xs font-medium ${
                feedbackBcb.tipo === 'erro'
                  ? 'bg-red-50 text-red-700 border border-red-100'
                  : 'bg-emerald-50 text-emerald-800 border border-emerald-100'
              }`}
            >
              {feedbackBcb.texto}
            </div>
          )}

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 items-end">
            <div>
              <label className="mb-1 block text-xs font-medium text-gray-600">CDI (% a.a.)</label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={paramsForm.taxaCdiAnual}
                onChange={(e) => setParamsForm({ ...paramsForm, taxaCdiAnual: e.target.value })}
                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-gray-600">IPCA (% a.a.)</label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={paramsForm.taxaIpcaAnual}
                onChange={(e) => setParamsForm({ ...paramsForm, taxaIpcaAnual: e.target.value })}
                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-gray-600">Selic (% a.a.)</label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={paramsForm.taxaSelicAnual}
                onChange={(e) => setParamsForm({ ...paramsForm, taxaSelicAnual: e.target.value })}
                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <button
              type="submit"
              disabled={salvandoParams}
              className={`inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition ${
                paramsSalvos
                  ? 'bg-emerald-700 text-white'
                  : 'bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-50'
              }`}
            >
              {paramsSalvos ? (
                <>
                  <Check size={14} /> Atualizado
                </>
              ) : (
                <>
                  <Save size={14} /> {salvandoParams ? 'Salvando...' : 'Salvar taxas'}
                </>
              )}
            </button>
          </div>

          <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-gray-600">
            <input
              type="checkbox"
              checked={paramsForm.descontarIrEstimado}
              onChange={(e) =>
                setParamsForm({ ...paramsForm, descontarIrEstimado: e.target.checked })
              }
              className="rounded border-gray-300 text-emerald-600 focus:ring-emerald-500"
            />
            Descontar IR regressivo estimado em CDB e Tesouro Direto (LCI/LCA permanece isento)
          </label>
        </form>

        {especulacao.rendaFixa?.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-gray-50 border-b border-gray-100">
                <tr>
                  <th className="p-3 font-semibold text-xs uppercase text-gray-500">Aplicação</th>
                  <th className="p-3 font-semibold text-xs uppercase text-gray-500">Taxa</th>
                  <th className="p-3 font-semibold text-xs uppercase text-gray-500 text-right">Aplicado</th>
                  <th className="p-3 font-semibold text-xs uppercase text-gray-500 text-right">IR</th>
                  <th className="p-3 font-semibold text-xs uppercase text-gray-500 text-right">Mensal</th>
                  <th className="p-3 font-semibold text-xs uppercase text-gray-500 text-right">Anual</th>
                </tr>
              </thead>
              <tbody>
                {especulacao.rendaFixa.map((rf) => {
                  const meta = getTipoAtivoMeta(rf.tipoAtivo);
                  const rent = formatarRentabilidade(rf.indexador, rf.taxaRendimento);
                  const ir = Number(rf.aliquotaIr || 0);

                  return (
                    <tr key={rf.id} className="border-b border-gray-50 hover:bg-gray-50/70">
                      <td className="p-3">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${meta.badgeClass}`}>
                            {meta.label}
                          </span>
                          <span className="text-sm font-medium text-gray-800">{rf.descricao}</span>
                        </div>
                        {rf.instituicao && (
                          <span className="block mt-0.5 text-xs text-gray-400">{rf.instituicao}</span>
                        )}
                      </td>
                      <td className="p-3 whitespace-nowrap">
                        <span className="text-xs font-semibold text-emerald-700">
                          {rent || 'Sem taxa'}
                        </span>
                        <span className="block text-[11px] text-gray-400">
                          {Number(rf.taxaAnualEfetiva || 0).toLocaleString('pt-BR', {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                          })}
                          % a.a.
                        </span>
                      </td>
                      <td className="p-3 text-sm text-gray-700 text-right whitespace-nowrap">
                        {formatarMoeda(rf.valor)}
                      </td>
                      <td className="p-3 text-right whitespace-nowrap">
                        {ir === 0 ? (
                          <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                            Isento
                          </span>
                        ) : (
                          <span className="text-xs text-gray-500">
                            {ir.toLocaleString('pt-BR')}%
                          </span>
                        )}
                      </td>
                      <td className="p-3 text-sm font-bold text-green-600 text-right whitespace-nowrap">
                        {formatarMoeda(rf.rendimentoMensalLiquido)}
                      </td>
                      <td className="p-3 text-xs font-semibold text-gray-600 text-right whitespace-nowrap">
                        {formatarMoeda(rf.rendimentoAnualLiquido)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="p-6 text-center text-sm text-gray-400">
            Cadastre aplicações de CDB, LCI/LCA ou Tesouro Direto para ver a projeção de rendimentos.
          </div>
        )}
      </div>
    </div>
  );
}
