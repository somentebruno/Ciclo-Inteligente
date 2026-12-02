import { Link, router } from '@inertiajs/react';
import { ArchiveBoxIcon, ChevronRightIcon, PlusIcon, Squares2X2Icon } from '@heroicons/react/24/outline';
import AppLayout from '@/Layouts/AppLayout';

const dash = <span className="text-slate-400">—</span>;

function PlanLogo({ plan }) {
    return plan.image ? (
        <img
            src={plan.image}
            alt=""
            className="h-14 w-14 shrink-0 rounded-lg border border-slate-200 bg-white object-contain p-1 dark:border-slate-700"
        />
    ) : (
        <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-brand-50 text-brand-600 dark:border-slate-700 dark:bg-brand-600/20">
            <Squares2X2Icon className="h-6 w-6" />
        </span>
    );
}

function Stat({ label, children }) {
    return (
        <div className="px-4 text-center">
            <p className="whitespace-nowrap text-[11px] font-medium uppercase tracking-wide text-slate-500">{label}</p>
            <div className="mt-1 text-sm font-semibold text-slate-800 dark:text-slate-100">{children}</div>
        </div>
    );
}

function Progress({ value }) {
    return (
        <div className="flex items-center gap-3">
            <div className="h-1.5 w-24 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                <div className="h-full rounded-full bg-brand-600" style={{ width: `${value}%` }} />
            </div>
            <span>{value}%</span>
        </div>
    );
}

function accuracyClass(accuracy) {
    if (accuracy >= 70) return 'text-emerald-600';
    if (accuracy >= 50) return 'text-amber-600';
    return 'text-red-600';
}

function PlanRow({ plan }) {
    const details = [plan.cargo_name, `Criado em ${plan.created_at}`].filter(Boolean).join(' · ');

    return (
        <li
            className={
                'relative flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-4 transition hover:border-brand-300 dark:border-slate-800 dark:bg-slate-900 lg:flex-row lg:items-center ' +
                (plan.is_archived ? 'bg-slate-50/80 dark:bg-slate-900/60' : '')
            }
        >
            {/* The whole card opens the plan; the unarchive button sits above this link. */}
            <Link href={`/planos/${plan.id}`} className="absolute inset-0 rounded-xl" aria-label={`Abrir ${plan.name}`} />

            <div className={'flex min-w-0 flex-1 items-center gap-4 ' + (plan.is_archived ? 'opacity-60' : '')}>
                <PlanLogo plan={plan} />
                <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                        <p className="truncate text-lg font-semibold text-slate-900 dark:text-white">{plan.name}</p>
                        {plan.is_archived && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-500 dark:bg-slate-800">
                                <ArchiveBoxIcon className="h-3.5 w-3.5" />
                                Arquivado
                            </span>
                        )}
                    </div>
                    {plan.edital && <p className="truncate text-sm text-slate-600 dark:text-slate-300">{plan.edital}</p>}
                    <p className="truncate text-xs text-slate-500 dark:text-slate-400">{details}</p>
                </div>
            </div>

            <div
                className={
                    'flex items-center divide-x divide-slate-200 dark:divide-slate-700 lg:border-l lg:border-slate-200 lg:pl-2 dark:lg:border-slate-700 ' +
                    (plan.is_archived ? 'opacity-60' : '')
                }
            >
                <Stat label="Avanço no edital">
                    <Progress value={plan.progress} />
                </Stat>
                <Stat label="Horas de estudo">{plan.study_time ?? dash}</Stat>
                <Stat label="Questões">{plan.questions || dash}</Stat>
                <Stat label="Desempenho">
                    {plan.accuracy === null ? dash : <span className={accuracyClass(plan.accuracy)}>{plan.accuracy}%</span>}
                </Stat>
            </div>

            <div className="flex items-center justify-end gap-2">
                {plan.is_archived && (
                    <button
                        type="button"
                        onClick={() => router.post(`/planos/${plan.id}/arquivar`, {}, { preserveScroll: true })}
                        className="relative z-10 inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
                    >
                        <ArchiveBoxIcon className="h-4 w-4" />
                        Desarquivar
                    </button>
                )}
                <ChevronRightIcon className="h-5 w-5 text-slate-400" />
            </div>
        </li>
    );
}

export default function PlanosIndex({ myPlans = [] }) {
    const active = myPlans.filter((plan) => !plan.is_archived);
    const archived = myPlans.filter((plan) => plan.is_archived);

    return (
        <div className="mx-auto max-w-6xl space-y-4">
            <div className="flex items-center justify-between gap-4">
                <p className="text-sm text-slate-600 dark:text-slate-300">
                    {active.length} {active.length === 1 ? 'plano ativo' : 'planos ativos'}
                </p>
                <Link
                    href="/announcements"
                    className="inline-flex items-center gap-1.5 rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700"
                >
                    <PlusIcon className="h-4 w-4" />
                    Criar plano
                </Link>
            </div>

            {myPlans.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500 dark:border-slate-700 dark:bg-slate-900">
                    Você ainda não tem planos. Escolha um edital em{' '}
                    <Link href="/announcements" className="font-semibold text-brand-600 hover:underline">
                        Provas e Concursos
                    </Link>{' '}
                    para criar o primeiro.
                </div>
            ) : (
                <ul className="space-y-3">
                    {active.map((plan) => (
                        <PlanRow key={plan.id} plan={plan} />
                    ))}
                </ul>
            )}

            {archived.length > 0 && (
                <section className="space-y-3 pt-4">
                    <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500">Planos arquivados</h2>
                    <ul className="space-y-3">
                        {archived.map((plan) => (
                            <PlanRow key={plan.id} plan={plan} />
                        ))}
                    </ul>
                </section>
            )}
        </div>
    );
}

PlanosIndex.layout = (page) => (
    <AppLayout title="Planos" subtitle="Gerencie seus planos de estudo">
        {page}
    </AppLayout>
);
