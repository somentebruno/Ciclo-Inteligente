import { useState } from 'react';
import { Link, router } from '@inertiajs/react';
import {
    BuildingLibraryIcon,
    ChevronDownIcon,
    ChevronUpIcon,
    MagnifyingGlassIcon,
} from '@heroicons/react/24/outline';
import { CheckCircleIcon } from '@heroicons/react/24/solid';
import AnnouncementDrawer from '@/Components/AnnouncementDrawer';
import AppLayout from '@/Layouts/AppLayout';

const UFS = 'AC AL AM AP BA CE DF ES GO MA MG MS MT PA PB PE PI PR RJ RN RO RR RS SC SE SP TO'.split(' ');

const REGIONS = [
    { value: 'norte',        label: 'Norte' },
    { value: 'nordeste',     label: 'Nordeste' },
    { value: 'centro-oeste', label: 'Centro-Oeste' },
    { value: 'sudeste',      label: 'Sudeste' },
    { value: 'sul',          label: 'Sul' },
];

const STATUS_OPTIONS = [
    { value: 'todos',     label: 'Todos' },
    { value: 'aberto',    label: 'Aberto' },
    { value: 'encerrado', label: 'Encerrado' },
];
const VISIBLE_POSITIONS = 3;

const card = 'rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900';
const field =
    'rounded-lg border-slate-200 bg-white text-sm text-slate-700 focus:border-brand-600 focus:ring-brand-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200';

// Splits the string so that no timezone conversion can shift the day.
const formatDate = (iso) => (iso ? iso.split('-').reverse().join('/') : null);

// Same rule as Announcement::normalize() on the server: lowercase, no accents.
const normalize = (text) => text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().trim();

function AnnouncementCard({ item, selectedIndex, onSelect }) {
    const [open, setOpen] = useState(true);
    const [showAll, setShowAll] = useState(false);

    const positions = showAll ? item.positions : item.positions.slice(0, VISIBLE_POSITIONS);
    const period = [formatDate(item.startsAt), formatDate(item.endsAt)].filter(Boolean).join(' a ');
    const details = [item.uf, item.summary, period && `Inscrições: ${period}`].filter(Boolean).join(' · ');
    const Chevron = open ? ChevronUpIcon : ChevronDownIcon;

    return (
        <li className={card + ' overflow-hidden'}>
            <div className="flex items-center gap-4 p-4">
                {item.image ? (
                    <img src={item.image} alt="" className="h-11 w-11 shrink-0 rounded-lg bg-white object-contain" />
                ) : (
                    <BuildingLibraryIcon className="h-11 w-11 shrink-0 p-2 text-slate-400" />
                )}
                <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                        <h2 className="font-semibold text-slate-900 dark:text-white">{item.title}</h2>
                        {item.closed && (
                            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                                Inscrições encerradas
                            </span>
                        )}
                    </div>
                    {details && <p className="text-xs text-slate-500 dark:text-slate-400">{details}</p>}
                    <div className="mt-1 flex flex-wrap items-center gap-3">
                        {item.url && (
                            <a
                                href={item.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-xs font-semibold text-brand-600 hover:underline"
                            >
                                Ver edital
                            </a>
                        )}
                        <Link
                            href={`/onboarding?announcement=${item.id}`}
                            className="text-xs font-semibold text-brand-600 hover:underline"
                        >
                            Criar plano →
                        </Link>
                    </div>
                </div>
                <button
                    type="button"
                    onClick={() => setOpen((v) => !v)}
                    aria-expanded={open}
                    aria-label={open ? 'Ocultar cargos' : 'Mostrar cargos'}
                    className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                    <Chevron className="h-5 w-5" />
                </button>
            </div>

            {open && positions.length > 0 && (
                <div className="border-t border-slate-100 dark:border-slate-800">
                    <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                        {positions.map((position, index) => {
                            const selected = selectedIndex === index;

                            return (
                                <li key={index}>
                                    <button
                                        type="button"
                                        onClick={() => onSelect(index)}
                                        aria-pressed={selected}
                                        className={
                                            'flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm transition ' +
                                            (selected
                                                ? 'bg-brand-50 font-medium text-brand-700 dark:bg-brand-600/15 dark:text-brand-200'
                                                : 'text-slate-600 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800')
                                        }
                                    >
                                        {selected ? (
                                            <CheckCircleIcon className="h-5 w-5 shrink-0 text-brand-600" />
                                        ) : (
                                            <span className="h-5 w-5 shrink-0 rounded-full border-2 border-slate-300 dark:border-slate-600" />
                                        )}
                                        {position}
                                    </button>
                                </li>
                            );
                        })}
                    </ul>
                    {item.positions.length > VISIBLE_POSITIONS && (
                        <button
                            type="button"
                            onClick={() => setShowAll((v) => !v)}
                            aria-expanded={showAll}
                            className="px-4 py-3 text-xs font-semibold text-brand-600 hover:underline"
                        >
                            {showAll ? 'Ver menos cargos' : `Ver todos os cargos (${item.positionsTotal})`}
                        </button>
                    )}
                    {item.url && item.positionsTotal > item.positions.length && (showAll || item.positions.length <= VISIBLE_POSITIONS) && (
                        <a
                            href={item.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="block px-4 py-3 text-xs font-semibold text-brand-600 hover:underline"
                        >
                            Ver os demais na notícia
                        </a>
                    )}
                </div>
            )}
        </li>
    );
}

export default function Announcements({ announcements, filters, pagination, availableYears = [], updatedAt }) {
    const [selected, setSelected] = useState(null);
    const [q, setQ] = useState(filters.q);
    const [uf, setUf] = useState(filters.uf);

    const visit = (params) =>
        router.get('/announcements', Object.fromEntries(Object.entries(params).filter(([, value]) => value)));

    // Text + UF submit via button.
    const submit = (event) => {
        event.preventDefault();
        visit({ q: q.trim(), uf, status: filters.status, region: filters.region, year: filters.year });
    };

    // Instant-navigate helpers for the advanced filter selects/pills.
    const setFilter = (key, value) =>
        visit({ q, uf, status: filters.status, region: filters.region, year: filters.year, [key]: value });

    const pageButton = (label, page, disabled) => (
        <button
            type="button"
            disabled={disabled}
            onClick={() => visit({ ...filters, page })}
            className={card + ' px-4 py-2 text-sm text-slate-600 disabled:opacity-40 dark:text-slate-300'}
        >
            {label}
        </button>
    );

    return (
        <div className="mx-auto max-w-5xl space-y-4">
            {/* Main search bar */}
            <form onSubmit={submit} className={card + ' flex flex-col gap-2 p-3 sm:flex-row sm:items-center'}>
                <div className="relative flex-1">
                    <MagnifyingGlassIcon className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
                    <input
                        type="search"
                        value={q}
                        maxLength={100}
                        onChange={(e) => setQ(e.target.value)}
                        placeholder="Busque por edital, cargo, órgão ou palavra-chave"
                        aria-label="Busque por edital, cargo, órgão ou palavra-chave"
                        className={field + ' w-full pl-10'}
                    />
                </div>
                <select value={uf} onChange={(e) => setUf(e.target.value)} aria-label="Estado" className={field}>
                    <option value="">Todos os estados</option>
                    {UFS.map((sigla) => (
                        <option key={sigla} value={sigla.toLowerCase()}>{sigla}</option>
                    ))}
                </select>
                <button type="submit" className="rounded-lg bg-brand-600 px-6 py-2 text-sm font-semibold text-white transition hover:bg-brand-700">
                    Buscar
                </button>
            </form>

            {/* Advanced filters — each change navigates immediately */}
            <div className="flex flex-wrap items-center gap-3">
                {/* Status pills */}
                <div className="flex gap-1.5">
                    {STATUS_OPTIONS.map((opt) => (
                        <button
                            key={opt.value}
                            type="button"
                            onClick={() => setFilter('status', opt.value === 'todos' ? '' : opt.value)}
                            className={
                                'rounded-full px-3 py-1 text-xs font-medium transition ' +
                                (filters.status === opt.value || (opt.value === 'todos' && !filters.status)
                                    ? 'bg-brand-600 text-white shadow-sm'
                                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700')
                            }
                        >
                            {opt.label}
                        </button>
                    ))}
                </div>

                <div className="h-4 w-px bg-slate-200 dark:bg-slate-700" />

                {/* Region select */}
                <select
                    value={filters.region ?? ''}
                    onChange={(e) => setFilter('region', e.target.value)}
                    aria-label="Região"
                    className={field + ' py-1'}
                >
                    <option value="">Todas as regiões</option>
                    {REGIONS.map((r) => (
                        <option key={r.value} value={r.value}>{r.label}</option>
                    ))}
                </select>

                {/* Year select */}
                <select
                    value={filters.year ?? ''}
                    onChange={(e) => setFilter('year', e.target.value)}
                    aria-label="Ano"
                    className={field + ' py-1'}
                >
                    <option value="">Todos os anos</option>
                    {availableYears.map((y) => (
                        <option key={y} value={y}>{y}</option>
                    ))}
                </select>

                {/* Active filter count / clear */}
                {(filters.status || filters.region || filters.year) && (
                    <button
                        type="button"
                        onClick={() => visit({ q, uf })}
                        className="text-xs text-slate-400 hover:text-slate-600 underline"
                    >
                        Limpar filtros
                    </button>
                )}

                <span className="ml-auto text-xs text-slate-400">{pagination.total} editais</span>
            </div>

            <p className="text-sm text-slate-500 dark:text-slate-400">
                Não encontrou seu edital?{' '}
                <Link href="/onboarding" className="font-semibold text-brand-600 hover:underline">
                    Criar plano personalizado →
                </Link>
            </p>

            {announcements.length === 0 ? (
                <div className={card + ' p-10 text-center text-sm text-slate-500 dark:text-slate-400'}>
                    {updatedAt ? 'Nenhum edital encontrado para o filtro selecionado.' : 'Os editais ainda não foram importados.'}
                </div>
            ) : (
                <ul className="space-y-4">
                    {announcements.map((item) => (
                        <AnnouncementCard
                            key={item.id}
                            item={item}
                            selectedIndex={selected?.item.id === item.id ? selected.index : null}
                            onSelect={(index) => {
                                const position = item.positions[index];
                                setSelected({ item, index, position, content: item.contents[normalize(position)] ?? null });
                            }}
                        />
                    ))}
                </ul>
            )}

            {pagination.lastPage > 1 && (
                <nav className="flex items-center justify-between" aria-label="Paginação">
                    {pageButton('Anterior', pagination.page - 1, pagination.page <= 1)}
                    <span className="text-xs text-slate-500">
                        Página {pagination.page} de {pagination.lastPage}
                    </span>
                    {pageButton('Próxima', pagination.page + 1, pagination.page >= pagination.lastPage)}
                </nav>
            )}

            <AnnouncementDrawer selection={selected} onClose={() => setSelected(null)} />

            <p className="text-center text-xs text-slate-400">Fonte: PCI Concursos{updatedAt && ` · atualizado em ${formatDate(updatedAt)}`}. A lista pode não
                incluir todos os editais.
            </p>
        </div>
    );
}

Announcements.layout = (page) => (
    <AppLayout title="Provas e Concursos" subtitle="Explore editais abertos e veja os cargos de cada um">
        {page}
    </AppLayout>
);
