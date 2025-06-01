CREATE TABLE "calendario_eventos" (
	"id" serial PRIMARY KEY NOT NULL,
	"usuario_id" integer NOT NULL,
	"titulo" text NOT NULL,
	"descripcion" text,
	"tipo" text NOT NULL,
	"fecha" timestamp NOT NULL,
	"hora_inicio" text,
	"hora_fin" text,
	"completado" boolean DEFAULT false,
	"relacionado_id" integer,
	"recordatorio" boolean DEFAULT true
);
--> statement-breakpoint
CREATE TABLE "categorias" (
	"id" serial PRIMARY KEY NOT NULL,
	"nombre" text NOT NULL,
	"descripcion" text,
	"icono" text NOT NULL,
	"imagen_url" text,
	"color" text DEFAULT 'bg-gray-100 text-gray-800' NOT NULL,
	"activa" boolean DEFAULT true,
	"created_at" timestamp DEFAULT now(),
	CONSTRAINT "categorias_nombre_unique" UNIQUE("nombre")
);
--> statement-breakpoint
CREATE TABLE "dieta_asignada" (
	"id" serial PRIMARY KEY NOT NULL,
	"usuario_id" integer NOT NULL,
	"dieta_id" integer NOT NULL,
	"entrenador_id" integer NOT NULL,
	"fecha_asignacion" timestamp DEFAULT now(),
	"fecha_inicio" timestamp,
	"fecha_fin" timestamp,
	"activa" boolean DEFAULT true
);
--> statement-breakpoint
CREATE TABLE "dieta_completada" (
	"id" serial PRIMARY KEY NOT NULL,
	"usuario_id" integer NOT NULL,
	"dieta_asignada_id" integer NOT NULL,
	"fecha" timestamp NOT NULL,
	"completada" boolean DEFAULT true,
	"notas" text,
	"fecha_completado" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "dietas" (
	"id" serial PRIMARY KEY NOT NULL,
	"nombre" text NOT NULL,
	"descripcion" text,
	"objetivo_calorias_diarias" integer,
	"creado_por" integer,
	"comidas" json,
	"created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "ejercicios" (
	"id" serial PRIMARY KEY NOT NULL,
	"nombre" text NOT NULL,
	"descripcion" text,
	"instrucciones" text,
	"categoria_id" integer NOT NULL,
	"parte_cuerpo" text NOT NULL,
	"dificultad" text NOT NULL,
	"equipamiento" text,
	"duracion" integer,
	"repeticiones" integer,
	"series" integer,
	"descanso" integer,
	"imagen_url" text,
	"video_url" text,
	"calorias" integer,
	"created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "mensajes" (
	"id" serial PRIMARY KEY NOT NULL,
	"conversacion_id" text NOT NULL,
	"remitente_id" integer NOT NULL,
	"destinatario_id" integer NOT NULL,
	"mensaje" text,
	"tipo" text DEFAULT 'texto' NOT NULL,
	"archivo_url" text,
	"nombre_archivo" text,
	"tamaño_archivo" integer,
	"fecha_envio" timestamp DEFAULT now() NOT NULL,
	"leido" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
CREATE TABLE "progreso" (
	"id" serial PRIMARY KEY NOT NULL,
	"usuario_id" integer NOT NULL,
	"fecha" timestamp DEFAULT now(),
	"peso" text,
	"porcentaje_grasa" text,
	"masa_muscular" text,
	"fotos" json,
	"notas" text,
	"medidas" json
);
--> statement-breakpoint
CREATE TABLE "rutina_asignada" (
	"id" serial PRIMARY KEY NOT NULL,
	"usuario_id" integer NOT NULL,
	"rutina_id" integer NOT NULL,
	"entrenador_id" integer NOT NULL,
	"fecha_asignacion" timestamp DEFAULT now(),
	"fecha_inicio" timestamp,
	"fecha_fin" timestamp,
	"completada" boolean DEFAULT false,
	"progreso" json
);
--> statement-breakpoint
CREATE TABLE "rutina_completada" (
	"id" serial PRIMARY KEY NOT NULL,
	"usuario_id" integer NOT NULL,
	"rutina_asignada_id" integer NOT NULL,
	"fecha" timestamp NOT NULL,
	"completada" boolean DEFAULT false,
	"ejercicios_completados" json,
	"tiempo_total" integer,
	"notas" text,
	"created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "rutinas" (
	"id" serial PRIMARY KEY NOT NULL,
	"nombre" text NOT NULL,
	"descripcion" text,
	"dificultad" text NOT NULL,
	"tiempo_estimado" integer DEFAULT 60,
	"imagen_url" text,
	"creado_por" integer,
	"es_publica" boolean DEFAULT false,
	"ejercicios" json,
	"created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" serial PRIMARY KEY NOT NULL,
	"email" text NOT NULL,
	"password" text NOT NULL,
	"nombre" text NOT NULL,
	"rol" text DEFAULT 'usuario' NOT NULL,
	"plan_membresia" text DEFAULT 'gratuito' NOT NULL,
	"telefono" text,
	"created_at" timestamp DEFAULT now(),
	"edad" integer,
	"peso" numeric(5, 2),
	"altura" integer,
	"nivel_actividad" text,
	"objetivo" text,
	"experiencia" text,
	"entrenamientos_por_semana" integer,
	"lesiones" text,
	"registro_completo" boolean DEFAULT false,
	CONSTRAINT "users_email_unique" UNIQUE("email")
);
--> statement-breakpoint
ALTER TABLE "calendario_eventos" ADD CONSTRAINT "calendario_eventos_usuario_id_users_id_fk" FOREIGN KEY ("usuario_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "dieta_asignada" ADD CONSTRAINT "dieta_asignada_usuario_id_users_id_fk" FOREIGN KEY ("usuario_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "dieta_asignada" ADD CONSTRAINT "dieta_asignada_dieta_id_dietas_id_fk" FOREIGN KEY ("dieta_id") REFERENCES "public"."dietas"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "dieta_asignada" ADD CONSTRAINT "dieta_asignada_entrenador_id_users_id_fk" FOREIGN KEY ("entrenador_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "dieta_completada" ADD CONSTRAINT "dieta_completada_usuario_id_users_id_fk" FOREIGN KEY ("usuario_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "dieta_completada" ADD CONSTRAINT "dieta_completada_dieta_asignada_id_dieta_asignada_id_fk" FOREIGN KEY ("dieta_asignada_id") REFERENCES "public"."dieta_asignada"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "dietas" ADD CONSTRAINT "dietas_creado_por_users_id_fk" FOREIGN KEY ("creado_por") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ejercicios" ADD CONSTRAINT "ejercicios_categoria_id_categorias_id_fk" FOREIGN KEY ("categoria_id") REFERENCES "public"."categorias"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "mensajes" ADD CONSTRAINT "mensajes_remitente_id_users_id_fk" FOREIGN KEY ("remitente_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "mensajes" ADD CONSTRAINT "mensajes_destinatario_id_users_id_fk" FOREIGN KEY ("destinatario_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "progreso" ADD CONSTRAINT "progreso_usuario_id_users_id_fk" FOREIGN KEY ("usuario_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "rutina_asignada" ADD CONSTRAINT "rutina_asignada_usuario_id_users_id_fk" FOREIGN KEY ("usuario_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "rutina_asignada" ADD CONSTRAINT "rutina_asignada_rutina_id_rutinas_id_fk" FOREIGN KEY ("rutina_id") REFERENCES "public"."rutinas"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "rutina_asignada" ADD CONSTRAINT "rutina_asignada_entrenador_id_users_id_fk" FOREIGN KEY ("entrenador_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "rutina_completada" ADD CONSTRAINT "rutina_completada_usuario_id_users_id_fk" FOREIGN KEY ("usuario_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "rutina_completada" ADD CONSTRAINT "rutina_completada_rutina_asignada_id_rutina_asignada_id_fk" FOREIGN KEY ("rutina_asignada_id") REFERENCES "public"."rutina_asignada"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "rutinas" ADD CONSTRAINT "rutinas_creado_por_users_id_fk" FOREIGN KEY ("creado_por") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;