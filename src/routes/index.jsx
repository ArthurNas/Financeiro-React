import { lazy, Suspense } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from '../components/AuthContext';
import { ProtectedRoute } from '../components/ProtectedRoute';
import { MainLayout } from '../layout/MainLayout';

const Home = lazy(() => import('../pages/Home/Index'));
const Despesa = lazy(() => import('../pages/Despesa/Index'));
const CadastroDespesa = lazy(() => import('../pages/Despesa/Cadastro'));
const Tipo = lazy(() => import('../pages/TipoDespesa/Index'));
const CadastroTipo = lazy(() => import('../pages/TipoDespesa/Cadastro'));
const Login = lazy(() => import('../pages/Login/Index'));
const ConsultaUsuarios = lazy(() => import('../pages/Usuarios/Index'));
const CadastroUsuario = lazy(() => import('../pages/Usuarios/Cadastro'));
const Provento = lazy(() => import('../pages/Provento/Index'));
const CadastroProvento = lazy(() => import('../pages/Provento/Cadastro'));
const Orcamento = lazy(() => import('../pages/Orcamento/Index'));
const CadastroOrcamento = lazy(() => import('../pages/Orcamento/Cadastro'));
const Aportes = lazy(() => import('../pages/Aportes/Index'));
const DashboardAnual = lazy(() => import('../pages/DashboardAnual/Index'));
const AcessoNegado = lazy(() => import('../pages/AcessoNegado/Index'));

function CarregandoPagina() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="h-10 w-10 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
    </div>
  );
}

function App() {
  return (
    <Router>
      <AuthProvider>
        <Suspense fallback={<CarregandoPagina />}>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/demonstracao" element={<Login key="demonstracao" demonstracao />} />
            <Route path="/acesso-negado" element={<AcessoNegado />} />

            <Route path="/*" element={
              <ProtectedRoute>
                <MainLayout>
                  <Suspense fallback={<CarregandoPagina />}>
                    <Routes>
                      <Route path="/" element={<Home />} />
                      <Route path="/dashboard-anual" element={<DashboardAnual />} />
                      <Route path="/despesa" element={<Despesa />} />
                      <Route path="/cadastroDespesa" element={<CadastroDespesa />} />
                      <Route path="/tipo" element={<Tipo />} />
                      <Route path="/cadastroTipo" element={<CadastroTipo />} />
                      <Route path="/provento" element={<Provento />} />
                      <Route path="/cadastroProvento" element={<CadastroProvento />} />
                      <Route path="/orcamento" element={<Orcamento />} />
                      <Route path="/cadastroOrcamento" element={<CadastroOrcamento />} />
                      <Route path="/aporte" element={<Aportes />} />

                      <Route
                        path="/usuarios"
                        element={
                          <ProtectedRoute requiredRole="ADMIN">
                            <ConsultaUsuarios />
                          </ProtectedRoute>
                        }
                      />
                      <Route
                        path="/cadastroUsuario"
                        element={
                          <ProtectedRoute requiredRole="ADMIN">
                            <CadastroUsuario />
                          </ProtectedRoute>
                        }
                      />
                      <Route
                        path="/usuarios/editar/:id"
                        element={
                          <ProtectedRoute deniedRoles={["TESTE"]}>
                            <CadastroUsuario />
                          </ProtectedRoute>
                        }
                      />
                      <Route path="*" element={<Navigate to="/" replace />} />
                    </Routes>
                  </Suspense>
                </MainLayout>
              </ProtectedRoute>
            } />
          </Routes>
        </Suspense>
      </AuthProvider>
    </Router>
  );
}

export default App;
