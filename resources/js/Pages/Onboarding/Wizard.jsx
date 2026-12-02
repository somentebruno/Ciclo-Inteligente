import { useEffect, useMemo, useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import axios from 'axios';

const STEPS = ['Concurso', 'Disponibilidade', 'Disciplinas', 'Dificuldade', 'Conteúdos', 'Já estudei'];

const DIFFICULTIES = [
    { value: 'facil', label: 'Fácil' },
    { value: 'medio', label: 'Médio' },
    { value: 'dificil', label: 'Difícil' },
];

// O gerador do ciclo (CycleGeneratorService) trabalha com "conhecimento"
// (1-5): quanto mais fácil a disciplina é pro aluno, mais ele já domina, e
// menos peso ela recebe na rotação. "Importância" fica fixa em 3 (neutra)
// pois este passo não pergunta isso — quem quiser afinar peso por
// importância pode usar "Replanejar" depois, que usa os sliders reais.
const DIFFICULTY_TO_KNOWLEDGE = { facil: 4, medio: 3, dificil: 2 };
const DEFAULT_IMPORTANCE = 3;

const FORMATS = [
    { value: 'pdf', label: 'PDF' },
    { value: 'video', label: 'Videoaula' },
];

// Cada tarefa equivale a ~1h30 de estudo.
const PACES = [
    { daily: 1, weekly: 7 },
    { daily: 2, weekly: 14 },
    { daily: 3, weekly: 21 },
    { daily: 4, weekly: 28 },
];
const MAX_WEEKLY_HOURS = 42; // referência para a barra "meta escolhida"

function formatHours(h) {
    const hh = Math.floor(h);
    const mm = Math.round((h - hh) * 60);
    return mm ? `${hh}h${String(mm).padStart(2, '0')}` : `${hh}h`;
}

/* --- Small UI helpers --------------------------------------------------- */
function Stepper({ step }) {
    return (
        <div>
            <ol className="flex items-center">
                {STEPS.map((label, i) => {
                    const n = i + 1;
                    const done = n < step;
                    const active = n === step;
                    const isLast = n === STEPS.length;
                    return (
                        <li
                            key={label}
                            className={'flex items-center ' + (isLast ? '' : 'flex-1')}
                        >
                            <span
                                title={label}
                                className={
                                    'flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-semibold transition ' +
                                    (done
                                        ? 'bg-brand-600 text-white'
                                        : active
                                          ? 'bg-brand-600 text-white ring-4 ring-brand-100'
                                          : 'bg-slate-100 text-slate-400')
                                }
                            >
                                {done ? '✓' : n}
                            </span>
                            {!isLast && (
                                <span
                                    className={
                                        'mx-2 h-0.5 flex-1 rounded-full transition ' +
                                        (done ? 'bg-brand-600' : 'bg-slate-200')
                                    }
                                />
                            )}
                        </li>
                    );
                })}
            </ol>
            <div className="mt-3">
                <span className="text-sm font-semibold text-slate-900">
                    {STEPS[step - 1]}
                </span>
            </div>
        </div>
    );
}

function Pill({ selected, children, onClick }) {
    return (
        <button
            type="button"
            onClick={onClick}
            className={
                'rounded-lg border px-3 py-1.5 text-sm font-medium transition ' +
                (selected
                    ? 'border-brand-600 bg-brand-600 text-white'
                    : 'border-slate-300 bg-white text-slate-600 hover:border-brand-400')
            }
        >
            {children}
        </button>
    );
}

const WEIGHT_OPTIONS = [1, 2, 3, 4, 5];

/* --- Passo 1 (modo personalizado): monta disciplinas/tópicos do zero ---- */
function CustomPlanForm({
    name,
    onNameChange,
    subjects,
    onSubjectsChange,
    prefillAnnouncement = null,
    selectedCargo = '',
    onSelectedCargoChange,
}) {
    const [pdfLoading, setPdfLoading] = useState(false);
    const [pdfStatus, setPdfStatus] = useState(null); // { type: 'success' | 'error', text: string }

    const addSubject = () =>
        onSubjectsChange([...subjects, { key: crypto.randomUUID(), name: '', weight: 3, topicsText: '' }]);

    const removeSubject = (key) => onSubjectsChange(subjects.filter((s) => s.key !== key));

    const updateSubject = (key, patch) =>
        onSubjectsChange(subjects.map((s) => (s.key === key ? { ...s, ...patch } : s)));

    const handlePdfUpload = async (event) => {
        const file = event.target.files?.[0];
        event.target.value = '';
        if (!file) return;

        const formData = new FormData();
        formData.append('pdf', file);
        if (selectedCargo) {
            formData.append('cargo', selectedCargo);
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

            onSubjectsChange(
                extracted.map((item) => ({
                    key: crypto.randomUUID(),
                    name: item.name ?? '',
                    weight: item.weight ?? 3,
                    topicsText: (item.topics ?? []).join('\n'),
                })),
            );
            const totalTopics = extracted.reduce((sum, item) => sum + (item.topics?.length ?? 0), 0);
            setPdfStatus({
                type: 'success',
                text: `${extracted.length} disciplinas e ${totalTopics} tópicos extraídos do edital. Revise ou ajuste abaixo antes de continuar.`,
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

    return (
        <section>
            <h2 className="text-lg font-semibold text-slate-900">Crie seu plano personalizado</h2>
            <p className="mt-1 text-sm text-slate-500">
                {prefillAnnouncement
                    ? 'Escolha o cargo desejado e, se tiver o PDF do edital, anexe-o abaixo para extrair disciplinas, tópicos e pesos automaticamente.'
                    : 'Sem edital cadastrado? Dê um nome ao plano, anexe o PDF do edital (opcional) ou cadastre as disciplinas e tópicos manualmente.'}
            </p>

            {prefillAnnouncement && (
                <div className="mt-4 rounded-xl border border-brand-200 bg-brand-50/60 p-4 text-sm">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                            <span className="text-xs font-semibold uppercase tracking-wide text-brand-700">
                                Edital selecionado
                            </span>
                            <p className="font-semibold text-slate-900">
                                {prefillAnnouncement.title}
                                {prefillAnnouncement.uf ? ` (${prefillAnnouncement.uf})` : ''}
                            </p>
                        </div>
                        {prefillAnnouncement.url && (
                            <a
                                href={prefillAnnouncement.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-xs font-semibold text-brand-600 hover:underline"
                            >
                                Abrir edital no PCI ↗
                            </a>
                        )}
                    </div>

                    {prefillAnnouncement.positions?.length > 0 && (
                        <div className="mt-3">
                            <label className="block text-xs font-medium text-slate-700">Vaga / Cargo</label>
                            <select
                                value={selectedCargo}
                                onChange={(e) => onSelectedCargoChange(e.target.value)}
                                className="mt-1 w-full rounded-lg border-slate-300 bg-white text-sm focus:border-brand-500 focus:ring-brand-500"
                            >
                                <option value="">Selecione um cargo (opcional)</option>
                                {prefillAnnouncement.positions.map((pos, idx) => (
                                    <option key={idx} value={pos}>
                                        {pos}
                                    </option>
                                ))}
                            </select>
                        </div>
                    )}
                </div>
            )}

            <div className="mt-4 rounded-xl border border-dashed border-slate-300 bg-slate-50/70 p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <p className="text-sm font-medium text-slate-800">Anexar PDF do edital (opcional)</p>
                        <p className="text-xs text-slate-500">
                            Extrai automaticamente disciplinas, conteúdos e pesos sugeridos (máx. 20 MB).
                        </p>
                    </div>
                    <label className="cursor-pointer rounded-lg border border-brand-600 bg-white px-3.5 py-2 text-xs font-semibold text-brand-700 transition hover:bg-brand-50">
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
                                ? 'bg-emerald-50 text-emerald-700'
                                : 'bg-red-50 text-red-700')
                        }
                    >
                        {pdfStatus.text}
                    </p>
                )}
            </div>

            <div className="mt-5">
                <label className="block text-sm font-medium text-slate-700">Nome do plano</label>
                <input
                    type="text"
                    value={name}
                    onChange={(e) => onNameChange(e.target.value)}
                    placeholder="Ex.: Meu concurso"
                    className="mt-1 w-full rounded-lg border-slate-300 text-sm focus:border-brand-500 focus:ring-brand-500"
                />
            </div>

            <div className="mt-5 space-y-4">
                {subjects.map((s, i) => (
                    <div key={s.key} className="rounded-xl border border-slate-200 p-4">
                        <div className="flex flex-wrap items-center gap-2">
                            <input
                                type="text"
                                value={s.name}
                                onChange={(e) => updateSubject(s.key, { name: e.target.value })}
                                placeholder={`Disciplina ${i + 1}`}
                                className="min-w-0 flex-1 rounded-lg border-slate-300 text-sm font-medium focus:border-brand-500 focus:ring-brand-500"
                            />
                            <label className="flex items-center gap-1.5 text-xs text-slate-500">
                                <span>Peso</span>
                                <select
                                    value={s.weight ?? 3}
                                    onChange={(e) => updateSubject(s.key, { weight: parseFloat(e.target.value) })}
                                    className="rounded-lg border-slate-300 py-1.5 text-xs font-medium text-slate-700 focus:border-brand-500 focus:ring-brand-500"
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
                                    className="rounded-lg px-2 py-1 text-sm text-slate-400 transition hover:bg-red-50 hover:text-red-600"
                                >
                                    ×
                                </button>
                            )}
                        </div>
                        <label className="mt-3 block text-xs font-medium text-slate-500">
                            Tópicos (um por linha, opcional)
                        </label>
                        <textarea
                            value={s.topicsText}
                            onChange={(e) => updateSubject(s.key, { topicsText: e.target.value })}
                            rows={3}
                            placeholder={'Ex.:\nCrase\nConcordância verbal'}
                            className="mt-1 w-full rounded-lg border-slate-300 text-sm focus:border-brand-500 focus:ring-brand-500"
                        />
                    </div>
                ))}
            </div>

            <button
                type="button"
                onClick={addSubject}
                className="mt-3 rounded-lg border border-dashed border-brand-300 px-4 py-2 text-sm font-medium text-brand-700 transition hover:border-brand-500 hover:bg-brand-50"
            >
                + Adicionar disciplina
            </button>
        </section>
    );
}

/* --- Wizard ------------------------------------------------------------- */
export default function Wizard({
    courses = [],
    preselectedCourseId = null,
    plannedCourseIds = [],
    startPersonalizado = false,
    prefillAnnouncement = null,
}) {
    const [step, setStep] = useState(1);
    const [mode, setMode] = useState(startPersonalizado ? 'personalizado' : 'existente');
    const [courseId, setCourseId] = useState(preselectedCourseId ?? null);
    const [pace, setPace] = useState(null); // número (por dia) | 'custom'
    const [customWeekly, setCustomWeekly] = useState(7);
    const [config, setConfig] = useState({}); // { [subjectId]: { difficulty, format } }
    const [studied, setStudied] = useState([]); // topic ids
    const [processing, setProcessing] = useState(false);
    const [errors, setErrors] = useState({});

    // Formulário do plano personalizado (Passo 1, modo alternativo).
    const buildAnnouncementPlanName = (announcement, cargo) =>
        announcement ? (cargo ? `${announcement.title} — ${cargo}` : announcement.title) : '';

    const [selectedCargo, setSelectedCargo] = useState(prefillAnnouncement?.selectedCargo ?? '');
    const [customName, setCustomName] = useState(
        buildAnnouncementPlanName(prefillAnnouncement, prefillAnnouncement?.selectedCargo ?? ''),
    );
    const [customSubjects, setCustomSubjects] = useState([
        { key: crypto.randomUUID(), name: '', weight: 3, topicsText: '' },
    ]);
    const [customSubmitting, setCustomSubmitting] = useState(false);

    const handleCargoChange = (newCargo) => {
        const previousAutoName = buildAnnouncementPlanName(prefillAnnouncement, selectedCargo);
        setSelectedCargo(newCargo);
        if (!customName || customName === previousAutoName) {
            setCustomName(buildAnnouncementPlanName(prefillAnnouncement, newCargo));
        }
    };

    // Courses the student already has a plan for (one plan per cargo).
    const isPlanned = (id) => plannedCourseIds.includes(id);

    // Sempre que o servidor devolver um curso pré-selecionado (seleção normal
    // via query string, ou o redirect após criar um plano personalizado),
    // sincroniza o estado local e volta pro modo "existente" — o curso já
    // aparece na lista, selecionado, e o rodapé padrão assume a navegação.
    useEffect(() => {
        if (preselectedCourseId) {
            setCourseId(preselectedCourseId);
            setMode('existente');
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [preselectedCourseId]);

    const course = useMemo(() => courses.find((c) => c.id === courseId) || null, [courses, courseId]);
    const subjects = course?.subjects ?? [];

    // Inicializa a configuração das disciplinas ao escolher o concurso.
    useEffect(() => {
        if (!course) return;
        setConfig((prev) => {
            const next = {};
            subjects.forEach((s) => {
                next[s.id] = prev[s.id] ?? { difficulty: 'medio', format: 'pdf' };
            });
            return next;
        });
        setStudied([]);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [courseId]);

    const weeklyTasks =
        pace === 'custom'
            ? parseInt(customWeekly, 10) || 0
            : pace
              ? (PACES.find((p) => p.daily === pace)?.weekly ?? 0)
              : 0;
    const weeklyHours = weeklyTasks * 1.5;
    const barPct = Math.min(100, Math.round((weeklyHours / MAX_WEEKLY_HOURS) * 100));

    const canNext = () => {
        if (step === 1) return !!courseId && !isPlanned(courseId);
        if (step === 2) return weeklyTasks > 0;
        return true;
    };

    const setSubject = (id, patch) =>
        setConfig((prev) => ({ ...prev, [id]: { ...prev[id], ...patch } }));
    const applyToAll = (patch) =>
        setConfig((prev) => {
            const next = { ...prev };
            subjects.forEach((s) => (next[s.id] = { ...next[s.id], ...patch }));
            return next;
        });

    const toggleStudied = (tid) =>
        setStudied((prev) => (prev.includes(tid) ? prev.filter((x) => x !== tid) : [...prev, tid]));

    const next = () => setStep((s) => Math.min(STEPS.length, s + 1));
    const back = () => setStep((s) => Math.max(1, s - 1));

    const canSubmitCustomPlan =
        customName.trim() !== '' && customSubjects.some((s) => s.name.trim() !== '');

    const submitCustomPlan = () => {
        setCustomSubmitting(true);
        setErrors({});
        router.post(
            '/onboarding/custom',
            {
                name: customName,
                orgao: prefillAnnouncement?.title ?? null,
                subjects: customSubjects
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
                preserveScroll: true,
                onSuccess: () => next(),
                onError: (e) => setErrors(e),
                onFinish: () => setCustomSubmitting(false),
            },
        );
    };

    const submit = () => {
        setProcessing(true);
        setErrors({});
        router.post(
            '/onboarding',
            {
                course_id: courseId,
                weekly_hours: Math.max(1, Math.round(weeklyHours)),
                subjects: subjects.map((s) => ({
                    subject_id: s.id,
                    importance: s.weight ?? DEFAULT_IMPORTANCE,
                    knowledge: DIFFICULTY_TO_KNOWLEDGE[config[s.id]?.difficulty ?? 'medio'],
                })),
                studied_topics: studied,
            },
            {
                onError: (e) => setErrors(e),
                onFinish: () => setProcessing(false),
            },
        );
    };

    return (
        <div className="min-h-screen bg-slate-50 py-8">
            <Head title="Montar meu plano" />

            <div className="mx-auto max-w-3xl px-4">
                <div className="mb-6 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-600 text-sm font-bold text-white">
                            CI
                        </span>
                        <span className="font-semibold text-slate-900">Montar meu plano</span>
                    </div>
                    <Link href="/metas-do-dia" className="text-sm text-slate-400 hover:text-slate-600">
                        Sair
                    </Link>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
                    <div className="border-b border-slate-100 px-6 py-4">
                        <Stepper step={step} />
                    </div>

                    <div className="px-6 py-6">
                        {/* ---------------- Passo 1: Concurso ---------------- */}
                        {step === 1 && (
                            <div>
                                <div className="mb-5 flex flex-wrap gap-2">
                                    <Pill selected={mode === 'existente'} onClick={() => setMode('existente')}>
                                        Escolher concurso existente
                                    </Pill>
                                    <Pill
                                        selected={mode === 'personalizado'}
                                        onClick={() => setMode('personalizado')}
                                    >
                                        Criar plano personalizado
                                    </Pill>
                                </div>

                                {mode === 'personalizado' ? (
                                    <CustomPlanForm
                                        name={customName}
                                        onNameChange={setCustomName}
                                        subjects={customSubjects}
                                        onSubjectsChange={setCustomSubjects}
                                        prefillAnnouncement={prefillAnnouncement}
                                        selectedCargo={selectedCargo}
                                        onSelectedCargoChange={handleCargoChange}
                                    />
                                ) : (
                                    <section>
                                        <h2 className="text-lg font-semibold text-slate-900">
                                            Qual concurso você está estudando?
                                        </h2>
                                        <p className="mt-1 text-sm text-slate-500">
                                            Selecione o concurso para montarmos seu plano.
                                        </p>
                                        <div className="mt-5 space-y-3">
                                            {courses.length === 0 && (
                                                <p className="rounded-lg border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500">
                                                    Nenhum concurso disponível. Rode o seeder do banco.
                                                </p>
                                            )}
                                            {courses.map((c) => {
                                                const planned = isPlanned(c.id);
                                                return (
                                                    <button
                                                        key={c.id}
                                                        type="button"
                                                        disabled={planned}
                                                        onClick={() => setCourseId(c.id)}
                                                        className={
                                                            'flex w-full items-center justify-between rounded-xl border p-4 text-left transition ' +
                                                            (planned
                                                                ? 'cursor-not-allowed border-slate-200 bg-slate-50 opacity-70'
                                                                : courseId === c.id
                                                                  ? 'border-brand-600 ring-1 ring-brand-600'
                                                                  : 'border-slate-200 hover:border-brand-300')
                                                        }
                                                    >
                                                        <div>
                                                            <p className="font-medium text-slate-900">
                                                                {c.label ?? c.name}
                                                            </p>
                                                            <p className="text-sm text-slate-500">
                                                                {c.orgao ?? 'Órgão não informado'} ·{' '}
                                                                {c.subjects.length} disciplinas
                                                            </p>
                                                        </div>
                                                        {planned ? (
                                                            <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-semibold text-emerald-700">
                                                                Plano já criado
                                                            </span>
                                                        ) : (
                                                            <span
                                                                className={
                                                                    'flex h-5 w-5 items-center justify-center rounded-full border ' +
                                                                    (courseId === c.id
                                                                        ? 'border-brand-600 bg-brand-600 text-white'
                                                                        : 'border-slate-300')
                                                                }
                                                            >
                                                                {courseId === c.id ? '✓' : ''}
                                                            </span>
                                                        )}
                                                    </button>
                                                );
                                            })}

                                            {courseId && isPlanned(courseId) && (
                                                <p className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
                                                    Você já tem um plano para este cargo. Apague-o em{' '}
                                                    <Link href="/planos" className="font-medium underline">
                                                        Planos
                                                    </Link>{' '}
                                                    para criar outro.
                                                </p>
                                            )}
                                        </div>
                                    </section>
                                )}
                            </div>
                        )}

                        {/* ---------------- Passo 2: Disponibilidade ---------------- */}
                        {step === 2 && (
                            <section>
                                <h2 className="text-lg font-semibold text-slate-900">
                                    Quanto tempo você tem para estudar?
                                </h2>
                                <p className="mt-1 text-sm text-slate-500">
                                    Cada tarefa equivale a aproximadamente <strong>1h30</strong> de estudo.
                                </p>

                                <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
                                    {PACES.map((p) => (
                                        <button
                                            key={p.daily}
                                            type="button"
                                            onClick={() => setPace(p.daily)}
                                            className={
                                                'rounded-xl border p-4 text-left transition ' +
                                                (pace === p.daily
                                                    ? 'border-brand-600 ring-1 ring-brand-600'
                                                    : 'border-slate-200 hover:border-brand-300')
                                            }
                                        >
                                            <p className="font-semibold text-slate-900">
                                                {p.daily} por dia
                                            </p>
                                            <p className="text-sm text-slate-500">
                                                {p.weekly} tarefas/semana · ~{formatHours(p.weekly * 1.5)}/semana
                                            </p>
                                        </button>
                                    ))}

                                    <button
                                        type="button"
                                        onClick={() => setPace('custom')}
                                        className={
                                            'rounded-xl border p-4 text-left transition sm:col-span-2 ' +
                                            (pace === 'custom'
                                                ? 'border-brand-600 ring-1 ring-brand-600'
                                                : 'border-slate-200 hover:border-brand-300')
                                        }
                                    >
                                        <p className="font-semibold text-slate-900">Outro número</p>
                                        {pace === 'custom' ? (
                                            <div className="mt-2 flex items-center gap-2">
                                                <input
                                                    type="number"
                                                    min="1"
                                                    max="100"
                                                    value={customWeekly}
                                                    onChange={(e) => setCustomWeekly(e.target.value)}
                                                    onClick={(e) => e.stopPropagation()}
                                                    className="w-24 rounded-lg border-slate-300 text-sm focus:border-brand-500 focus:ring-brand-500"
                                                />
                                                <span className="text-sm text-slate-500">
                                                    tarefas por semana
                                                </span>
                                            </div>
                                        ) : (
                                            <p className="text-sm text-slate-500">
                                                Defina quantas tarefas por semana
                                            </p>
                                        )}
                                    </button>
                                </div>

                                {/* Meta escolhida */}
                                <div className="mt-6 rounded-xl bg-slate-50 p-4">
                                    <div className="flex items-center justify-between text-sm">
                                        <span className="font-medium text-slate-600">Meta escolhida</span>
                                        <span className="font-semibold text-brand-700">
                                            {weeklyTasks > 0
                                                ? `${weeklyTasks} tarefas/semana · ~${formatHours(weeklyHours)}/semana`
                                                : 'Selecione um ritmo'}
                                        </span>
                                    </div>
                                    <div className="mt-2 h-3 w-full overflow-hidden rounded-full bg-slate-200">
                                        <div
                                            className="h-full rounded-full bg-brand-600 transition-all"
                                            style={{ width: `${barPct}%` }}
                                        />
                                    </div>
                                </div>
                            </section>
                        )}

                        {/* ---------------- Passo 3: Disciplinas ---------------- */}
                        {step === 3 && (
                            <section>
                                <h2 className="text-lg font-semibold text-slate-900">
                                    Disciplinas do concurso
                                </h2>
                                <p className="mt-1 text-sm text-slate-500">
                                    Estas são as disciplinas de{' '}
                                    <strong>{course?.label ?? course?.name}</strong>. Nos próximos
                                    passos você define a dificuldade e o formato de cada uma.
                                </p>
                                <ul className="mt-5 space-y-2">
                                    {subjects.map((s) => (
                                        <li
                                            key={s.id}
                                            className="flex items-center gap-3 rounded-lg border border-slate-200 px-4 py-3"
                                        >
                                            <span
                                                className="h-3 w-3 rounded-full"
                                                style={{ backgroundColor: s.color ?? '#94a3b8' }}
                                            />
                                            <span className="font-medium text-slate-800">{s.name}</span>
                                            <span className="ml-auto text-xs text-slate-400">
                                                {s.topics.length} conteúdos
                                            </span>
                                        </li>
                                    ))}
                                </ul>
                            </section>
                        )}

                        {/* ---------------- Passo 4: Dificuldade ---------------- */}
                        {step === 4 && (
                            <section>
                                <div className="flex items-start justify-between gap-4">
                                    <div>
                                        <h2 className="text-lg font-semibold text-slate-900">
                                            Nível de dificuldade
                                        </h2>
                                        <p className="mt-1 text-sm text-slate-500">
                                            Como você avalia cada disciplina?
                                        </p>
                                    </div>
                                    <div className="flex flex-wrap items-center gap-1">
                                        <span className="mr-1 text-xs text-slate-400">Aplicar a todas:</span>
                                        {DIFFICULTIES.map((d) => (
                                            <Pill key={d.value} onClick={() => applyToAll({ difficulty: d.value })}>
                                                {d.label}
                                            </Pill>
                                        ))}
                                    </div>
                                </div>
                                <ul className="mt-5 space-y-2">
                                    {subjects.map((s) => (
                                        <li
                                            key={s.id}
                                            className="flex flex-wrap items-center gap-3 rounded-lg border border-slate-200 px-4 py-3"
                                        >
                                            <span className="font-medium text-slate-800">{s.name}</span>
                                            <div className="ml-auto flex gap-1">
                                                {DIFFICULTIES.map((d) => (
                                                    <Pill
                                                        key={d.value}
                                                        selected={config[s.id]?.difficulty === d.value}
                                                        onClick={() => setSubject(s.id, { difficulty: d.value })}
                                                    >
                                                        {d.label}
                                                    </Pill>
                                                ))}
                                            </div>
                                        </li>
                                    ))}
                                </ul>
                            </section>
                        )}

                        {/* ---------------- Passo 5: Conteúdos (formato) ---------------- */}
                        {step === 5 && (
                            <section>
                                <div className="flex items-start justify-between gap-4">
                                    <div>
                                        <h2 className="text-lg font-semibold text-slate-900">
                                            Formato de estudo
                                        </h2>
                                        <p className="mt-1 text-sm text-slate-500">
                                            Como você prefere estudar cada disciplina?
                                        </p>
                                    </div>
                                    <div className="flex flex-wrap items-center gap-1">
                                        <span className="mr-1 text-xs text-slate-400">Aplicar a todas:</span>
                                        {FORMATS.map((f) => (
                                            <Pill key={f.value} onClick={() => applyToAll({ format: f.value })}>
                                                {f.label}
                                            </Pill>
                                        ))}
                                    </div>
                                </div>
                                <ul className="mt-5 space-y-2">
                                    {subjects.map((s) => (
                                        <li
                                            key={s.id}
                                            className="flex flex-wrap items-center gap-3 rounded-lg border border-slate-200 px-4 py-3"
                                        >
                                            <span className="font-medium text-slate-800">{s.name}</span>
                                            <div className="ml-auto flex gap-1">
                                                {FORMATS.map((f) => (
                                                    <Pill
                                                        key={f.value}
                                                        selected={config[s.id]?.format === f.value}
                                                        onClick={() => setSubject(s.id, { format: f.value })}
                                                    >
                                                        {f.label}
                                                    </Pill>
                                                ))}
                                            </div>
                                        </li>
                                    ))}
                                </ul>
                            </section>
                        )}

                        {/* ---------------- Passo 6: Já estudei ---------------- */}
                        {step === 6 && (
                            <section>
                                <h2 className="text-lg font-semibold text-slate-900">
                                    Já estudei (importar progresso)
                                </h2>
                                <p className="mt-1 text-sm text-slate-500">
                                    Marque as aulas que você já domina.
                                </p>

                                <div className="mt-4 space-y-2">
                                    <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
                                        ⚠️ Marque <strong>apenas o que realmente domina</strong>. As aulas
                                        marcadas saem da fila de estudo teórico — se você só viu de passagem,
                                        deixe <strong>desmarcada</strong>.
                                    </div>
                                    <div className="rounded-lg border border-brand-200 bg-brand-50 p-3 text-sm text-brand-800">
                                        ℹ️ Aulas marcadas <strong>não recebem revisões com datas fixas</strong>{' '}
                                        (1d, 7d, 30d). No lugar, o sistema gera{' '}
                                        <strong>Revisões Inteligentes</strong> com base no seu desempenho e na
                                        data da última revisão.
                                    </div>
                                </div>

                                <div className="mt-5 space-y-5">
                                    {subjects.map((s) => (
                                        <div key={s.id}>
                                            <p className="mb-2 flex items-center gap-2 text-sm font-semibold text-slate-700">
                                                <span
                                                    className="h-2.5 w-2.5 rounded-full"
                                                    style={{ backgroundColor: s.color ?? '#94a3b8' }}
                                                />
                                                {s.name}
                                            </p>
                                            <ul className="space-y-1">
                                                {s.topics.length === 0 && (
                                                    <li className="text-xs text-slate-400">Sem conteúdos cadastrados.</li>
                                                )}
                                                {s.topics.map((t) => (
                                                    <li key={t.id}>
                                                        <label className="flex cursor-pointer items-center gap-3 rounded-lg px-2 py-1.5 hover:bg-slate-50">
                                                            <input
                                                                type="checkbox"
                                                                checked={studied.includes(t.id)}
                                                                onChange={() => toggleStudied(t.id)}
                                                                className="h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
                                                            />
                                                            <span
                                                                className={
                                                                    'text-sm ' +
                                                                    (studied.includes(t.id)
                                                                        ? 'text-slate-400 line-through'
                                                                        : 'text-slate-700')
                                                                }
                                                            >
                                                                {t.name}
                                                            </span>
                                                        </label>
                                                    </li>
                                                ))}
                                            </ul>
                                        </div>
                                    ))}
                                </div>

                                <p className="mt-4 text-xs text-slate-400">
                                    {studied.length} aula(s) marcada(s) como já estudada(s).
                                </p>
                            </section>
                        )}

                        {Object.keys(errors).length > 0 && (
                            <div className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                                {Object.values(errors)[0]}
                            </div>
                        )}
                    </div>

                    {/* Footer / navegação */}
                    <div className="flex items-center justify-between border-t border-slate-100 px-6 py-4">
                        <button
                            type="button"
                            onClick={back}
                            disabled={step === 1}
                            className="rounded-lg px-4 py-2 text-sm font-medium text-slate-600 transition enabled:hover:bg-slate-100 disabled:opacity-40"
                        >
                            ← Voltar
                        </button>

                        <span className="text-xs text-slate-400">
                            Passo {step} de {STEPS.length}
                        </span>

                        {step === 1 && mode === 'personalizado' ? (
                            <button
                                type="button"
                                onClick={submitCustomPlan}
                                disabled={!canSubmitCustomPlan || customSubmitting}
                                className="rounded-lg bg-brand-600 px-5 py-2 text-sm font-semibold text-white shadow-sm transition enabled:hover:bg-brand-700 disabled:opacity-40"
                            >
                                {customSubmitting ? 'Criando…' : 'Criar disciplinas e continuar →'}
                            </button>
                        ) : step < STEPS.length ? (
                            <button
                                type="button"
                                onClick={next}
                                disabled={!canNext()}
                                className="rounded-lg bg-brand-600 px-5 py-2 text-sm font-semibold text-white shadow-sm transition enabled:hover:bg-brand-700 disabled:opacity-40"
                            >
                                Continuar →
                            </button>
                        ) : (
                            <button
                                type="button"
                                onClick={submit}
                                disabled={processing}
                                className="rounded-lg bg-brand-600 px-5 py-2 text-sm font-semibold text-white shadow-sm transition enabled:hover:bg-brand-700 disabled:opacity-60"
                            >
                                {processing ? 'Montando…' : 'Concluir e montar plano'}
                            </button>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
