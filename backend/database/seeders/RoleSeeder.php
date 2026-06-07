<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\Models\Role;
use Spatie\Permission\PermissionRegistrar;

class RoleSeeder extends Seeder
{
    public function run(): void
    {
        Permission::firstOrCreate(['name' => 'conges.create', 'guard_name' => 'web']);

        $rolesPermissions = [
            'Admin' => Permission::pluck('name')->all(),
            'RH' => [
                'users.manage',
                'structure.manage',
                'conges.create',
                'conges.view_all',
                'pointage.view',
                'absences.manage',
                'reports.generate',
                'logs.view',
            ],
            'Responsable' => [
                'conges.create',
                'conges.validate',
                'conges.view_all',
                'pointage.view',
            ],
            'Employe' => [
                'conges.create',
                'notifications.view',
                'pointage.view',
            ],
        ];

        foreach ($rolesPermissions as $roleName => $perms) {
            $role = Role::firstOrCreate(['name' => $roleName, 'guard_name' => 'web']);
            $role->syncPermissions($perms);
        }

        app()[PermissionRegistrar::class]->forgetCachedPermissions();
    }
}
