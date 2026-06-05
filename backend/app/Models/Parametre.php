<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Parametre extends Model
{
    protected $fillable = ['cle', 'valeur', 'libelle'];

    protected static array $cache = [];

    public static function get(string $cle, $default = null)
    {
        if (array_key_exists($cle, static::$cache)) {
            return static::$cache[$cle];
        }

        $param = static::where('cle', $cle)->first();
        $value = $param ? $param->valeur : $default;
        static::$cache[$cle] = $value;

        return $value;
    }

    public static function set(string $cle, $valeur): self
    {
        $param = static::updateOrCreate(
            ['cle' => $cle],
            ['valeur' => (string) $valeur],
        );

        static::$cache[$cle] = $param->valeur;

        return $param;
    }

    public static function flushCache(): void
    {
        static::$cache = [];
    }
}
