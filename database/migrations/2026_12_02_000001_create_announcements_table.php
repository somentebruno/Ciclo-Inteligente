<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('announcements', function (Blueprint $table) {
            // The id is the one PCI Concursos uses.
            $table->unsignedBigInteger('id')->primary();
            $table->text('title');
            $table->string('uf', 20)->nullable()->index();
            $table->text('summary')->nullable();
            $table->date('starts_at')->nullable();
            $table->date('ends_at')->nullable()->index();
            $table->json('positions');
            $table->unsignedInteger('positions_total')->default(0);
            $table->text('url')->nullable();
            $table->text('image')->nullable();
            // Lowercase text without accents, for searching.
            $table->text('search_text');
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('announcements');
    }
};
