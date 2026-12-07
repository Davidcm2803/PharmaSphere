import { SearchX, ShoppingBag } from "lucide-react";
import StatusPage from "../../components/public/StatusPage";

export default function NotFoundPage({ product = false }) {
  return (
    <StatusPage
      code="404"
      icon={SearchX}
      title={product ? "Producto no encontrado" : "Página no encontrada"}
      description={product
        ? "Este producto ya no figura en el catálogo."
        : "Es posible que este enlace haya cambiado o ya no esté disponible."}
      action={{ to: "/shop", icon: ShoppingBag, label: product ? "Ver otros productos" : "Ir a la tienda" }}
    />
  );
}
