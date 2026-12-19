# MBank

Chat financeiro com a assistente virtual **Mia**, para consultar contas, saldos e transações e entender gastos em linguagem simples.

### [▶ Acesse a aplicação online](https://mia-money-companion.lovable.app)

> **Demonstração · Dados fictícios.** Esta versão usa apenas uma amostra local simulada e respostas calculadas no navegador. Ela **não** se conecta a bancos, à Plaid, à Pluggy nem a um modelo de IA em tempo real. A integração bancária é uma evolução futura, descrita em [Próximas evoluções](#próximas-evoluções).

| | |
| --- | --- |
| **Autora** | Marcela Perillo |
| **Contexto** | Projeto DIO: demonstração educacional de Inteligência Artificial, MCP e APIs financeiras |
| **Aplicação publicada** | <https://mia-money-companion.lovable.app> |
| **Etapa atual** | Etapa 1: dados locais fictícios e respostas simuladas |

## Sumário

- [Objetivo](#objetivo)
- [Tecnologias utilizadas](#tecnologias-utilizadas)
- [Funcionalidades implementadas](#funcionalidades-implementadas)
- [Arquitetura da solução](#arquitetura-da-solução)
- [Servidores MCP: Pluggy e Plaid](#servidores-mcp-pluggy-e-plaid)
- [Origem dos dados fictícios](#origem-dos-dados-fictícios)
- [Especificação utilizada](#especificação-utilizada)
- [Melhorias implementadas](#melhorias-implementadas)
- [Execução local](#execução-local)
- [Testes](#testes)
- [Segurança](#segurança)
- [Próximas evoluções](#próximas-evoluções)

## Objetivo

Mostrar, de forma didática, como um assistente financeiro conversacional pode ser construído em etapas:

1. **Etapa 1 (esta versão):** interface completa, regras financeiras e respostas calculadas sobre dados locais fictícios.
2. **Etapas seguintes:** backend, Plaid Sandbox e um modelo de linguagem, sem mudar a interface.

O foco é a conversa com a Mia: a pessoa pergunta em português simples e recebe texto, cartões financeiros e gráficos.

## Tecnologias utilizadas

| Área | Tecnologia |
| --- | --- |
| Framework | [TanStack Start](https://tanstack.com/start) v1 (React 19, TanStack Router, renderização no servidor) |
| Linguagem | TypeScript em modo estrito |
| Build | Vite 8 |
| Estilo | Tailwind CSS v4, com as cores e fontes definidas em `src/styles.css` |
| Componentes | shadcn/ui sobre Radix UI |
| Gráficos | Recharts (barras e rosca) |
| Ícones | Lucide |
| Testes | Vitest e Testing Library |
| Desenvolvimento | [Lovable](https://lovable.dev) |

## Funcionalidades implementadas

**Conversa**

- Saudação inicial da Mia e oito sugestões clicáveis.
- Envio pelo botão ou com `Enter`; `Shift+Enter` quebra a linha.
- Indicador de carregamento enquanto a Mia responde.
- Mensagem de erro amigável com botão "Tentar novamente".
- Menu lateral com histórico, nova conversa e exclusão de conversas. O histórico fica guardado no navegador (`localStorage`).
- Layout para desktop e celular; no celular o menu abre em um painel lateral.

**Consultas financeiras**

- Contas, com tipo e moeda.
- Saldo atual e disponível por conta.
- Dinheiro disponível, dívidas e limite de crédito mostrados separadamente.
- Transações por período (`hoje`, `ontem`, `esta semana`, `últimos N dias`, mês, `dd/mm a dd/mm`) e por conta.
- As cinco transações mais recentes, ou a quantidade pedida.
- Gastos por categoria ou por estabelecimento, maior e menor gasto, recebimentos e pendentes.
- Resumo de entradas e saídas, com gráficos de barras e de rosca.
- Análise dos três principais padrões de gastos.

**Limites desta etapa**

- A Mia identifica a intenção por palavras-chave. Não há modelo de linguagem: perguntas fora do que ela reconhece recebem uma resposta dizendo isso, sem inventar dados.
- Pagamentos e transferências não existem e são recusados na conversa.
- Não há contas de usuário: o histórico vale apenas para o navegador em uso.

### Regras financeiras

| Regra | Como é aplicada |
| --- | --- |
| Valores em USD | Formatados como `US$ 1.234,56`, sem conversão |
| Sinal da Plaid | Valor positivo é saída; negativo é entrada |
| Pendentes | Listadas e somadas à parte; não entram nos totais confirmados |
| Limite de crédito | Nunca é somado ao saldo |
| Transferências internas | Não contam como consumo nem como recebimento |
| Sem invenção | Todo número exibido é calculado a partir dos registros da amostra |

## Arquitetura da solução

```text
Navegador
┌────────────────────────────────────────────────────────────┐
│ Interface do chat          src/components/mbank/           │
│   chat, menu lateral, cartões financeiros, gráficos        │
│        │ pergunta                         ▲ texto + blocos │
│        ▼                                  │                │
│ Mia (respostas simuladas)  src/lib/finance/mia.ts          │
│   reconhece intenção, período, conta, categoria            │
│        │                                  ▲                │
│        ▼                                  │                │
│ Cálculos                   src/lib/finance/analytics.ts    │
│   funções puras, cobertas por testes                       │
│        │                                                   │
│        ▼                                                   │
│ Fonte de dados             src/lib/finance/data-source.ts  │
│   interface FinanceDataSource                              │
│     getAccounts()      espelha POST /accounts/get          │
│     getTransactions()  espelha POST /transactions/get      │
│        │                                                   │
│        ▼                                                   │
│ Amostra local              src/lib/finance/sample-data.ts  │
└────────────────────────────────────────────────────────────┘

Evolução futura (ainda não implementada)

  FinanceDataSource "plaid-sandbox"
        │
        ▼
  Funções de servidor  ──►  Plaid Sandbox
  (chaves só no servidor)   POST /accounts/get
                            POST /transactions/get
```

| Caminho | Responsabilidade |
| --- | --- |
| `src/routes/index.tsx` | Página única do chat |
| `src/components/mbank/` | Interface: chat, menu lateral, cartões e gráficos |
| `src/hooks/use-conversations.ts` | Histórico de conversas no navegador |
| `src/lib/finance/types.ts` | Tipos de conta e transação, no formato da Plaid |
| `src/lib/finance/sample-data.ts` | Contas da Plaid Sandbox e transações simuladas |
| `src/lib/finance/data-source.ts` | Contrato de acesso aos dados e a fonte local |
| `src/lib/finance/analytics.ts` | Regras e cálculos financeiros |
| `src/lib/finance/mia.ts` | Interpretação das perguntas e montagem das respostas |
| `src/test/` | Testes das regras, das respostas e do chat |
| `docs/especificacao.md` | Especificação original do projeto |

Duas decisões sustentam a evolução:

- **A interface e a Mia só leem dados pela interface `FinanceDataSource`.** Trocar a amostra local por uma fonte ligada à Plaid Sandbox não exige mudar o chat.
- **Todo número vem de funções puras em `analytics.ts`.** Nenhum valor é escrito à mão nas respostas, e cada regra tem teste.

## Servidores MCP: Pluggy e Plaid

Os servidores MCP (Model Context Protocol) são ferramentas do **ambiente de desenvolvimento**: permitem que um assistente de IA consulte documentação atualizada e dados de teste enquanto o código é escrito. **A aplicação MBank não se conecta a eles**, e nenhuma chave é necessária para executá-la.

As configurações abaixo seguem a documentação oficial de cada serviço, consultada em dezembro de 2026. Confira as páginas indicadas antes de usar, pois podem mudar.

### Pluggy: documentação de Open Finance no Brasil

Servidor remoto hospedado pela Pluggy, que dá acesso à documentação, à referência da API e ao changelog. Segundo a [documentação da Pluggy](https://docs.pluggy.ai/pt/docs/developer-tools/mcp), não exige instalação nem chave de API para consultar a documentação.

- URL: `https://mcp.pluggy.ai/mcp`
- Transporte: HTTP

No Claude Code:

```bash
claude mcp add --transport http pluggy-docs https://mcp.pluggy.ai/mcp
```

Em clientes configurados por arquivo JSON (o formato exato varia por cliente):

```json
{
  "mcpServers": {
    "pluggy-docs": {
      "type": "http",
      "url": "https://mcp.pluggy.ai/mcp"
    }
  }
}
```

Neste projeto a Pluggy é **referência de documentação** sobre Open Finance brasileiro. Não há integração com a API da Pluggy.

### Plaid: Sandbox

A Plaid mantém dois servidores MCP, descritos em [plaid.com/docs/resources/mcp](https://plaid.com/docs/resources/mcp/):

| Servidor | Uso | Serve para este projeto? |
| --- | --- | --- |
| `mcp-server-plaid` (local, do [AI coding toolkit](https://github.com/plaid/ai-coding-toolkit/blob/main/sandbox/README.md)) | Busca na documentação, geração de dados fictícios, token de acesso da Sandbox e simulação de webhooks | Sim, no desenvolvimento |
| Dashboard MCP (`https://api.dashboard.plaid.com/mcp/`) | Diagnósticos de integrações em Produção | Não: exige acesso de Produção |

Configuração do servidor local, usando **credenciais da Sandbox** obtidas no painel da Plaid em _Developers → Keys_:

```json
{
  "mcpServers": {
    "plaid": {
      "command": "uvx",
      "args": [
        "mcp-server-plaid",
        "--client-id",
        "YOUR_PLAID_CLIENT_ID",
        "--secret",
        "YOUR_PLAID_SECRET"
      ]
    }
  }
}
```

`YOUR_PLAID_CLIENT_ID` e `YOUR_PLAID_SECRET` são marcadores. Substitua-os apenas no seu computador:

- Não envie o arquivo de configuração MCP com valores reais para o GitHub. Adicione-o ao `.gitignore`.
- Use somente credenciais da Sandbox. Nunca use credenciais de Produção em uma demonstração.
- Este repositório não contém nenhuma credencial.

## Origem dos dados fictícios

Todos os dados são fictícios e ficam em `src/lib/finance/sample-data.ts`.

**Contas.** Os quatro exemplos vêm da Plaid Sandbox, com os valores definidos na especificação:

| Conta | Tipo | Saldo ou dívida | Disponível |
| --- | --- | --- | --- |
| Plaid Checking | Depósito | US$ 110,00 | US$ 100,00 |
| Plaid Saving | Depósito | US$ 210,00 | US$ 200,00 |
| Plaid Credit Card | Crédito | Dívida de US$ 410,00 | Não informado |
| Plaid Business Credit Card | Crédito | Dívida de US$ 5.020,00 | Crédito de US$ 4.980,00 |

**Transações.** São 30 lançamentos **criados para esta demonstração**, entre 27/08/2026 e 25/09/2026 (data de referência). Não vieram de nenhuma API. Cobrem alimentação, transporte, compras, lazer, moradia, saúde, recebimentos e transferências internas, com duas compras pendentes.

Observação: as transações foram escritas para exercitar as regras e **não reconciliam** com os saldos das contas, que seguem os valores fixos da Plaid Sandbox.

## Especificação utilizada

O texto completo da especificação está em [`docs/especificacao.md`](docs/especificacao.md). Em resumo:

- **Identidade:** MBank, assistente Mia, português brasileiro, verde profundo com branco e cinza-claro, monograma M.
- **Foco:** conversa com a assistente, com cartões financeiros e gráficos nas respostas.
- **Avisos permanentes:** "Demonstração · Dados fictícios" e o rodapé "Desenvolvido por Marcela Perillo | Projeto DIO".
- **Dados:** contas da Plaid Sandbox e transações locais simuladas, com referência em 25/09/2026.
- **Regras:** as da tabela em [Regras financeiras](#regras-financeiras).
- **Segurança:** começar pela Etapa 1; não pedir credenciais; não implementar pagamentos; não expor chaves; não indicar conexão com APIs ainda não integradas.
- **Arquitetura:** preparada para `POST /accounts/get` e `POST /transactions/get` da Plaid Sandbox.

## Melhorias implementadas

**Melhoria personalizada da especificação**

- Análise dos três principais padrões de gastos: categoria com maior despesa, categoria mais frequente e valor médio das compras.

**Além da especificação**

- Sugestão clicável "Analisar meus padrões de gastos".
- Perguntas por estabelecimento ("Quanto gastei no Uber?"), menor gasto, recebimentos e pendentes.
- Períodos por data ("de 20/09 a 22/09"), por mês e por quantidade de dias, com aviso quando o período fica fora da amostra.
- Resposta específica para limite de crédito, explicando que não é saldo.
- Recusa explícita de pagamentos, transferências e pedidos de senha.
- Exclusão de conversas do histórico.

**Revisão de qualidade**

Correções feitas após a revisão dos critérios de aceite:

- "Quanto gastei hoje?" passou a considerar somente o dia 25/09/2026.
- Perguntas fora do escopo que continham palavras como "devo" ou "dinheiro" deixaram de receber o saldo como resposta.
- Categorias com apenas compras pendentes no período deixaram de aparecer como "US$ 0,00 em 0 compras".
- Perguntar por uma conta específica passou a mostrar o saldo dela.
- No celular, os cartões ocupam a largura da tela, nomes de contas e transações não são mais cortados, e uma conversa nova começa pelo topo.

## Execução local

Pré-requisitos: [Node.js](https://nodejs.org) 20 ou superior e npm. Não é preciso criar arquivo `.env` nem informar chaves.

```bash
git clone <url-do-repositorio>
cd <pasta-do-repositorio>
npm install
npm run dev
```

Abra o endereço exibido no terminal.

| Comando | O que faz |
| --- | --- |
| `npm run dev` | Inicia o servidor de desenvolvimento |
| `npm run build` | Gera a versão de produção |
| `npm test` | Executa os testes |
| `npm run lint` | Verifica o código |

O projeto também funciona com [Bun](https://bun.sh): `bun install` e `bun run dev`.

## Testes

```bash
npm test
```

Os testes em `src/test/` cobrem:

- separação entre disponível, dívida e limite de crédito;
- exclusão de transferências internas e de pendentes dos totais;
- as cinco transações mais recentes, o maior e o menor gasto;
- os três padrões de gastos;
- a resposta de cada sugestão clicável;
- perguntas sem resposta, períodos fora da amostra, pagamentos e senhas;
- a mensagem de erro e o "Tentar novamente" no chat.

## Segurança

- Nenhuma credencial bancária é solicitada.
- Não há pagamentos nem transferências.
- Não há chaves de API no código nem no repositório.
- A interface não indica conexão com APIs que não estão integradas.
- O aviso "Demonstração · Dados fictícios" fica visível em todas as telas.

## Próximas evoluções

Nada desta lista está implementado.

1. **Backend.** Funções de servidor para guardar chaves com segurança e intermediar as chamadas às APIs.
2. **Plaid Sandbox.** Uma segunda implementação de `FinanceDataSource`, chamando `POST /accounts/get` e `POST /transactions/get` pelo servidor.
3. **Modelo de linguagem.** Substituir o reconhecimento por palavras-chave por um modelo que interprete a pergunta e chame os cálculos de `analytics.ts` como ferramentas, para que os números continuem vindo dos registros.
4. **Contas de usuário.** Login e histórico de conversas salvo no servidor, disponível em qualquer dispositivo.
5. **Open Finance brasileiro.** Avaliar a Pluggy como fonte de dados em BRL, a partir da documentação já usada como referência.
6. **Mais análises.** Comparação entre períodos e metas por categoria.

---

Desenvolvido por Marcela Perillo | Projeto DIO
