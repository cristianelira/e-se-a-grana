const formatador = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

export function formatarMoeda(centavos: number): string {
  return formatador.format(centavos / 100);
}
