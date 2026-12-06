#!/usr/bin/env bash
# =====================================================================
# AL FORNO · instalar.sh
#
# Prepara la VM de Azure (Ubuntu 24.04) para correr todo el backend:
#   API Node (3000) · Banco C# (5001) · Cartelera (5002) · Facturación (5003)
#   TSE C# (5004) · Cervecería (5005) · Opina CR (5006) · API socios PHP (8000)
# y Caddy, que publica la API con HTTPS en el dominio de la VM.
#
# Se corre una vez, como azureuser, desde la carpeta del repo:
#   git clone https://github.com/JPablo-HM/Al_Forno.git ~/al_forno
#   bash ~/al_forno/despliegue/instalar.sh
#
# Se puede volver a correr sin problema: lo que ya está hecho se salta.
# Los archivos .env NO están en GitHub: después de este script se copian
# desde la PC y se corre despliegue/configurar-env.sh.
# =====================================================================
set -euo pipefail

DOMINIO="${DOMINIO:-alforno-jose.westus2.cloudapp.azure.com}"
REPO="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
USUARIO="$(id -un)"
paso() { printf '\n\033[1;33m==> %s\033[0m\n' "$*"; }

if [ "$USUARIO" = "root" ]; then
  echo "Corré este script como azureuser (sin sudo): él pide sudo cuando lo necesita." >&2
  exit 1
fi

# ---------------------------------------------------------------------
paso "1/7 Memoria de intercambio (swap de 2 GB)"
# La VM tiene 1 GB de RAM; el swap evita que se quede sin memoria al
# compilar .NET o con los 8 servicios encendidos.
if ! swapon --show | grep -q '/swapfile'; then
  sudo fallocate -l 2G /swapfile
  sudo chmod 600 /swapfile
  sudo mkswap /swapfile >/dev/null
  sudo swapon /swapfile
  grep -q '^/swapfile' /etc/fstab || echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab >/dev/null
  echo "swap creado"
else
  echo "swap ya existía"
fi

# ---------------------------------------------------------------------
paso "2/7 Programas: Node 24, Python, .NET 10, PHP, Caddy"
export DEBIAN_FRONTEND=noninteractive
sudo apt-get update -q
sudo apt-get install -y -q ca-certificates curl git python3-venv python3-pip \
  php-cli php-mysql dotnet-sdk-10.0 caddy
# Ubuntu 24.04 trae Node 18 (sin soporte); se instala Node 24 LTS de NodeSource.
if ! node -v 2>/dev/null | grep -q '^v24\.'; then
  curl -fsSL https://deb.nodesource.com/setup_24.x | sudo -E bash -
  sudo apt-get install -y -q nodejs
fi
echo "Node $(node -v) · Python $(python3 --version | cut -d' ' -f2) · .NET $(dotnet --version) · PHP $(php -r 'echo PHP_VERSION;') · Caddy $(caddy version | cut -d' ' -f1)"

# ---------------------------------------------------------------------
paso "3/7 Código: última versión de main"
git -C "$REPO" pull --ff-only || echo "(no se pudo actualizar; se usa la versión que ya está)"

# ---------------------------------------------------------------------
paso "4/7 Dependencias y compilación"
# API Node: solo las dependencias de producción.
(cd "$REPO/api" && npm ci --omit=dev --no-audit --no-fund)
# Socios en Python: un solo entorno virtual para los cuatro.
python3 -m venv "$REPO/.venv"
"$REPO/.venv/bin/pip" install -q --upgrade pip
for s in cartelera cerveceria facturacion encuestas; do
  "$REPO/.venv/bin/pip" install -q -r "$REPO/socios/$s/requirements.txt"
done
# Socios en C#: se compilan una vez (dotnet publish, en al_forno/publicado/) y se
# corren sin recompilar. Cada servicio arranca en la carpeta de su socio para leer su .env.
export DOTNET_CLI_TELEMETRY_OPTOUT=1 DOTNET_NOLOGO=1
for s in banco tse; do
  (cd "$REPO/socios/$s" && dotnet publish -c Release -o "$REPO/publicado/$s" --nologo -v q)
done

# ---------------------------------------------------------------------
paso "5/7 Servicios del sistema (arrancan solos y se reinician si fallan)"
crear_servicio() {  # nombre, carpeta, comando
  sudo tee "/etc/systemd/system/alforno-$1.service" >/dev/null <<EOF
[Unit]
Description=AL FORNO · $1
After=network-online.target
Wants=network-online.target

[Service]
User=$USUARIO
WorkingDirectory=$2
ExecStart=$3
Restart=always
RestartSec=5
Environment=TZ=America/Costa_Rica
Environment=DOTNET_CLI_TELEMETRY_OPTOUT=1

[Install]
WantedBy=multi-user.target
EOF
}
crear_servicio api         "$REPO/api"                 "$(command -v node) src/server.js"
crear_servicio banco       "$REPO/socios/banco"        "$(command -v dotnet) $REPO/publicado/banco/Banco.dll"
crear_servicio tse         "$REPO/socios/tse"          "$(command -v dotnet) $REPO/publicado/tse/Tse.dll"
crear_servicio cartelera   "$REPO/socios/cartelera"    "$REPO/.venv/bin/python app.py"
crear_servicio facturacion "$REPO/socios/facturacion"  "$REPO/.venv/bin/python app.py"
crear_servicio cerveceria  "$REPO/socios/cerveceria"   "$REPO/.venv/bin/python app.py"
crear_servicio encuestas   "$REPO/socios/encuestas"    "$REPO/.venv/bin/python app.py"
crear_servicio php         "$REPO/api-socios"          "$(command -v php) -S 127.0.0.1:8000 index.php"
sudo systemctl daemon-reload
sudo systemctl enable alforno-{api,banco,tse,cartelera,facturacion,cerveceria,encuestas,php} >/dev/null 2>&1
echo "8 servicios registrados (se encienden después de copiar los .env)"

# ---------------------------------------------------------------------
paso "6/7 Caddy: HTTPS para $DOMINIO"
# /api/*     → API Node (la app y los links de los correos)
# /socios/*  → API de socios PHP (el hotel con Postman), sin el prefijo
sudo tee /etc/caddy/Caddyfile >/dev/null <<EOF
$DOMINIO {
	encode gzip
	handle /api/* {
		reverse_proxy 127.0.0.1:3000
	}
	handle_path /socios/* {
		reverse_proxy 127.0.0.1:8000
	}
	handle {
		respond "AL FORNO · API en /api/salud" 200
	}
}
EOF
sudo systemctl reload caddy 2>/dev/null || sudo systemctl restart caddy
echo "Caddy configurado; el certificado HTTPS se pide solo la primera vez."

# ---------------------------------------------------------------------
paso "7/7 Siguiente paso"
faltan=()
for f in api/.env api-socios/.env socios/{banco,tse,cartelera,cerveceria,facturacion,encuestas}/.env; do
  [ -f "$REPO/$f" ] || faltan+=("$f")
done
if [ ${#faltan[@]} -gt 0 ]; then
  echo "Faltan ${#faltan[@]} archivos .env. Copialos desde la PC (comando scp del plan) y después corré:"
  echo "  bash $REPO/despliegue/configurar-env.sh"
else
  echo "Los .env ya están. Corré:  bash $REPO/despliegue/configurar-env.sh"
fi
