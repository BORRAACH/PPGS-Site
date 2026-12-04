import { useMemo } from "react";
import { Navigate, useLocation, useNavigate, useParams } from "react-router";
import PizzaSheet from "../components/PizzaSheet";
import { montarCardapio } from "../lib/itens";

/** Rota /pizza/:itemId (atalhos da Home e da busca): abre o popup da pizza sobre o cardápio. */
export default function PedidoPizza() {
  const { itemId } = useParams();
  const navigate = useNavigate();
  const { key } = useLocation();
  const item = useMemo(() => {
    const c = montarCardapio();
    return [...c.pizzas, ...c.promocoes].find((i) => i.id === itemId);
  }, [itemId]);

  if (!item || (item.tipo !== "pizza" && item.tipo !== "promo")) return <Navigate to="/cardapio" replace />;
  const fechar = () => (key === "default" ? navigate("/cardapio", { replace: true }) : navigate(-1));
  return <PizzaSheet key={item.id} pizza={item.pizza} permiteMeio={item.tipo === "pizza"} onClose={fechar} />;
}
