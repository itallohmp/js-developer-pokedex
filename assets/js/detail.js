const detailView = (() => {
    const dialog = document.getElementById('detail')
    const themeMeta = document.querySelector('meta[name="theme-color"]')
    const defaultTheme = themeMeta.content

    const TABS = [
        { id: 'about', label: 'About' },
        { id: 'stats', label: 'Base Stats' },
        { id: 'evolution', label: 'Evolution' },
        { id: 'moves', label: 'Moves' },
    ]

    const STAT_LABELS = {
        hp: 'HP',
        attack: 'Attack',
        defense: 'Defense',
        'special-attack': 'Sp. Atk',
        'special-defense': 'Sp. Def',
        speed: 'Speed',
    }

    const MOVE_METHODS = { machine: 'TM', egg: 'Egg', tutor: 'Tutor' }

    let current = null // { id, tab, data }
    let token = 0
    let closing = false

    const api = { open, close, onRequestClose: null }

    /* ---------- Dados ---------- */

    function getData() {
        if (!current.data) {
            const id = current.id
            current.data = Promise.all([pokeApi.getPokemon(id), pokeApi.getSpecies(id)])
            current.data.catch(() => {
                if (current && current.id === id) current.data = null
            })
        }
        return current.data
    }

    const englishOf = (entries = []) => entries.filter((entry) => entry.language.name === 'en')

    /* ---------- Abrir / fechar ---------- */

    function open(id, name) {
        if (current && current.id === id && dialog.open) return

        const keepTab = dialog.open && current ? current.tab : 'about'
        const myToken = ++token
        closing = false
        current = { id, tab: keepTab, data: null }

        renderShell(id, name)

        if (!dialog.open) {
            dialog.showModal()
            document.body.classList.add('no-scroll')
        }

        getData()
            .then(([pokemon, species]) => {
                if (myToken === token) fillHero(pokemon, species)
            })
            .catch(() => {})

        renderTab(current.tab)
    }

    function close() {
        if (!dialog.open) return
        token++
        current = null
        dialog.close()
    }

    function requestClose() {
        if (closing) return
        closing = true
        if (api.onRequestClose) api.onRequestClose()
        else close()
    }

    /* ---------- Render ---------- */

    function renderShell(id, name) {
        const isFav = favorites.has(id)
        dialog.style.removeProperty('--c')
        dialog.setAttribute('aria-label', name ? formatName(name) : 'Pokémon details')

        dialog.innerHTML = `
            <div class="detail__scroll">
                <header class="detail__hero">
                    <div class="detail__bar">
                        <button class="detail__icon" type="button" data-action="close" aria-label="Back to list">${icons.back}</button>
                        <button class="detail__icon" type="button" data-action="favorite"
                            aria-pressed="${isFav}" aria-label="${isFav ? 'Remove from favorites' : 'Add to favorites'}">${icons.heart}</button>
                    </div>
                    <div class="detail__title">
                        <h2 class="detail__name">${name ? escapeHtml(formatName(name)) : '&nbsp;'}</h2>
                        <span class="detail__number">${formatNumber(id)}</span>
                    </div>
                    <div class="detail__meta">
                        <ul class="detail__types"></ul>
                        <span class="detail__genus"></span>
                    </div>
                    <div class="detail__art">
                        <img src="${pokeApi.artworkUrl(id)}" alt="${name ? escapeHtml(formatName(name)) : ''}">
                    </div>
                </header>

                <section class="detail__panel">
                    <div class="tabs" role="tablist" aria-label="Pokémon information">
                        ${TABS.map((tab) => `
                            <button class="tab" type="button" role="tab" id="tab-${tab.id}" data-tab="${tab.id}"
                                aria-controls="tabpanel" aria-selected="false" tabindex="-1">${tab.label}</button>
                        `).join('')}
                    </div>
                    <div class="tabpanel" id="tabpanel" role="tabpanel" tabindex="0"></div>
                </section>
            </div>
        `
    }

    function fillHero(pokemon, species) {
        const color = typeColor(pokemon.type)
        const name = formatName(species.name || pokemon.name)
        const genus = englishOf(species.genera)[0]?.genus || ''

        dialog.style.setProperty('--c', color)
        dialog.setAttribute('aria-label', name)
        themeMeta.content = color

        dialog.querySelector('.detail__name').textContent = name
        dialog.querySelector('.detail__types').innerHTML = pokemon.types
            .map((type) => `<li class="pill">${type}</li>`)
            .join('')
        dialog.querySelector('.detail__genus').textContent = genus

        const img = dialog.querySelector('.detail__art img')
        img.alt = name
        if (pokemon.photo && img.naturalWidth === 0) img.src = pokemon.photo
    }

    async function renderTab(tabId) {
        current.tab = tabId
        const myToken = token

        dialog.querySelectorAll('.tab').forEach((tab) => {
            const selected = tab.dataset.tab === tabId
            tab.setAttribute('aria-selected', selected)
            tab.tabIndex = selected ? 0 : -1
        })

        const panel = dialog.querySelector('#tabpanel')
        panel.setAttribute('aria-labelledby', `tab-${tabId}`)
        panel.innerHTML = '<div class="skeleton" aria-label="Loading"><span></span><span></span><span></span><span></span><span></span></div>'

        try {
            const html = await renderers[tabId]()
            if (myToken !== token || current.tab !== tabId) return
            panel.innerHTML = html
        } catch {
            if (myToken !== token || current.tab !== tabId) return
            panel.innerHTML = `
                <div class="panel-error">
                    Could not load this information.<br>
                    <button type="button" data-action="retry">Try again</button>
                </div>
            `
        }
    }

    /* ---------- Abas ---------- */

    function formatHeight(decimeters) {
        const meters = decimeters / 10
        const totalInches = meters * 39.3701
        const feet = Math.floor(totalInches / 12)
        const inches = (totalInches - feet * 12).toFixed(1)
        return `${feet}'${inches}" (${meters.toFixed(2)} m)`
    }

    function formatWeight(hectograms) {
        const kg = hectograms / 10
        const lbs = kg * 2.20462
        return `${lbs.toFixed(1)} lbs (${kg.toFixed(1)} kg)`
    }

    const percent = (value) => `${Number(value.toFixed(1))}%`

    function formatGender(rate) {
        if (rate === -1) return 'Genderless'
        const female = (rate / 8) * 100
        return `
            <span class="gender">
                <span class="gender__male">♂ ${percent(100 - female)}</span>
                <span class="gender__female">♀ ${percent(female)}</span>
            </span>
        `
    }

    function multiplierLabel(value) {
        const labels = { 0: '0', 0.25: '¼', 0.5: '½', 1: '1', 2: '2', 4: '4' }
        return `${labels[value] ?? value}×`
    }

    async function typeDefenses(types) {
        const typeData = await Promise.all(types.map((type) => pokeApi.getType(type)))
        const multipliers = Object.fromEntries(TYPES.map((type) => [type, 1]))

        typeData.forEach(({ damage_relations: relations }) => {
            const apply = (list, factor) => list.forEach(({ name }) => {
                if (name in multipliers) multipliers[name] *= factor
            })
            apply(relations.double_damage_from, 2)
            apply(relations.half_damage_from, 0.5)
            apply(relations.no_damage_from, 0)
        })

        return multipliers
    }

    function stageLink(species) {
        const id = pokeApi.idFromUrl(species.url)
        const name = escapeHtml(formatName(species.name))
        const inner = `
            <span class="evo-poke__img"><img src="${pokeApi.artworkUrl(id)}" alt="" loading="lazy"></span>
            <span>${name}</span>
        `
        if (id === current.id) return `<div class="evo-poke" aria-current="page"><strong>${inner}</strong></div>`
        if (id > pokeApi.MAX_POKEMON) return `<div class="evo-poke">${inner}</div>`
        return `<a class="evo-poke" href="#/pokemon/${id}" data-evo>${inner}</a>`
    }

    function evolutionTrigger(details = []) {
        const d = details[0]
        if (!d) return ''

        const parts = []
        const trigger = d.trigger?.name
        if (d.min_level) parts.push(`Lvl ${d.min_level}`)
        if (trigger === 'use-item' && d.item) parts.push(formatLabel(d.item.name))
        if (trigger === 'trade') parts.push('Trade')
        if (d.held_item) parts.push(`holding ${formatLabel(d.held_item.name)}`)
        if (d.min_happiness) parts.push('Friendship')
        if (d.min_affection) parts.push('Affection')
        if (d.known_move) parts.push(`knowing ${formatLabel(d.known_move.name)}`)
        if (d.known_move_type) parts.push(`knowing a ${d.known_move_type.name} move`)
        if (d.location) parts.push(`at ${formatLabel(d.location.name)}`)
        if (d.time_of_day) parts.push(`(${d.time_of_day})`)
        if (!parts.length && trigger) parts.push(formatLabel(trigger))

        return escapeHtml(parts.join(' '))
    }

    const renderers = {
        async about() {
            const [pokemon, species] = await getData()

            const flavor = englishOf(species.flavor_text_entries).pop()?.flavor_text
                .replace(/[\f\n\r­]+/g, ' ') || ''
            const genus = (englishOf(species.genera)[0]?.genus || '—').replace(/\s*Pokémon$/, '')
            const abilities = pokemon.abilities
                .map((a) => `${formatLabel(a.name)}${a.hidden ? ' <span class="muted-text">(hidden)</span>' : ''}`)
                .join(', ')
            const eggGroups = species.egg_groups
                .map((g) => (g.name === 'no-eggs' ? 'Undiscovered' : formatLabel(g.name)))
                .join(', ') || '—'

            return `
                ${flavor ? `<p class="flavor">${escapeHtml(flavor)}</p>` : ''}
                <dl class="rows">
                    <dt>Species</dt><dd>${escapeHtml(genus)}</dd>
                    <dt>Height</dt><dd>${formatHeight(pokemon.height)}</dd>
                    <dt>Weight</dt><dd>${formatWeight(pokemon.weight)}</dd>
                    <dt>Abilities</dt><dd>${abilities}</dd>
                </dl>

                <h3 class="section-title">Breeding</h3>
                <dl class="rows">
                    <dt>Gender</dt><dd>${formatGender(species.gender_rate)}</dd>
                    <dt>Egg Groups</dt><dd>${eggGroups}</dd>
                    <dt>Egg Cycle</dt><dd>${species.hatch_counter ?? '—'} cycles</dd>
                </dl>

                <h3 class="section-title">Training</h3>
                <dl class="rows">
                    <dt>Catch Rate</dt><dd>${species.capture_rate}</dd>
                    <dt>Base Friendship</dt><dd>${species.base_happiness ?? '—'}</dd>
                    <dt>Growth Rate</dt><dd>${formatLabel(species.growth_rate?.name || '—')}</dd>
                </dl>
            `
        },

        async stats() {
            const [pokemon, species] = await getData()
            const name = escapeHtml(formatName(species.name))

            const bar = (value, max) => {
                const width = Math.min(value / max, 1) * 100
                const color = value / max >= 50 / 120 ? 'var(--good)' : 'var(--bad)'
                return `<dd><div class="stats__bar"><span style="--w:${width}%;--bar:${color}"></span></div></dd>`
            }

            const rows = pokemon.stats.map((stat) => `
                <dt>${STAT_LABELS[stat.name] || formatLabel(stat.name)}</dt>
                <dd>${stat.value}</dd>
                ${bar(stat.value, 120)}
            `).join('')

            let defensesHtml
            try {
                const multipliers = await typeDefenses(pokemon.types)
                defensesHtml = `
                    <div class="defenses">
                        ${TYPES.map((type) => {
                            const value = multipliers[type]
                            const state = value > 1 ? 'is-weak' : value < 1 ? 'is-resist' : 'is-neutral'
                            return `
                                <div class="defense ${state}" title="${formatLabel(type)}: ${multiplierLabel(value)} damage">
                                    <span class="defense__type" style="--c:${typeColor(type)}">${type.slice(0, 3)}</span>
                                    <span class="defense__value">${multiplierLabel(value)}</span>
                                </div>
                            `
                        }).join('')}
                    </div>
                `
            } catch {
                defensesHtml = '<p class="muted-text">Could not load type data.</p>'
            }

            return `
                <dl class="stats">
                    ${rows}
                    <dt>Total</dt>
                    <dd>${pokemon.totalStats}</dd>
                    ${bar(pokemon.totalStats, 600 * 1.2)}
                </dl>

                <h3 class="section-title">Type defenses</h3>
                <p class="muted-text">The effectiveness of each type on ${name}.</p>
                ${defensesHtml}
            `
        },

        async evolution() {
            const [, species] = await getData()
            const name = escapeHtml(formatName(species.name))
            if (!species.evolution_chain) return `<p class="muted-text">${name} does not evolve.</p>`

            const { chain } = await pokeApi.getEvolutionChain(species.evolution_chain.url)
            const steps = []
            const walk = (node) => node.evolves_to.forEach((next) => {
                steps.push({ from: node.species, to: next.species, details: next.evolution_details })
                walk(next)
            })
            walk(chain)

            if (!steps.length) return `<p class="muted-text">${name} does not evolve.</p>`

            return `
                <h3 class="section-title" style="margin-top:0">Evolution Chain</h3>
                <div class="evolution">
                    ${steps.map((step) => `
                        <div class="evo-row">
                            ${stageLink(step.from)}
                            <span class="evo-arrow">${icons.arrow}${evolutionTrigger(step.details)}</span>
                            ${stageLink(step.to)}
                        </div>
                    `).join('')}
                </div>
            `
        },

        async moves() {
            const [pokemon] = await getData()
            if (!pokemon.moves.length) return '<p class="muted-text">No moves recorded.</p>'

            const byName = (a, b) => a.name.localeCompare(b.name)
            const levelUp = pokemon.moves
                .filter((m) => m.method === 'level-up')
                .sort((a, b) => a.level - b.level || byName(a, b))
            const others = pokemon.moves.filter((m) => m.method !== 'level-up').sort(byName)

            const item = (label, moveName) => `
                <li class="move"><span class="move__level">${label}</span>${escapeHtml(formatLabel(moveName))}</li>
            `

            const levelHtml = levelUp.length ? `
                <h3 class="section-title" style="margin-top:0">Level-up moves (${levelUp.length})</h3>
                <ul class="moves">
                    ${levelUp.map((m) => item(m.level ? `Lv. ${m.level}` : 'Evo', m.name)).join('')}
                </ul>
            ` : ''

            const othersHtml = others.length ? `
                <details class="more-moves" ${levelUp.length ? '' : 'open'}>
                    <summary>Other moves (${others.length})</summary>
                    <ul class="moves">
                        ${others.map((m) => item(MOVE_METHODS[m.method] || formatLabel(m.method), m.name)).join('')}
                    </ul>
                </details>
            ` : ''

            return levelHtml + othersHtml
        },
    }

    /* ---------- Eventos ---------- */

    dialog.addEventListener('click', (event) => {
        if (event.target === dialog) return requestClose() // clique fora (desktop)

        const action = event.target.closest('[data-action]')?.dataset.action
        if (action === 'close') return requestClose()

        if (action === 'favorite') {
            const button = event.target.closest('[data-action]')
            const active = favorites.toggle(current.id)
            button.setAttribute('aria-pressed', active)
            button.setAttribute('aria-label', active ? 'Remove from favorites' : 'Add to favorites')
            return
        }

        if (action === 'retry') return renderTab(current.tab)

        const tab = event.target.closest('.tab')
        if (tab) return renderTab(tab.dataset.tab)

        // Navegar pela cadeia evolutiva sem empilhar histórico
        const evo = event.target.closest('a[data-evo]')
        if (evo) {
            event.preventDefault()
            location.replace(evo.getAttribute('href'))
        }
    })

    dialog.addEventListener('keydown', (event) => {
        const tab = event.target.closest('.tab')
        if (!tab || !['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return

        event.preventDefault()
        const index = TABS.findIndex((t) => t.id === tab.dataset.tab)
        const next = {
            ArrowLeft: (index - 1 + TABS.length) % TABS.length,
            ArrowRight: (index + 1) % TABS.length,
            Home: 0,
            End: TABS.length - 1,
        }[event.key]

        renderTab(TABS[next].id)
        dialog.querySelector(`#tab-${TABS[next].id}`).focus()
    })

    dialog.addEventListener('cancel', (event) => {
        event.preventDefault() // Esc: deixa a rota decidir
        requestClose()
    })

    dialog.addEventListener('close', () => {
        document.body.classList.remove('no-scroll')
        themeMeta.content = defaultTheme
        // Caso o navegador feche o dialog por conta própria, sincroniza a URL
        if (/^#\/pokemon\//.test(location.hash)) requestClose()
    })

    return api
})()
