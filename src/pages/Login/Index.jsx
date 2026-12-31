import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Wallet, Lock, Mail, Eye, EyeOff, LoaderCircle } from 'lucide-react';
import usuarioService from '../../service/usuarioService';
import MessageModal from '../../components/messageModal';
import { useAuth } from '../../components/AuthContext';

// Credenciais publicas, exclusivas da conta de demonstracao.
const ACESSO_DEMONSTRACAO = { email: 'visitante@financeiro.art.br', password: '12345qQ!' };

export default function Login({ demonstracao = false }) {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const sessaoExpirada = searchParams.get('expired') === '1';
  const { updateUserFromToken } = useAuth();
  const [showPassword, setShowPassword] = useState(false);
  const [credentials, setCredentials] = useState(() => demonstracao
    ? ACESSO_DEMONSTRACAO
    : { email: '', password: '' });
  const [modal, setModal] = useState({ open: false, type: 'success', message: '' });
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setCredentials({ ...credentials, [name]: value });
  };

  const handleLogin = (e) => {
    e.preventDefault();
    setLoading(true);
    
    usuarioService.login({ 
        email: credentials.email, 
        senha: credentials.password 
    })
    .then(response => {
      const { token, role } = response.data;
      if (demonstracao && role !== 'TESTE') {
        setModal({ open: true, type: 'error', message: 'A conta de demonstração precisa do perfil TESTE.' });
        return;
      }
      sessionStorage.clear();
      localStorage.setItem('token', token);
      const tokenValido = updateUserFromToken(token);
      if (tokenValido) {
        navigate('/');
      } else {
        setModal({ open: true, type: 'error', message: 'Token de acesso inválido ou expirado.' });
      }
    })
    .catch(() => {
      setModal({ 
          open: true, 
          type: 'error', 
          message: demonstracao ? 'Não foi possível entrar na demonstração.' : 'Email ou senha inválidos.'
        });
    })
    .finally(() => setLoading(false));
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8 bg-white p-10 rounded-2xl shadow-xl border border-gray-100">
        
        {/* Header do Login */}
        <div className="text-center">
          <div className="flex justify-center">
            <div className="bg-blue-600 p-3 rounded-xl shadow-lg shadow-blue-200">
              <Wallet className="h-10 w-10 text-white" />
            </div>
          </div>
          <h2 className="mt-6 text-3xl font-extrabold text-gray-900 tracking-tight">
            Financeiro
          </h2>
          <p className="mt-2 text-sm text-gray-500">
            {demonstracao ? 'Conta de demonstração' : 'Gerencie suas despesas de forma inteligente'}
          </p>
        </div>

        {sessaoExpirada && !demonstracao && (
          <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-center text-xs font-medium text-amber-800">
            Sua sessão expirou. Faça login novamente.
          </div>
        )}

        <form className="mt-8 space-y-6" onSubmit={handleLogin}>
          <div className="space-y-4">
            {/* Campo E-mail */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">E-mail</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Mail className="h-5 w-5 text-gray-400" />
                </div>
                <input name="email" type="email" required placeholder="seu@email.com"
                  className="appearance-none relative block w-full px-10 py-3 border border-gray-300 placeholder-gray-400 text-gray-900 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all sm:text-sm"
                  onChange={handleChange}
                  value={credentials.email}
                  readOnly={demonstracao}
                />
              </div>
            </div>

            {/* Campo Senha */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Senha</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Lock className="h-5 w-5 text-gray-400" />
                </div>
                <input name="password" type={showPassword ? "text" : "password"} required placeholder="••••••••"
                  className="appearance-none relative block w-full px-10 py-3 border border-gray-300 placeholder-gray-400 text-gray-900 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all sm:text-sm"
                  onChange={handleChange}
                  value={credentials.password}
                  readOnly={demonstracao}
                />
                {!demonstracao && (
                  <button
                    type="button"
                    aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                    className="absolute inset-y-0 right-0 pr-3 flex items-center cursor-pointer"
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? <EyeOff className="h-5 w-5 text-gray-400" /> : <Eye className="h-5 w-5 text-gray-400" />}
                  </button>
                )}
              </div>
            </div>
          </div>
          {/*
          <div className="flex items-center justify-between">
            <div className="flex items-center">
              <input type="checkbox" className="h-4 w-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500" />
              <label className="ml-2 block text-sm text-gray-700">Lembrar de mim</label>
            </div>
            <div className="text-sm">
              <a href="#" className="font-medium text-blue-600 hover:text-blue-500">Esqueceu a senha?</a>
            </div>
          </div>*/}

          <div>
            <button type="submit" disabled={loading}
              className="group relative w-full flex justify-center py-3 px-4 border border-transparent text-sm font-bold rounded-lg text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-all shadow-lg shadow-blue-100 disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {loading ? <LoaderCircle className="animate-spin h-5 w-5" /> : demonstracao ? 'Entrar na demonstração' : 'Entrar'}
            </button>
          </div>
        </form>
        <div className="text-center text-sm">
          <Link to={demonstracao ? '/login' : '/demonstracao'} className="font-medium text-blue-600 hover:text-blue-700">
            {demonstracao ? 'Voltar para o login' : 'Experimentar a demonstração'}
          </Link>
        </div>
{/*
        <div className="text-center mt-4">
          <p className="text-sm text-gray-600">
            Não tem uma conta?{' '}
            <a href="#" className="font-medium text-blue-600 hover:text-blue-500">Solicitar acesso</a>
          </p>
        </div>*/}
      </div>

      <MessageModal isOpen={modal.open} type={modal.type} message={modal.message}
        onClose={() => {
          setModal({ ...modal, open: false });
          if (modal.type === 'success') navigate('/');
        }}
      />
    </div>
  );
}
