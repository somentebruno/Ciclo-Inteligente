import { Link, router, usePage } from '@inertiajs/react';
import { Menu, MenuButton, MenuItem, MenuItems, MenuSection, MenuHeading, MenuSeparator } from '@headlessui/react';
import { ChevronUpDownIcon, PlusIcon, Squares2X2Icon } from '@heroicons/react/24/outline';

function PlanLogo({ plan, size = 'h-8 w-8' }) {
    return plan?.image ? (
        <img
            src={plan.image}
            alt=""
            className={`${size} shrink-0 rounded-md border border-slate-200 bg-white object-contain p-0.5 dark:border-slate-700`}
        />
    ) : (
        <span
            className={`${size} flex shrink-0 items-center justify-center rounded-md bg-brand-50 text-brand-600 dark:bg-brand-600/20`}
        >
            <Squares2X2Icon className="h-4 w-4" />
        </span>
    );
}

function PlanOption({ plan, current }) {
    // On a plan's own page, switching opens the chosen plan's page instead.
    const onPlanPage = /^\/planos\/\d+/.test(usePage().url);

    return (
        <MenuItem>
            <button
                type="button"
                onClick={() => !current && router.post(`/planos/${plan.id}/ativar`, onPlanPage ? { open: true } : {}, { preserveScroll: !onPlanPage })}
                className="flex w-full items-center gap-3 px-3 py-2 text-left data-[focus]:bg-slate-50 dark:data-[focus]:bg-slate-800"
            >
                <PlanLogo plan={plan} size="h-9 w-9" />
                <span className="min-w-0">
                    <span
                        className={
                            'block truncate text-sm ' +
                            (current ? 'font-semibold text-brand-600' : 'text-slate-800 dark:text-slate-100')
                        }
                    >
                        {plan.name}
                    </span>
                    {!current && <span className="block text-xs text-slate-500">{plan.created_at}</span>}
                </span>
            </button>
        </MenuItem>
    );
}

/**
 * Sidebar button that shows the active plan and switches to another one.
 * Archived plans are listed apart, at the bottom.
 */
export default function PlanSwitcher({ plans, currentPlan, collapsed = false }) {
    const current = plans.find((plan) => plan.id === currentPlan?.id) ?? null;
    const active = plans.filter((plan) => !plan.archived);
    const archived = plans.filter((plan) => plan.archived);

    if (plans.length === 0) {
        return collapsed ? null : (
            <Link
                href="/announcements"
                className="flex items-center gap-2 rounded-xl border border-dashed border-slate-300 px-3 py-2.5 text-sm text-slate-600 hover:border-brand-400 hover:text-brand-600 dark:border-slate-700 dark:text-slate-300"
            >
                <PlusIcon className="h-4 w-4" />
                Criar um plano
            </Link>
        );
    }

    return (
        <Menu>
            <MenuButton
                title={collapsed ? current?.name ?? 'Selecionar plano' : undefined}
                aria-label="Selecionar plano ativo"
                className={
                    'flex w-full items-center gap-2 rounded-xl border border-slate-200 text-left hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800 ' +
                    (collapsed ? 'justify-center p-1.5' : 'px-3 py-2.5')
                }
            >
                <PlanLogo plan={current} />
                {!collapsed && (
                    <>
                        <span className="min-w-0 flex-1 truncate text-sm font-semibold text-slate-900 dark:text-white">
                            {current?.name ?? 'Selecionar plano'}
                        </span>
                        <ChevronUpDownIcon className="h-4 w-4 shrink-0 text-slate-400" />
                    </>
                )}
            </MenuButton>
            <MenuItems
                anchor={collapsed ? 'right start' : 'bottom start'}
                className="z-50 w-[var(--button-width)] min-w-60 rounded-xl focus:outline-none border border-slate-200 bg-white py-1 shadow-lg [--anchor-gap:6px] dark:border-slate-700 dark:bg-slate-900"
            >
                {active.map((plan) => (
                    <PlanOption key={plan.id} plan={plan} current={plan.id === current?.id} />
                ))}
                {archived.length > 0 && (
                    <>
                        {active.length > 0 && <MenuSeparator className="my-1 h-px bg-slate-200 dark:bg-slate-700" />}
                        <MenuSection>
                            <MenuHeading className="px-3 py-1 text-[11px] font-medium uppercase tracking-wide text-slate-400">
                                Arquivados
                            </MenuHeading>
                            {archived.map((plan) => (
                                <PlanOption key={plan.id} plan={plan} current={plan.id === current?.id} />
                            ))}
                        </MenuSection>
                    </>
                )}
            </MenuItems>
        </Menu>
    );
}
