<?php

namespace App\Providers;

use Illuminate\Support\Facades\Schema;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        //
    }

    public function boot(): void
    {
        // MySQL/MariaDB older row formats cap unique index key length;
        // 191 = max chars for utf8mb4 unique index under the 767-byte limit.
        Schema::defaultStringLength(191);
    }
}
