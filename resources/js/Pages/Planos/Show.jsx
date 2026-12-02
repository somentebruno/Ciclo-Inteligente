import { useState } from 'react';
import { Link, router } from '@inertiajs/react';
import AppLayout from '@/Layouts/AppLayout';
import { Menu, MenuButton, MenuItem, MenuItems } from '@headlessui/react';
import {
    BookOpenIcon,
    BuildingLibraryIcon,
    CalendarIcon,
    CheckCircleIcon,
    ChevronDownIcon,
    ChevronRightIcon,
    ChevronUpIcon,
    EllipsisVerticalIcon,
    ListBulletIcon,
    MagnifyingGlassIcon,
    PlusIcon,
} from '@heroicons/react/24/outline';
import ModalShell from '@/Components/ModalShell';
import DeleteConfirmModal from '@/Components/DeleteConfirmModal';
import EditDisciplinaModal from '@/Components/EditDisciplinaModal';

const SUBJECT_COLORS = [
    '#fecaca', '#fed7aa', '#fef08a', '#d9f99d', '#bbf7d0',
    '#a7f3d0', '#99f6e4', '#a5f3fc', '#bae6fd', '#bfdbfe',
    '#c7d2fe', '#ddd6fe', '#e9d5ff', '#f5d0fe', '#fbcfe8',
];

const CloseXIcon = () => (
    <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
    </svg>
);

const PencilIcon = () => (
    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
        <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11 15H8v-3l8.586-8.586z"
        />
    </svg>
);

const TrashIcon = () => (
    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
        <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M14.74 9l-.346 9m-4.788 0L9.26 9M19.228 5.79c.342.052.682.107 1.022.166m-1.022-.166L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12.56.397c.34-.059.68-.114 1.022-.166m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0"
        />
    </svg>
);

const inputClass =
    'mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-800 ' +
    'focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500';
const labelClass = 'block text-xs font-medium uppercase tracking-wide text-slate-400';

function EditPlanModal({ plan, onClose }) {
    const [name, setName] = useState(plan.name);
    const [observacoes, setObservacoes] = useState(plan.observacoes ?? '');
    const [saving, setSaving] = useState(false);

    const submit = () => {
        if (!name.trim()) return;
        setSaving(true);
        router.patch(
            `/planos/${plan.id}`,
            { name, observacoes },
            { preserveScroll: true, onSuccess: onClose, onFinish: () => setSaving(false) },
        );
    };

    return (
        <ModalShell onClose={onClose} busy={saving}>
            <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold text-slate-800">Editar plano</h2>
                <button type="button" onClick={onClose} className="text-slate-400 transition hover:text-slate-600">
                    <CloseXIcon />
                </button>
            </div>

            <label className={`${labelClass} mt-5`}>Nome do plano</label>
            <input value={name} onChange={(e) => setName(e.target.value)} className={inputClass} />

            <label className={`${labelClass} mt-4`}>Observações</label>
            <textarea
                value={observacoes}
                onChange={(e) => setObservacoes(e.target.value)}
                rows={4}
                className={inputClass}
            />

            <div className="mt-5 flex justify-end gap-2">
                <button
                    type="button"
                    onClick={onClose}
                    disabled={saving}
                    className="rounded-lg px-4 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-100"
                >
                    Cancelar
                </button>
                <button
                    type="button"
                    onClick={submit}
                    disabled={saving || !name.trim()}
                    className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700 disabled:opacity-60"
                >
                    {saving ? 'Salvando…' : 'Salvar'}
                </button>
            </div>
        </ModalShell>
    );
}

function NovaDisciplinaModal({ planId, onClose }) {
    const [name, setName] = useState('');
    const [color, setColor] = useState(SUBJECT_COLORS[0]);
    const [saving, setSaving] = useState(false);

    const submit = () => {
        if (!name.trim()) return;
        setSaving(true);
        router.post(
            `/planos/${planId}/disciplinas`,
            { name, color },
            { preserveScroll: true, onSuccess: onClose, onFinish: () => setSaving(false) },
        );
    };

    return (
        <ModalShell onClose={onClose} busy={saving}>
            <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold text-slate-800">Nova disciplina</h2>
                <button type="button" onClick={onClose} className="text-slate-400 transition hover:text-slate-600">
                    <CloseXIcon />
                </button>
            </div>

            <label className={`${labelClass} mt-5`}>Nome</label>
            <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                autoFocus
                placeholder="Ex: Direito Constitucional"
                className={inputClass}
            />

            <label className={`${labelClass} mt-4`}>Cor</label>
            <div className="mt-2 flex flex-wrap gap-2">
                {SUBJECT_COLORS.map((c) => (
                    <button
                        key={c}
                        type="button"
                        onClick={() => setColor(c)}
                        aria-label={c}
                        className={
                            'h-7 w-7 rounded-full transition ' +
                            (color === c ? 'ring-2 ring-brand-600 ring-offset-2' : '')
                        }
                        style={{ backgroundColor: c }}
                    />
                ))}
            </div>

            <div className="mt-5 flex justify-end gap-2">
                <button
                    type="button"
                    onClick={onClose}
                    disabled={saving}
                    className="rounded-lg px-4 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-100"
                >
                    Cancelar
                </button>
                <button
                    type="button"
                    onClick={submit}
                    disabled={saving || !name.trim()}
                    className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700 disabled:opacity-60"
                >
                    {saving ? 'Criando…' : 'Criar'}
                </button>
            </div>
        </ModalShell>
    );
}

/* --- Linha da tabela de disciplinas -------------------------------------- */
function ProgressBar({ value }) {
    return (
        <div className="flex items-center gap-3">
            <div className="h-1.5 w-28 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                <div className="h-full rounded-full bg-brand-600" style={{ width: `${value}%` }} />
            </div>
            <span className="text-sm font-semibold text-slate-700 dark:text-slate-200">{value}%</span>
        </div>
    );
}

const dash = <span className="text-slate-400">—</span>;

function SubjectRow({ subject, onEdit, onRemove }) {
    return (
        <tr className="group border-t border-slate-100 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/50">
            <td className="px-4 py-3">
                <Link href={`/disciplinas/${subject.id}`} className="flex items-center gap-3">
                    <span
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-700"
                        style={{ backgroundColor: subject.color }}
                    >
                        <BookOpenIcon className="h-4 w-4" />
                    </span>
                    <span className="font-medium text-slate-800 dark:text-slate-100">{subject.name}</span>
                </Link>
            </td>
            <td className="px-4 py-3">
                <ProgressBar value={subject.progress} />
            </td>
            <td className="px-4 py-3 text-center text-sm text-slate-700 dark:text-slate-200">{subject.study_time ?? dash}</td>
            <td className="px-4 py-3 text-center text-sm text-slate-700 dark:text-slate-200">
                {subject.questions_resolved || dash}
            </td>
            <td className="px-4 py-3 text-center text-sm text-slate-700 dark:text-slate-200">
                {subject.accuracy === null ? dash : `${subject.accuracy}%`}
            </td>
            <td className="px-4 py-3">
                <div className="flex items-center justify-end gap-1 text-slate-400">
                    <button
                        type="button"
                        onClick={() => onEdit(subject)}
                        title="Editar disciplina"
                        className="rounded-lg p-1 opacity-0 transition hover:bg-slate-100 hover:text-slate-600 focus:opacity-100 group-hover:opacity-100"
                    >
                        <PencilIcon />
                    </button>
                    <button
                        type="button"
                        onClick={() => onRemove(subject)}
                        title="Remover disciplina"
                        className="rounded-lg p-1 opacity-0 transition hover:bg-red-50 hover:text-red-600 focus:opacity-100 group-hover:opacity-100"
                    >
                        <TrashIcon />
                    </button>
                    <Link href={`/disciplinas/${subject.id}`} aria-label={`Abrir ${subject.name}`} className="p-1">
                        <ChevronRightIcon className="h-5 w-5" />
                    </Link>
                </div>
            </td>
        </tr>
    );
}

/* --- Cabeçalho do plano: logo, edital, cargo e resumo -------------------- */
function HeaderStat({ label, children }) {
    return (
        <div className="px-4 text-center">
            <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500">{label}</p>
            <div className="mt-1 text-sm font-semibold text-slate-800 dark:text-slate-100">{children}</div>
        </div>
    );
}

function PlanMenu({ plan, onEdit, onArchive, onDelete }) {
    const item = 'block w-full px-4 py-2 text-left text-sm hover:bg-slate-50 dark:hover:bg-slate-800';

    return (
        <Menu as="div" className="relative">
            <MenuButton
                aria-label="Ações do plano"
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
                <EllipsisVerticalIcon className="h-5 w-5" />
            </MenuButton>
            <MenuItems
                anchor="bottom end"
                className="z-30 w-44 rounded-lg border border-slate-200 bg-white py-1 shadow-lg dark:border-slate-700 dark:bg-slate-900"
            >
                <MenuItem>
                    <button type="button" onClick={onEdit} className={item + ' text-slate-700 dark:text-slate-200'}>
                        Editar plano
                    </button>
                </MenuItem>
                <MenuItem>
                    <button type="button" onClick={onArchive} className={item + ' text-slate-700 dark:text-slate-200'}>
                        {plan.is_archived ? 'Desarquivar' : 'Arquivar'}
                    </button>
                </MenuItem>
                <MenuItem>
                    <button type="button" onClick={onDelete} className={item + ' text-red-600'}>
                        Excluir plano
                    </button>
                </MenuItem>
            </MenuItems>
        </Menu>
    );
}

function PlanHeader({ plan, stats, onEdit, onArchive, onDelete }) {
    return (
        <div className="relative flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900 lg:flex-row lg:items-center">
            <div className="flex min-w-0 flex-1 items-center gap-4 pr-8 lg:pr-0">
                {plan.image ? (
                    <img
                        src={plan.image}
                        alt=""
                        className="h-16 w-16 shrink-0 rounded-lg border border-slate-200 bg-white object-contain p-1"
                    />
                ) : (
                    <BuildingLibraryIcon className="h-16 w-16 shrink-0 rounded-lg border border-slate-200 p-3 text-slate-400 dark:border-slate-700" />
                )}
                <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                        <p className="truncate text-lg font-semibold text-slate-900 dark:text-white">
                            {plan.orgao ?? plan.edital}
                        </p>
                        {plan.is_archived ? (
                            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold uppercase text-slate-500">
                                Arquivado
                            </span>
                        ) : (
                            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold uppercase text-emerald-700">
                                <CheckCircleIcon className="h-3.5 w-3.5" />
                                Ativo
                            </span>
                        )}
                    </div>
                    {plan.cargo_name && <p className="text-sm text-slate-600 dark:text-slate-300">{plan.cargo_name}</p>}
                    <p className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                        <span className="inline-flex items-center gap-1">
                            <CalendarIcon className="h-3.5 w-3.5" />
                            Criado em {plan.created_at}
                        </span>
                        <span className="inline-flex items-center gap-1">
                            <BookOpenIcon className="h-3.5 w-3.5" />
                            {plan.subjects_count} disciplinas
                        </span>
                        <span className="inline-flex items-center gap-1">
                            <ListBulletIcon className="h-3.5 w-3.5" />
                            {plan.topics_count} tópicos
                        </span>
                    </p>
                </div>
            </div>

            <div className="flex items-center divide-x divide-slate-200 dark:divide-slate-700 lg:border-l lg:border-slate-200 lg:pl-2 dark:lg:border-slate-700">
                <HeaderStat label="Avanço no edital">
                    <ProgressBar value={plan.progress} />
                </HeaderStat>
                <HeaderStat label="Horas de estudo">{stats.study_time === '0h00min' ? dash : stats.study_time}</HeaderStat>
                <HeaderStat label="Questões">{stats.questions_total || dash}</HeaderStat>
                <HeaderStat label="Desempenho">{stats.questions_total ? `${stats.accuracy}%` : dash}</HeaderStat>
            </div>

            <div className="absolute right-3 top-3 lg:static">
                <PlanMenu plan={plan} onEdit={onEdit} onArchive={onArchive} onDelete={onDelete} />
            </div>
        </div>
    );
}

export default function PlanoShow({ plan, stats, subjects = [] }) {
    const [editing, setEditing] = useState(false);
    const [creatingSubject, setCreatingSubject] = useState(false);
    const [deleting, setDeleting] = useState(false);
    const [editingSubject, setEditingSubject] = useState(null);
    const [removingSubject, setRemovingSubject] = useState(null);
    const [search, setSearch] = useState('');
    const [ascending, setAscending] = useState(true);

    const toggleArchive = () =>
        router.post(`/planos/${plan.id}/arquivar`, {}, { preserveScroll: true });

    const term = search.trim().toLocaleLowerCase('pt-BR');
    const visibleSubjects = subjects
        .filter((s) => s.name.toLocaleLowerCase('pt-BR').includes(term))
        .sort((a, b) => (ascending ? 1 : -1) * a.name.localeCompare(b.name, 'pt-BR'));
    const SortIcon = ascending ? ChevronUpIcon : ChevronDownIcon;
    const th = 'px-4 py-3 text-xs font-medium uppercase tracking-wide text-slate-500';

    return (
        <div className="mx-auto max-w-6xl space-y-4">
            <PlanHeader
                plan={plan}
                stats={stats}
                onEdit={() => setEditing(true)}
                onArchive={toggleArchive}
                onDelete={() => setDeleting(true)}
            />

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="relative w-full sm:max-w-xs">
                    <MagnifyingGlassIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                        type="search"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Buscar disciplina"
                        aria-label="Buscar disciplina"
                        className="w-full rounded-lg border-slate-200 pl-9 text-sm focus:border-brand-600 focus:ring-brand-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                    />
                </div>
                <button
                    type="button"
                    onClick={() => setCreatingSubject(true)}
                    className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700"
                >
                    <PlusIcon className="h-4 w-4" />
                    Nova Disciplina
                </button>
            </div>

            <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
                <table className="w-full min-w-[720px]">
                    <thead className="bg-slate-50 text-left dark:bg-slate-800/50">
                        <tr>
                            <th className={th}>
                                <button
                                    type="button"
                                    onClick={() => setAscending((v) => !v)}
                                    className="inline-flex items-center gap-1 uppercase text-brand-600"
                                >
                                    Disciplina
                                    <SortIcon className="h-3.5 w-3.5" />
                                </button>
                            </th>
                            <th className={th}>Avanço no edital</th>
                            <th className={th + ' text-center'}>Horas de estudo</th>
                            <th className={th + ' text-center'}>Questões</th>
                            <th className={th + ' text-center'}>Desempenho</th>
                            <th className={th}>
                                <span className="sr-only">Ações</span>
                            </th>
                        </tr>
                    </thead>
                    <tbody>
                        {visibleSubjects.map((subject) => (
                            <SubjectRow
                                key={subject.id}
                                subject={subject}
                                onEdit={setEditingSubject}
                                onRemove={setRemovingSubject}
                            />
                        ))}
                    </tbody>
                </table>
                {visibleSubjects.length === 0 && (
                    <p className="p-8 text-center text-sm text-slate-400">
                        {subjects.length === 0 ? 'Nenhuma disciplina cadastrada neste plano.' : 'Nenhuma disciplina encontrada.'}
                    </p>
                )}
            </div>

            {editing && <EditPlanModal plan={plan} onClose={() => setEditing(false)} />}
            {creatingSubject && (
                <NovaDisciplinaModal planId={plan.id} onClose={() => setCreatingSubject(false)} />
            )}
            {deleting && (
                <DeleteConfirmModal
                    url={`/planos/${plan.id}`}
                    title="Apagar plano?"
                    message="As tarefas e revisões deste plano serão removidas. Esta ação não pode ser desfeita."
                    onClose={() => setDeleting(false)}
                />
            )}
            {editingSubject && (
                <EditDisciplinaModal
                    subject={editingSubject}
                    onClose={() => setEditingSubject(null)}
                    onDelete={() => {
                        setEditingSubject(null);
                        setRemovingSubject(editingSubject);
                    }}
                />
            )}
            {removingSubject && (
                <DeleteConfirmModal
                    url={`/disciplinas/${removingSubject.id}`}
                    title="Remover disciplina?"
                    message={`Todos os tópicos de "${removingSubject.name}" e o progresso registrado serão removidos. Esta ação não pode ser desfeita.`}
                    onClose={() => setRemovingSubject(null)}
                />
            )}
        </div>
    );
}

PlanoShow.layout = (page) => (
    <AppLayout title={page.props.plan?.name ?? 'Plano'} subtitle="Acompanhe as disciplinas e o progresso deste plano">
        {page}
    </AppLayout>
);
