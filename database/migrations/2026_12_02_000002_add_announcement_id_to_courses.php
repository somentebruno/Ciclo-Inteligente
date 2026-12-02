<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('courses', function (Blueprint $table) {
            // PCI Concursos id of the edital this catalog course covers (see announcements).
            $table->unsignedBigInteger('announcement_id')->nullable()->index();
        });
    }

    public function down(): void
    {
        Schema::table('courses', function (Blueprint $table) {
            $table->dropIndex(['announcement_id']);
            $table->dropColumn('announcement_id');
        });
    }
};
