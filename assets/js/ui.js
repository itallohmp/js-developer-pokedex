const TYPES = [
    'normal', 'fire', 'water', 'electric', 'grass', 'ice',
    'fighting', 'poison', 'ground', 'flying', 'psychic', 'bug',
    'rock', 'ghost', 'dragon', 'dark', 'steel', 'fairy',
]

const TYPE_COLORS = {
    normal: '#a4acaf',
    fire: '#fb6c6c',
    water: '#58abf6',
    electric: '#f7c548',
    grass: '#48d0b0',
    ice: '#6fc8e8',
    fighting: '#d3425f',
    poison: '#a46dc9',
    ground: '#cfa45c',
    flying: '#8ba9e6',
    psychic: '#f77ea0',
    bug: '#8cc152',
    rock: '#bba765',
    ghost: '#7c6bb4',
    dragon: '#5e6fe0',
    dark: '#6e6a7a',
    steel: '#5a9aab',
    fairy: '#e88ccf',
}

const typeColor = (type) => TYPE_COLORS[type] || TYPE_COLORS.normal

const SPECIAL_NAMES = {
    'nidoran-f': 'Nidoran ♀',
    'nidoran-m': 'Nidoran ♂',
    'mr-mime': 'Mr. Mime',
    'mime-jr': 'Mime Jr.',
    'mr-rime': 'Mr. Rime',
    farfetchd: "Farfetch'd",
    sirfetchd: "Sirfetch'd",
    'type-null': 'Type: Null',
    'ho-oh': 'Ho-Oh',
    'porygon-z': 'Porygon-Z',
    'jangmo-o': 'Jangmo-o',
    'hakamo-o': 'Hakamo-o',
    'kommo-o': 'Kommo-o',
}

// Formas padrão que a API devolve com sufixo (ex.: "deoxys-normal")
const FORM_SUFFIX = /-(normal|altered|land|plant|incarnate|ordinary|aria|standard|red-striped|shield|average|baile|midday|solo|disguised|amped|full-belly|single-strike|male|zero|family-of-four|green-plumage|curly|two-segment|50)$/

const capitalize = (text) => text.charAt(0).toUpperCase() + text.slice(1)

function formatName(name = '') {
    if (SPECIAL_NAMES[name]) return SPECIAL_NAMES[name]
    return name.replace(FORM_SUFFIX, '').split('-').map(capitalize).join(' ')
}

const formatLabel = (text = '') => text.split('-').map(capitalize).join(' ')

const formatNumber = (id) => `#${String(id).padStart(3, '0')}`

function escapeHtml(value = '') {
    return String(value)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
}

const favorites = {
    key: 'pokedex:favorites',

    all() {
        try {
            return new Set(JSON.parse(localStorage.getItem(this.key)) || [])
        } catch {
            return new Set()
        }
    },

    has(id) {
        return this.all().has(id)
    },

    toggle(id) {
        const set = this.all()
        set.has(id) ? set.delete(id) : set.add(id)
        localStorage.setItem(this.key, JSON.stringify([...set]))
        document.dispatchEvent(new CustomEvent('favorites:change', { detail: { id, active: set.has(id) } }))
        return set.has(id)
    },
}

const icons = {
    back: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5M12 19l-7-7 7-7" /></svg>',
    heart: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5s-7.5-4.6-9.3-9.6C1.5 7.4 3.8 4 7.3 4c2 0 3.4 1.1 4.7 2.8C13.3 5.1 14.7 4 16.7 4c3.5 0 5.8 3.4 4.6 6.9-1.8 5-9.3 9.6-9.3 9.6Z" /></svg>',
    heartSolid: '<svg class="pokemon__fav" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5s-7.5-4.6-9.3-9.6C1.5 7.4 3.8 4 7.3 4c2 0 3.4 1.1 4.7 2.8C13.3 5.1 14.7 4 16.7 4c3.5 0 5.8 3.4 4.6 6.9-1.8 5-9.3 9.6-9.3 9.6Z" /></svg>',
    arrow: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>',
    close: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg>',
}
