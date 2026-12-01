import { useEffect, useState } from 'react';
import { Head, Link, usePage, router } from '@inertiajs/react';
import { QuestionMarkCircleIcon, BellIcon, MoonIcon, SunIcon } from '@heroicons/react/24/outline';

/* --- Inline icons (heroicons-style) ------------------------------------- */
const iconProps = {
    fill: 'none',
    viewBox: '0 0 24 24',
    strokeWidth: 2.5,
    stroke: 'currentColor',
    className: 'h-6 w-6 shrink-0',
};

const HomeIcon = () => (
    <svg {...iconProps}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 12l8.954-8.955c.44-.439 1.152-.439 1.592 0L21.75 12M4.5 9.75v10.125c0 .621.504 1.125 1.125 1.125H9.75v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21h4.125c.621 0 1.125-.504 1.125-1.125V9.75M8.25 21h8.25" />
    </svg>
);

const TargetIcon = () => (
    <svg {...iconProps}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 21a9 9 0 100-18 9 9 0 000 18z" />
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 15a3 3 0 100-6 3 3 0 000 6z" />
    </svg>
);
const TasksIcon = () => (
    <svg {...iconProps}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
);
const ReviewIcon = () => (
    <svg {...iconProps}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992V4.356M2.985 19.644v-4.992h4.992M4.51 9.349a7.5 7.5 0 0113.36-2.212m2.13 5.516a7.5 7.5 0 01-13.36 2.212" />
    </svg>
);
const CalendarIcon = () => (
    <svg {...iconProps}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 7.5v11.25m-18 0A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75m-18 0v-7.5A2.25 2.25 0 015.25 9h13.5A2.25 2.25 0 0121 11.25v7.5" />
    </svg>
);
const ChartIcon = () => (
    <svg {...iconProps}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 013 19.875v-6.75zM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V8.625zM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V4.125z" />
    </svg>
);
const CycleIcon = () => (
    <svg {...iconProps}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 6a7.5 7.5 0 107.5 7.5h-7.5V6z" />
        <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 10.5H21A7.5 7.5 0 0013.5 3v7.5z" />
    </svg>
);
const PlansIcon = () => (
    <svg {...iconProps}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6A2.25 2.25 0 016 3.75h2.25A2.25 2.25 0 0110.5 6v2.25a2.25 2.25 0 01-2.25 2.25H6a2.25 2.25 0 01-2.25-2.25V6zM3.75 15.75A2.25 2.25 0 016 13.5h2.25a2.25 2.25 0 012.25 2.25V18a2.25 2.25 0 01-2.25 2.25H6A2.25 2.25 0 013.75 18v-2.25zM13.5 6a2.25 2.25 0 012.25-2.25H18A2.25 2.25 0 0120.25 6v2.25A2.25 2.25 0 0118 10.5h-2.25a2.25 2.25 0 01-2.25-2.25V6zM13.5 15.75a2.25 2.25 0 012.25-2.25H18a2.25 2.25 0 012.25 2.25V18A2.25 2.25 0 0118 20.25h-2.25A2.25 2.25 0 0113.5 18v-2.25z" />
    </svg>
);
const BookIcon = () => (
    <svg {...iconProps}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 6.042A8.967 8.967 0 006 3.75c-1.052 0-2.062.18-3 .512v14.25A8.987 8.987 0 016 18c2.305 0 4.408.867 6 2.292m0-14.25a8.966 8.966 0 016-2.292c1.052 0 2.062.18 3 .512v14.25A8.987 8.987 0 0018 18a8.967 8.967 0 00-6 2.292m0-14.25v14.25" />
    </svg>
);
const GridIcon = () => (
    <svg {...iconProps}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6a2.25 2.25 0 012.25-2.25h.75A2.25 2.25 0 019 6v.75a2.25 2.25 0 01-2.25 2.25H6A2.25 2.25 0 013.75 6.75V6zM3.75 17.25A2.25 2.25 0 016 15h.75a2.25 2.25 0 012.25 2.25V18a2.25 2.25 0 01-2.25 2.25H6A2.25 2.25 0 013.75 18v-.75zM13.5 6a2.25 2.25 0 012.25-2.25H18A2.25 2.25 0 0120.25 6v.75A2.25 2.25 0 0118 9h-.75a2.25 2.25 0 01-2.25-2.25V6zM13.5 17.25A2.25 2.25 0 0115.75 15h.75a2.25 2.25 0 012.25 2.25V18a2.25 2.25 0 01-2.25 2.25h-.75a2.25 2.25 0 01-2.25-2.25v-.75z" />
    </svg>
);
const MenuIcon = () => (
    <svg {...iconProps} className="h-6 w-6">
        <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6.75h16.5M3.75 12h16.5M3.75 17.25h16.5" />
    </svg>
);
const SidebarToggleIcon = () => (
    <svg {...iconProps}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6A2.25 2.25 0 016 3.75h12A2.25 2.25 0 0120.25 6v12A2.25 2.25 0 0118 20.25H6A2.25 2.25 0 013.75 18V6zM9 3.75v16.5" />
    </svg>
);
const CloseIcon = () => (
    <svg {...iconProps} className="h-6 w-6">
        <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
    </svg>
);
const ChevronDownIcon = () => (
    <svg {...iconProps} className="h-4 w-4">
        <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
    </svg>
);

function SidebarToggle({ collapsed, onToggle }) {
    return (
        <div className="group relative">
            <button
                type="button"
                onClick={onToggle}
                aria-label={collapsed ? 'Expandir menu' : 'Recolher menu'}
                aria-pressed={collapsed}
                className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-800 text-slate-300 transition hover:bg-slate-700 hover:text-white"
            >
                <SidebarToggleIcon />
            </button>
            <span
                role="tooltip"
                className="pointer-events-none absolute left-full top-1/2 z-50 ml-2 -translate-y-1/2 whitespace-nowrap rounded-lg bg-slate-700 px-3 py-1.5 text-sm font-semibold text-white opacity-0 shadow-lg transition-opacity group-hover:opacity-100 group-focus-within:opacity-100"
            >
                {collapsed ? 'Expandir menu' : 'Recolher menu'}
            </span>
        </div>
    );
}

/* --- Sidebar navigation ------------------------------------------------- */
// "Disciplinas" sempre aponta para o plano atualmente selecionado (o mesmo
// `currentPlan` do seletor no topo) — muda de destino conforme o plano ativo
// muda, em vez de levar a uma lista genérica desvinculada do plano.
function buildNavigation(currentPlan) {
    return [
        { name: 'Home', href: '/home', icon: HomeIcon },
        { name: 'Planos', href: '/planos', icon: PlansIcon },
        { name: 'Metas do dia', href: '/metas-do-dia', icon: TargetIcon },
        { name: 'Tarefas', href: '/tarefas', icon: TasksIcon },
        { name: 'Revisões', href: '/revisoes', icon: ReviewIcon },
        { name: 'Meu plano semanal', href: '/plano-semanal', icon: CalendarIcon },
        { name: 'Planejamento', href: '/planejamento', icon: CycleIcon },
        {
            name: 'Disciplinas',
            href: currentPlan ? `/planos/${currentPlan.id}` : '/planos',
            icon: GridIcon,
        },
        { name: 'Desempenho', href: '/desempenho', icon: ChartIcon },
        { name: 'Edital Verticalizado', href: '/edital-verticalizado', icon: BookIcon },
    ];
}

function Sidebar({ currentUrl, currentPlan, onNavigate, collapsed = false, onToggle }) {
    const navigation = buildNavigation(currentPlan);

    // Quando mais de um item aponta para o mesmo caminho (ex: "Disciplinas"
    // e "Planos" ambos sob /planos/*), só o mais específico fica destacado.
    const matches = navigation.filter(
        (item) => currentUrl === item.href || currentUrl.startsWith(item.href + '/'),
    );
    const activeHref = matches.length
        ? matches.reduce((a, b) => (b.href.length > a.href.length ? b : a)).href
        : null;

    return (
        <div className="flex h-full flex-col bg-slate-900 text-slate-300">
            <div
                className={
                    'flex h-16 items-center gap-2 ' + (collapsed ? 'justify-center px-0' : 'px-4')
                }
            >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-600 text-sm font-bold text-white">
                    CI
                </span>
                {!collapsed && (
                    <span className="whitespace-nowrap text-base font-semibold text-white">
                        Ciclo Inteligente
                    </span>
                )}
                {!collapsed && onToggle && (
                    <div className="ml-auto">
                        <SidebarToggle collapsed={collapsed} onToggle={onToggle} />
                    </div>
                )}
            </div>

            {collapsed && onToggle && (
                <div className="flex justify-center pb-1">
                    <SidebarToggle collapsed={collapsed} onToggle={onToggle} />
                </div>
            )}

            <nav className={'flex-1 space-y-1 py-4 ' + (collapsed ? 'px-2' : 'px-3')}>
                {navigation.map((item) => {
                    const active = item.href === activeHref;
                    const Icon = item.icon;
                    return (
                        <Link
                            key={item.name}
                            href={item.href}
                            onClick={onNavigate}
                            title={collapsed ? item.name : undefined}
                            aria-label={item.name}
                            className={
                                'flex items-center rounded-lg py-2.5 text-sm font-medium transition ' +
                                (collapsed ? 'justify-center px-0' : 'gap-3 px-3') +
                                ' ' +
                                (active
                                    ? 'bg-brand-600 text-white'
                                    : 'text-slate-300 hover:bg-slate-800 hover:text-white')
                            }
                        >
                            <Icon />
                            {!collapsed && <span className="whitespace-nowrap">{item.name}</span>}
                        </Link>
                    );
                })}
            </nav>

            {!collapsed && (
                <div className="border-t border-slate-800 px-6 py-4 text-xs text-slate-500">
                    v0.1 · plano de estudos inteligente
                </div>
            )}
        </div>
    );
}

/* --- User avatar/dropdown ------------------------------------------------ */
function UserMenu({ user }) {
    const [open, setOpen] = useState(false);

    return (
        <div className="relative">
            <button
                type="button"
                onClick={() => setOpen((v) => !v)}
                className="flex items-center gap-1.5 rounded-lg transition hover:bg-slate-100 dark:hover:bg-slate-800 px-2 py-1"
                aria-label={user.name}
            >
                <span className="text-right hidden sm:block">
                    <div className="text-xs font-medium text-slate-900 dark:text-white leading-tight">{user.name}</div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 leading-tight">@{user.email?.split('@')[0] || user.email}</div>
                </span>
                <div className="h-8 w-8 rounded-full bg-gradient-to-br from-brand-400 to-brand-600 flex items-center justify-center text-white font-semibold text-xs flex-shrink-0">
                    {user.name?.charAt(0).toUpperCase()}
                </div>
            </button>

            {open && (
                <>
                    <div
                        className="fixed inset-0 z-10"
                        onClick={() => setOpen(false)}
                    />
                    <div className="absolute right-0 top-full mt-2 w-48 rounded-lg bg-white dark:bg-slate-900 shadow-lg ring-1 ring-slate-200 dark:ring-slate-700 z-20">
                        <Link
                            href="/profile"
                            className="block px-4 py-2 text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                        >
                            Perfil
                        </Link>
                        <button
                            type="button"
                            onClick={() => router.post('/logout')}
                            className="w-full text-left px-4 py-2 text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 border-t border-slate-200 dark:border-slate-700"
                        >
                            Sair
                        </button>
                    </div>
                </>
            )}
        </div>
    );
}

function TopBar({ title, children, user, onMobileMenuToggle, mobileOpen, isDark, onToggleTheme }) {

    return (
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between px-4 sm:px-6 bg-white dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800">
            {/* Mobile menu toggle */}
            <button
                type="button"
                className="text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-slate-100 transition lg:hidden -ml-2"
                onClick={onMobileMenuToggle}
                aria-label="Abrir menu"
            >
                {mobileOpen ? <CloseIcon /> : <MenuIcon />}
            </button>

            {/* Left: Title + Subtitle */}
            <div className="flex-1 ml-4 lg:ml-0">
                {title && (
                    <div>
                        <h1 className="text-lg font-semibold text-slate-900 dark:text-white">{title}</h1>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                            {children}
                        </p>
                    </div>
                )}
            </div>

            {/* Right: Actions + Profile */}
            <div className="flex items-center gap-5 ml-auto">
                {/* Help button */}
                <button
                    type="button"
                    className="text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-slate-100 transition"
                    title="Ajuda"
                    aria-label="Ajuda"
                >
                    <QuestionMarkCircleIcon className="w-5 h-5" />
                </button>

                {/* Notifications */}
                <button
                    type="button"
                    className="text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-slate-100 transition relative"
                    title="Notificações"
                    aria-label="Notificações"
                >
                    <BellIcon className="w-5 h-5" />
                    <span className="absolute -top-1 -right-1 h-2 w-2 bg-red-500 rounded-full"></span>
                </button>

                {/* Theme toggle */}
                <button
                    type="button"
                    onClick={onToggleTheme}
                    className="text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-slate-100 transition"
                    title={isDark ? 'Tema claro' : 'Tema escuro'}
                    aria-label={isDark ? 'Tema claro' : 'Tema escuro'}
                >
                    {isDark ? <SunIcon className="w-5 h-5" /> : <MoonIcon className="w-5 h-5" />}
                </button>

                {/* User menu */}
                {user && <UserMenu user={user} />}
            </div>
        </header>
    );
}

/* --- Flash de sucesso/erro (back()->with('success'|'error', ...)) ------- */
function FlashToast() {
    const { props } = usePage();
    const { success, error } = props.flash ?? {};
    const [message, setMessage] = useState(null);
    const [visible, setVisible] = useState(false);

    useEffect(() => {
        if (!success && !error) return;
        setMessage(success ? { type: 'success', text: success } : { type: 'error', text: error });
        setVisible(true);
        const hide = setTimeout(() => setVisible(false), 4000);
        return () => clearTimeout(hide);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [success, error]);

    if (!message) return null;

    return (
        <div
            role="status"
            className={
                'fixed bottom-24 right-6 z-50 max-w-sm rounded-lg px-4 py-3 text-sm font-medium text-white shadow-lg transition-all duration-300 ' +
                (visible ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-2 opacity-0') +
                ' ' +
                (message.type === 'success' ? 'bg-emerald-600' : 'bg-red-600')
            }
        >
            {message.text}
        </div>
    );
}

/* --- Main layout -------------------------------------------------------- */
export default function AppLayout({ title, children }) {
    const { url, props } = usePage();
    const [mobileOpen, setMobileOpen] = useState(false);
    // Sidebar recolhida (só desktop). A escolha fica salva no navegador.
    const [collapsed, setCollapsed] = useState(() => {
        try {
            return localStorage.getItem('sidebar-collapsed') === '1';
        } catch {
            return false;
        }
    });
    const [isDark, setIsDark] = useState(() => {
        try {
            return localStorage.getItem('theme-dark') === '1';
        } catch {
            return false;
        }
    });

    // Aplicar classe 'dark' ao documentElement quando isDark mudar
    useEffect(() => {
        try {
            if (isDark) {
                document.documentElement.classList.add('dark');
            } else {
                document.documentElement.classList.remove('dark');
            }
        } catch {}
    }, [isDark]);

    const toggleCollapsed = () => {
        setCollapsed((v) => {
            try {
                localStorage.setItem('sidebar-collapsed', v ? '0' : '1');
            } catch {
                /* localStorage indisponível: segue sem persistir */
            }
            return !v;
        });
    };
    const { currentPlan, userPlans = [], auth } = props;

    const handlePlanChange = (e) => {
        const planId = e.target.value;
        if (!planId || String(currentPlan?.id) === planId) return;
        router.post(`/planos/${planId}/ativar`, {}, { preserveScroll: true });
    };

    return (
        <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-50 transition-colors">
            {title ? <Head title={title} /> : null}

            {/* Fixed sidebar (desktop) */}
            <aside
                className={
                    'fixed inset-y-0 left-0 z-30 hidden transition-[width] duration-200 lg:block ' +
                    (collapsed ? 'w-16' : 'w-64')
                }
            >
                <Sidebar
                    currentUrl={url}
                    currentPlan={currentPlan}
                    collapsed={collapsed}
                    onToggle={toggleCollapsed}
                />
            </aside>

            {/* Mobile off-canvas sidebar */}
            {mobileOpen && (
                <div className="fixed inset-0 z-40 lg:hidden">
                    <div
                        className="absolute inset-0 bg-slate-900/50"
                        onClick={() => setMobileOpen(false)}
                    />
                    <aside className="absolute inset-y-0 left-0 w-64">
                        <Sidebar
                            currentUrl={url}
                            currentPlan={currentPlan}
                            onNavigate={() => setMobileOpen(false)}
                        />
                    </aside>
                </div>
            )}

            {/* Content column */}
            <div
                className={
                    'transition-[padding] duration-200 ' + (collapsed ? 'lg:pl-16' : 'lg:pl-64')
                }
            >
                {/* Top bar */}
                <TopBar
                    title={title}
                    user={auth?.user}
                    mobileOpen={mobileOpen}
                    onMobileMenuToggle={() => setMobileOpen((v) => !v)}
                    isDark={isDark}
                    onToggleTheme={() => setIsDark((v) => {
                        try {
                            localStorage.setItem('theme-dark', v ? '0' : '1');
                        } catch {}
                        return !v;
                    })}
                >
                    {userPlans.length > 1 ? (
                        <select
                            value={currentPlan?.id ?? ''}
                            onChange={handlePlanChange}
                            title="Trocar o plano ativo"
                            className="rounded-md border-0 py-1 pl-2 pr-8 text-xs font-medium text-slate-600 ring-1 ring-inset ring-slate-200 focus:ring-2 focus:ring-brand-600"
                        >
                            {userPlans.map((p) => (
                                <option key={p.id} value={p.id}>
                                    {p.name}
                                </option>
                            ))}
                        </select>
                    ) : currentPlan ? (
                        <span className="text-xs text-slate-600">
                            {currentPlan.name}
                        </span>
                    ) : (
                        <Link
                            href="/planos"
                            className="text-xs font-medium text-brand-600 hover:text-brand-700"
                        >
                            Criar um plano
                        </Link>
                    )}
                </TopBar>

                <main className="px-4 py-6 sm:px-6 lg:px-8 dark:bg-slate-950">{children}</main>
            </div>

            <FlashToast />
        </div>
    );
}
