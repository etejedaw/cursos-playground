# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Proyecto

**Arcade Vault** es una plataforma para jugar online y competir por la mayor cantidad de puntos. Es un ejercicio del curso "Claude Code: Guía completa para desarrolladores de software" dentro del monorepo `cursos-playground`: cada carpeta numerada de `22-CCGC` es un ejercicio independiente, así que no compartas código con `04-arkanoid` ni con otros hermanos.

Estado actual: app Next.js recién migrada desde el scaffold de `@textjs/app` (que dibujaba en la consola de DevTools y no admitía CSS). Solo tiene el tema global y una portada con el hero; todavía sin specs ni funcionalidad propia, ni tests ni linter.

## Stack: Next.js 16 (App Router)

- Comandos (`package.json`, npm): `npm run dev`, `npm run build` y `npm run start`. Comprobación de tipos: `npx tsc --noEmit` (`strict`).
- Tests: no hay ninguno configurado.
- Docs: usa Context7 (`/vercel/next.js`).

## Arquitectura

- **Rutas (`app/`):** convenciones del App Router (`layout.tsx`, `page.tsx`, `loading.tsx`, `error.tsx`, `not-found.tsx`, segmentos dinámicos y `route.ts`).
- **Diseño de referencia (`references/templates/`):** prototipo en React + Babel en el navegador (`Arcade Vault.html` y un `.jsx` por pantalla: biblioteca, detalle, reproductor, auth, salón, nav). Es la fuente de verdad visual: las pantallas nuevas deben reproducir su marcado y sus clases. Está excluido de `tsconfig.json`; no lo importes desde `app/`.
- **Tema global (`app/globals.css`):** copia literal de `references/templates/styles.css`; solo cambian `--pixel` y `--mono`, que apuntan a las variables de `next/font`. Usa sus clases (`.btn`, `.card`, `.chip`, `.av-hero`, `.crt`, `.modal`…) y sus variables (`--cyan`, `--magenta`, `--yellow`, `--line`…) en lugar de estilos nuevos. Si cambias el diseño, mantén ambos archivos alineados o documenta la divergencia.
- **Fuentes:** `app/layout.tsx` carga Press Start 2P, JetBrains Mono y Courier Prime con `next/font/google` (se autoalojan en el build) y expone `--font-press-start-2p`, `--font-jetbrains-mono` y `--font-courier-prime` en `<html>`.
- **Estructura del body:** el layout replica el HTML de referencia: `.av-bg` (rejilla en perspectiva y scanlines), `.av-noise` y `#root` como contenedor flex en columna. Cada página va dentro de `<main className="av-main">`.

## Skills

Usa siempre /frontend-design para diseñar la interfaz de usuario

## Flujo spec-driven

El trabajo se organiza con dos skills de `Klerith/fernando-skills` (versionadas en `skills-lock.json`, copiadas en `.claude/skills/`):

- `/spec <descripción>` diseña una spec de forma guiada (hace preguntas, sin escribir código) y la guarda en `specs/NN-slug.md` siguiendo `.claude/skills/spec/template.md`. La primera ejecución crea `specs/` y `specs/.spec-config.yml` (`AutoCreateBranch: true`, `AutoCommitSteps: false` por defecto).
- `/spec-impl <NN-slug>` implementa una spec **solo si su estado significa "Aprobado"**, crea la rama `spec-NN-slug` y avanza paso a paso pausando para revisar diffs. El cambio de estado a "Aprobado" lo hace el humano, nunca el agente.

En los ejercicios anteriores del curso las specs se escribieron en español (`Borrador`, `Aprobado`, `Implementado`) y cada spec cerrada se acompañó de una actualización de `README.md` y de este `CLAUDE.md`. Si te piden implementar algo grande, el camino previsto es spec primero, código después; las decisiones **Sí/No** de una spec implementada son restricciones vigentes salvo que una spec posterior las revierta.

## Notas

- Textos de UI y documentación en español; identificadores en inglés.
