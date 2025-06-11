
-- Agregar campo duracionDias a la tabla rutinas
ALTER TABLE "rutinas" ADD COLUMN "duracion_dias" integer DEFAULT 15;

-- Actualizar registros existentes para tener una duración por defecto
UPDATE "rutinas" SET "duracion_dias" = 15 WHERE "duracion_dias" IS NULL;

-- Agregar constraint para que solo permita 15 o 30 días
ALTER TABLE "rutinas" ADD CONSTRAINT "rutinas_duracion_dias_check" CHECK ("duracion_dias" IN (15, 30));

-- Actualizar la columna dia en rutina_ejercicios para permitir hasta 30 días
ALTER TABLE "rutina_ejercicios" DROP CONSTRAINT IF EXISTS "rutina_ejercicios_dia_check";
ALTER TABLE "rutina_ejercicios" ADD CONSTRAINT "rutina_ejercicios_dia_check" CHECK ("dia" >= 1 AND "dia" <= 30);
