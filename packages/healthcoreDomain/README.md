# `healthcoreDomain`

Paquete compartido reservado para el modelo de dominio de HealthCore.

> **Estado:** carpeta creada, sin código. El alcance, la API pública y los consumidores están pendientes de definir.

## Propósito

Agrupar definiciones de dominio reutilizables por `uis/`, `services/`, `agents/` y `workflows/`.

## Restricciones

- HIPAA aplica a los datos de EE. UU. y UK GDPR a los del Reino Unido.
- Los dos EHR actuales no se comunican: no asumir que sus datos están unificados.
- No incluir datos reales de pacientes (PHI) en este paquete; solo tipos, contratos o datos sintéticos.

## Uso

Pendiente. Documentar aquí la API pública y cómo se consume cuando se añada código.

## Comandos

Ejecutar dentro de `packages/healthcoreDomain/`:

```bash
npm install          # instala TypeScript (solo la primera vez)
npm run typecheck    # equivale a: npx tsc --noEmit
```

`typecheck` solo comprueba tipos (modo `strict`); no ejecuta código. Sin salida = sin errores.

## Pruebas

No hay pruebas de ejecución definidas todavía.
