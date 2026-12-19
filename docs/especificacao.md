# Especificação do MBank

Texto original usado como ponto de partida do desenvolvimento.

```text
Crie uma aplicação web chamada MBank, com um chat
inteligente para consultar contas, saldos e transações
e entender gastos em linguagem simples.

O projeto será uma demonstração educacional de
Inteligência Artificial, MCP e APIs financeiras,
desenvolvida por Marcela Perillo.

IDENTIDADE VISUAL

Nome: MBank
Assistente virtual: Mia
Idioma: Português brasileiro.
Estilo: Banco digital moderno, elegante e intuitivo.
Cores: Verde profundo, branco e cinza-claro.
Logotipo: Monograma M.
Interface responsiva para desktop e celular.

O foco principal deve ser uma conversa com a assistente
financeira, semelhante aos aplicativos bancários modernos.

Exibir permanentemente:
"Demonstração · Dados fictícios"

SAUDAÇÃO INICIAL

"Olá! Sou a Mia, sua assistente financeira do MBank.
O que você quer entender sobre suas finanças hoje?"

SUGESTÕES CLICÁVEIS

- Mostrar minhas contas
- Consultar meus saldos
- Ver minhas últimas transações
- Quanto gastei com alimentação?
- Resumir minhas movimentações
- Qual foi meu maior gasto?
- Mostrar meus gastos por categoria

FUNCIONALIDADES

1. Listar contas, tipos e moedas.
2. Mostrar saldo atual e disponível por conta.
3. Separar dinheiro disponível, dívidas e limites.
4. Listar transações por período e conta.
5. Mostrar as cinco transações mais recentes.
6. Resumir movimentações por categoria.
7. Apresentar gráficos de gastos.
8. Permitir nova conversa e histórico.
9. Responder perguntas em linguagem natural simples.
10. Exibir indicadores de carregamento e mensagens
de erro amigáveis.

DADOS FINANCEIROS FICTÍCIOS

Utilizar os seguintes exemplos da Plaid Sandbox:

Plaid Checking
Saldo: US$ 110,00
Disponível: US$ 100,00

Plaid Saving
Saldo: US$ 210,00
Disponível: US$ 200,00

Plaid Credit Card
Dívida: US$ 410,00
Disponível: Não informado

Plaid Business Credit Card
Dívida: US$ 5.020,00
Crédito disponível: US$ 4.980,00

Criar uma amostra local de transações fictícias,
claramente identificadas como simuladas, incluindo
alimentação, transporte, compras, lazer, moradia,
saúde e recebimentos.

Utilizar a data de referência de 25/09/2026.

REGRAS FINANCEIRAS

- Manter os valores em USD.
- Valores positivos representam saídas na origem Plaid.
- Valores negativos representam entradas.
- Separar transações pendentes das confirmadas.
- Não considerar limites de crédito como saldo.
- Não considerar transferências internas como consumo.
- Calcular todas as respostas com base nos registros
da amostra.
- Não inventar informações durante as respostas.

INTERFACE DO CHAT

- Menu lateral com histórico.
- Botão de nova conversa.
- Campo de mensagem fixo na parte inferior.
- Botão de envio.
- Enter para enviar e Shift+Enter para quebrar linha.
- Balões de conversa modernos.
- Cartões financeiros dentro das respostas.
- Gráficos de barras e rosca por categoria.
- Ícones modernos e animações suaves.

MELHORIA PERSONALIZADA

Implementar uma análise financeira com os três
principais padrões de gastos, destacando a categoria
com maior despesa, a categoria mais frequente e
o valor médio das compras.

SEGURANÇA

Começar exclusivamente pela Etapa 1, com dados locais
fictícios e respostas simuladas.

Não solicitar credenciais bancárias.
Não implementar pagamentos ou transferências.
Não expor chaves de API.
Não indicar conexão ativa com APIs ainda não integradas.

Preparar a arquitetura para uma futura integração
com backend e Plaid Sandbox utilizando os endpoints
POST /accounts/get e POST /transactions/get.

A Pluggy será referência de documentação sobre
Open Finance brasileiro.

Incluir no rodapé:
"Desenvolvido por Marcela Perillo | Projeto DIO"

Entregar uma aplicação funcional, profissional,
visualmente sofisticada e pronta para publicação.
```
