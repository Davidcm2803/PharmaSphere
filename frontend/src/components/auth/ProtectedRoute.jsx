import { useState } from "react";
import { LockKeyhole, LogIn } from "lucide-react";
import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { AuthModal } from "../layout/AuthModal";
import StatusPage from "../public/StatusPage";

function LoginRequired() {
  const [showModal, setShowModal] = useState(true);

  return (
    <>
      <StatusPage
        title="Inicia sesión para continuar"
        description="Accede con tu cuenta de cliente para consultar tus datos."
        icon={LockKeyhole}
        centerActions
        action={{ label: "Iniciar sesión", icon: LogIn, onClick: () => setShowModal(true) }}
      />
      {showModal && <AuthModal onClose={() => setShowModal(false)} />}
    </>
  );
}

// Uso <Route element={<ProtectedRoute roles={["admin", "empleado"]} />}>
export default function ProtectedRoute({ roles = [], promptLogin = false }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-brand-background text-sm text-brand-muted-foreground">
        Cargando…
      </div>
    );
  }

  // El login es un modal
  if (!user) return promptLogin ? <LoginRequired /> : <Navigate to="/" replace />;
  if (roles.length > 0 && !roles.includes(user.rol)) {
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
}
