# Amigo Secreto en Docker

El juego se publica en `https://navidad.example.com/` (configura tu propio dominio en Caddy). Para reunir a la familia, pulsa **Invitar**, usa un apodo y comparte el enlace que genera el juego. El enlace de la página principal sirve para crear una sala. Cada invitación abre una sala concreta.

Solo quien creó la sala puede iniciar el sorteo. Revisa la lista antes de empezar. Usa el mismo navegador y dispositivo para consultar tu papel. Si borras el almacenamiento de ese navegador, pierdes el acceso a tu lugar. Cada sala vence a los 14 días. Evita compartir la invitación en redes públicas.

## Despliegue

El proyecto está en `~/amigo-secreto` del VPS y usa Docker Compose. El servicio `juego` escucha en `127.0.0.1:18741`. Caddy recibe el tráfico HTTPS y lo dirige al contenedor. La configuración específica está en `/etc/caddy/navidad.caddy`. La copia incluida aquí es una referencia. No sustituye al archivo general de Caddy.

Desde el directorio del proyecto puedes comprobar el estado con estos comandos.

```sh
docker compose ps
docker compose logs --tail 30 juego
curl -fsS http://127.0.0.1:18741/health
```

El volumen `navidad-familiar_salas` conserva las asignaciones de SQLite. El paquete no incluye partidas ni claves. Conserva el volumen al actualizar y evita ejecutar `docker compose down -v`. Usa una sola instancia del servidor porque Socket.IO mantiene las posiciones en memoria.

## Actualizar el juego

La carpeta `public` ya contiene la web compilada. Si cambias el código del cliente, genera una nueva versión con Node.js 24.

```sh
npm ci
npm run build
docker compose up -d --build --wait
```

Para comprobar la conexión desde un equipo con las dependencias instaladas puedes ejecutar `node test.mjs https://navidad.example.com 8`. Esto crea una sala de prueba independiente con ocho participantes simulados.

Los enlaces de ChatGPT Sites y las salas de esta instalación usan bases de datos distintas. Inicia las partidas nuevas desde la dirección del VPS.
