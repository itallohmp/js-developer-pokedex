class Pokemon {
    number;
    name;
    type;
    types = [];
    photo;
    height;
    weight;
    abilities = [];
    stats = [];
    moves = [];

    static fromApi(detail) {
        const pokemon = new Pokemon()
        pokemon.number = detail.id
        pokemon.name = detail.name

        pokemon.types = [...detail.types]
            .sort((a, b) => a.slot - b.slot)
            .map((typeSlot) => typeSlot.type.name)
        pokemon.type = pokemon.types[0]

        const sprites = detail.sprites || {}
        pokemon.photo = sprites.other?.['official-artwork']?.front_default
            || sprites.other?.dream_world?.front_default
            || sprites.front_default

        pokemon.height = detail.height // decímetros
        pokemon.weight = detail.weight // hectogramas

        pokemon.abilities = detail.abilities.map((item) => ({
            name: item.ability.name,
            hidden: item.is_hidden,
        }))

        pokemon.stats = detail.stats.map((item) => ({
            name: item.stat.name,
            value: item.base_stat,
        }))

        pokemon.moves = detail.moves.map((item) => {
            const details = item.version_group_details
            const levelUp = [...details].reverse().find((d) => d.move_learn_method.name === 'level-up')
            const last = details[details.length - 1]

            return levelUp
                ? { name: item.move.name, method: 'level-up', level: levelUp.level_learned_at }
                : { name: item.move.name, method: last ? last.move_learn_method.name : 'other', level: null }
        })

        return pokemon
    }

    get totalStats() {
        return this.stats.reduce((sum, stat) => sum + stat.value, 0)
    }
}
