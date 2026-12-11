# Registro de Decisões de Arquitetura — App Financeiro

> Convenção: um ADR aceito não é reescrito. Quando uma decisão nova muda uma antiga, a antiga ganha uma linha **Status** apontando para a nova.

## ADR-001 — Guardar regra de recorrência, não uma linha por mês
- **Status**: aceito · complementado por ADR-009 (identidade) e ADR-011 (edição)
- **Contexto**: cadastrar uma linha por mês exige atualização manual em massa sempre que um valor recorrente muda.
- **Decisão**: modelar `RegraRecorrencia` como template; `Ocorrencia` é calculada (projetada) a partir dela, não persistida por mês.
- **Consequência**: mudar a regra afeta todos os meses futuros automaticamente; exige um motor de projeção em vez de leitura direta de tabela.

## ADR-002 — Categoria compartilhada entre entrada e saída
- **Status**: aceito · complementado por ADR-014 (categoria com id)
- **Contexto**: a mesma categoria pode ocorrer nos dois sentidos (ex: transporte = vale recebido ou gasto com Uber).
- **Decisão**: `Categoria` é uma lista única, independente do campo `Tipo`.
- **Consequência**: evita duplicar e manter sincronizadas categorias separadas para entrada e saída.

## ADR-003 — Periodicidade por seleção de meses, não enum fixo
- **Status**: aceito
- **Contexto**: recorrências podem ser mensais ou ocorrer em meses específicos e irregulares (ex: mensalidade escolar em fevereiro, julho e novembro).
- **Decisão**: `Periodicidade` é `mensal` ou `variável` com lista explícita de meses (1-12); casos como "semestral" são apenas uma lista de 2 meses.
- **Consequência**: menos lógica de cálculo (sem aritmética modular de intervalos a partir de uma data-base); mais flexível para casos irregulares.

## ADR-004 — Simulação como flag nomeada em vez de Cenário paralelo
- **Status**: aceito
- **Contexto**: o "E se?" precisa comparar hipóteses (ex: aumento salarial) sem duplicar todos os dados reais num container à parte.
- **Decisão**: `Simulacao` é uma entidade nomeada; `RegraRecorrencia`, `Excecao` e `MovimentacaoAvulsa` carregam um `simulacaoId` opcional. Sem o campo = dado real. Várias simulações podem coexistir e ser ativadas independentemente.
- **Consequência**: elimina a necessidade de um `Cenario` contêiner com cópias de dados; o motor recebe a lista de simulações ativas como parâmetro na hora de gerar as ocorrências.

## ADR-005 — Promoção de simulação para real sem manter histórico
- **Status**: aceito · complementado por ADR-020 (destino da regra na promoção)
- **Contexto**: quando uma simulação se confirma (ex: o aumento realmente aconteceu), é preciso decidir como ela vira dado real.
- **Decisão**: remover o `simulacaoId` do registro existente, sem criar um novo registro nem guardar histórico de que aquilo já foi simulação.
- **Consequência**: implementação simples; se no futuro for necessário histórico de simulações confirmadas, essa decisão precisará ser revisada.

## ADR-006 — Fechamento do mês é separado da confirmação por ocorrência
- **Status**: aceito · formato da entidade alterado por ADR-013 (`CicloMes`)
- **Contexto**: uma ocorrência pode continuar `previsto` mesmo depois que o usuário decide encerrar o mês.
- **Decisão**: `FechamentoMes` é uma entidade própria por mês (`aberto`/`fechado`), distinta do `StatusConfirmacao` de cada `Ocorrencia`.
- **Consequência**: o saldo final de um mês pode ser calculado e congelado mesmo com pendências não resolvidas.

## ADR-007 — Ocorrências não confirmadas viram atraso no mês seguinte
- **Status**: aceito · regra de atraso de atraso em ADR-016
- **Contexto**: ao fechar o mês, ocorrências previstas e não confirmadas não podem simplesmente desaparecer do controle; o saldo — inclusive negativo — também precisa seguir para o mês seguinte.
- **Decisão**: `fecharMes` gera uma lista de `Atraso` a partir das ocorrências reais não confirmadas; o saldo final (`saldoFinalCentavos`), positivo ou negativo, sempre alimenta o saldo inicial do mês seguinte.
- **Consequência**: nenhuma pendência é perdida silenciosamente; o motor do mês seguinte precisa receber os atrasos do mês anterior como entrada.

## ADR-008 — Exceção pode ser hipotética (ligada a uma simulação)
- **Status**: aceito
- **Contexto**: é útil simular um ajuste pontual sobre uma regra REAL (ex: "e se eu pagasse R$100 a mais nas aulas de inglês esse mês?"), sem transformar a regra inteira numa simulação.
- **Decisão**: `Excecao` também aceita `simulacaoId` opcional, seguindo o mesmo padrão já usado em `RegraRecorrencia` e `MovimentacaoAvulsa`.
- **Consequência**: cobre esse caso sem duplicar a regra real como uma regra de simulação inteira.

---

## ADR-009 — Identidade da ocorrência por chave composta
- **Status**: aceito
- **Contexto**: a ocorrência não é persistida (ADR-001), então não tem id gerado. Mesmo assim, outras entidades precisam apontar para ela: a resolução ("o aluguel de fevereiro foi pago") e o atraso ("veio da internet de janeiro"). Antes, `Atraso.ocorrenciaOrigemId` apontava para um id que não existia.
- **Decisão**: a identidade é `ChaveOcorrencia = "<origem>:<origemId>:<AAAA-MM>"` (ex: `regra:abc123:2026-02`). O motor monta a chave sempre do mesmo jeito (`chaveOcorrencia()`), e tudo que referencia uma ocorrência usa essa chave.
- **Consequência**: a identidade é determinística — recalcular a projeção mil vezes gera sempre a mesma chave, então as referências nunca quebram. O custo: se uma regra mudar de id, as chaves mudam junto. Por isso a edição de regra (ADR-011) precisa migrar exceções e resoluções.

## ADR-010 — Resolução da ocorrência separada da exceção
- **Status**: aceito · ADR-019 permite inativação em mês não iniciado
- **Contexto**: o status "confirmado" precisa ser persistido, mas a ocorrência não é. `Excecao` não serve: só aceita `regraId` (avulsas, atrasos e ajustes também precisam de status) e trata de **previsão**, não de **realidade**. Além disso, "inativar neste mês" significa perdoar a ocorrência: ela foi resolvida sem passar pelo saldo (ex: a conta foi paga por terceiros).
- **Decisão**: entidade `Resolucao`, identificada pela `ChaveOcorrencia`, com dois tipos:
  - `confirmada` — entrou/saiu do saldo; aceita `valorRealCentavos` quando o valor real difere do previsto.
  - `inativada` — perdão: não entra no saldo e não vira atraso no fechamento; aceita `motivo`.
  
  Sem resolução, a ocorrência é `previsto`. O status (`StatusOcorrencia`) é derivado, nunca armazenado. Só ocorrências **reais** de meses **abertos** aceitam resolução.
  
  Diferença entre os dois mecanismos que tiram uma ocorrência do saldo:
  | | `Excecao.cancelada` | `Resolucao` inativada |
  |---|---|---|
  | Quando | Antes (planejamento) | Depois (aconteceu) |
  | Na tela | Não aparece | Aparece riscada |
  | Pode ser hipotética | Sim | Não |
  | Origens | Só regra | Regra, avulsa, atraso |
- **Consequência**: previsto × realizado fica comparável por ocorrência (valor previsto + valor real). Uma inativação nunca é confundida com uma pendência esquecida.

## ADR-011 — Edição de regra vale a partir de um mês; mês fechado é imutável
- **Status**: aceito · complementa ADR-001
- **Contexto**: como as ocorrências são recalculadas a cada leitura, editar uma regra (ex: aluguel de R$ 1.200 para R$ 1.300) também mudaria meses já fechados, e a lista de um mês fechado deixaria de bater com o saldo congelado. Apagar uma regra teria o mesmo efeito: o histórico sumiria.
- **Decisão**:
  - Editar pergunta "a partir de qual mês?" (padrão "este e os seguintes"). A regra atual é encerrada (`ativaAte` = mês anterior) e nasce uma nova versão (`ativaDesde` = mês escolhido, `regraAnteriorId` = antiga). O mês escolhido precisa ser ≥ o primeiro mês não fechado.
  - Exceções e resoluções da regra antiga em meses ≥ o mês escolhido são migradas para a nova versão (chave recalculada).
  - Excluir uma regra = encerrar (`ativaAte`). Exclusão física só se a regra nunca gerou ocorrência em mês fechado.
  - Mês fechado não aceita criação, edição ou remoção de exceção, avulsa ou resolução.
- **Consequência**: o histórico fica estável sem guardar snapshots de ocorrências — a projeção continua pura. A listagem de movimentações mostra só a versão vigente de cada regra (a cadeia `regraAnteriorId` permite exibir o histórico depois, se quiser).

## ADR-012 — Fórmula do saldo congelado e da projeção encadeada
- **Status**: aceito · complementa ADR-007
- **Contexto**: a assinatura de `fecharMes` dizia "previsto + confirmado, a definir". Incluir previstas não resolvidas no saldo congelado conta o mesmo valor duas vezes: elas entram no saldo e de novo no mês seguinte, como atraso.
- **Decisão**:
  - **Saldo congelado** (fechamento) = saldo inicial + Σ entradas confirmadas − Σ saídas confirmadas (usando o valor real quando houver; inclui o ajuste de saldo). Previstas, inativadas e simulações ficam de fora.
  - **Previstas não resolvidas** viram `Atraso` no mês seguinte.
  - **Mês aberto**: saldo final previsto = saldo inicial + tudo que não está inativo (com simulações ativas, se houver). Saldo real até agora = saldo inicial + confirmadas.
  - **Meses não iniciados (projeção)**: o saldo inicial é o saldo final previsto do mês anterior. Não se projetam atrasos para eles — as pendências do mês anterior já estão no saldo previsto dele.
- **Consequência**: nenhuma pendência é contada duas vezes; o saldo congelado é sempre dinheiro real.

## ADR-013 — Abertura do mês com saldo informado; diferença vira ajuste
- **Status**: aceito · altera o formato da entidade do ADR-006
- **Contexto**: o saldo calculado pode não bater com o saldo real do banco (um gasto esquecido, um rendimento). O usuário precisa informar o saldo atual ao iniciar o mês. No primeiro mês de uso não existe mês anterior.
- **Decisão**:
  - Iniciar um mês exige informar o saldo atual (`AberturaMes.saldoInformadoCentavos`). A tela pré-preenche com o saldo congelado do mês anterior.
  - Se o valor informado for diferente, o motor gera uma ocorrência `origem: 'ajuste'`, já `confirmada`, dia 1, categoria de sistema "Ajuste de saldo", entrada ou saída conforme o sinal da diferença. Ela não aceita resolução nem exceção.
  - O ajuste é **calculado** (informado − herdado), não gravado como avulsa: se o mês anterior for reaberto e fechado com outro saldo, o ajuste se corrige sozinho e o saldo informado (que é o real) se mantém.
  - Primeiro mês de uso: o valor informado é o saldo inicial, sem ajuste.
  - Só se inicia o mês N se N−1 estiver fechado (ou se N for o primeiro mês).
  - A entidade passa a ser `CicloMes { abertura, fechamento? }`. A situação (`nao-iniciado`/`aberto`/`fechado`) é derivada da presença dos campos, não armazenada. Isso torna impossível um mês "fechado" sem saldo final.
- **Consequência**: o saldo do app sempre parte do saldo real do banco, e a divergência fica visível como um lançamento, em vez de sumir.

## ADR-014 — Categoria como entidade com id
- **Status**: aceito · complementa ADR-002
- **Contexto**: a lista era uma union fixa no TypeScript, e telas e tipos divergiam (7 × 10 categorias). Cadastrar categorias não entra agora, mas vai entrar; com union fixa, cada categoria nova exigiria uma nova versão do app e uma migração de dados.
- **Decisão**: `Categoria { id, nome, sistema, arquivada? }`, com todo o resto do modelo referenciando `categoriaId`. Lista inicial `CATEGORIAS_PADRAO` com ids fixos (`cat-salario`…), iguais em toda instalação. Categorias de sistema (ex: `cat-ajuste-saldo`) não aparecem na escolha do cadastro. A lista padrão segue as telas, com Alimentação incluída; Freelance fica coberto por "Renda extra".
- **Consequência**: liberar o cadastro de categorias no futuro não muda nenhum outro tipo. Categoria com uso nunca é apagada, só arquivada.

## ADR-015 — Reabertura de mês
- **Status**: aceito
- **Contexto**: a tela do mês permite reabrir um mês fechado, mas o fechamento gerou atrasos e alimentou o saldo do mês seguinte.
- **Decisão**:
  - Só o **último mês fechado** pode ser reaberto.
  - Bloqueado se algum atraso gerado por ele já tiver resolução no mês seguinte (a mensagem diz qual).
  - Reabrir remove o `fechamento` (e, com ele, os atrasos gerados). A abertura do mês seguinte, se existir, é mantida, mas ele fica somente leitura até o anterior ser fechado de novo. Ao fechar de novo, o ajuste do mês seguinte é recalculado (ADR-013).
- **Consequência**: não existe estado em que um atraso resolvido aponte para um fechamento desfeito.

## ADR-016 — Regras de calendário e de atraso
- **Status**: aceito · resolve a questão em aberto sobre atraso de atraso
- **Decisão**:
  - **Dia inexistente**: dia efetivo = min(dia, último dia do mês). Dia 31 em fevereiro = 28 (ou 29).
  - **Atraso e ajuste** ocorrem no dia 1 do mês: já estão vencidos ou valem quando o mês começa.
  - **Atraso de atraso**: empilha sem limite. Cada novo `Atraso` herda o `pendenteDesde` do primeiro, para a tela mostrar "pendente desde jan". Avisos para atraso antigo ficam para depois do MVP.
  - **Periodicidade variável**: lista de 1 a 12 meses, sem repetição. A tela já bloqueia lista vazia.
- **Consequência**: o motor nunca gera uma data inválida, e uma pendência antiga não perde a origem.

## ADR-017 — Stack: Expo com development build
- **Status**: aceito
- **Contexto**: app mobile em React Native. O WatermelonDB é módulo nativo e não roda no Expo Go.
- **Decisão**: Expo (Expo Router, TypeScript strict) com development build (`expo run:android` / EAS Build) desde o início.
- **Consequência**: as ferramentas do Expo (EAS Build/Update/Submit, config plugins) ficam disponíveis, com o custo de um build nativo para rodar no aparelho.

## ADR-018 — MVP só local, sem login
- **Status**: aceito
- **Contexto**: o valor do app está no motor de previsão e no "E se?", não na sincronização. Backend e login no início atrasariam a parte central.
- **Decisão**: persistência local (WatermelonDB) como fonte da verdade, sem conta e sem sincronização no MVP. O acesso a dados passa por interfaces de repositório, para trocar ou adicionar sincronização depois (Node + MySQL ou Firestore) sem mexer no domínio.
- **Consequência**: trocar de aparelho perde os dados até existir sincronização ou exportação.

## ADR-019 — Pagamento antecipado = avulsa no mês atual + inativação no mês futuro
- **Status**: aceito · altera a restrição de mês do ADR-010
- **Contexto**: às vezes se paga hoje algo previsto para um mês ainda não iniciado (ex: pagar em fevereiro o IPVA de março). O ADR-010 só aceitava resolução em mês aberto, e confirmar uma ocorrência futura faria o dinheiro sair do saldo do mês errado.
- **Decisão**:
  - O pagamento vira uma **avulsa confirmada no mês atual**, porque é nele que o dinheiro de fato sai.
  - A ocorrência do mês futuro é **inativada** com o motivo "pago antecipadamente", para não ser cobrada de novo.
  - Para isso, a inativação passa a ser permitida também em meses **não iniciados**. A confirmação continua permitida só em mês aberto.
- **Consequência**:
  - Sem entidade nova: dois mecanismos que já existem resolvem o caso, e o saldo de cada mês continua refletindo o que aconteceu nele.
  - O vínculo entre a avulsa e a inativação fica só no texto do motivo. Se um dia for preciso rastrear isso, entra um campo de referência.
  - Como a resolução fica guardada pela chave, a edição de regra (ADR-011) já migra essa inativação se a regra mudar antes do mês chegar.

## ADR-020 — Promoção de simulação pergunta o destino da regra
- **Status**: aceito · complementa ADR-005
- **Contexto**: uma regra simulada muitas vezes é a versão nova de uma regra real (ex: "Aumento +R$ 600" mexe no "Salário"; "Parcela do carro novo" substitui a do carro atual). Encerrar a regra real automaticamente exigiria vincular as duas desde a criação da simulação, o que complica o cadastro.
- **Decisão**: ao confirmar que um "E se?" virou real, o app pergunta o destino de cada **regra** da simulação:
  - **Criar nova**: a regra só perde o `simulacaoId` (comportamento do ADR-005).
  - **Substituir uma existente**: a regra real escolhida é encerrada (`ativaAte` = mês anterior ao início) e a simulada vira real a partir do mês de início.
  - **Adicionar a uma existente**: o valor simulado é somado à regra real escolhida, que ganha uma nova versão (ADR-011) a partir do mês de início. A regra simulada é removida. Periodicidade, dia e categoria continuam os da regra existente. A tela mostra isso no resumo antes de confirmar.
  
  Regras gerais:
  - Só aparecem para escolha regras reais vigentes do **mesmo tipo** (entrada com entrada, saída com saída).
  - Mês de início = o maior entre o `ativaDesde` da regra simulada e o primeiro mês não fechado (pode ser ajustado na tela).
  - Avulsas e exceções da simulação são promovidas como no ADR-005 (só perdem o `simulacaoId`). Se uma exceção promovida cair na mesma regra e mês de uma exceção real, a promovida substitui a real.
  - A função de promoção é pura: recebe a simulação e as escolhas e devolve um conjunto de mudanças (criar/atualizar/remover). Quem grava é o repositório.
- **Consequência**: o vínculo entre a simulação e a regra real é decidido no fim, quando o usuário sabe o que aconteceu, e não no cadastro. O histórico da regra real fica correto pela cadeia de versões. O ADR-005 continua valendo para o caso "criar nova".

---

## Escopo do MVP

**Entra no MVP**
- Cadastro de regra (todo mês / meses certos) e de avulsa, com categoria da lista padrão.
- Motor de projeção completo, já com `simulacoesAtivas` (é um filtro, custo baixo).
- Abertura do mês com saldo informado e ajuste.
- Tela do mês: confirmar (com valor real), inativar, adicionar avulsa, fechar o mês.
- Simulações básicas: marcar uma regra/avulsa como "E se?" e ativar/desativar na tela do mês.
- Home com resumo.
- Listagem de movimentações; edição de regra "a partir de qual mês".

**Depois do MVP**
- Visão anual e comparação de simulações no ano.
- Promoção de simulação para real, com escolha de destino (ADR-005, ADR-020).
- Atalho "Pagar antecipado" que faz os dois passos do ADR-019 de uma vez. No MVP, isso já dá para fazer manualmente.
- Reabertura de mês (ADR-015).
- Telas de exceção de valor/dia num mês e de exceção hipotética (ADR-008) — o motor já suporta.
- Cadastro de categorias pelo usuário (ADR-014).
- Avisos para atraso antigo; sincronização/backend.

---

## Questões em aberto
- Nenhuma no momento. (Pagamento antecipado → ADR-019; promoção × versões de regra → ADR-020.)
