<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('validations', function (Blueprint $table) {
            $table->id();
            $table->foreignId('demande_conge_id')->constrained('demande_conges')->cascadeOnDelete();
            $table->foreignId('validateur_id')->constrained('users');
            $table->unsignedSmallInteger('niveau');
            $table->string('decision')->nullable();
            $table->text('commentaire')->nullable();
            $table->timestamp('date_decision')->nullable();
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('validations');
    }
};
