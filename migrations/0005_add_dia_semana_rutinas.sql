
-- Agregar columna dia_semana a rutina_asignada
ALTER TABLE "rutina_asignada" ADD COLUMN "dia_semana" text;

-- Hacer que la columna sea requerida después de agregar datos por defecto
UPDATE "rutina_asignada" SET "dia_semana" = 'lunes' WHERE "dia_semana" IS NULL;
ALTER TABLE "rutina_asignada" ALTER COLUMN "dia_semana" SET NOT NULL;

-- Agregar columna activa
ALTER TABLE "rutina_asignada" ADD COLUMN "activa" boolean DEFAULT true;
