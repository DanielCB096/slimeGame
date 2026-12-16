# Empaqueta SlimeRun para publicar en itch.io (o subir a un hosting estático).
# Uso:  .\empaquetar.ps1                 -> dist\SlimeRun-itch.zip
#       .\empaquetar.ps1 -Destino C:\ruta\slimeRun.zip
param(
    [string]$Destino = (Join-Path $PSScriptRoot "dist\SlimeRun-itch.zip")
)
$ErrorActionPreference = 'Stop'

$archivos = @(
    # Páginas
    'inicio.html', 'index.html', 'escenaJefe.html', 'final.html',
    # Lógica del juego
    'controller.js', 'enemies.js', 'trampas.js', 'peligros.js', 'camara.js', 'puente.js',
    'bosque.js', 'marea.js', 'lago.js', 'fortaleza.js', 'barriles.js', 'tejado.js',
    'ruperto.js', 'cueva.js', 'sonido.js', 'progreso.js', 'escena.js', 'jefes.js',
    'particulas.js', 'escenaJefe.js', 'controles_touch.js',
    # Arte y tiles usados en tiempo de ejecución
    'slime.png', 'enemigos.png', 'trampas.png', 'pinchos.png', 'rodillo.png', 'acido.png',
    'bloques.png', 'estrella.png', 'estrella_grande.png',
    'jefe_lancero.png', 'jefe_lancero_sin_corona.png', 'arena_castillo.png', 'pared_pinchos.png',
    'jefe_lanzarrocas.png', 'roca_gigante.png', 'pilar.png',
    'jefe_saltarin.png', 'techo_pinchos.png',
    'jefe_guardian.png', 'valvula.png',
    'jefe_capitan.png', 'dardos_jefe.png',
    'brisa.png', 'ruperto.png', 'tula.png', 'vigia.png', 'barril.png',
    'pantalla_inicio.webp', 'final_juego.webp'
)
$archivos = $archivos | Select-Object -Unique

$faltan = @($archivos | Where-Object { -not (Test-Path (Join-Path $PSScriptRoot $_)) })
if ($faltan.Count -gt 0) { throw ("Faltan archivos para empaquetar: " + ($faltan -join ', ')) }

$tmp = Join-Path $env:TEMP ("slimeRun_pack_" + [guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Path $tmp -Force | Out-Null
try {
    foreach ($f in $archivos) {
        Copy-Item -LiteralPath (Join-Path $PSScriptRoot $f) -Destination (Join-Path $tmp $f) -Force
    }
    $dirDestino = Split-Path -Parent $Destino
    if ($dirDestino -and -not (Test-Path $dirDestino)) { New-Item -ItemType Directory -Path $dirDestino -Force | Out-Null }
    if (Test-Path $Destino) { Remove-Item -LiteralPath $Destino -Force }
    Compress-Archive -Path (Join-Path $tmp '*') -DestinationPath $Destino -CompressionLevel Optimal
    $mb = [Math]::Round((Get-Item -LiteralPath $Destino).Length / 1MB, 2)
    Write-Host "ZIP listo: $Destino ($mb MB, $($archivos.Count) archivos)"
} finally {
    if (Test-Path $tmp) { Remove-Item -LiteralPath $tmp -Recurse -Force }
}
