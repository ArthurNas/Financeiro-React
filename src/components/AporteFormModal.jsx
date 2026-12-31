import { useEffect, useState } from 'react';
import {
  X, Save, Calculator, Target, Landmark, Calendar, Info, Plus
} from 'lucide-react';
import aporteService from '../service/aporteService';
import objetivoService from '../service/objetivoService';
import InputMoeda from './InputMoeda';
import {
  TIPOS_ATIVO,
  INDEXADORES,
  isRendaFixa,
  isRendaVariavel,
  formatarMoeda,
} from '../utils/aporteHelpers';
import { getHojeLocalIso } from '../utils/dateHelpers';

export default function AporteFormModal({ aporte, registrarVenda, posicoes = [], onClose, onSave }) {
  const isEdit = Boolean(aporte?.id);
  const vinculadoADespesa = Boolean(aporte?.despesaOrigemId);
  const venda = registrarVenda || aporte?.operacao === 'VENDA';
  const [bonificacao, setBonificacao] = useState(aporte?.operacao === 'BONIFICACAO');

  const [tipoAtivo, setTipoAtivo] = useState(aporte?.tipoAtivo || 'ACAO');
  const [descricao, setDescricao] = useState(aporte?.descricao || '');
  const [valor, setValor] = useState(
    aporte?.valor != null ? Math.abs(Number(aporte.valor)) : ''
  );
  const [valorEditadoManualmente, setValorEditadoManualmente] = useState(isEdit);
  const [data, setData] = useState(() => aporte?.data || getHojeLocalIso());

  // Renda Variável
  const [ticker, setTicker] = useState(aporte?.ticker || '');
  const [quantidade, setQuantidade] = useState(
    aporte?.quantidade != null ? String(aporte.quantidade) : ''
  );
  const [precoUnitario, setPrecoUnitario] = useState(
    aporte?.precoUnitario != null ? String(aporte.precoUnitario) : ''
  );
  const [custosOperacionais, setCustosOperacionais] = useState(
    aporte?.custosOperacionais != null ? String(aporte.custosOperacionais) : ''
  );

  // Renda Fixa
  const [instituicao, setInstituicao] = useState(aporte?.instituicao || '');
  const [indexador, setIndexador] = useState(aporte?.indexador || 'CDI');
  const [taxaRendimento, setTaxaRendimento] = useState(
    aporte?.taxaRendimento != null ? String(aporte.taxaRendimento) : ''
  );
  const [liquidezDiaria, setLiquidezDiaria] = useState(!aporte?.dataVencimento);
  const [dataVencimento, setDataVencimento] = useState(aporte?.dataVencimento || '');

  // Objetivo
  const [objetivoId, setObjetivoId] = useState(aporte?.objetivoId || '');
  const [objetivos, setObjetivos] = useState([]);

  const [saving, setSaving] = useState(false);
  const [erro, setErro] = useState('');

  useEffect(() => {
    objetivoService
      .listarAtivos()
      .then((r) => setObjetivos(r.data || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    const overflowAnterior = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = overflowAnterior;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [onClose]);

  const rv = isRendaVariavel(tipoAtivo);
  const rf = isRendaFixa(tipoAtivo);
  const operacao = venda ? 'VENDA' : rv && bonificacao ? 'BONIFICACAO' : null;

  const qtdNum = parseFloat(String(quantidade).replace(',', '.')) || 0;
  const precoNum = parseFloat(String(precoUnitario).replace(',', '.')) || 0;
  const custosNum = parseFloat(String(custosOperacionais).replace(',', '.')) || 0;
  const calculado = qtdNum > 0 && precoNum > 0
    ? Number((qtdNum * precoNum + (venda ? -custosNum : custosNum)).toFixed(2))
    : 0;
  const valorExibido = !operacao && !vinculadoADespesa && rv && !valorEditadoManualmente && calculado > 0
    ? calculado
    : valor;
  const valorNum = Number(valorExibido) || 0;
  const diferenca = calculado > 0 ? calculado - valorNum : 0;

  const indexadorMeta = INDEXADORES.find((i) => i.value === indexador) || INDEXADORES[0];

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErro('');

    const valorFinal = operacao ? 0 : vinculadoADespesa
      ? Number(aporte.valor)
      : valorNum > 0
      ? valorNum
      : calculado;

    if (!operacao && !vinculadoADespesa && (!valorFinal || valorFinal <= 0)) {
      setErro('Informe um valor maior que zero para o aporte.');
      return;
    }

    if (operacao && (!ticker.trim() || qtdNum <= 0)) {
      setErro('Informe o ticker e uma quantidade maior que zero.');
      return;
    }
    if (venda && calculado <= 0) {
      setErro('Informe um preço válido e custos menores que o valor bruto da venda.');
      return;
    }

    if (rv && !isEdit && !ticker.trim() && !descricao.trim()) {
      setErro('Informe ao menos o ticker ou a descrição do ativo.');
      return;
    }

    setSaving(true);
    try {
      const taxaParsed = taxaRendimento !== ''
        ? parseFloat(String(taxaRendimento).replace(',', '.'))
        : null;

      const payload = {
        descricao: vinculadoADespesa ? aporte.descricao : descricao.trim() || null,
        valor: valorFinal,
        data: vinculadoADespesa ? aporte.data : data || getHojeLocalIso(),
        tipoAtivo,
        ticker: !rf && ticker.trim() ? ticker.trim().toUpperCase() : null,
        quantidade: rv && quantidade !== '' ? parseFloat(String(quantidade).replace(',', '.')) : null,
        precoUnitario: rv && !bonificacao && precoUnitario !== '' ? precoNum : null,
        custosOperacionais: rv && !bonificacao && custosOperacionais !== '' ? custosNum : null,
        instituicao: instituicao.trim() || null,
        indexador: rf ? indexador || null : null,
        taxaRendimento: rf && taxaParsed !== null && !Number.isNaN(taxaParsed) ? taxaParsed : null,
        dataVencimento: rf && !liquidezDiaria && dataVencimento ? dataVencimento : null,
        objetivoId: operacao ? null : objetivoId || null,
        operacao,
      };

      if (isEdit) {
        await aporteService.atualizar(aporte.id, payload);
      } else {
        await aporteService.criar(payload);
      }

      onSave();
    } catch (err) {
      const msg = err?.response?.data;
      setErro(typeof msg === 'string' && msg.trim() ? msg : 'Não foi possível salvar o aporte.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-[1px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="relative flex max-h-[calc(100vh-2rem)] w-full max-w-lg flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
      >
        {/* Cabeçalho */}
        <div className="flex items-start justify-between border-b border-gray-100 p-5">
          <div>
            <h2 className="text-lg font-bold text-gray-800">
              {venda ? (isEdit ? 'Editar venda' : 'Registrar venda') : isEdit ? 'Editar Aporte' : 'Novo Aporte Avulso'}
            </h2>
            {!venda && <p className="text-xs text-gray-500">
              {isEdit
                ? 'Atualize os dados do investimento ou vincule a um objetivo'
                : 'Registre investimentos atuais ou antigos sem precisar criar uma despesa'}
            </p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-lg p-1 text-gray-400 transition hover:bg-gray-100 hover:text-gray-600"
          >
            <X size={20} />
          </button>
        </div>

        {/* Conteúdo rolável */}
        <div className="flex-1 space-y-5 overflow-y-auto p-5">
          {vinculadoADespesa && (
            <div className="flex items-start gap-2 rounded-lg border border-blue-100 bg-blue-50/70 p-3 text-xs text-blue-800">
              <Info size={15} className="mt-0.5 shrink-0 text-blue-600" />
              <span>
                Este aporte foi gerado pela despesa <strong>{aporte.despesaOrigemDescricao || aporte.descricao}</strong>.
                Descrição, data e valor são sincronizados pela despesa; você pode completar o tipo de ativo e os detalhes abaixo.
              </span>
            </div>
          )}

          {erro && (
            <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs font-medium text-red-700">
              {erro}
            </div>
          )}

          {/* Seletor de Tipo de Ativo */}
          <div>
            <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-gray-500">
              Tipo de Investimento
            </label>
            <div className="grid grid-cols-3 gap-2">
              {TIPOS_ATIVO.filter((item) => !venda || isRendaVariavel(item.value)).map((item) => {
                const ativo = tipoAtivo === item.value;
                return (
                  <button
                    key={item.value}
                    type="button"
                    onClick={() => {
                      setTipoAtivo(item.value);
                      if (!isRendaVariavel(item.value)) setBonificacao(false);
                    }}
                    className={`cursor-pointer rounded-lg border px-2.5 py-2 text-xs font-semibold transition ${
                      ativo
                        ? 'border-blue-600 bg-blue-600 text-white shadow-sm'
                        : 'border-gray-200 bg-gray-50 text-gray-700 hover:border-gray-300 hover:bg-gray-100'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>

          {rv && !venda && !vinculadoADespesa && (
            <label className="flex items-center gap-2 text-sm font-medium text-gray-700">
              <input type="checkbox" checked={bonificacao} onChange={(e) => setBonificacao(e.target.checked)} />
              Bonificação
            </label>
          )}

          {/* Campos específicos por classe */}
          {rv && (
            <div className="space-y-3 rounded-xl border border-gray-100 bg-gray-50/60 p-4">
              <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase text-gray-500">
                <Calculator size={14} /> Detalhes da {tipoAtivo === 'FII' ? 'Cota (FII)' : 'Ação'}
              </h3>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-700">Ticker</label>
                  <input
                    type="text"
                    value={ticker}
                    required={Boolean(operacao)}
                    list={venda ? 'tickers-venda' : undefined}
                    onChange={(e) => setTicker(e.target.value.toUpperCase())}
                    placeholder={tipoAtivo === 'FII' ? 'Ex: MXRF11, HGLG11' : 'Ex: ITSA4, PETR4'}
                    className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm font-mono uppercase focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  {venda && (
                    <datalist id="tickers-venda">
                      {posicoes.filter((posicao) => posicao.tipoAtivo === tipoAtivo && Number(posicao.quantidadeTotal) > 0)
                        .map((posicao) => <option key={posicao.ticker} value={posicao.ticker} />)}
                    </datalist>
                  )}
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-700">Corretora (opcional)</label>
                  <input
                    type="text"
                    value={instituicao}
                    onChange={(e) => setInstituicao(e.target.value)}
                    placeholder="Ex: NuInvest, XP, Inter"
                    className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div className={bonificacao ? 'grid grid-cols-1 gap-2.5' : 'grid grid-cols-3 gap-2.5'}>
                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-700">Quantidade</label>
                  <input
                    type="number"
                    step={operacao ? '0.01' : 'any'}
                    min="0"
                    required={Boolean(operacao)}
                    value={quantidade}
                    onChange={(e) => setQuantidade(e.target.value)}
                    placeholder="0"
                    className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                {!bonificacao && <div>
                  <label className="mb-1 block text-xs font-medium text-gray-700">Preço Unit.</label>
                  <input
                    type="number"
                    step={venda ? '0.01' : 'any'}
                    min="0"
                    required={venda}
                    value={precoUnitario}
                    onChange={(e) => setPrecoUnitario(e.target.value)}
                    placeholder="0,00"
                    className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>}
                {!bonificacao && <div>
                  <label className="mb-1 block text-xs font-medium text-gray-700">Custos</label>
                  <input
                    type="number"
                    step={venda ? '0.01' : 'any'}
                    min="0"
                    value={custosOperacionais}
                    onChange={(e) => setCustosOperacionais(e.target.value)}
                    placeholder="0,00"
                    className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>}
              </div>

              {!bonificacao && calculado > 0 && (
                <div className="rounded-lg border border-gray-200 bg-white p-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-gray-500">
                      {venda ? 'Valor líquido da venda' : `Qtd × Preço ${custosNum > 0 ? '+ Custos' : ''} =`}
                    </span>
                    <span className="font-bold text-gray-800">{formatarMoeda(calculado)}</span>
                  </div>
                  {!operacao && !vinculadoADespesa && Math.abs(diferenca) > 0.01 && (
                    <div className="mt-1.5 flex items-center justify-between text-xs">
                      <span className="text-gray-500">
                        Diferença:{' '}
                        <strong className={diferenca > 0 ? 'text-blue-600' : 'text-orange-600'}>
                          {diferenca > 0 ? '+' : ''}
                          {formatarMoeda(diferenca)}
                        </strong>
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setValor(calculado);
                          setValorEditadoManualmente(false);
                        }}
                        className="cursor-pointer font-semibold text-blue-600 hover:text-blue-700"
                      >
                        Usar valor calculado
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {rf && (
            <div className="space-y-3 rounded-xl border border-emerald-100 bg-emerald-50/40 p-4">
              <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase text-emerald-700">
                <Landmark size={14} /> Detalhes da Renda Fixa
              </h3>

              <div>
                <label className="mb-1 block text-xs font-medium text-gray-700">Instituição / Emissor</label>
                <input
                  type="text"
                  value={instituicao}
                  onChange={(e) => setInstituicao(e.target.value)}
                  placeholder="Ex: Nubank, Inter, Banco Sofisa, Tesouro Nacional"
                  className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-700">Indexador</label>
                  <select
                    value={indexador}
                    onChange={(e) => setIndexador(e.target.value)}
                    className="w-full cursor-pointer rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  >
                    {INDEXADORES.map((ind) => (
                      <option key={ind.value} value={ind.value}>
                        {ind.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-700">
                    Taxa ({indexadorMeta.sufixo})
                  </label>
                  <input
                    type="number"
                    step="any"
                    min="0"
                    value={taxaRendimento}
                    onChange={(e) => setTaxaRendimento(e.target.value)}
                    placeholder={indexadorMeta.placeholder}
                    className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>

              <div className="space-y-2 pt-1">
                <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-gray-700">
                  <input
                    type="checkbox"
                    checked={liquidezDiaria}
                    onChange={(e) => {
                      setLiquidezDiaria(e.target.checked);
                      if (e.target.checked) setDataVencimento('');
                    }}
                    className="rounded border-gray-300 text-emerald-600 focus:ring-emerald-500"
                  />
                  Liquidez diária / sem data de vencimento
                </label>

                {!liquidezDiaria && (
                  <div>
                    <label className="mb-1 flex items-center gap-1 text-xs font-medium text-gray-700">
                      <Calendar size={13} /> Data de Vencimento
                    </label>
                    <input
                      type="date"
                      value={dataVencimento}
                      onChange={(e) => setDataVencimento(e.target.value)}
                      className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>
                )}
              </div>
            </div>
          )}

          {tipoAtivo === 'OUTROS' && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-700">Código / Ticker (opcional)</label>
                <input
                  type="text"
                  value={ticker}
                  onChange={(e) => setTicker(e.target.value.toUpperCase())}
                  placeholder="Ex: IVVB11, BTC"
                  className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm font-mono uppercase focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-700">Instituição (opcional)</label>
                <input
                  type="text"
                  value={instituicao}
                  onChange={(e) => setInstituicao(e.target.value)}
                  placeholder="Ex: XP, Binance"
                  className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>
          )}

          {/* Dados gerais do aporte */}
          <div className="space-y-3 border-t border-gray-100 pt-4">
            <div>
              <label className="mb-1 block text-xs font-medium text-gray-700">
                Descrição {rv ? '(opcional — usa o ticker se vazio)' : ''}
              </label>
              <input
                type="text"
                value={descricao}
                disabled={vinculadoADespesa}
                onChange={(e) => setDescricao(e.target.value)}
                placeholder={
                  rf
                    ? 'Ex: CDB Reserva de Emergência, Tesouro IPCA+ 2035'
                    : rv
                    ? 'Ex: Posição inicial ITSA4'
                    : 'Ex: Aporte fundo multimercado'
                }
                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100 disabled:text-gray-500"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {!venda && <div>
                <label className="mb-1 block text-xs font-medium text-gray-700">
                  Valor Total Investido
                </label>
                {bonificacao ? (
                  <div className="rounded-lg bg-gray-100 px-3 py-2 text-sm font-semibold text-gray-700">{formatarMoeda(0)}</div>
                ) : vinculadoADespesa ? (
                  <div className="rounded-lg border border-gray-200 bg-gray-100 px-3 py-2 text-sm font-semibold text-green-700">
                    {formatarMoeda(aporte.valor)}
                  </div>
                ) : (
                  <InputMoeda
                    name="valor"
                    value={valorExibido}
                    onChange={(e, sourceInfo) => {
                      setValor(e.target.value ?? '');
                      if (sourceInfo?.source === 'event') {
                        setValorEditadoManualmente(true);
                      }
                    }}
                  />
                )}
              </div>}

              <div>
                <label className="mb-1 block text-xs font-medium text-gray-700">{venda ? 'Data da venda' : 'Data do aporte'}</label>
                <input
                  type="date"
                  value={data}
                  disabled={vinculadoADespesa}
                  onChange={(e) => setData(e.target.value)}
                  className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100 disabled:text-gray-500"
                />
              </div>
            </div>

            {!operacao && <div>
              <label className="mb-1 flex items-center gap-1.5 text-xs font-medium text-gray-700">
                <Target size={13} /> Objetivo (opcional)
              </label>
              <select
                value={objetivoId}
                onChange={(e) => setObjetivoId(e.target.value)}
                className="w-full cursor-pointer rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">Sem objetivo</option>
                {objetivos.map((obj) => (
                  <option key={obj.id} value={obj.id}>
                    {obj.nome}
                  </option>
                ))}
              </select>
            </div>}
          </div>
        </div>

        {/* Rodapé fixo */}
        <div className="flex gap-3 border-t border-gray-100 bg-gray-50 px-5 py-4">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 cursor-pointer rounded-lg border border-gray-300 bg-white py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-100"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={saving}
            className="flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-lg bg-blue-600 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:opacity-50"
          >
            {isEdit ? <Save size={17} /> : <Plus size={17} />}
            {saving ? 'Salvando...' : isEdit ? 'Salvar alterações' : venda ? 'Registrar venda' : 'Registrar aporte'}
          </button>
        </div>
      </form>
    </div>
  );
}
