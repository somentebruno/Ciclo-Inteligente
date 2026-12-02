import { useEffect, useState } from 'react';
import { Head, Link, usePage, router } from '@inertiajs/react';
import { useTheme } from 'next-themes';
import {
    QuestionMarkCircleIcon,
    BellIcon,
    SunIcon,
    MoonIcon,
    HomeIcon,
    Squares2X2Icon,
    FlagIcon,
    ClipboardDocumentCheckIcon,
    ArrowPathIcon,
    CalendarDaysIcon,
    AdjustmentsHorizontalIcon,
    BookOpenIcon,
    BuildingLibraryIcon,
    ChartBarIcon,
    DocumentTextIcon,
    Bars3Icon,
    XMarkIcon,
    ViewColumnsIcon,
} from '@heroicons/react/24/outline';

const MenuIcon = (props) => <Bars3Icon {...props} />;
const CloseIcon = (props) => <XMarkIcon {...props} />;
const SidebarToggleIcon = (props) => <ViewColumnsIcon {...props} />;

function SidebarToggle({ collapsed, onToggle }) {
    return (
        <div className="group relative">
            <button
                type="button"
                onClick={onToggle}
                aria-label={collapsed ? 'Expandir menu' : 'Recolher menu'}
                aria-pressed={collapsed}
                className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-100 text-slate-600 transition hover:bg-slate-200 hover:text-slate-900 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 dark:hover:text-white"
            >
                <SidebarToggleIcon className="h-5 w-5" />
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
        { name: 'Planos', href: '/planos', icon: Squares2X2Icon },
        { name: 'Metas do dia', href: '/metas-do-dia', icon: FlagIcon },
        { name: 'Tarefas', href: '/tarefas', icon: ClipboardDocumentCheckIcon },
        { name: 'Revisões', href: '/revisoes', icon: ArrowPathIcon },
        { name: 'Meu plano semanal', href: '/plano-semanal', icon: CalendarDaysIcon },
        { name: 'Planejamento', href: '/planejamento', icon: AdjustmentsHorizontalIcon },
        {
            name: 'Disciplinas',
            href: currentPlan ? `/planos/${currentPlan.id}` : '/planos',
            icon: BookOpenIcon,
        },
        { name: 'Provas e Concursos', href: '/announcements', icon: BuildingLibraryIcon },
        { name: 'Desempenho', href: '/desempenho', icon: ChartBarIcon },
        { name: 'Edital Verticalizado', href: '/edital-verticalizado', icon: DocumentTextIcon },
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
        <div className="flex h-full flex-col bg-white text-slate-700 dark:bg-slate-900 dark:text-slate-300">
            <div
                className={
                    'flex h-16 items-center gap-2 ' + (collapsed ? 'justify-center px-0' : 'px-4')
                }
            >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-600 text-sm font-bold text-white">
                    CI
                </span>
                {!collapsed && (
                    <span className="whitespace-nowrap text-base font-semibold text-slate-900 dark:text-white">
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
                                'flex items-center rounded-lg py-2.5 transition ' +
                                (collapsed ? 'justify-center px-0' : 'gap-3 px-3') +
                                ' ' +
                                (active
                                    ? 'bg-brand-600 text-white'
                                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white')
                            }
                        >
                            <Icon className="h-4 w-4 shrink-0" strokeWidth={2} />
                            {!collapsed && (
                                <span
                                    className={
                                        'sidebar-item-label whitespace-nowrap ' +
                                        (active ? 'text-white' : '')
                                    }
                                >
                                    {item.name}
                                </span>
                            )}
                        </Link>
                    );
                })}
            </nav>

            {!collapsed && (
                <div className="border-t border-slate-200 px-6 py-4 text-xs text-slate-400 dark:border-slate-800 dark:text-slate-500">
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
                className="btn btn-ghost gap-2 h-auto py-1 px-2"
                aria-label={user.name}
            >
                <div className="text-right hidden sm:block flex-1 min-w-0">
                    <div className="text-sm font-medium leading-snug truncate">{user.name}</div>
                    <div className="text-xs opacity-60 leading-snug truncate">@{user.email?.split('@')[0] || user.email}</div>
                </div>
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
                    <div className="absolute right-0 top-full mt-2 w-48 rounded-lg bg-base-100 shadow-lg dropdown-content z-20">
                        <Link
                            href="/profile"
                            className="block px-4 py-2 text-sm hover:bg-base-200"
                        >
                            Perfil
                        </Link>
                        <button
                            type="button"
                            onClick={() => router.post('/logout')}
                            className="w-full text-left px-4 py-2 text-sm hover:bg-base-200 border-t border-base-200"
                        >
                            Sair
                        </button>
                    </div>
                </>
            )}
        </div>
    );
}

function TopBar({ title, subtitle, children, user, onMobileMenuToggle, mobileOpen, theme, onThemeChange, isMounted }) {
    const subtitleContent = subtitle ?? children;

    return (
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between px-4 sm:px-6 bg-[#F5F5F5] dark:bg-slate-950">
            {/* Mobile menu toggle */}
            <button
                type="button"
                className="btn btn-ghost btn-sm lg:hidden -ml-2"
                onClick={onMobileMenuToggle}
                aria-label="Abrir menu"
            >
                {mobileOpen ? <CloseIcon className="h-6 w-6" /> : <MenuIcon className="h-6 w-6" />}
            </button>

            {/* Left: Title + Subtitle */}
            <div className="flex-1 ml-4 lg:ml-0">
                {title && (
                    <div>
                        <h1 className="text-lg font-semibold">{title}</h1>
                        {subtitleContent && (
                            <p className="text-xs text-base-content/60 mt-0.5">
                                {subtitleContent}
                            </p>
                        )}
                    </div>
                )}
            </div>

            {/* Right: Actions + Profile */}
            <div className="flex items-center gap-5 ml-auto">
                {/* Help button */}
                <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    title="Ajuda"
                    aria-label="Ajuda"
                >
                    <QuestionMarkCircleIcon className="w-5 h-5" />
                </button>

                {/* Notifications */}
                <button
                    type="button"
                    className="btn btn-ghost btn-sm relative"
                    title="Notificações"
                    aria-label="Notificações"
                >
                    <BellIcon className="w-5 h-5" />
                    <span className="absolute -top-1 -right-1 h-2 w-2 bg-error rounded-full"></span>
                </button>

                {/* Theme toggle */}
                {isMounted && (
                    <button
                        type="button"
                        onClick={() => onThemeChange(theme === 'dark' ? 'light' : 'dark')}
                        className="btn btn-ghost btn-sm transition-colors"
                        title={theme === 'dark' ? 'Modo claro' : 'Modo escuro'}
                        aria-label={theme === 'dark' ? 'Modo claro' : 'Modo escuro'}
                    >
                        {theme === 'dark' ? (
                            <SunIcon className="w-5 h-5 transition-transform" />
                        ) : (
                            <MoonIcon className="w-5 h-5 transition-transform" />
                        )}
                    </button>
                )}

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
export default function AppLayout({ title, subtitle, children }) {
    const { url, props } = usePage();
    const { theme, setTheme } = useTheme();
    const [mounted, setMounted] = useState(false);
    const [mobileOpen, setMobileOpen] = useState(false);

    // Sidebar recolhida (só desktop). A escolha fica salva no navegador.
    const [collapsed, setCollapsed] = useState(() => {
        try {
            return localStorage.getItem('sidebar-collapsed') === '1';
        } catch {
            return false;
        }
    });

    useEffect(() => {
        setMounted(true);
    }, []);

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
        <div className="min-h-screen bg-[#F5F5F5] dark:bg-slate-950">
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
                    subtitle={subtitle}
                    user={auth?.user}
                    mobileOpen={mobileOpen}
                    onMobileMenuToggle={() => setMobileOpen((v) => !v)}
                    theme={theme}
                    onThemeChange={setTheme}
                    isMounted={mounted}
                >
                    {!subtitle && userPlans.length > 1 ? (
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
                    ) : !subtitle && currentPlan ? (
                        <span className="text-xs text-slate-600">
                            {currentPlan.name}
                        </span>
                    ) : null}
                </TopBar>

                <main className="px-4 py-6 sm:px-6 lg:px-8">{children}</main>
            </div>

            <FlashToast />
        </div>
    );
}
