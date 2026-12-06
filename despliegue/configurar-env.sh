#!/usr/bin/env bash
# =====================================================================
# AL FORNO · configurar-env.sh
#
# Se corre en la VM después de copiar los .env desde la PC. Hace tres cosas:
#   1. Ajusta los .env para la nube (sin mostrar contraseñas):
#      - api/.env: URL_PUBLICA con el dominio HTTPS de la VM.
#      - api-socios/.env: toma la conexión a Azure de api/.env y activa SSL.
#   2. Enciende (o reinicia) los 8 servicios.
#   3. Revisa que cada uno responda y muestra un resumen.
#
#   bash ~/al_forno/despliegue/configurar-env.sh
# =====================================================================
set -euo pipefail

DOMINIO="${DOMINIO:-alforno-jose.westus2.cloudapp.azure.com}"
REPO="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
SERVICIOS=(api banco tse cartelera facturacion cerveceria encuestas php)
paso() { printf '\n\033[1;33m==> %s\033[0m\n' "$*"; }

# ---------------------------------------------------------------------
paso "1/3 Revisar y ajustar los .env"
faltan=0
for f in api/.env api-socios/.env socios/{banco,tse,cartelera,cerveceria,facturacion,encuestas}/.env; do
  if [ ! -f "$REPO/$f" ]; then echo "FALTA $f"; faltan=1; fi
done
[ $faltan -eq 0 ] || { echo "Copiá los .env que faltan desde la PC y volvé a correr este script."; exit 1; }

# Ajustes con Python para no imprimir ningún valor secreto.
DOMINIO="$DOMINIO" python3 - "$REPO" <<'EOF'
import os, sys, re
repo, dominio = sys.argv[1], os.environ['DOMINIO']

def leer(ruta):
    return open(ruta, encoding='utf-8').read().replace('\r\n', '\n')

def valor(texto, clave):
    m = re.findall(rf'^{clave}=(.*)$', texto, re.M)
    return m[-1].strip() if m else None

def poner(texto, clave, nuevo):
    """Deja una sola línea activa CLAVE=nuevo (las comentadas no se tocan)."""
    lineas = [l for l in texto.split('\n') if not l.startswith(clave + '=')]
    while lineas and lineas[-1] == '':
        lineas.pop()
    return '\n'.join(lineas + [f'{clave}={nuevo}']) + '\n'

api = os.path.join(repo, 'api/.env')
t = leer(api)
problemas = []
if 'azure.com' not in (valor(t, 'DB_HOST') or ''):
    problemas.append('api/.env: DB_HOST no apunta a Azure')
if valor(t, 'DB_SSL') != 'true':
    problemas.append('api/.env: falta DB_SSL=true')
t = poner(t, 'URL_PUBLICA', f'https://{dominio}')
open(api, 'w', encoding='utf-8').write(t)
print(f'api/.env           URL_PUBLICA=https://{dominio}')

# La API PHP usa la misma conexión que la API Node.
php = os.path.join(repo, 'api-socios/.env')
p = leer(php)
for clave in ('DB_HOST', 'DB_PORT', 'DB_USER', 'DB_PASSWORD'):
    v = valor(t, clave)
    if v:
        p = poner(p, clave, v)
p = poner(p, 'DB_SSL', 'true')
open(php, 'w', encoding='utf-8').write(p)
print('api-socios/.env    conexión a Azure copiada de api/.env, DB_SSL=true')

for s in ('banco', 'tse', 'cartelera', 'cerveceria', 'facturacion', 'encuestas'):
    s_t = leer(os.path.join(repo, f'socios/{s}/.env'))
    ok = 'azure.com' in (valor(s_t, 'DB_HOST') or '') and valor(s_t, 'DB_SSL') == 'true'
    print(f'socios/{s:<11} .env {"apunta a Azure con SSL" if ok else "REVISAR: no apunta a Azure con DB_SSL=true"}')
    if not ok:
        problemas.append(f'socios/{s}/.env')

if problemas:
    print('\nATENCIÓN:', '; '.join(problemas))
EOF
# Solo el usuario de la VM puede leer los .env (tienen contraseñas).
chmod 600 "$REPO"/api/.env "$REPO"/api-socios/.env "$REPO"/socios/*/.env

# ---------------------------------------------------------------------
paso "2/3 Encender los servicios"
for s in "${SERVICIOS[@]}"; do sudo systemctl restart "alforno-$s"; done
echo "Esperando a que arranquen..."
sleep 12

# ---------------------------------------------------------------------
paso "3/3 Revisión"
probar() {  # nombre, url
  local codigo
  codigo=$(curl -s -o /dev/null -w '%{http_code}' --max-time 10 "$2" || true)
  if [[ "$codigo" =~ ^(200|401|404)$ ]]; then
    printf '  %-12s OK    (%s)\n' "$1" "$2"
  else
    printf '  %-12s FALLA (%s → %s)\n' "$1" "$2" "${codigo:-sin respuesta}"
    return 1
  fi
}
fallas=0
probar api         http://127.0.0.1:3000/api/salud || fallas=1
probar banco       http://127.0.0.1:5001/          || fallas=1
probar cartelera   http://127.0.0.1:5002/          || fallas=1
probar facturacion http://127.0.0.1:5003/          || fallas=1
probar tse         http://127.0.0.1:5004/          || fallas=1
probar cerveceria  http://127.0.0.1:5005/          || fallas=1
probar encuestas   http://127.0.0.1:5006/          || fallas=1
probar php         http://127.0.0.1:8000/          || fallas=1

echo
echo "Base de datos (desde la API):"
curl -s --max-time 10 http://127.0.0.1:3000/api/salud || echo "  sin respuesta"
echo
echo
echo "HTTPS público (la primera vez Caddy tarda unos segundos en sacar el certificado):"
for intento in 1 2 3 4 5 6; do
  if curl -s --max-time 10 "https://$DOMINIO/api/salud" >/tmp/salud.json 2>/dev/null; then
    echo "  https://$DOMINIO/api/salud → $(cat /tmp/salud.json)"; break
  fi
  [ "$intento" -eq 6 ] && { echo "  todavía no responde: revisá con  sudo journalctl -u caddy -n 30"; fallas=1; }
  sleep 10
done

if [ $fallas -ne 0 ]; then
  echo
  echo "Algo falló. Para ver el detalle de un servicio (ej. banco):"
  echo "  sudo journalctl -u alforno-banco -n 30 --no-pager"
  exit 1
fi
echo
echo "Todo listo. La API pública es  https://$DOMINIO/api"
