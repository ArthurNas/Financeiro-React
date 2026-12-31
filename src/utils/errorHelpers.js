export function extrairMensagemErro(error, fallback = 'Ocorreu um erro inesperado. Tente novamente.') {
  if (!error) return fallback;

  if (typeof error === 'string' && error.trim()) {
    return error;
  }

  const data = error?.response?.data;
  if (typeof data === 'string' && data.trim()) {
    return data;
  }

  if (data && typeof data === 'object') {
    const msg = data.mensagem || data.message || data.error;
    if (typeof msg === 'string' && msg.trim()) {
      return msg;
    }
  }

  if (error?.code === 'ECONNABORTED') {
    return 'A requisição demorou muito para responder. Tente novamente.';
  }

  if (typeof error?.message === 'string' && error.message.trim()) {
    return error.message;
  }

  return fallback;
}
