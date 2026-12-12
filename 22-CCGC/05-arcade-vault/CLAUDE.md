# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Proyecto

**Arcade Vault** es una plataforma para jugar online y competir por la mayor cantidad de puntos. Es un ejercicio del curso "Claude Code: Guía completa para desarrolladores de software" dentro del monorepo `cursos-playground`: cada carpeta numerada de `22-CCGC` es un ejercicio independiente, así que no compartas código con `04-arkanoid` ni con otros hermanos.

Estado actual: es el scaffold recién generado por `create-text-app` (contador en `app/page.tsx` y página `app/about`), todavía sin specs ni funcionalidad propia. Aún no hay `node_modules`, lockfile, tests ni linter.

## Stack: `@textjs/app`

`@textjs/app` es un framework de React 19 con App Router al estilo Next.js que **renderiza en la consola de DevTools del navegador**, no en el DOM: reconciliador de React → layout flexbox con Yoga → framebuffer de celdas → un `console.log` por frame modificado. No hay HTML ni CSS; todo se dibuja con componentes del kit.

- Comandos (`package.json`): `npm run dev` (Vite con Fast Refresh y Redbox en consola), `npm run build` (build de producción con resumen de rutas) y `npm run start` (sirve el build). La documentación oficial usa Bun (`bun install`, `bun dev`).
- Otros subcomandos del CLI `text`: `text run` renderiza la app en una terminal (requiere Bun) y `text mcp` la sirve headless por MCP (stdio) para que un agente la maneje; son la forma de ver la UI sin abrir DevTools.
- Comprobación de tipos: `npx tsc` (`noEmit: true`, `strict`). `tsconfig.json` incluye `app/`, `lib/` (aún no existe; es el lugar previsto para código compartido) y `text.config.ts`.
- Tests: no hay ninguno configurado. Si se añaden, el framework trae `render`, `renderToString` y `cleanup` en `@textjs/app/testing` para renderizar fuera de pantalla.
- Docs: https://textjs.org (Context7 no indexa esta librería; `npm view @textjs/app readme` da el resumen de la API).

## Arquitectura

- **Rutas (`app/`):** mismas convenciones que el App Router de Next.js: `layout.tsx`, `page.tsx`, `loading.tsx`, `error.tsx`, `not-found.tsx`, segmentos `[param]`, `[...slug]`, `[[...slug]]`, `(group)` y handlers `api/**/route.ts`. Cada página exporta `metadata` y un componente por defecto que devuelve `ReactNode`.
- **Entry points:** `@textjs/app` (componentes `Box`, `Text`, `Code`, `AsciiFont`, `KeyHint`…, hooks `useInput`, `useTheme`, `defineConfig`, `Metadata`), `@textjs/app/link` (`<Link href shortcut>`, enfocable, `Enter` navega), `@textjs/app/navigation` (`useRouter`, `usePathname`, `useParams`…).
- **Layout y estilos:** el tamaño se mide en celdas de caracteres. `Box` acepta clases tipo utilidad (`flex-col`, `gap-1`, `h-1`, `px-2`, `grow`, `shrink-0`) y los colores salen siempre del tema (`useTheme()`: `fg`, `muted`, `subtle`, `success`, `danger`…), no de valores fijos.
- **Entrada:** el teclado se lee con `useInput((e) => …)` (`e.key` para teclas especiales como `up` o `escape`, `e.input` para caracteres). Cada página registra sus propias teclas, y el layout raíz define los atajos globales con `Link shortcut`.
- **Configuración (`text.config.ts`):** título, viewport de 100×32 celdas con tema `geistDark` y la lista de `hints`. Esos hints están duplicados a mano como `<KeyHint>` en `app/layout.tsx`: si cambias teclas o páginas, actualiza ambos sitios.

## Skills

Usa siempre /frontend-design para diseñar la interfaz de usuario

## Flujo spec-driven

El trabajo se organiza con dos skills de `Klerith/fernando-skills` (versionadas en `skills-lock.json`, copiadas en `.claude/skills/`):

- `/spec <descripción>` diseña una spec de forma guiada (hace preguntas, sin escribir código) y la guarda en `specs/NN-slug.md` siguiendo `.claude/skills/spec/template.md`. La primera ejecución crea `specs/` y `specs/.spec-config.yml` (`AutoCreateBranch: true`, `AutoCommitSteps: false` por defecto).
- `/spec-impl <NN-slug>` implementa una spec **solo si su estado significa "Aprobado"**, crea la rama `spec-NN-slug` y avanza paso a paso pausando para revisar diffs. El cambio de estado a "Aprobado" lo hace el humano, nunca el agente.

En los ejercicios anteriores del curso las specs se escribieron en español (`Borrador`, `Aprobado`, `Implementado`) y cada spec cerrada se acompañó de una actualización de `README.md` y de este `CLAUDE.md`. Si te piden implementar algo grande, el camino previsto es spec primero, código después; las decisiones **Sí/No** de una spec implementada son restricciones vigentes salvo que una spec posterior las revierta.

## Notas

- Textos de UI y documentación en español; identificadores en inglés. El scaffold actual todavía tiene los textos de ejemplo en inglés y el logo `▼ TEXT.JS` en el layout.
