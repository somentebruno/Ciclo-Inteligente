import { useEffect, useState } from 'react';
import CreatePlanModal, { titleCase } from '@/Components/CreatePlanModal';
import { Dialog, DialogBackdrop, DialogPanel, DialogTitle } from '@headlessui/react';
import {
    ArrowRightIcon,
    BookOpenIcon,
    BuildingLibraryIcon,
    InformationCircleIcon,
    ListBulletIcon,
    XMarkIcon,
} from '@heroicons/react/24/outline';

function Stat({ icon: Icon, label, value }) {
    return (
        <div className="flex items-center gap-3 rounded-xl border border-slate-200 p-3 dark:border-slate-700">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-50 text-brand-600 dark:bg-brand-600/20">
                <Icon className="h-4 w-4" />
            </span>
            <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">{label}</p>
                <p className="font-semibold text-slate-900 dark:text-white">{value}</p>
            </div>
        </div>
    );
}

function SubjectList({ courseId }) {
    const [subjects, setSubjects] = useState(null);
    const [failed, setFailed] = useState(false);

    useEffect(() => {
        let active = true;
        fetch(`/announcements/courses/${courseId}/subjects`, { headers: { Accept: 'application/json' } })
            .then((response) => (response.ok ? response.json() : Promise.reject(response)))
            .then((data) => active && setSubjects(data))
            .catch(() => active && setFailed(true));

        return () => {
            active = false;
        };
    }, [courseId]);

    if (failed) {
        return <p className="text-sm text-red-600">Não foi possível carregar as disciplinas.</p>;
    }

    if (!subjects) {
        return <p className="text-sm text-slate-500">Carregando disciplinas…</p>;
    }

    return (
        <ul className="space-y-3">
            {subjects.map((subject) => (
                <li key={subject.name} className="rounded-xl border border-slate-200 p-3 dark:border-slate-700">
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">{subject.name}</p>
                    <ul className="mt-1 list-disc space-y-0.5 pl-5 text-xs text-slate-600 dark:text-slate-300">
                        {subject.topics.map((topic, index) => (
                            <li key={index}>{topic}</li>
                        ))}
                    </ul>
                </li>
            ))}
        </ul>
    );
}

/**
 * Right-hand panel for the position picked in "Provas e Concursos".
 * `selection` is { item, position, content } or null; `content` is null
 * when no catalog course covers that position yet.
 */
export default function AnnouncementDrawer({ selection, onClose }) {
    const [showSubjects, setShowSubjects] = useState(false);
    const [creating, setCreating] = useState(false);
    const [last, setLast] = useState(selection);

    // Keep the last selection on screen while the panel slides out.
    useEffect(() => {
        if (selection) {
            setLast(selection);
            setShowSubjects(false);
            setCreating(false);
        }
    }, [selection]);

    const { item, position, content } = selection ?? last ?? {};
    const button =
        'flex w-full items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-50';

    return (
        <Dialog open={Boolean(selection)} onClose={onClose} className="relative z-50">
            <DialogBackdrop
                transition
                className="fixed inset-0 bg-slate-900/40 transition-opacity duration-200 data-[closed]:opacity-0"
            />
            <div className="fixed inset-y-0 right-0 flex w-full max-w-md">
                <DialogPanel
                    transition
                    className="flex w-full flex-col bg-white shadow-xl transition-transform duration-200 data-[closed]:translate-x-full dark:bg-slate-900"
                >
                    {item && (
                        <>
                            <div className="flex items-start justify-between border-b border-slate-200 p-4 dark:border-slate-800">
                                <div>
                                    <DialogTitle className="font-semibold text-slate-900 dark:text-white">
                                        Edital selecionado
                                    </DialogTitle>
                                    <p className="text-xs text-slate-500 dark:text-slate-400">
                                        Veja os detalhes e informações do concurso
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    onClick={onClose}
                                    aria-label="Fechar"
                                    className="rounded-lg p-1 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                                >
                                    <XMarkIcon className="h-5 w-5" />
                                </button>
                            </div>

                            <div className="flex-1 space-y-4 overflow-y-auto p-4">
                                <div className="flex items-center gap-3">
                                    {item.image ? (
                                        <img
                                            src={item.image}
                                            alt=""
                                            className="h-14 w-14 shrink-0 rounded-lg border border-slate-200 bg-white object-contain p-1"
                                        />
                                    ) : (
                                        <BuildingLibraryIcon className="h-14 w-14 shrink-0 p-3 text-slate-400" />
                                    )}
                                    <div className="min-w-0">
                                        {content?.examBoard && (
                                            <span className="rounded bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                                                {content.examBoard}
                                            </span>
                                        )}
                                        <p className="mt-1 font-semibold text-slate-900 dark:text-white">{titleCase(position)}</p>
                                        <p className="text-sm text-slate-500 dark:text-slate-400">{item.title}</p>
                                    </div>
                                </div>

                                {content?.students > 0 && (
                                    <p className="rounded-lg border border-dashed border-brand-200 bg-brand-50 p-2 text-center text-xs text-slate-600 dark:border-brand-600/40 dark:bg-brand-600/10 dark:text-slate-300">
                                        <strong className="text-brand-600">
                                            {content.students} {content.students === 1 ? 'aluno' : 'alunos'}
                                        </strong>{' '}
                                        com plano para este edital.
                                    </p>
                                )}

                                {content ? (
                                    <div className="grid grid-cols-2 gap-3">
                                        <Stat icon={BookOpenIcon} label="Disciplinas" value={content.subjects} />
                                        <Stat icon={ListBulletIcon} label="Tópicos" value={content.topics} />
                                    </div>
                                ) : (
                                    <p className="rounded-lg bg-slate-50 p-3 text-sm text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                                        Conteúdo programático ainda não disponível para este cargo. Você pode anexar o PDF do edital ao criar o plano.
                                    </p>
                                )}

                                {content && showSubjects && <SubjectList courseId={content.courseId} />}
                            </div>

                            <div className="space-y-3 border-t border-slate-200 p-4 dark:border-slate-800">
                                <p className="flex gap-2 rounded-lg border border-slate-200 p-3 text-xs text-slate-600 dark:border-slate-700 dark:text-slate-300">
                                    <InformationCircleIcon className="h-4 w-4 shrink-0" />
                                    Você poderá personalizar este plano se quiser, adicionando novas disciplinas e tópicos.
                                </p>
                                <button
                                    type="button"
                                    onClick={() => setCreating(true)}
                                    className={button + ' bg-brand-600 text-white hover:bg-brand-700'}
                                >
                                    {content ? 'Criar plano com este edital' : 'Anexar PDF e criar plano'}
                                    <ArrowRightIcon className="h-4 w-4" />
                                </button>
                                <button
                                    type="button"
                                    disabled={!content}
                                    onClick={() => setShowSubjects((v) => !v)}
                                    className={
                                        button +
                                        ' border border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800'
                                    }
                                >
                                    {showSubjects ? 'Ocultar disciplinas' : 'Ver disciplinas'}
                                </button>
                            </div>
                            {creating && (
                                <CreatePlanModal
                                    open
                                    onClose={() => setCreating(false)}
                                    item={item}
                                    position={position}
                                    content={content}
                                />
                            )}
                        </>
                    )}
                </DialogPanel>
            </div>
        </Dialog>
    );
}
