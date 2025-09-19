-- RESPALDO COMPLETO DE DATOS - NextLevel Fitness
-- Fecha: 2025-09-19
-- Usuario: ceenmc1997

-- ============================================
-- USUARIOS
-- ============================================
INSERT INTO users (id, email, password, nombre, rol, plan_membresia, estado_pago, created_at, registro_completo) VALUES
(1, 'entrenador@nextlevelfitnessjl.com', 'f77771eeaf7f72afe5e2a631b633ea72f84154fc80c71a0b8bd927ead28821f23d1724d5057159d2c8adff0e4feae62fe5022197ea29888b6587abdc531a8f11.540df2d8569df43836b5016a5851be81', 'Jose Luis', 'entrenador', 'premium', 'pendiente', '2025-09-18 20:36:24.806194', true);

-- ============================================
-- RESTAURAR SEQUENCE PARA USUARIOS  
-- ============================================
SELECT setval('users_id_seq', 1, true);

-- ============================================ 
-- RUTINAS
-- ============================================
INSERT INTO rutinas (id, nombre, descripcion, objetivo, nivel_dificultad, duracion_semanas, duracion_dias, dias_por_semana, tiempo_estimado, equipo_necesario, notas_adicionales, creado_por, activa, created_at) VALUES
(3, '🔥 Quema de Grasa y Cardio', 'Rutina intensiva de alta intensidad diseñada para maximizar la quema de calorías. Combina cardio, circuitos y ejercicios funcionales para acelerar el metabolismo y mejorar la composición corporal.', 'perdida_peso', 'intermedio', 4, 15, 5, 50, '["Caminadora", "Bicicleta", "Mancuernas", "Kettlebells", "Cuerdas de batalla", "Caja pliométrica"]', 'Mantener intensidad alta. Descansos cortos entre ejercicios. Hidratación constante.', 1, true, '2025-09-19 01:19:14.393539'),
(4, '💪 Hipertrofia Tren Superior', 'Programa especializado para maximizar el crecimiento muscular del tren superior. Enfoque en volumen, tiempo bajo tensión y técnica perfecta para desarrollar pecho, espalda, hombros y brazos.', 'hipertrofia', 'intermedio', 6, 30, 4, 75, '["Barras", "Mancuernas", "Máquinas", "Poleas", "Banco ajustable"]', 'Priorizar técnica. Tiempo bajo tensión 3-1-2-1. Progresión semanal en peso.', 1, true, '2025-09-19 01:21:02.282513'),
(5, '⚡ Fuerza y Potencia', 'Rutina enfocada en desarrollar fuerza máxima y potencia explosiva. Basada en movimientos compuestos fundamentales con cargas altas y repeticiones bajas para ganancia de fuerza.', 'fuerza', 'avanzado', 8, 30, 4, 90, '["Barra olímpica", "Rack de sentadillas", "Banco de press", "Discos olímpicos", "Cinturón de peso"]', 'Descansos largos entre series. Enfoque en 1RM. Técnica perfecta obligatoria.', 1, true, '2025-09-19 01:21:02.282513'),
(6, '🦵 Hipertrofia Tren Inferior', 'Programa intensivo para desarrollo de piernas y glúteos. Combina ejercicios compuestos y de aislamiento para maximizar hipertrofia en cuádriceps, isquiotibiales, glúteos y pantorrillas.', 'hipertrofia', 'intermedio', 6, 30, 3, 85, '["Barra", "Prensa", "Máquina de curl", "Mancuernas", "Máquina de pantorrillas"]', 'Volumen alto. Pre-fatiga selectiva. Periodización ondulante.', 1, true, '2025-09-19 01:21:02.282513'),
(7, '✨ Definición y Tonificación', 'Rutina equilibrada para mejorar definición muscular y composición corporal. Combina entrenamiento de resistencia con elementos metabólicos para un físico atlético y definido.', 'general', 'principiante', 4, 20, 5, 60, '["Mancuernas", "Bandas elásticas", "TRX", "Pelota medicinal", "Colchoneta"]', 'Superseries frecuentes. Descansos moderados. Enfoque metabólico.', 1, true, '2025-09-19 01:21:02.282513');

-- ============================================
-- RESTAURAR SEQUENCE PARA RUTINAS
-- ============================================
SELECT setval('rutinas_id_seq', 7, true);

-- ============================================
-- DIETAS
-- ============================================  
INSERT INTO dietas (id, nombre, descripcion, objetivo_calorias_diarias, duracion_dias, creado_por, created_at) VALUES
(1, '💪 Dieta Ganancia Muscular', 'Plan nutricional de alta calidad diseñado para maximizar la síntesis de proteínas y promover el crecimiento muscular. Rica en proteínas completas, carbohidratos complejos y grasas saludables.', 3000, 30, 1, '2025-09-19 01:28:32.383'),
(2, '🔥 Dieta Pérdida de Peso', 'Plan nutricional en déficit calórico diseñado para quemar grasa corporal de manera sostenible. Alto contenido en fibra, proteínas magras y vegetales de baja densidad calórica.', 1800, 30, 1, '2025-09-19 01:29:46.572'),
(3, '⚡ Dieta Rendimiento Deportivo', 'Plan nutricional equilibrado para mantener peso corporal y optimizar rendimiento atlético. Balance perfecto de macronutrientes para energía sostenida y recuperación muscular.', 2400, 30, 1, '2025-09-19 01:29:57.350');

-- ============================================
-- RESTAURAR SEQUENCE PARA DIETAS
-- ============================================
SELECT setval('dietas_id_seq', 3, true);