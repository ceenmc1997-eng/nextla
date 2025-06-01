
CREATE TABLE "sesiones_usuario" (
  "id" serial PRIMARY KEY NOT NULL,
  "usuario_id" integer NOT NULL REFERENCES "users"("id"),
  "fecha" timestamp DEFAULT now() NOT NULL,
  "dia_activo" boolean DEFAULT false,
  "tiempo_en_sesion" integer DEFAULT 0,
  "ultima_actividad" timestamp DEFAULT now()
);

CREATE INDEX "idx_sesiones_usuario_id" ON "sesiones_usuario" ("usuario_id");
CREATE INDEX "idx_sesiones_fecha" ON "sesiones_usuario" ("fecha");
CREATE INDEX "idx_sesiones_activo" ON "sesiones_usuario" ("dia_activo");
