export const TIPOS_ATIVO = [
  {
    value: 'ACAO',
    label: 'Ação',
    plural: 'Ações',
    grupo: 'RV',
    badgeClass: 'bg-blue-50 text-blue-700',
    barClass: 'bg-blue-500',
    dotClass: 'bg-blue-500',
  },
  {
    value: 'FII',
    label: 'FII',
    plural: 'FIIs',
    grupo: 'RV',
    badgeClass: 'bg-indigo-50 text-indigo-700',
    barClass: 'bg-indigo-500',
    dotClass: 'bg-indigo-500',
  },
  {
    value: 'CDB',
    label: 'CDB',
    plural: 'CDBs',
    grupo: 'RF',
    badgeClass: 'bg-emerald-50 text-emerald-700',
    barClass: 'bg-emerald-500',
    dotClass: 'bg-emerald-500',
  },
  {
    value: 'LCI_LCA',
    label: 'LCI/LCA',
    plural: 'LCI / LCA',
    grupo: 'RF',
    badgeClass: 'bg-teal-50 text-teal-700',
    barClass: 'bg-teal-500',
    dotClass: 'bg-teal-500',
  },
  {
    value: 'TESOURO_DIRETO',
    label: 'Tesouro Direto',
    plural: 'Tesouro Direto',
    grupo: 'RF',
    badgeClass: 'bg-amber-50 text-amber-700',
    barClass: 'bg-amber-500',
    dotClass: 'bg-amber-500',
  },
  {
    value: 'OUTROS',
    label: 'Outros',
    plural: 'Outros',
    grupo: 'OUTROS',
    badgeClass: 'bg-gray-100 text-gray-600',
    barClass: 'bg-gray-400',
    dotClass: 'bg-gray-400',
  },
];

export const TIPO_ATIVO_MAP = Object.fromEntries(
  TIPOS_ATIVO.map((item) => [item.value, item])
);

export const INDEXADORES = [
  { value: 'CDI', label: 'CDI', sufixo: '% do CDI', placeholder: 'Ex: 110' },
  { value: 'IPCA', label: 'IPCA +', sufixo: '% a.a.', placeholder: 'Ex: 6.5' },
  { value: 'PREFIXADO', label: 'Prefixado', sufixo: '% a.a.', placeholder: 'Ex: 12.5' },
  { value: 'SELIC', label: 'Selic +', sufixo: '% a.a.', placeholder: 'Ex: 0.1' },
];

export function isRendaFixa(tipoAtivo) {
  return tipoAtivo === 'CDB' || tipoAtivo === 'LCI_LCA' || tipoAtivo === 'TESOURO_DIRETO';
}

export function isRendaVariavel(tipoAtivo) {
  return tipoAtivo === 'ACAO' || tipoAtivo === 'FII';
}

export function getTipoAtivoMeta(tipoAtivo) {
  return TIPO_ATIVO_MAP[tipoAtivo] || TIPO_ATIVO_MAP.OUTROS;
}

export function formatarMoeda(valor) {
  return `R$ ${Number(valor || 0).toLocaleString('pt-BR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatarData(dataStr) {
  if (!dataStr) return '—';
  return new Date(`${dataStr}T00:00:00`).toLocaleDateString('pt-BR');
}

export function formatarRentabilidade(indexador, taxaRendimento) {
  if (!indexador && (taxaRendimento === null || taxaRendimento === undefined)) {
    return null;
  }

  const taxaFormatada =
    taxaRendimento !== null && taxaRendimento !== undefined
      ? Number(taxaRendimento).toLocaleString('pt-BR', {
          minimumFractionDigits: 0,
          maximumFractionDigits: 2,
        })
      : null;

  if (indexador === 'CDI') {
    return taxaFormatada ? `${taxaFormatada}% CDI` : 'CDI';
  }
  if (indexador === 'IPCA') {
    return taxaFormatada ? `IPCA + ${taxaFormatada}%` : 'IPCA';
  }
  if (indexador === 'PREFIXADO') {
    return taxaFormatada ? `${taxaFormatada}% a.a.` : 'Prefixado';
  }
  if (indexador === 'SELIC') {
    return taxaFormatada ? `Selic + ${taxaFormatada}%` : 'Selic';
  }
  return taxaFormatada ? `${taxaFormatada}%` : null;
}
