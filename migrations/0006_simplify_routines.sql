
-- Remover columnas no necesarias de la tabla rutina_asignada
ALTER TABLE "rutina_asignada" DROP COLUMN IF EXISTS "progreso";

-- La tabla entrenamiento_completado se mantiene por si en el futuro se necesita
-- pero no se usará en la lógica actual

-- Opcional: Agregar comentario para documentar el estado actual
COMMENT ON TABLE "entrenamiento_completado" IS 'Tabla mantenida para uso futuro - actualmente no se usa en la lógica de la aplicación';
