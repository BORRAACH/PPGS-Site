import { MagnifyingGlass } from "@phosphor-icons/react";
import { useMemo, useState } from "react";
import { useNavigate } from "react-router";
import { acai, adicionaisLanches } from "../data/cardapio";
import { ORDEM } from "../lib/categorias";
import { montarCardapio, type ItemMenu } from "../lib/itens";
import { parsePreco } from "../lib/money";
import ExtrasSheet from "./ExtrasSheet";
import ItemRow from "./ItemRow";

function normalizar(s: string) {
  return s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
}

interface Props {
  className?: string;
  /** Mostra os resultados como painel sobre o conteúdo (relativo ao ancestral posicionado), sem aumentar a altura do pai */
  flutuante?: boolean;
}

export default function BuscaItens({
  className = "",
  flutuante = false,
}: Props) {
  const [termo, setTermo] = useState("");
  const [escolhido, setEscolhido] = useState<ItemMenu | null>(null);
  const navigate = useNavigate();

  const indice = useMemo(() => {
    const cardapio = montarCardapio();
    return ORDEM.flatMap((id) => cardapio[id]).map((item) => ({
      item,
      texto: normalizar(`${item.nome} ${item.descricao ?? ""}`),
    }));
  }, []);

  const consulta = normalizar(termo.trim());
  const palavras = consulta.split(/\s+/).filter(Boolean);
  const resultados = palavras.length
    ? indice
        .filter(({ texto }) => palavras.every((p) => texto.includes(p)))
        .map(({ item }) => item)
    : [];

  // pizzas e promoções têm página própria; lanches e açaí seguem em modal
  function personalizar(item: ItemMenu) {
    if (item.tipo === "pizza" || item.tipo === "promo")
      navigate(`/pizza/${item.id}`);
    else setEscolhido(item);
  }

  return (
    <section
      className={`w-full min-w-0 ${className}`}
      aria-label="Buscar no cardápio"
    >
      <form
        role="search"
        onSubmit={(e) => e.preventDefault()}
        className="relative transition-transform focus-within:scale-105"
      >
        <label htmlFor="busca-itens" className="sr-only">
          Buscar pizzas, lanches, bebidas e outros itens
        </label>
        <MagnifyingGlass
          weight="bold"
          size={22}
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-4 z-10 -translate-y-1/2 text-carvao-900"
        />
        <input
          id="busca-itens"
          type="search"
          value={termo}
          onChange={(e) => setTermo(e.target.value)}
          placeholder="Buscar pizzas, lanches, bebidas…"
          autoComplete="on"
          enterKeyHint="search"
          className="min-h-12 w-full rounded border-2 border-carvao-900 bg-creme-50 pr-4 pl-12 text-base text-carvao-900 shadow-[2px_2px_0_var(--color-carvao-900)] placeholder:text-umbre-600 focus-visible:shadow-[2px_2px_0_var(--color-carvao-900)]! focus-visible:outline-none!"
        />
      </form>

      {palavras.length > 0 && (
        <div
          className={
            flutuante
              ? "absolute inset-x-0 top-full max-h-[calc(100dvh-8rem)] overflow-y-auto overscroll-contain border-b-2 border-carvao-900 bg-areia-100 px-4 py-3 shadow-[0_4px_0_var(--color-carvao-900)]"
              : "mt-4"
          }
          aria-live="polite"
        >
          {resultados.length === 0 ? (
            <p className="text-sm text-umbre-700">
              Nenhum item encontrado para “{termo.trim()}”.
            </p>
          ) : (
            <>
              <p className="text-sm font-semibold text-umbre-700">
                {resultados.length}{" "}
                {resultados.length === 1 ? "resultado" : "resultados"}
              </p>
              <ul className="mt-1 border-t-2 border-dashed border-taupe-400">
                {resultados.map((item) => (
                  <ItemRow
                    key={item.id}
                    item={item}
                    onPersonalizar={personalizar}
                  />
                ))}
              </ul>
            </>
          )}
        </div>
      )}

      {escolhido?.tipo === "lanche" && (
        <ExtrasSheet
          id={escolhido.id}
          nome={escolhido.nome}
          descricao={escolhido.descricao}
          bases={escolhido.precos}
          rotuloBase="Tipo de pão"
          extras={adicionaisLanches}
          onClose={() => setEscolhido(null)}
        />
      )}
      {escolhido?.tipo === "acai" && (
        <ExtrasSheet
          id={escolhido.id}
          nome={escolhido.nome}
          descricao={escolhido.descricao}
          bases={acai.tamanhos.map((t) => ({
            label: t.nome,
            preco: parsePreco(t.valor),
          }))}
          rotuloBase="Tamanho"
          extras={acai.adicionais}
          onClose={() => setEscolhido(null)}
        />
      )}
    </section>
  );
}
