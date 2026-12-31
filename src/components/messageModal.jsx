import { useEffect } from 'react';
import { HiCheckCircle, HiExclamationCircle, HiX } from 'react-icons/hi';

export default function MessageModal({ isOpen, onClose, type = 'success', title, message }) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const isSuccess = type === 'success';
  const mensagemTexto =
    typeof message === 'string'
      ? message
      : message && typeof message === 'object'
      ? message.mensagem || message.message || message.error || 'Ocorreu um erro inesperado.'
      : String(message ?? '');

  return (
    <div
      className="fixed inset-0 bg-black/60 z-[1000] flex items-center justify-center p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        className="bg-white rounded-xl shadow-2xl max-w-sm w-full p-8 relative animate-in zoom-in duration-300"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Fechar"
          className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 transition-colors cursor-pointer"
        >
          <HiX size={20} />
        </button>

        <div className="text-center">
          <div className="flex justify-center mb-4">
            {isSuccess ? (
              <HiCheckCircle className="text-green-500 h-16 w-16" />
            ) : (
              <HiExclamationCircle className="text-red-500 h-16 w-16" />
            )}
          </div>

          <h2 className="text-2xl font-bold text-gray-800 mb-2">
            {title || (isSuccess ? 'Sucesso!' : 'Erro!')}
          </h2>
          <p className="text-gray-600 mb-6 break-words">
            {mensagemTexto}
          </p>

          <button
            type="button"
            autoFocus
            onClick={onClose}
            className={`w-full py-2.5 rounded-lg font-semibold text-white transition-all cursor-pointer shadow-lg ${
              isSuccess
                ? 'bg-green-600 hover:bg-green-700 shadow-green-200'
                : 'bg-red-600 hover:bg-red-700 shadow-red-200'
            }`}
          >
            OK
          </button>
        </div>
      </div>
    </div>
  );
}