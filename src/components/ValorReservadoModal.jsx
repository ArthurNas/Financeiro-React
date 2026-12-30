import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { X, Wallet, Tag, Calendar, ArrowRight, CheckCircle2, AlertTriangle } from 'lucide-react';

export default function ValorReservadoModal({
  isOpen,
  onClose,
  periodoLabel,
  detalhesTipos = [],
  projecoes = [],
  valoresVisiveis = true,
}) {
  const [mostrarZerados, setMostrarZerados] = useState(false);

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    const overflowAnterior = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = overflowAnterior;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  const {
    tiposComReserva,
    tiposZerados,
    totalTiposReservado,
    totalProjecoes,
    totalGeral,
    percentualTipos,
    percentualProjecoes,
    projecoesOrdenadas,
  } = useMemo(() => {
    const listaTipos = Array.isArray(detalhesTipos) ? detalhesTipos : [];
    const comReserva = [];
    const zerados = [];

    listaTipos.forEach((item) => {
      const reservado = Number(item.valorReservado || 0);
      if (reservado > 0) {
        comReserva.push(item);
      } else {
        zerados.push(item);
      }
    });

    const somaTipos = comReserva.reduce((acc, item) => acc + Number(item.valorReservado || 0), 0);
    const listaProjecoes = Array.isArray(projecoes) ? projecoes : [];
    const somaProjecoes = listaProjecoes.reduce((acc, p) => acc + Number(p.valorEstimado || 0), 0);
    const somaTotal = somaTipos + somaProjecoes;

    const pctTipos = somaTotal > 0 ? (somaTipos / somaTotal) * 100 : 0;
    const pctProjecoes = somaTotal > 0 ? (somaProjecoes / somaTotal) * 100 : 0;

    const ordenadas = [...listaProjecoes].sort((a, b) => {
      const dataA = a.dataVencimento || '';
      const dataB = b.dataVencimento || '';
      return dataA.localeCompare(dataB);
    });

    return {
      tiposComReserva: comReserva,
      tiposZerados: zerados,
      totalTiposReservado: somaTipos,
      totalProjecoes: somaProjecoes,
      totalGeral: somaTotal,
      percentualTipos: pctTipos,
      percentualProjecoes: pctProjecoes,
      projecoesOrdenadas: ordenadas,
    };
  }, [detalhesTipos, projecoes]);

  if (!isOpen) return null;

  const formatarMoeda = (valor) => {
    if (!valoresVisiveis) return 'R$ ••••••';
    return `R$ ${Number(valor || 0).toLocaleString('pt-BR', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  };

  const formatarData = (dataStr) => {
    if (!dataStr) return '';
    return new Date(`${dataStr}T00:00:00`).toLocaleDateString('pt-BR');
  };

  const tiposExibidos = mostrarZerados ? [...tiposComReserva, ...tiposZerados] : tiposComReserva;

  return (
    <div
      className="fixed inset-0 z-[1000] flex items-center justify-center bg-black/60 p-4 backdrop-blur-[1px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="titulo-modal-valor-reservado"
    >
      <div
        className="flex max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Cabeçalho fixo */}
        <div className="border-b border-gray-100 bg-gradient-to-b from-amber-50/60 to-white p-5 sm:p-6">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-amber-100 p-2.5 text-amber-600">
                <Wallet size={22} />
              </div>
              <div>
                <h2
                  id="titulo-modal-valor-reservado"
                  className="text-lg font-bold text-gray-800 sm:text-xl"
                >
                  Detalhamento do Valor Reservado
                </h2>
                <p className="text-xs text-gray-500 sm:text-sm">
                  {periodoLabel} • Composição do valor reservado no período
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar modal"
              className="rounded-lg p-1.5 text-gray-400 transition hover:bg-gray-100 hover:text-gray-600"
            >
              <X size={20} />
            </button>
          </div>

          {/* Resumo total e subtotais */}
          <div className="mt-4 rounded-xl border border-amber-100 bg-white p-4 shadow-sm">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                Total Reservado
              </span>
              <span className="text-2xl font-bold text-amber-600">
                {formatarMoeda(totalGeral)}
              </span>
            </div>

            {totalGeral > 0 && (
              <div className="mt-3 flex h-2 w-full overflow-hidden rounded-full bg-gray-100">
                {percentualTipos > 0 && (
                  <div
                    className="h-full bg-amber-500 transition-all"
                    style={{ width: `${percentualTipos}%` }}
                    title={`Estimativas por tipo: ${percentualTipos.toFixed(0)}%`}
                  />
                )}
                {percentualProjecoes > 0 && (
                  <div
                    className="h-full bg-blue-500 transition-all"
                    style={{ width: `${percentualProjecoes}%` }}
                    title={`Projeções pendentes: ${percentualProjecoes.toFixed(0)}%`}
                  />
                )}
              </div>
            )}

            <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
              <div className="flex items-center justify-between rounded-lg bg-amber-50/70 px-3 py-2">
                <div className="flex items-center gap-2 text-xs font-medium text-amber-900">
                  <span className="h-2.5 w-2.5 rounded-full bg-amber-500" />
                  <span>Estimativas por Tipo ({tiposComReserva.length})</span>
                </div>
                <span className="text-sm font-bold text-amber-700">
                  {formatarMoeda(totalTiposReservado)}
                </span>
              </div>

              <div className="flex items-center justify-between rounded-lg bg-blue-50/70 px-3 py-2">
                <div className="flex items-center gap-2 text-xs font-medium text-blue-900">
                  <span className="h-2.5 w-2.5 rounded-full bg-blue-500" />
                  <span>Projeções Pendentes ({projecoesOrdenadas.length})</span>
                </div>
                <span className="text-sm font-bold text-blue-700">
                  {formatarMoeda(totalProjecoes)}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Conteúdo rolável */}
        <div className="flex-1 space-y-6 overflow-y-auto p-5 sm:p-6">
          {/* Seção 1: Estimativas por Tipo */}
          <section>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Tag size={16} className="text-amber-600" />
                <h3 className="text-xs font-bold uppercase tracking-wider text-gray-600">
                  Estimativas Mensais por Tipo
                </h3>
              </div>

              {tiposZerados.length > 0 && (
                <button
                  type="button"
                  onClick={() => setMostrarZerados((prev) => !prev)}
                  className="text-xs font-semibold text-blue-600 transition hover:text-blue-700"
                >
                  {mostrarZerados
                    ? 'Ocultar zerados/estourados'
                    : `Mostrar zerados/estourados (${tiposZerados.length})`}
                </button>
              )}
            </div>

            {detalhesTipos.length === 0 ? (
              <div className="rounded-xl border border-dashed border-gray-200 bg-gray-50/60 p-4 text-center text-sm text-gray-400">
                Nenhum tipo com valor estimado mensal configurado.
              </div>
            ) : tiposExibidos.length === 0 ? (
              <div className="rounded-xl border border-emerald-100 bg-emerald-50/50 p-4 text-center text-sm text-emerald-700">
                Todas as estimativas por tipo deste período já foram atingidas.
              </div>
            ) : (
              <ul className="space-y-2.5">
                {tiposExibidos.map((item) => {
                  const estimado = Number(item.valorEstimadoMensal || 0);
                  const gasto = Number(item.valorGasto || 0);
                  const reservado = Number(item.valorReservado || 0);
                  const percentualRaw = estimado > 0 ? (gasto / estimado) * 100 : 0;
                  const percentualBarra = Math.min(100, Math.max(0, percentualRaw));
                  const estourou = gasto > estimado;
                  const concluido = !estourou && reservado === 0 && estimado > 0;
                  const excedente = gasto - estimado;

                  let corBarra = 'bg-amber-500';
                  if (estourou) corBarra = 'bg-red-500';
                  else if (concluido) corBarra = 'bg-emerald-500';
                  else if (percentualRaw >= 80) corBarra = 'bg-orange-500';

                  return (
                    <li
                      key={item.tipoId}
                      className={`rounded-xl border p-3.5 transition ${
                        reservado === 0
                          ? 'border-gray-100 bg-gray-50/70'
                          : 'border-gray-100 bg-white hover:border-amber-200'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="truncate text-sm font-semibold text-gray-800">
                              {item.descricao}
                            </span>

                            {estourou && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2 py-0.5 text-[11px] font-semibold text-red-600">
                                <AlertTriangle size={12} />
                                +{formatarMoeda(excedente)} acima
                              </span>
                            )}

                            {concluido && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                                <CheckCircle2 size={12} />
                                100% usado
                              </span>
                            )}
                          </div>

                          <p className="mt-1 text-xs text-gray-500">
                            Gasto <span className="font-medium text-gray-700">{formatarMoeda(gasto)}</span>{' '}
                            de <span className="font-medium text-gray-700">{formatarMoeda(estimado)}</span>{' '}
                            • {Math.round(percentualRaw)}%
                          </p>
                        </div>

                        <div className="shrink-0 text-right">
                          <p className="text-[11px] font-medium uppercase text-gray-400">Reservado</p>
                          <p
                            className={`text-sm font-bold ${
                              reservado > 0 ? 'text-amber-600' : 'text-gray-400'
                            }`}
                          >
                            {formatarMoeda(reservado)}
                          </p>
                        </div>
                      </div>

                      <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-gray-100">
                        <div
                          className={`h-full rounded-full transition-all ${corBarra}`}
                          style={{ width: `${percentualBarra}%` }}
                        />
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          {/* Seção 2: Despesas Projetadas Pendentes */}
          <section>
            <div className="mb-3 flex items-center gap-2">
              <Calendar size={16} className="text-blue-600" />
              <h3 className="text-xs font-bold uppercase tracking-wider text-gray-600">
                Despesas Projetadas Pendentes
              </h3>
            </div>

            {projecoesOrdenadas.length === 0 ? (
              <div className="rounded-xl border border-dashed border-gray-200 bg-gray-50/60 p-4 text-center text-sm text-gray-400">
                Nenhuma despesa projetada pendente neste período.
              </div>
            ) : (
              <ul className="divide-y divide-gray-100 overflow-hidden rounded-xl border border-gray-100 bg-white">
                {projecoesOrdenadas.map((p) => (
                  <li
                    key={p.id}
                    className="flex items-center justify-between gap-3 px-4 py-3 transition hover:bg-gray-50/80"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-gray-800">
                        {p.descricao || 'Despesa projetada'}
                      </p>
                      <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-gray-500">
                        {p.tipo?.descricao && (
                          <span className="rounded bg-gray-100 px-1.5 py-0.5 font-medium text-gray-600">
                            {p.tipo.descricao}
                          </span>
                        )}
                        {Number(p.totalParcelas) > 0 && (
                          <span>
                            Parcela {p.parcelaAtual}/{p.totalParcelas}
                          </span>
                        )}
                        {p.dataVencimento && (
                          <span>Vence em {formatarData(p.dataVencimento)}</span>
                        )}
                      </div>
                    </div>

                    <span className="shrink-0 text-sm font-bold text-blue-600">
                      {formatarMoeda(p.valorEstimado)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        {/* Rodapé fixo */}
        <div className="flex items-center justify-between gap-3 border-t border-gray-100 bg-gray-50/80 px-5 py-3.5 sm:px-6">
          <Link
            to="/tipo"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 transition hover:text-blue-700 sm:text-sm"
          >
            Gerenciar estimativas por tipo
            <ArrowRight size={15} />
          </Link>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-gray-800 px-4 py-2 text-sm font-semibold text-white transition hover:bg-gray-900"
          >
            Fechar
          </button>
        </div>
      </div>
    </div>
  );
}
