import { useState } from 'react';
import { router, useForm } from '@inertiajs/react';
import axios from 'axios';
import { Dialog, DialogBackdrop, DialogPanel, DialogTitle } from '@headlessui/react';
import {
    BookOpenIcon,
    BuildingLibraryIcon,
    DocumentArrowUpIcon,
    ListBulletIcon,
    SparklesIcon,
    XMarkIcon,
} from '@heroicons/react/24/outline';
import { CheckCircleIcon } from '@heroicons/react/24/solid';

const SMALL_WORDS = new Set(['a', 'as', 'o', 'os', 'e', 'de', 'da', 'das', 'do', 'dos', 'em', 'na', 'no', 'para']);
const WEIGHT_OPTIONS = [1, 2, 3, 4, 5];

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
 * "Criar seu plano de estudo":
 * - When `content` is present (catalog course), confirms the edital and asks for the plan name.
 * - When `content` is null (PCI edital without catalog course), lets the student upload the
 *   edital PDF to extract subjects, topics, and weights (1-5) and edit them before creating.
 */
export default function CreatePlanModal({ open, onClose, item, position, content }) {
    const [initialName] = useState(() => `Plano ${titleCase(position)}`);
    const form = useForm({ course_id: content?.courseId ?? null, name: initialName });

    // Custom/PDF mode state (used when `content` is null)
    const [customName, setCustomName] = useState(initialName);
    const [subjects, setSubjects] = useState([{ key: crypto.randomUUID(), name: '', weight: 3, topicsText: '' }]);
    const [pdfLoading, setPdfLoading] = useState(false);
    const [pdfStatus, setPdfStatus] = useState(null);
    const [submittingCustom, setSubmittingCustom] = useState(false);
    const [customErrors, setCustomErrors] = useState({});

    const isCatalog = Boolean(content);
    const processing = isCatalog ? form.processing : submittingCustom;
    const valid = isCatalog
        ? form.data.name.trim() !== ''
        : customName.trim() !== '' && subjects.some((s) => s.name.trim() !== '');

    const addSubject = () =>
        setSubjects((prev) => [...prev, { key: crypto.randomUUID(), name: '', weight: 3, topicsText: '' }]);

    const removeSubject = (key) => setSubjects((prev) => prev.filter((s) => s.key !== key));

    const updateSubject = (key, patch) =>
        setSubjects((prev) => prev.map((s) => (s.key === key ? { ...s, ...patch } : s)));

    const handlePdfUpload = async (event) => {
        const file = event.target.files?.[0];
        event.target.value = '';
        if (!file) return;

        const formData = new FormData();
        formData.append('pdf', file);
        if (position) {
            formData.append('cargo', position);
        }

        setPdfLoading(true);
        setPdfStatus(null);
        try {
            const { data } = await axios.post('/onboarding/parse-pdf', formData, {
                headers: { 'Content-Type': 'multipart/form-data' },
            });
            const extracted = data?.subjects ?? [];
            if (extracted.length === 0) {
                setPdfStatus({
                    type: 'error',
                    text: 'Nenhuma disciplina foi identificada automaticamente nesse PDF. Você pode adicioná-las manualmente abaixo.',
                });
                return;
            }

            setSubjects(
                extracted.map((s) => ({
                    key: crypto.randomUUID(),
                    name: s.name ?? '',
                    weight: s.weight ?? 3,
                    topicsText: (s.topics ?? []).join('\n'),
                })),
            );
            const totalTopics = extracted.reduce((sum, s) => sum + (s.topics?.length ?? 0), 0);
            setPdfStatus({
                type: 'success',
                text: `${extracted.length} disciplinas e ${totalTopics} tópicos extraídos do edital. Revise ou ajuste abaixo.`,
            });
        } catch (err) {
            setPdfStatus({
                type: 'error',
                text:
                    err.response?.data?.message ||
                    err.response?.data?.errors?.pdf?.[0] ||
                    'Não foi possível ler o PDF enviado.',
            });
        } finally {
            setPdfLoading(false);
        }
    };

    const submit = (event) => {
        event.preventDefault();
        if (isCatalog) {
            form.post('/planos');
            return;
        }

        setSubmittingCustom(true);
        setCustomErrors({});
        router.post(
            '/planos/edital',
            {
                name: customName.trim(),
                announcement_id: item.id,
                orgao: item.title,
                cargo: position,
                subjects: subjects
                    .map((s) => ({
                        name: s.name.trim(),
                        weight: s.weight ?? 3,
                        topics: s.topicsText
                            .split('\n')
                            .map((t) => t.trim())
                            .filter(Boolean),
                    }))
                    .filter((s) => s.name !== ''),
            },
            {
                onError: (errors) => setCustomErrors(errors),
                onFinish: () => setSubmittingCustom(false),
            },
        );
    };

    const totalExtractedTopics = subjects.reduce(
        (sum, s) => sum + s.topicsText.split('\n').filter((t) => t.trim() !== '').length,
        0,
    );

    return (
        <Dialog open={open} onClose={() => !processing && onClose()} className="relative z-[60]">
            <DialogBackdrop className="fixed inset-0 bg-slate-900/50" />
            <div className="fixed inset-0 flex items-center justify-center p-4">
                <DialogPanel className="flex max-h-[90vh] w-full max-w-2xl flex-col rounded-2xl bg-white shadow-2xl dark:bg-slate-900">
                    <form onSubmit={submit} className="flex min-h-0 flex-1 flex-col">
                        <div className="flex-1 space-y-5 overflow-y-auto p-6">
                            <div className="flex items-start justify-between">
                                <div>
                                    <DialogTitle className="text-lg font-semibold text-slate-900 dark:text-white">
                                        Criar seu plano de estudo
                                    </DialogTitle>
                                    <p className="text-sm text-slate-500 dark:text-slate-400">
                                        {isCatalog
                                            ? 'Revise as informações e dê um nome para o seu plano'
                                            : 'Anexe o PDF do edital para extrair conteúdos e pesos, ou cadastre manualmente'}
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
                                    {content?.examBoard && (
                                        <span className="mt-1 inline-block rounded bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                                            {content.examBoard}
                                        </span>
                                    )}
                                </div>
                            </div>

                            {!isCatalog && (
                                <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/70 p-4 dark:border-slate-700 dark:bg-slate-800/50">
                                    <div className="flex flex-wrap items-center justify-between gap-3">
                                        <div className="flex items-center gap-3">
                                            <DocumentArrowUpIcon className="h-6 w-6 shrink-0 text-brand-600" />
                                            <div>
                                                <p className="text-sm font-medium text-slate-800 dark:text-slate-100">
                                                    Anexar PDF do edital
                                                </p>
                                                <p className="text-xs text-slate-500 dark:text-slate-400">
                                                    Extrai disciplinas, conteúdos e pesos sugeridos (máx. 20 MB).
                                                </p>
                                            </div>
                                        </div>
                                        <label className="cursor-pointer rounded-lg border border-brand-600 bg-white px-3.5 py-2 text-xs font-semibold text-brand-700 transition hover:bg-brand-50 dark:bg-slate-900 dark:text-brand-300 dark:hover:bg-slate-800">
                                            {pdfLoading ? 'Lendo PDF...' : 'Selecionar PDF'}
                                            <input
                                                type="file"
                                                accept="application/pdf,.pdf"
                                                disabled={pdfLoading}
                                                onChange={handlePdfUpload}
                                                className="sr-only"
                                            />
                                        </label>
                                    </div>
                                    {pdfStatus && (
                                        <p
                                            className={
                                                'mt-3 rounded-lg px-3 py-2 text-xs font-medium ' +
                                                (pdfStatus.type === 'success'
                                                    ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
                                                    : 'bg-red-50 text-red-700 dark:bg-red-950/50 dark:text-red-300')
                                            }
                                        >
                                            {pdfStatus.text}
                                        </p>
                                    )}
                                </div>
                            )}

                            <div>
                                <label htmlFor="plan-name" className="text-sm font-medium text-slate-700 dark:text-slate-200">
                                    Nome do plano
                                </label>
                                <div className="relative mt-1">
                                    <input
                                        id="plan-name"
                                        value={isCatalog ? form.data.name : customName}
                                        maxLength={255}
                                        onChange={(e) =>
                                            isCatalog ? form.setData('name', e.target.value) : setCustomName(e.target.value)
                                        }
                                        className="w-full rounded-lg border-slate-200 pr-10 text-sm text-slate-800 focus:border-brand-600 focus:ring-brand-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                                    />
                                    {(isCatalog ? form.data.name.trim() !== '' : customName.trim() !== '') && (
                                        <CheckCircleIcon className="absolute right-3 top-1/2 h-5 w-5 -translate-y-1/2 text-emerald-600" />
                                    )}
                                </div>
                                {(form.errors.name || form.errors.course_id || customErrors.name) && (
                                    <p className="mt-1 text-xs text-red-600">
                                        {form.errors.name || form.errors.course_id || customErrors.name}
                                    </p>
                                )}
                            </div>

                            {isCatalog ? (
                                <div className="grid grid-cols-2 gap-4">
                                    <Stat icon={BookOpenIcon} value={content.subjects} label="disciplinas" />
                                    <Stat icon={ListBulletIcon} value={content.topics} label="tópicos" />
                                </div>
                            ) : (
                                <>
                                    <div className="grid grid-cols-2 gap-4">
                                        <Stat
                                            icon={BookOpenIcon}
                                            value={subjects.filter((s) => s.name.trim() !== '').length}
                                            label="disciplinas"
                                        />
                                        <Stat icon={ListBulletIcon} value={totalExtractedTopics} label="tópicos" />
                                    </div>

                                    <div className="space-y-3">
                                        {subjects.map((s, i) => (
                                            <div
                                                key={s.key}
                                                className="rounded-xl border border-slate-200 p-3.5 dark:border-slate-700"
                                            >
                                                <div className="flex flex-wrap items-center gap-2">
                                                    <input
                                                        type="text"
                                                        value={s.name}
                                                        onChange={(e) => updateSubject(s.key, { name: e.target.value })}
                                                        placeholder={`Disciplina ${i + 1}`}
                                                        className="min-w-0 flex-1 rounded-lg border-slate-200 text-sm font-medium focus:border-brand-600 focus:ring-brand-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                                                    />
                                                    <label className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                                                        <span>Peso</span>
                                                        <select
                                                            value={s.weight ?? 3}
                                                            onChange={(e) =>
                                                                updateSubject(s.key, { weight: parseInt(e.target.value, 10) })
                                                            }
                                                            className="rounded-lg border-slate-200 py-1.5 text-xs font-medium text-slate-700 focus:border-brand-600 focus:ring-brand-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                                                        >
                                                            {WEIGHT_OPTIONS.map((w) => (
                                                                <option key={w} value={w}>
                                                                    {w}
                                                                </option>
                                                            ))}
                                                        </select>
                                                    </label>
                                                    {subjects.length > 1 && (
                                                        <button
                                                            type="button"
                                                            onClick={() => removeSubject(s.key)}
                                                            aria-label="Remover disciplina"
                                                            className="rounded-lg px-2 py-1 text-sm text-slate-400 transition hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/50"
                                                        >
                                                            ×
                                                        </button>
                                                    )}
                                                </div>
                                                <textarea
                                                    value={s.topicsText}
                                                    onChange={(e) => updateSubject(s.key, { topicsText: e.target.value })}
                                                    rows={3}
                                                    placeholder="Tópicos (um por linha, opcional)"
                                                    className="mt-2 w-full rounded-lg border-slate-200 text-xs focus:border-brand-600 focus:ring-brand-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                                                />
                                            </div>
                                        ))}

                                        <button
                                            type="button"
                                            onClick={addSubject}
                                            className="w-full rounded-lg border border-dashed border-brand-300 px-4 py-2 text-xs font-semibold text-brand-700 transition hover:border-brand-500 hover:bg-brand-50 dark:border-brand-700 dark:text-brand-300 dark:hover:bg-slate-800"
                                        >
                                            + Adicionar disciplina
                                        </button>
                                    </div>

                                    {customErrors.subjects && (
                                        <p className="text-xs text-red-600">{customErrors.subjects}</p>
                                    )}
                                </>
                            )}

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
                                disabled={processing}
                                className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                            >
                                Cancelar
                            </button>
                            <button
                                type="submit"
                                disabled={!valid || processing}
                                className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-50"
                            >
                                {processing ? 'Criando…' : 'Criar plano'}
                            </button>
                        </div>
                    </form>
                </DialogPanel>
            </div>
        </Dialog>
    );
}
