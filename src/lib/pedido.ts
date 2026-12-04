import type { CartItem } from "../cart/types";
import { loja } from "../config/loja";
import { formatBRL } from "./money";

export interface Pedido {
  cliente: { nome: string; telefone: string };
  tipo: "entrega" | "retirada" | "mesa";
  mesa?: string;
  endereco?: {
    cep: string;
    logradouro: string;
    numero: string;
    complemento?: string;
    bairro: string;
    cidade: string;
  };
  pagamento: "pix" | "dinheiro" | "cartao";
  troco?: string;
  observacoes?: string;
  itens: CartItem[];
  subtotal: number;
  taxaEntrega: number;
  total: number;
}

/** URL do ppgs_server (ex.: https://api.exemplo.com). Vazia = só WhatsApp, sem registro. */
const API_URL = (import.meta.env.VITE_API_URL ?? "").replace(/\/$/, "");
const TIMEOUT_MS = 8000;

/**
 * Registra o pedido no ppgs_server. Devolve o código (ex.: "A4F2"), ou null se o
 * servidor estiver fora do ar ou recusar: o pedido segue pelo WhatsApp do mesmo jeito.
 * `chave` identifica a tentativa — repetir a mesma chave não cria pedido duplicado.
 */
export async function registrarPedido(pedido: Pedido, chave: string): Promise<string | null> {
  if (!API_URL) return null;
  try {
    const res = await fetch(`${API_URL}/api/pedidos`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...pedido, idempotencyKey: chave }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!res.ok) {
      console.warn("ppgs_server recusou o pedido:", res.status, await res.text());
      return null;
    }
    const { codigo } = (await res.json()) as { codigo: string };
    return codigo;
  } catch (erro) {
    console.warn("ppgs_server indisponível:", erro);
    return null;
  }
}

const TIPO: Record<Pedido["tipo"], string> = {
  entrega: "Entrega",
  retirada: "Retirada",
  mesa: "Mesa",
};
const PAGAMENTO: Record<Pedido["pagamento"], string> = {
  pix: "Pix",
  dinheiro: "Dinheiro",
  cartao: "Cartão",
};

/** Texto do pedido para o WhatsApp (negrito com *asteriscos*). */
export function montarMensagem(p: Pedido, codigo: string | null): string {
  const l: string[] = [];
  l.push(codigo ? `*NOVO PEDIDO #${codigo}*` : "*NOVO PEDIDO*");
  l.push("");
  l.push(`*Cliente:* ${p.cliente.nome}`);
  l.push(`*Telefone:* ${p.cliente.telefone}`);
  l.push(`*Tipo:* ${TIPO[p.tipo]}${p.tipo === "mesa" && p.mesa ? ` ${p.mesa}` : ""}`);
  if (p.endereco) {
    const e = p.endereco;
    const rua = `${e.logradouro}, ${e.numero}${e.complemento ? ` (${e.complemento})` : ""}`;
    l.push(`*Endereço:* ${rua} - ${e.bairro}, ${e.cidade} - CEP ${e.cep}`);
  }
  l.push("");
  l.push("*Itens:*");
  for (const i of p.itens) {
    const nome = i.opcao ? `${i.nome} (${i.opcao})` : i.nome;
    l.push(`${i.qtd}x ${nome} - ${formatBRL(i.preco * i.qtd)}`);
    for (const d of i.detalhes ?? []) l.push(`   • ${d}`);
  }
  if (p.observacoes) {
    l.push("");
    l.push(`*Observações:* ${p.observacoes}`);
  }
  l.push("");
  const troco = p.pagamento === "dinheiro" && p.troco ? ` (troco para ${p.troco})` : "";
  l.push(`*Pagamento:* ${PAGAMENTO[p.pagamento]}${troco}`);
  l.push(`Itens: ${formatBRL(p.subtotal)}`);
  if (p.tipo === "entrega") l.push(`Taxa de entrega: ${formatBRL(p.taxaEntrega)}`);
  l.push(`*Total: ${formatBRL(p.total)}*`);
  return l.join("\n");
}

/** Link do WhatsApp da pizzaria com a mensagem pronta (sem telefone configurado, o cliente escolhe o contato). */
export function linkWhatsApp(mensagem: string): string {
  return `https://wa.me/${loja.telefone}?text=${encodeURIComponent(mensagem)}`;
}
