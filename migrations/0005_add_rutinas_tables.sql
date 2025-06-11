
-- Crear tabla de ejercicios
CREATE TABLE IF NOT EXISTS "ejercicios" (
	"id" serial PRIMARY KEY NOT NULL,
	"nombre" text NOT NULL,
	"descripcion" text,
	"categoria" text NOT NULL,
	"tipo_ejercicio" text NOT NULL,
	"equipo_necesario" json DEFAULT '[]'::json,
	"instrucciones" text,
	"musculos_primarios" json DEFAULT '[]'::json,
	"musculos_secundarios" json DEFAULT '[]'::json,
	"nivel_dificultad" text NOT NULL,
	"video_url" text,
	"imagen_url" text,
	"creado_por" integer NOT NULL,
	"activo" boolean DEFAULT true,
	"created_at" timestamp DEFAULT now()
);

-- Crear tabla de rutinas
CREATE TABLE IF NOT EXISTS "rutinas" (
	"id" serial PRIMARY KEY NOT NULL,
	"nombre" text NOT NULL,
	"descripcion" text,
	"objetivo" text NOT NULL,
	"nivel_dificultad" text NOT NULL,
	"duracion_semanas" integer DEFAULT 4,
	"dias_por_semana" integer DEFAULT 3,
	"tiempo_estimado" integer,
	"equipo_necesario" json DEFAULT '[]'::json,
	"notas_adicionales" text,
	"creado_por" integer NOT NULL,
	"activa" boolean DEFAULT true,
	"created_at" timestamp DEFAULT now()
);

-- Crear tabla de ejercicios dentro de rutinas
CREATE TABLE IF NOT EXISTS "rutina_ejercicios" (
	"id" serial PRIMARY KEY NOT NULL,
	"rutina_id" integer NOT NULL,
	"ejercicio_id" integer NOT NULL,
	"dia" integer NOT NULL,
	"orden" integer NOT NULL,
	"series" integer NOT NULL,
	"repeticiones" text,
	"peso" text,
	"descanso" integer,
	"notas" text,
	"tiempo_ejecucion" integer
);

-- Crear tabla de rutinas asignadas
CREATE TABLE IF NOT EXISTS "rutina_asignada" (
	"id" serial PRIMARY KEY NOT NULL,
	"usuario_id" integer NOT NULL,
	"rutina_id" integer NOT NULL,
	"entrenador_id" integer NOT NULL,
	"fecha_asignacion" timestamp DEFAULT now(),
	"fecha_inicio" timestamp,
	"fecha_fin" timestamp,
	"activa" boolean DEFAULT true,
	"progreso" json
);

-- Crear tabla de entrenamientos completados
CREATE TABLE IF NOT EXISTS "entrenamiento_completado" (
	"id" serial PRIMARY KEY NOT NULL,
	"usuario_id" integer NOT NULL,
	"rutina_asignada_id" integer NOT NULL,
	"ejercicio_id" integer NOT NULL,
	"fecha" timestamp DEFAULT now(),
	"series_completadas" integer,
	"repeticiones_reales" json,
	"peso_utilizado" json,
	"tiempo_total" integer,
	"dificultad_percibida" integer,
	"notas" text,
	"completado" boolean DEFAULT true
);

-- Agregar claves foráneas
DO $$ BEGIN
 ALTER TABLE "ejercicios" ADD CONSTRAINT "ejercicios_creado_por_users_id_fk" FOREIGN KEY ("creado_por") REFERENCES "users"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
 ALTER TABLE "rutinas" ADD CONSTRAINT "rutinas_creado_por_users_id_fk" FOREIGN KEY ("creado_por") REFERENCES "users"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
 ALTER TABLE "rutina_ejercicios" ADD CONSTRAINT "rutina_ejercicios_rutina_id_rutinas_id_fk" FOREIGN KEY ("rutina_id") REFERENCES "rutinas"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
 ALTER TABLE "rutina_ejercicios" ADD CONSTRAINT "rutina_ejercicios_ejercicio_id_ejercicios_id_fk" FOREIGN KEY ("ejercicio_id") REFERENCES "ejercicios"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
 ALTER TABLE "rutina_asignada" ADD CONSTRAINT "rutina_asignada_usuario_id_users_id_fk" FOREIGN KEY ("usuario_id") REFERENCES "users"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
 ALTER TABLE "rutina_asignada" ADD CONSTRAINT "rutina_asignada_rutina_id_rutinas_id_fk" FOREIGN KEY ("rutina_id") REFERENCES "rutinas"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
 ALTER TABLE "rutina_asignada" ADD CONSTRAINT "rutina_asignada_entrenador_id_users_id_fk" FOREIGN KEY ("entrenador_id") REFERENCES "users"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
 ALTER TABLE "entrenamiento_completado" ADD CONSTRAINT "entrenamiento_completado_usuario_id_users_id_fk" FOREIGN KEY ("usuario_id") REFERENCES "users"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
 ALTER TABLE "entrenamiento_completado" ADD CONSTRAINT "entrenamiento_completado_rutina_asignada_id_rutina_asignada_id_fk" FOREIGN KEY ("rutina_asignada_id") REFERENCES "rutina_asignada"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
 ALTER TABLE "entrenamiento_completado" ADD CONSTRAINT "entrenamiento_completado_ejercicio_id_ejercicios_id_fk" FOREIGN KEY ("ejercicio_id") REFERENCES "ejercicios"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
