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

## Límites

- La API del cliente de League no tiene soporte oficial de Riot y puede cambiar con cualquier parche.
- Los efectos detallados de los objetos vienen de Meraki Analytics y solo están en inglés.
- No se incluirán funciones que las políticas de Riot prohíben, como seguir los enfriamientos de las
  definitivas enemigas o mostrar porcentajes de victoria de aumentos.

## Aviso legal

Grieta Coach no cuenta con el respaldo de Riot Games y no refleja los puntos de vista ni las opiniones de Riot
Games ni de ninguna persona involucrada oficialmente en la producción o gestión de League of Legends. League of
Legends y Riot Games son marcas comerciales o marcas registradas de Riot Games, Inc.
