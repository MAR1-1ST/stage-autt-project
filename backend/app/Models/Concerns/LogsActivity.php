<?php

namespace App\Models\Concerns;

use App\Models\LogActivite;

trait LogsActivity
{
    public static function bootLogsActivity(): void
    {
        static::created(function ($model) {
            static::writeActivityLog($model, 'create');
        });

        static::updated(function ($model) {
            static::writeActivityLog($model, 'update');
        });

        static::deleted(function ($model) {
            static::writeActivityLog($model, 'delete');
        });
    }

    protected static function writeActivityLog($model, string $action): void
    {
        if (! auth()->check()) {
            return;
        }

        $entite = class_basename($model);
        $details = method_exists($model, 'logLabel')
            ? $model->logLabel()
            : "{$entite} #{$model->getKey()}";

        if ($action === 'update') {
            $changed = array_keys($model->getChanges());
            if (! empty($changed)) {
                $details .= ' (' . implode(',', $changed) . ')';
            }
        }

        LogActivite::create([
            'user_id' => auth()->id(),
            'action'  => $action,
            'entite'  => $entite,
            'details' => $details,
            'ip'      => request()?->ip(),
        ]);
    }
}
