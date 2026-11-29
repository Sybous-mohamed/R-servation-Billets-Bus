<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="UTF-8">

<style>
    @page { margin: 35px; }

    body {
        font-family: DejaVu Sans, sans-serif;
        color: #172338;
        font-size: 12px;
    }

    .header {
        background: #142c50;
        color: white;
        padding: 25px;
    }

    .header h1 {
        margin: 0;
        font-size: 26px;
    }

    .subtitle {
        color: #a8c6ed;
        margin-top: 7px;
    }

    .card {
        border: 1px solid #dce3ec;
        padding: 22px;
        margin-top: 18px;
    }

    .label {
        font-size: 10px;
        color: #65748a;
        text-transform: uppercase;
    }

    .value {
        font-size: 15px;
        font-weight: bold;
        margin-top: 7px;
    }

    table {
        width: 100%;
        border-collapse: collapse;
    }

    td {
        width: 50%;
        padding: 14px 8px;
        border-bottom: 1px solid #edf0f4;
        vertical-align: top;
    }

    .route {
        text-align: center;
        font-size: 20px;
        font-weight: bold;
        margin: 20px 0;
    }

    .qr {
        text-align: center;
        margin-top: 25px;
    }

    .qr img {
        width: 175px;
        height: 175px;
    }

    .footer {
        text-align: center;
        margin-top: 20px;
        color: #65748a;
        font-size: 10px;
    }
</style>
</head>

<body>

<div class="header">
    <h1>BUS RESERVATION</h1>
    <div class="subtitle">Billet électronique de voyage</div>
</div>

<div class="card">
    <div class="label">Numéro du billet</div>
    <div class="value">{{ $ticket->ticket_number }}</div>

    <div class="route">
        {{ $from->name }} &rarr; {{ $to->name }}
    </div>

    <table>
        <tr>
            <td>
                <div class="label">Passager</div>
                <div class="value">
                    {{ $reservation->passenger_name }}
                </div>
            </td>
            <td>
                <div class="label">Siège</div>
                <div class="value">
                    N° {{ $seatNumber }}
                </div>
            </td>
        </tr>

        <tr>
            <td>
                <div class="label">Départ</div>
                <div class="value">
                    {{ \Carbon\Carbon::parse($from->scheduled_departure_at)->format('d/m/Y H:i') }}
                </div>
            </td>
            <td>
                <div class="label">Arrivée prévue</div>
                <div class="value">
                    {{ \Carbon\Carbon::parse($to->scheduled_arrival_at)->format('d/m/Y H:i') }}
                </div>
            </td>
        </tr>

        <tr>
            <td>
                <div class="label">Prix payé</div>
                <div class="value">
                    {{ $reservation->amount }}
                    {{ $reservation->currency }}
                </div>
            </td>
            <td>
                <div class="label">Référence réservation</div>
                <div class="value">
                    {{ $reservation->reference }}
                </div>
            </td>
        </tr>
    </table>

    <div class="qr">
        <img src="{{ $qrImage }}" alt="QR Code">

        <p><strong>Présentez ce QR Code à l'embarquement</strong></p>
    </div>
</div>

<div class="footer">
    Billet personnel — Conservez ce document jusqu'à la fin du voyage.
</div>

</body>
</html>
