# Grieta Coach

Asistente de escritorio para **League of Legends**, en español. Lee la selección de campeones desde el
cliente, recomienda qué elegir y qué construir contra tus rivales y explica el motivo. Todo se calcula y se
guarda en tu computadora.

> **Estado:** en desarrollo. «Grieta Coach» es un nombre provisional.

## Origen y licencia

Es un fork de [LoL Helper](https://github.com/Banzamel/lol-helper) 0.15.7, de Rafał Polak (Banzamel), publicado
con licencia MIT. Se conserva su [licencia](LICENSE) y su historial de cambios. Este proyecto es independiente y
no está afiliado al original.

## Qué cambia respecto al original

- Español (Latinoamérica) como idioma predeterminado, con los nombres oficiales de campeones, objetos y runas.
- Identidad propia: nombre, identificador, carpeta de instalación y páginas de runas.
- **Actualizaciones automáticas desactivadas:** el actualizador original habría reemplazado esta aplicación.
- El instalador y el primer inicio ya no buscan, mueven ni borran una instalación de LoL Helper.

## Desarrollo

Tauri 2 (Rust) + React 19 + TypeScript. Necesitas Node.js 22 o superior; para abrir la aplicación también
hacen falta Rust y las herramientas de compilación de C++ de Microsoft.

```bash
npm install
npm run fetch-data   # datos e iconos de Data Dragon en resources/data
npm test             # pruebas
npm run typecheck    # tipos
npm run build        # compila la interfaz
npm start            # abre la aplicación (requiere Rust + MSVC)
```

Los textos están en `src/lang/<idioma>.json`; una prueba comprueba que todos los idiomas tengan las mismas
claves y variables. La estructura del código se describe en [CLAUDE.md](CLAUDE.md).

Para traer cambios del original: `git fetch upstream` (el remoto está configurado solo para lectura).

## Estadísticas del parche

Los consejos mejoran con partidas clasificatorias reales. `npm run collect-stats` las recoge de la API de Riot y
guarda un archivo por parche, solo con sumas: ni jugadores ni partidas concretas.

1. Pide una clave en <https://developer.riotgames.com>. La de desarrollo es gratuita y dura 24 horas.
2. Crea un archivo `.env` en la carpeta del proyecto con la línea `RIOT_API_KEY=tu-clave`. Git lo ignora; no la
   compartas ni la pongas en el código.
3. Ejecuta el recolector y guarda el resultado en la carpeta de datos de la aplicación:

   ```bash
   npm run collect-stats -- --platforms LA2,LA1 --matches 5000 --out "src-tauri/target/release/data/stats"
   ```

4. En la aplicación, abre Ajustes → Estadísticas del parche → Volver a leer.

Con una clave de desarrollo se recogen unas 2500 partidas por hora. Puedes parar con Ctrl+C y seguir otro día.
Otras opciones: `--tiers`, `--days` y `--patch`.

## Límites

- La API del cliente de League no tiene soporte oficial de Riot y puede cambiar con cualquier parche.
- Los efectos detallados de los objetos vienen de Meraki Analytics y solo están en inglés.
- No se incluirán funciones que las políticas de Riot prohíben, como seguir los enfriamientos de las
  definitivas enemigas o mostrar porcentajes de victoria de aumentos.

## Aviso legal

Grieta Coach no cuenta con el respaldo de Riot Games y no refleja los puntos de vista ni las opiniones de Riot
Games ni de ninguna persona involucrada oficialmente en la producción o gestión de League of Legends. League of
Legends y Riot Games son marcas comerciales o marcas registradas de Riot Games, Inc.
