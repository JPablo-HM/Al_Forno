# Despliegue de AL FORNO en Azure

La API y los socios corren en la VM `alforno-vm` (Ubuntu 24.04, West US 2) y usan
la base `alforno-mysql-jose.mysql.database.azure.com`. Caddy publica la API con HTTPS en
`https://alforno-jose.westus2.cloudapp.azure.com`.

| Ruta pública | Servicio |
| --- | --- |
| `/api/...` | API Node (la app y los links de los correos) |
| `/socios/...` | API de socios PHP (el hotel con Postman) |

## Instalar por primera vez

**1. En la VM** (entrar con `ssh -i $HOME\.ssh\alforno-vm_key.pem azureuser@alforno-jose.westus2.cloudapp.azure.com`):

```bash
git clone https://github.com/JPablo-HM/Al_Forno.git ~/al_forno
bash ~/al_forno/despliegue/instalar.sh
```

**2. En la PC** (PowerShell, en la carpeta `al_forno`): copiar los `.env`, que no están en GitHub.
`api/.env` y los `socios/*/.env` tienen que apuntar a Azure con `DB_SSL=true`.

```powershell
$k = "$HOME\.ssh\alforno-vm_key.pem"; $vm = "azureuser@alforno-jose.westus2.cloudapp.azure.com"
scp -i $k api\.env "${vm}:al_forno/api/.env"
scp -i $k api-socios\.env "${vm}:al_forno/api-socios/.env"
foreach ($s in 'banco','tse','cartelera','cerveceria','facturacion','encuestas') { scp -i $k "socios\$s\.env" "${vm}:al_forno/socios/$s/.env" }
```

**3. En la VM:** ajustar los `.env` para la nube, encender los servicios y revisar.

```bash
bash ~/al_forno/despliegue/configurar-env.sh
```

## Actualizar después de un `git push`

```bash
bash ~/al_forno/despliegue/actualizar.sh
```

## Comandos útiles en la VM

```bash
systemctl status 'alforno-*' --no-pager          # estado de los 8 servicios
sudo journalctl -u alforno-banco -n 30 --no-pager  # últimos mensajes de un servicio
sudo systemctl restart alforno-api                 # reiniciar uno
```
