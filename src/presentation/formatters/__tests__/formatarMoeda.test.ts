import { formatarMoeda } from "@/presentation/formatters/formatarMoeda";

const NBSP = String.fromCharCode(160);

describe("formatarMoeda", () => {
  it("converte centavos em reais no formato brasileiro", () => {
    expect(formatarMoeda(1250)).toBe(`R$${NBSP}12,50`);
  });

  it("usa ponto de milhar e sinal de menos", () => {
    expect(formatarMoeda(174000)).toBe(`R$${NBSP}1.740,00`);
    expect(formatarMoeda(-12000)).toBe(`-R$${NBSP}120,00`);
  });
});
