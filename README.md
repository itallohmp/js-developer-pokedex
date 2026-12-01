# Pokédex

Pokédex feita com **HTML, CSS e JavaScript puro**, consumindo a [PokéAPI](https://pokeapi.co/).
Projeto desenvolvido a partir do desafio da **Trilha JS Developer da DIO**, com um novo layout e várias funcionalidades extras.

🔗 **Acesse:** https://itallohmp.github.io/js-developer-pokedex/

## Funcionalidades

- **Lista em cards** coloridos pelo tipo principal do Pokémon, com a Pokébola de fundo
- **Todas as gerações** (1 a 1025) com rolagem infinita
- **Busca** por nome ou número
- **Filtro por tipo** e por **favoritos**
- **Tela de detalhes** com quatro abas:
  - **About** – descrição, espécie, altura, peso, habilidades, gênero, grupos de ovo e treinamento
  - **Base Stats** – barras de atributos e tabela de **fraquezas/resistências** por tipo
  - **Evolution** – cadeia evolutiva com o requisito de cada evolução (nível, item, troca…)
  - **Moves** – golpes aprendidos por nível e demais golpes (TM, ovo, tutor)
- **Favoritos** salvos no navegador (`localStorage`)
- **URL compartilhável** para cada Pokémon (ex.: `#/pokemon/25`)
- **Responsivo / mobile-first**: no celular o detalhe abre em tela cheia; no desktop, como um card centralizado
- Acessível por teclado (abas com setas, `Esc` para fechar) e respeita `prefers-reduced-motion`

## Tecnologias

- HTML5 semântico (`<dialog>`, ARIA)
- CSS3 (Grid, Flexbox, custom properties, media queries)
- JavaScript (ES6+, Fetch API, IntersectionObserver)
- [PokéAPI](https://pokeapi.co/)

## Como rodar localmente

Não precisa de build. Basta servir a pasta com qualquer servidor estático:

```bash
# com Python
python -m http.server 5500

# ou com Node
npx serve .
```

E abra `http://localhost:5500`.

## Estrutura

```
├── index.html
└── assets
    ├── css
    │   ├── global.css     # reset e variáveis
    │   ├── pokedex.css    # lista, busca, filtros
    │   └── detail.css     # tela de detalhes
    ├── img
    └── js
        ├── pokemon-model.js
        ├── poke-api.js    # requisições com cache
        ├── ui.js          # cores, formatação, favoritos
        ├── detail.js      # tela de detalhes e abas
        └── main.js        # lista, busca, filtros e rotas
```

---

Pokémon e todos os nomes relacionados são marcas de Nintendo, Game Freak e The Pokémon Company. Projeto apenas para fins de estudo.
