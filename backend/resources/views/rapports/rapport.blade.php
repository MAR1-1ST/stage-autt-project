<!DOCTYPE html>
<html lang="fr">
<head>
    <meta charset="utf-8">
    <title>{{ $titre }}</title>
    <style>
        @page { margin: 24mm 16mm 18mm 16mm; }
        body { font-family: DejaVu Sans, sans-serif; color: #1F2430; font-size: 11px; }
        .header { border-bottom: 2px solid #EB5A29; padding-bottom: 8px; margin-bottom: 16px; }
        .header h1 { margin: 0 0 4px 0; font-size: 16px; color: #EB5A29; }
        .header h2 { margin: 0; font-size: 13px; color: #1F2430; font-weight: 600; }
        .meta { margin: 4px 0 0 0; color: #939597; font-size: 10px; }
        table { width: 100%; border-collapse: collapse; }
        thead th {
            background: #FAEBE5; color: #EB5A29; text-align: left;
            padding: 6px 8px; font-size: 10px; text-transform: uppercase; letter-spacing: 0.04em;
            border-bottom: 1px solid #EB5A29;
        }
        tbody td { padding: 6px 8px; border-bottom: 1px solid #F5F5F5; vertical-align: top; }
        tbody tr:nth-child(even) td { background: #F8FAFB; }
        .empty { text-align: center; color: #939597; padding: 24px 0; }
        .footer { margin-top: 16px; color: #939597; font-size: 10px; text-align: right; }
    </style>
</head>
<body>
    <div class="header">
        <h1>Agence Urbaine de Taza-Taounate</h1>
        <h2>{{ $titre }}</h2>
        <p class="meta">Période : {{ $periode }} &nbsp;·&nbsp; Généré le {{ $genere_le }}</p>
    </div>

    @if (empty($lignes))
        <div class="empty">Aucune donnée pour cette période.</div>
    @else
        <table>
            <thead>
                <tr>
                    @foreach ($colonnes as $c)
                        <th>{{ $c }}</th>
                    @endforeach
                </tr>
            </thead>
            <tbody>
                @foreach ($lignes as $row)
                    <tr>
                        @foreach ($row as $cell)
                            <td>{{ $cell ?? '—' }}</td>
                        @endforeach
                    </tr>
                @endforeach
            </tbody>
        </table>
    @endif

    <div class="footer">{{ count($lignes) }} ligne(s)</div>
</body>
</html>
