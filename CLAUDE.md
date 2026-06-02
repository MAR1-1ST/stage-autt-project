# AUTT HR App — context for Claude Code

## What this is
HR app for Agence Urbaine de Taza-Taounate: leave requests (congés),
absences, lateness (retards), time-tracking (pointage), with hierarchical
validation. Roles: Admin, RH, Responsable, Employé. UI in FR + AR (RTL).

## Stack
Laravel 13 (API only) · React 19 + Vite · MySQL · Sanctum (auth) ·
spatie/laravel-permission (roles) · maatwebsite/excel (import) · barryvdh/laravel-dompdf (PDF).

## Build rules (IMPORTANT — keep it lean)
- This is a student PFE, not production. Favor clear, simple code over abstractions.
- Always scaffold with artisan generators: `php artisan make:model X -mcr`.
- One vertical slice at a time. Don't refactor unrelated files.
- Don't re-read large files you already know; this CLAUDE.md is the source of truth.
- No extra packages unless I approve them.

## Data model (single source of truth)
Org tree: Departement 1-N Division 1-N Service 1-N User.
User.responsable_id -> User (direct manager, self-ref).
User N-N Role N-N Permission (via spatie).
DemandeConge belongsTo User; hasMany Validation (validateur_id->User, niveau, decision).
Pointage(user, date, heure_entree, heure_sortie) -> drives Retard & Absence (auto, via scheduled job).
Notification, LogActivite both belongTo User.

## Design tokens (match the provided mockup — use these everywhere)
primary        #EB5A29   (buttons, active numbers, accents)
primary-soft   #FAEBE5   (active nav background)
bg             #F8FAFB   (page + sidebar)
surface        #FFFFFF   (cards)
text           #1F2430   (charcoal headings/body)
muted          #939597   (labels)
chip           #F5F5F5   (secondary buttons)
font: Poppins (headings/numbers) + Inter (body). Cards: white, radius 16px,
no borders — separation via the #F8FAFB gap. Generous padding.
