#!/usr/bin/env bash
# =====================================================================
# AL FORNO · actualizar.sh
#
# Después de hacer git push desde la PC, se corre en la VM para traer
# los cambios, recompilar lo necesario y reiniciar los servicios:
#   bash ~/al_forno/despliegue/actualizar.sh
# Los .env no se tocan.
# =====================================================================
set -euo pipefail

REPO="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
export DOTNET_CLI_TELEMETRY_OPTOUT=1 DOTNET_NOLOGO=1

echo "==> Bajando cambios de GitHub"
git -C "$REPO" pull --ff-only

echo "==> Dependencias y compilación"
(cd "$REPO/api" && npm ci --omit=dev --no-audit --no-fund)
for s in cartelera cerveceria facturacion encuestas; do
  "$REPO/.venv/bin/pip" install -q -r "$REPO/socios/$s/requirements.txt"
done
for s in banco tse; do
  (cd "$REPO/socios/$s" && dotnet publish -c Release -o "$REPO/publicado/$s" --nologo -v q)
done

echo "==> Reiniciando servicios"
for s in api banco tse cartelera facturacion cerveceria encuestas php; do
  sudo systemctl restart "alforno-$s"
done
sleep 10
curl -s --max-time 10 http://127.0.0.1:3000/api/salud && echo
echo "Listo."
