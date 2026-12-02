<?php

namespace App\Http\Controllers;

use App\Services\PciConcursosService;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;
use RuntimeException;

class AnnouncementController extends Controller
{
    private const PER_PAGE = 10;

    private const UFS = [
        'ac', 'al', 'am', 'ap', 'ba', 'ce', 'df', 'es', 'go', 'ma', 'mg', 'ms', 'mt', 'pa',
        'pb', 'pe', 'pi', 'pr', 'rj', 'rn', 'ro', 'rr', 'rs', 'sc', 'se', 'sp', 'to',
    ];

    public function index(Request $request, PciConcursosService $pci): Response
    {
        // Query values may arrive as arrays, so anything that is not a string is ignored.
        $q = $request->query('q');
        $q = is_string($q) ? Str::limit(trim($q), 100, '') : '';

        $uf = $request->query('uf');
        $uf = is_string($uf) && in_array(strtolower($uf), self::UFS, true) ? strtolower($uf) : '';

        $items = [];
        $coverage = null;
        $unavailable = false;

        try {
            $items = $pci->announcements($q ?: null, $uf ?: null);
            $coverage = $q === '' ? $pci->listCoverage() : null;
        } catch (RuntimeException $e) {
            report($e);
            $unavailable = true;
        }

        $lastPage = max(1, (int) ceil(count($items) / self::PER_PAGE));
        $page = min($lastPage, max(1, (int) $request->query('page', 1)));

        return Inertia::render('Announcements', [
            'announcements' => array_slice($items, ($page - 1) * self::PER_PAGE, self::PER_PAGE),
            'filters' => ['q' => $q, 'uf' => $uf],
            'pagination' => ['page' => $page, 'lastPage' => $lastPage, 'total' => count($items)],
            'coverage' => $coverage,
            'unavailable' => $unavailable,
        ]);
    }
}
