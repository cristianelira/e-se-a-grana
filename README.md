# E se a grana? — previsões financeiras pessoais

App mobile para planejar o mês antes de ele acontecer: cadastre o que
vai entrar e sair, acompanhe o que se confirmou e simule
"e se eu tivesse um aumento?" sem mexer nos dados reais.

<!-- GIF de 10 s: cadastrar uma conta → ver no mês → ligar um "E se?" -->

## O que ele faz

- Movimentações recorrentes (todo mês ou em meses escolhidos) e avulsas
- Mês a mês: confirmar, inativar, fechar o mês e levar pendências como atraso
- Simulações "E se?" que podem ser ligadas, comparadas e promovidas a real
- Funciona offline: os dados ficam no aparelho

## Decisões técnicas

Cada decisão tem contexto e consequência em [docs/ADR.md](docs/ADR.md).
As mais interessantes:

- **Regras, não linhas por mês** (ADR-001): o motor calcula cada mês a
  partir das regras; editar uma regra vale "a partir de" um mês para não
  reescrever meses fechados (ADR-011).
- **Dinheiro em centavos inteiros** e meses como `"AAAA-MM"`: sem erro de
  ponto flutuante nem de fuso horário.
- **Clean Architecture**: o domínio é TypeScript puro, sem React,
  testado isoladamente.

## Stack

Expo · React Native · TypeScript strict · Expo Router · WatermelonDB ·
Redux Toolkit · Jest + React Native Testing Library · GitHub Actions · EAS

## Arquitetura

src/
domain/ regras de negócio puras (sem React)
application/ casos de uso + interfaces de repositório
infrastructure/ banco local, monitoramento
presentation/ componentes (Atomic Design), tema, hooks
app/ rotas do Expo Router

## Como rodar

Requisitos: Node LTS e um celular com development build ou emulador.

    npm install
    npx expo run:android

## Testes

    npm test          # unitários e de componente
    npm run check     # typecheck + lint + testes (o mesmo do CI)

## Status

Em desenvolvimento: MVP local (fases 1 a 4). Próximo: simulações no ano.

## Autora

Cristiane Lira — [LinkedIn](https://www.linkedin.com/in/cristiane-lira) · [GitHub](https://github.com/cristianelira)
