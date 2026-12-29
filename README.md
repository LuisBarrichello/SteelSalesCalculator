## Steel Sales Calculator

O projeto é uma calculado para Vendedores e pessoas interessadas nos calculos de construcao civil, onde as pessoas tendem a ter maior dificuldade de entendimento. O projeto também é para eu conhecer e aprender o básico bootstrap, além disso, praticar meus conhecimentos adiquirido recentemente

## Deploy
- [Steel Sales Calculator](https://steel-sales-calculator.vercel.app/).

### Descrição do projeto
Este projeto consiste em uma aplicação web desenvolvida utilizando React, typescript e bootstrap, que oferece três calculadoras especializadas para facilitar operações relacionadas a aços na construção civil, inicialmente para a Comercial Goldoni.

##### Introdução

### Funcionalidades
 - Calculadora de Bobininhas
   - Permite ao usuário inserir parâmetros como espessura, qualidade do material, presença de cortes, quantidade de cortes, quantidade de metros, e quantidade de bobinas.
   - Utiliza dados pré-carregados de bobinas disponíveis a partir de um arquivo JSON.
   - Realiza cálculos com base nos parâmetros inseridos, exibindo o resultado de forma clara.
   - Permite ao usuário reiniciar o formulário para realizar novos cálculos.
 - Calculadora de Sapatas
   - Permite ao usuário inserir parâmetros como largura, comprimento, altura, quantidade de ferros, quantidade de sapatas e bitola.
   - Calcula o peso total das sapatas com base nas informações fornecidas, levando em consideração a bitola dos estribos.
   - Apresenta o resultado em uma tabela detalhada, incluindo informações sobre cada sapata e o peso total.
   - Fornece opção para refazer o cálculo ou imprimir os resultados.
   - Inclui uma representação visual da montagem das sapatas.
 - Calculadora de Estribos
   - Permite ao usuário inserir parâmetros como forma, quantidade de lados, calibre, comprimentos dos lados e quantidade total.
   - Após o cálculo, exibe o peso total dos estribos, quantidade de estribos por lado e informações detalhadas sobre cada lado.
   - Oferece a opção de refazer o cálculo ou imprimir os resultados.

## Tecnologias
- React
- Typescript
- Bootstrap

## Screenshots
![img](./src/assets/img/screenshots/1710606760935.jpg)
![img](./src/assets/img/screenshots/1710606760267.png)
![img](./src/assets/img/screenshots/1710606760590.png)
![img](./src/assets/img/screenshots/1710606760252.png)
![img](./src/assets/img/screenshots/1710606760677.png)
![img](./src/assets/img/screenshots/1710606760371.png)
![img](./src/assets/img/screenshots/1710606760709.png)
![img](./src/assets/img/screenshots/1710606760044.png)


## Autor
- Luís Gabriel V. Barrichello
- [ Linkedin - Luís Gabriel Barrichello ](https://www.linkedin.com/in/luisgabrielbarrichello/)

## Special cuts calculator (Cortes Especiais)

Rectangular 2D nesting for special plate cuts: sheet count, piece layout
per sheet, utilization, waste, reusable remnants, visual cutting plan and a
printable production report. Sheets are 1200x2000, 1200x3000 and
1200x6000 mm. Pieces with holes go to plasma; without holes, the guillotine
range confirmed by production is 2.00 to 19.00 mm. The layout uses guillotine
bin packing, so it is compatible with straight edge-to-edge cuts; holes and
irregular outlines are not drawn.

Assumptions still to confirm with PCP/production (editable in the UI under
advanced options and printed in the report): kerf, edge margin, whether
90-degree rotation is allowed, minimum reusable remnant size, sheet-size
priority, remnant stock reuse and pricing. Weight uses the company
thickness tables for black/thick plate; checker plate and off-table
thicknesses use a labeled steel-density estimate.

Run the nesting tests with `npm test` (Node's built-in test runner with
type stripping; no extra dependency).

## W-profile cutting calculator (Corte de Perfil W)

One-dimensional cutting-stock calculation for W profiles sold in 6 m and
12 m commercial bars. Sales chooses automatic mode (mixing 6 m and 12 m to
minimize billed length, then bar count), six-meters-only or
twelve-meters-only. Every remnant goes to the client and there is no kerf.
The catalog contains 69 PF I/H A572GR50 profiles shown by description
only (shape, designation and kg/m); internal company codes are not stored
or displayed. The same profile may appear with several lengths in one order;
different profiles are optimized separately and summarized together. The
report shows grouped bar patterns, a proportional visual cut plan,
remnants, utilization and weights, and can be printed.
