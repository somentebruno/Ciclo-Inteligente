<?php

namespace App\Http\Middleware;

use App\Concerns\ResolvesCurrentUser;
use App\Models\Announcement;
use App\Models\StudyCycle;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    use ResolvesCurrentUser;

    /**
     * The root template loaded on the first page visit.
     */
    protected $rootView = 'app';

    /**
     * Determine the current asset version.
     */
    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    /**
     * Define the props that are shared by default to every page.
     *
     * @return array<string, mixed>
     */
    public function share(Request $request): array
    {
        $user = $this->currentUser($request);

        // The plan the user is currently viewing (single source of truth) plus
        // all of their plans, for the sidebar plan switcher. Lazy, so a
        // controller that switches the active plan (opening a plan page) is
        // reflected in the same response.
        $active = fn () => $this->activePlan($request)?->only('id', 'name');
        $plans = fn () => $user ? $this->plansFor($user) : collect();

        return [
            ...parent::share($request),
            'appName' => config('app.name'),
            'auth' => [
                'user' => $user
                    ? $user->only('id', 'name', 'email')
                    : null,
            ],
            'currentPlan' => $active,
            'userPlans' => $plans,
            'flash' => [
                'success' => fn () => $request->session()->get('success'),
                'error' => fn () => $request->session()->get('error'),
            ],
        ];
    }

    /**
     * The user's plans for the sidebar switcher, newest first, with the logo
     * of the edital each one was created from.
     *
     * @return \Illuminate\Support\Collection<int, array<string, mixed>>
     */
    private function plansFor(User $user): Collection
    {
        $plans = $user->studyCycles()
            ->with('course:id,announcement_id')
            ->latest('id')
            ->get(['id', 'name', 'status', 'course_id', 'created_at']);

        $images = Announcement::whereIn('id', $plans->pluck('course.announcement_id')->filter())
            ->pluck('image', 'id');

        return $plans->map(fn (StudyCycle $plan) => [
            'id' => $plan->id,
            'name' => $plan->name,
            'created_at' => $plan->created_at->format('d/m/Y'),
            'archived' => $plan->status === 'archived',
            'image' => $images[$plan->course?->announcement_id] ?? null,
        ]);
    }
}
