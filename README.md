# SteelSalesCalculator

Calculadoras web para o trabalho de vendas de aço na construção civil.
A interface é em português e foi desenhada para ser direta: informar as
medidas do pedido, calcular e imprimir ou revisar o resultado. Os cálculos
recentes ficam salvos no histórico local do navegador.

**Em produção:** https://steelsalescalculator.vercel.app/

## Calculadoras

| Calculadora | O que calcula |
| --- | --- |
| **Sapatas** | Peso da armação a partir de dimensões, quantidade de barras, quantidade de sapatas e bitola. Quantidades ímpares de barras são divididas em barras inteiras cruzando os dois sentidos. |
| **Estribos** | Peso de estribos quadrados, retangulares, triangulares e circulares. |
| **Colunas** | Peso da armação longitudinal e dos estribos a partir do comprimento da coluna, bitola e espaçamento. |
| **Bobininhas** | Peso de bobinas pequenas, com cortes opcionais na largura da bobina. |
| **Dobras Especiais** | Peso de perfis dobrados (UDC, perfil enrijecido, cartola e cantoneira), com desenho cotado da seção no resultado. |
| **Cortes Especiais** | Nesting 2D retangular para cortes especiais em chapa: quantidade de chapas, layout das peças por chapa, aproveitamento, perda, retalhos reaproveitáveis, plano de corte visual e relatório de produção imprimível. Peças com furos vão para o plasma; sem furos, o corte é em guilhotina, com layout compatível com cortes retos de ponta a ponta. Parâmetros de corte são editáveis nas opções avançadas e saem impressos no relatório. |
| **Corte de Perfil W** | Corte unidimensional de perfis W vendidos em barras comerciais de 6 m e 12 m, com modo automático (mistura os comprimentos minimizando o comprimento faturado) ou comprimento fixo. Todo o retalho vai para o cliente. O resultado mostra os padrões de corte, o plano visual proporcional, retalhos, aproveitamento e pesos, e pode ser impresso. |

Há também uma área de **Rotas** para planejamento de rotas de entrega em
mapa, com importação de relatório. Ela carrega sob demanda, separada das
calculadoras.

## Stack

- React 18 e TypeScript
- Vite 6
- Tailwind CSS 4
- React Router 6
- Leaflet / React Leaflet e pdf.js (somente na área de Rotas)
- Ícones Lucide

## Rodando localmente

Requer Node.js 24 (a versão usada no CI; o test runner usa o type stripping
nativo do Node).

```bash
npm ci
npm run dev
```

## Verificações

```bash
npm test        # test runner nativo do Node, tests/*.test.ts
npm run lint    # ESLint, zero warnings permitidos
npm run build   # type-check e build de produção
npm run preview # prévia do build de produção
```

O GitHub Actions roda testes, lint e build em todo pull request e em pushes
para a `master`. A produção é publicada na Vercel a partir da `master`, com
fallback de SPA para as rotas das calculadoras funcionarem como links diretos.

## Autor

- Luís Gabriel V. Barrichello
- [LinkedIn](https://www.linkedin.com/in/luisgabrielbarrichello/)
- [LB.Dev](https://luisbarrichello.dev.br)
