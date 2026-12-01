const pokeApi = (() => {
    const BASE_URL = 'https://pokeapi.co/api/v2'
    const MAX_POKEMON = 1025 // Pokédex nacional (Gen 1 a 9)
    const cache = new Map()

    // Toda requisição passa por aqui: cacheia a Promise e descarta em caso de erro
    function getJson(url) {
        if (!cache.has(url)) {
            const request = fetch(url)
                .then((response) => {
                    if (!response.ok) throw new Error(`HTTP ${response.status}`)
                    return response.json()
                })
                .catch((error) => {
                    cache.delete(url)
                    throw error
                })
            cache.set(url, request)
        }
        return cache.get(url)
    }

    const idFromUrl = (url) => Number(url.split('/').filter(Boolean).pop())

    return {
        MAX_POKEMON,
        idFromUrl,

        artworkUrl(id) {
            return `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${id}.png`
        },

        // Lista leve (id + nome) de todos os Pokémon, usada para busca e paginação
        async getIndex() {
            const json = await getJson(`${BASE_URL}/pokemon?offset=0&limit=${MAX_POKEMON}`)
            return json.results.map((item) => ({ id: idFromUrl(item.url), name: item.name }))
        },

        async getPokemon(id) {
            return Pokemon.fromApi(await getJson(`${BASE_URL}/pokemon/${id}`))
        },

        getSpecies(id) {
            return getJson(`${BASE_URL}/pokemon-species/${id}`)
        },

        getEvolutionChain(url) {
            return getJson(url)
        },

        getType(name) {
            return getJson(`${BASE_URL}/type/${name}`)
        },

        async getPokemonIdsByType(name) {
            const type = await this.getType(name)
            return new Set(
                type.pokemon
                    .map((item) => idFromUrl(item.pokemon.url))
                    .filter((id) => id <= MAX_POKEMON)
            )
        },
    }
})()
