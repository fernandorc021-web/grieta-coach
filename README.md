# Grieta Coach

Asistente de escritorio para **League of Legends**, en español. Lee la selección de campeones desde el
cliente, recomienda qué elegir y qué construir contra tus rivales y explica el motivo. Todo se calcula y se
guarda en tu computadora.

> **Estado:** en desarrollo. «Grieta Coach» es un nombre provisional.

## Descarga

1. Entra en la sección **Releases** de esta página y descarga el instalador (`GrietaCoach-Setup-….exe`).
2. Ábrelo. Windows puede mostrar «Windows protegió su PC», porque el instalador no tiene firma digital: elige
   **Más información → Ejecutar de todas formas** solo si lo descargaste desde aquí.
3. Abre Grieta Coach antes o después del cliente de League; se conecta solo.

Necesitas Windows 10 u 11 de 64 bits. Para ver el widget durante la partida, pon el juego en modo **Sin bordes**.

Cuando haya una versión nueva, aparecerá un aviso arriba con el botón **Actualizar ahora**: la descarga, comprueba su
firma, la instala y vuelve a abrir la aplicación. Tus datos se conservan. También puedes buscarla en Ajustes.

## Origen y licencia

Es un fork de [LoL Helper](https://github.com/Banzamel/lol-helper) 0.15.7, de Rafał Polak (Banzamel), publicado
con licencia MIT. Se conserva su [licencia](LICENSE) y su [registro de cambios](CHANGELOG.md); el historial de
commits anterior está en su repositorio. Este proyecto es independiente y
no está afiliado al original.

## Qué cambia respecto al original

- Español (Latinoamérica) como idioma predeterminado, con los nombres oficiales de campeones, objetos y runas.
- Identidad propia: nombre, identificador, carpeta de instalación y páginas de runas.
- **Actualizaciones propias**, desde este repositorio y con su propia firma; nunca desde el proyecto original.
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

## Publicar una versión

1. Anota los cambios en `CHANGELOG.md`, bajo `[Unreleased]`, y sube la versión con `npm version`.
2. Compila con la clave de firma, que nunca va en el repositorio, en `TAURI_SIGNING_PRIVATE_KEY`:
   `npx tauri build --config src-tauri/release.conf.json`
3. `npm run release:files` deja en `release/` el instalador y `latest.json`. Sube los dos a una nueva Release con la
   etiqueta `vX.Y.Z`; las aplicaciones instaladas la encontrarán solas.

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
