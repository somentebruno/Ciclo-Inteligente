import { useState } from 'react';
import { useForm } from '@inertiajs/react';
import { Dialog, DialogBackdrop, DialogPanel, DialogTitle } from '@headlessui/react';
import {
    BookOpenIcon,
    BuildingLibraryIcon,
    ListBulletIcon,
    SparklesIcon,
    XMarkIcon,
} from '@heroicons/react/24/outline';
import { CheckCircleIcon } from '@heroicons/react/24/solid';

const SMALL_WORDS = new Set(['a', 'as', 'o', 'os', 'e', 'de', 'da', 'das', 'do', 'dos', 'em', 'na', 'no', 'para']);

// "ANALISTA TRIBUTÁRIO - ÁREA X" -> "Analista Tributário - Área X"
export const titleCase = (text) =>
    text
        .toLowerCase()
        .split(' ')
        .map((word, index) =>
            index > 0 && SMALL_WORDS.has(word) ? word : word.charAt(0).toUpperCase() + word.slice(1),
        )
        .join(' ');

function Stat({ icon: Icon, value, label }) {
    return (
        <div className="flex items-center gap-3 rounded-xl border border-slate-200 p-4 dark:border-slate-700">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-50 text-brand-600 dark:bg-brand-600/20">
                <Icon className="h-5 w-5" />
            </span>
            <div>
                <p className="text-xl font-semibold text-slate-900 dark:text-white">{value}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">{label}</p>
            </div>
        </div>
    );
}

/**
 * "Criar seu plano de estudo": confirms the edital and asks only for the
 * plan's name. Rendered inside the announcement drawer, so it is a nested
 * Headless UI dialog.
 */
export default function CreatePlanModal({ open, onClose, item, position, content }) {
    const [initialName] = useState(() => `Plano ${titleCase(position)}`);
    const form = useForm({ course_id: content.courseId, name: initialName });
    const valid = form.data.name.trim() !== '';

    const submit = (event) => {
        event.preventDefault();
        form.post('/planos');
    };

    return (
        <Dialog open={open} onClose={() => !form.processing && onClose()} className="relative z-[60]">
            <DialogBackdrop className="fixed inset-0 bg-slate-900/50" />
            <div className="fixed inset-0 flex items-center justify-center p-4">
                <DialogPanel className="w-full max-w-2xl rounded-2xl bg-white shadow-2xl dark:bg-slate-900">
                    <form onSubmit={submit}>
                        <div className="space-y-5 p-6">
                            <div className="flex items-start justify-between">
                                <div>
                                    <DialogTitle className="text-lg font-semibold text-slate-900 dark:text-white">
                                        Criar seu plano de estudo
                                    </DialogTitle>
                                    <p className="text-sm text-slate-500 dark:text-slate-400">
                                        Revise as informações e dê um nome para o seu plano
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    onClick={onClose}
                                    aria-label="Fechar"
                                    className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                                >
                                    <XMarkIcon className="h-5 w-5" />
                                </button>
                            </div>

                            <div className="flex items-center gap-4 rounded-xl border border-slate-200 p-4 dark:border-slate-700">
                                {item.image ? (
                                    <img
                                        src={item.image}
                                        alt=""
                                        className="h-16 w-16 shrink-0 rounded-lg border border-slate-200 bg-white object-contain p-1"
                                    />
                                ) : (
                                    <BuildingLibraryIcon className="h-16 w-16 shrink-0 p-3 text-slate-400" />
                                )}
                                <div className="min-w-0">
                                    <p className="font-semibold text-slate-900 dark:text-white">{item.title}</p>
                                    <p className="text-sm text-slate-600 dark:text-slate-300">{titleCase(position)}</p>
                                    {content.examBoard && (
                                        <span className="mt-1 inline-block rounded bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                                            {content.examBoard}
                                        </span>
                                    )}
                                </div>
                            </div>

                            <div>
                                <label htmlFor="plan-name" className="text-sm font-medium text-slate-700 dark:text-slate-200">
                                    Nome do plano
                                </label>
                                <div className="relative mt-1">
                                    <input
                                        id="plan-name"
                                        value={form.data.name}
                                        maxLength={255}
                                        onChange={(e) => form.setData('name', e.target.value)}
                                        className="w-full rounded-lg border-slate-200 pr-10 text-sm text-slate-800 focus:border-brand-600 focus:ring-brand-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                                    />
                                    {valid && (
                                        <CheckCircleIcon className="absolute right-3 top-1/2 h-5 w-5 -translate-y-1/2 text-emerald-600" />
                                    )}
                                </div>
                                {(form.errors.name || form.errors.course_id) && (
                                    <p className="mt-1 text-xs text-red-600">{form.errors.name || form.errors.course_id}</p>
                                )}
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <Stat icon={BookOpenIcon} value={content.subjects} label="disciplinas" />
                                <Stat icon={ListBulletIcon} value={content.topics} label="tópicos" />
                            </div>

                            <p className="flex items-center gap-3 rounded-xl bg-brand-50 p-4 text-sm text-slate-700 dark:bg-brand-600/10 dark:text-slate-200">
                                <SparklesIcon className="h-5 w-5 shrink-0 text-brand-600" />
                                <span>
                                    Depois de criar, você poderá <strong>personalizar</strong> disciplinas, tópicos e
                                    montar seu planejamento.
                                </span>
                            </p>
                        </div>

                        <div className="flex justify-end gap-3 border-t border-slate-200 px-6 py-4 dark:border-slate-800">
                            <button
                                type="button"
                                onClick={onClose}
                                disabled={form.processing}
                                className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                            >
                                Cancelar
                            </button>
                            <button
                                type="submit"
                                disabled={!valid || form.processing}
                                className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-50"
                            >
                                {form.processing ? 'Criando…' : 'Criar plano'}
                            </button>
                        </div>
                    </form>
                </DialogPanel>
            </div>
        </Dialog>
    );
}
