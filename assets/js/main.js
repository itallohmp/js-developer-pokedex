const els = {
    list: document.getElementById('pokemonList'),
    search: document.getElementById('searchInput'),
    sentinel: document.getElementById('sentinel'),
    status: document.getElementById('statusMessage'),
    activeFilters: document.getElementById('activeFilters'),
    filterButton: document.getElementById('filterButton'),
    filterBadge: document.getElementById('filterBadge'),
    filterSheet: document.getElementById('filterSheet'),
    typeOptions: document.getElementById('typeOptions'),
    favoritesToggle: document.getElementById('favoritesToggle'),
    backToTop: document.getElementById('backToTop'),
}

const PAGE_SIZE = 24

const state = {
    all: [],
    filtered: [],
    offset: 0,
    query: '',
    type: null,
    favoritesOnly: false,
    token: 0,
}

/* ---------- Cards ---------- */

function convertPokemonToLi({ id, name }) {
    const li = document.createElement('li')
    li.className = 'pokemon is-loading'
    li.dataset.id = id
    li.innerHTML = `
        <a class="pokemon__link" href="#/pokemon/${id}" aria-label="${escapeHtml(formatName(name))}, ${formatNumber(id)}">
            <span class="pokemon__number">${formatNumber(id)}</span>
            ${favorites.has(id) ? icons.heartSolid : ''}
            <h2 class="pokemon__name">${escapeHtml(formatName(name))}</h2>
            <ul class="pokemon__types"></ul>
            <img class="pokemon__img" src="${pokeApi.artworkUrl(id)}" alt="" loading="lazy" decoding="async"
                 onerror="this.remove()">
        </a>
    `
    return li
}

// Busca os tipos e aplica a cor do card assim que o detalhe chega
function hydrateCard(li, id) {
    pokeApi.getPokemon(id)
        .then((pokemon) => {
            li.classList.remove('is-loading')
            li.style.setProperty('--c', typeColor(pokemon.type))
            li.querySelector('.pokemon__types').innerHTML = pokemon.types
                .map((type) => `<li class="pill">${type}</li>`)
                .join('')
        })
        .catch(() => li.classList.remove('is-loading'))
}

function renderNextPage() {
    const page = state.filtered.slice(state.offset, state.offset + PAGE_SIZE)
    const fragment = document.createDocumentFragment()

    page.forEach((entry, index) => {
        const li = convertPokemonToLi(entry)
        li.style.animationDelay = `${Math.min(index, 12) * 25}ms`
        fragment.appendChild(li)
        hydrateCard(li, entry.id)
    })

    els.list.appendChild(fragment)
    state.offset += page.length

    const hasMore = state.offset < state.filtered.length
    els.sentinel.classList.toggle('is-active', hasMore)

    // Se a tela ainda não encheu, carrega mais uma página
    if (hasMore) requestAnimationFrame(fillViewport)
}

function fillViewport() {
    const { top } = els.sentinel.getBoundingClientRect()
    if (top < window.innerHeight + 400 && state.offset < state.filtered.length) renderNextPage()
}

const observer = new IntersectionObserver((entries) => {
    if (entries.some((entry) => entry.isIntersecting)) fillViewport()
}, { rootMargin: '400px 0px' })

observer.observe(els.sentinel)

/* ---------- Filtros ---------- */

function showStatus(html) {
    els.status.innerHTML = html
    els.status.hidden = !html
}

async function applyFilters() {
    const token = ++state.token
    let list = state.all
    const query = state.query.trim().toLowerCase().replace(/^#/, '')

    if (query) {
        if (/^\d+$/.test(query)) {
            const number = String(Number(query))
            list = list.filter((p) => String(p.id).startsWith(number))
        } else {
            const normalized = query.replace(/\s+/g, '-')
            list = list.filter((p) => p.name.includes(normalized) || formatName(p.name).toLowerCase().includes(query))
        }
    }

    if (state.favoritesOnly) {
        const favs = favorites.all()
        list = list.filter((p) => favs.has(p.id))
    }

    if (state.type) {
        try {
            const ids = await pokeApi.getPokemonIdsByType(state.type)
            if (token !== state.token) return
            list = list.filter((p) => ids.has(p.id))
        } catch {
            if (token !== state.token) return
            showStatus('Could not load this type. <br><button type="button" data-retry>Try again</button>')
            els.list.innerHTML = ''
            return
        }
    }

    state.filtered = list
    state.offset = 0
    els.list.innerHTML = ''

    showStatus(list.length ? '' : (state.favoritesOnly && !query && !state.type
        ? 'No favorites yet. Tap the ♥ on a Pokémon to save it here.'
        : 'No Pokémon found.'))

    renderNextPage()
    renderActiveFilters()
}

function renderActiveFilters() {
    const chips = []
    if (state.type) {
        chips.push(`<button class="chip" type="button" data-clear="type" style="--c:${typeColor(state.type)}"
            aria-label="Remove ${state.type} filter">${state.type}${icons.close}</button>`)
    }
    if (state.favoritesOnly) {
        chips.push(`<button class="chip" type="button" data-clear="favorites" style="--c:var(--bad)"
            aria-label="Remove favorites filter">Favorites${icons.close}</button>`)
    }
    els.activeFilters.innerHTML = chips.join('')
    els.filterBadge.hidden = chips.length === 0
}

function renderTypeOptions() {
    const options = [null, ...TYPES].map((type) => `
        <button class="type-option" type="button" role="radio" data-type="${type || ''}"
            aria-checked="${state.type === type}" style="--c:${type ? typeColor(type) : 'var(--text)'}">
            ${type || 'All'}
        </button>
    `)
    els.typeOptions.innerHTML = options.join('')
}

let searchTimer
els.search.addEventListener('input', () => {
    clearTimeout(searchTimer)
    searchTimer = setTimeout(() => {
        state.query = els.search.value
        applyFilters()
    }, 180)
})

els.filterButton.addEventListener('click', () => {
    renderTypeOptions()
    els.favoritesToggle.checked = state.favoritesOnly
    els.filterSheet.showModal()
    document.body.classList.add('no-scroll')
})

els.filterSheet.addEventListener('close', () => document.body.classList.remove('no-scroll'))

els.filterSheet.addEventListener('click', (event) => {
    // Clique no backdrop fecha
    if (event.target === els.filterSheet || event.target.closest('[data-close-sheet]')) {
        els.filterSheet.close()
        return
    }

    const option = event.target.closest('.type-option')
    if (option) {
        state.type = option.dataset.type || null
        renderTypeOptions()
        applyFilters()
        els.filterSheet.close()
    }
})

els.favoritesToggle.addEventListener('change', () => {
    state.favoritesOnly = els.favoritesToggle.checked
    applyFilters()
})

els.activeFilters.addEventListener('click', (event) => {
    const chip = event.target.closest('[data-clear]')
    if (!chip) return
    if (chip.dataset.clear === 'type') state.type = null
    if (chip.dataset.clear === 'favorites') state.favoritesOnly = false
    applyFilters()
})

els.status.addEventListener('click', (event) => {
    if (event.target.closest('[data-retry]')) init()
})

// Atualiza o coração do card quando favorita/desfavorita no detalhe
document.addEventListener('favorites:change', ({ detail }) => {
    const link = els.list.querySelector(`.pokemon[data-id="${detail.id}"] .pokemon__link`)
    if (link) {
        link.querySelector('.pokemon__fav')?.remove()
        if (detail.active) link.querySelector('.pokemon__number').insertAdjacentHTML('afterend', icons.heartSolid)
    }
    if (state.favoritesOnly) applyFilters()
})

/* ---------- Voltar ao topo ---------- */

window.addEventListener('scroll', () => {
    els.backToTop.classList.toggle('is-visible', window.scrollY > 600)
}, { passive: true })

els.backToTop.addEventListener('click', () => window.scrollTo({ top: 0 }))

/* ---------- Rotas (#/pokemon/25) ---------- */

let openedFromList = false

els.list.addEventListener('click', (event) => {
    if (event.target.closest('.pokemon__link')) openedFromList = true
})

function closeDetailRoute() {
    if (openedFromList) {
        openedFromList = false
        history.back()
    } else {
        history.replaceState(null, '', location.pathname + location.search)
        route()
    }
}

function route() {
    const match = location.hash.match(/^#\/pokemon\/(\d+)/)
    if (match) {
        const id = Number(match[1])
        const entry = state.all.find((p) => p.id === id)
        detailView.open(id, entry?.name)
    } else {
        detailView.close()
    }
}

detailView.onRequestClose = closeDetailRoute
window.addEventListener('hashchange', route)

/* ---------- Início ---------- */

async function init() {
    showStatus('')
    els.sentinel.classList.add('is-active')
    try {
        state.all = await pokeApi.getIndex()
        applyFilters()
    } catch {
        els.sentinel.classList.remove('is-active')
        showStatus('Could not reach the PokéAPI. <br><button type="button" data-retry>Try again</button>')
    }
}

route()
init().then(route)
