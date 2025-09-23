-- =================================================================
-- SCRIPT DE IMPORTACIÓN PARA BASE DE DATOS DE PRODUCCIÓN
-- NextLevel Fitness - Datos Completos
-- =================================================================

-- 1. EJERCICIOS (80 ejercicios en 15 categorías)
-- =================================================================

-- Verificar y limpiar datos existentes si es necesario
-- DELETE FROM ejercicios WHERE creado_por = 2; -- Descomenta si necesitas limpiar

-- CARDIO (12 ejercicios)
INSERT INTO ejercicios (nombre, descripcion, categoria, tipo_ejercicio, equipo_necesario, instrucciones, musculos_primarios, musculos_secundarios, nivel_dificultad, video_url, imagen_url, creado_por, activo, created_at) VALUES
('Burpees', 'Ejercicio de cuerpo completo que combina flexión, salto y sentadilla para cardio intensivo', 'cardio', 'cardio', '[]', 'Comienza de pie, baja a posición de flexión, haz una flexión, salta hacia adelante y salta arriba con brazos extendidos', '["cuerpo_completo"]', '["core", "piernas"]', 'intermedio', NULL, NULL, 2, true, NOW()),
('Jumping Jacks', 'Saltos con apertura de piernas y brazos para activación cardiovascular', 'cardio', 'cardio', '[]', 'Salta abriendo piernas y levantando brazos, regresa a posición inicial', '["cuerpo_completo"]', '["cardiovascular"]', 'principiante', NULL, NULL, 2, true, NOW()),
('High Knees', 'Carrera en el lugar elevando rodillas hacia el pecho', 'cardio', 'cardio', '[]', 'Corre en el lugar llevando rodillas hacia el pecho alternadamente', '["piernas"]', '["core", "cardiovascular"]', 'principiante', NULL, NULL, 2, true, NOW()),
('Mountain Climbers', 'Ejercicio dinámico en posición de plancha alternando piernas', 'cardio', 'cardio', '[]', 'En posición de plancha, alterna llevando rodillas hacia el pecho rápidamente', '["core"]', '["piernas", "hombros"]', 'intermedio', NULL, NULL, 2, true, NOW()),
('Box Jumps', 'Saltos explosivos sobre caja o plataforma', 'cardio', 'cardio', '["caja_o_escalon"]', 'Salta explosivamente sobre una caja, aterriza suavemente y baja controladamente', '["piernas"]', '["core", "glúteos"]', 'avanzado', NULL, NULL, 2, true, NOW()),
('Sprint en Escalera', 'Carrera rápida subiendo escalones', 'cardio', 'cardio', '["escaleras"]', 'Sube escaleras corriendo lo más rápido posible manteniendo buena forma', '["piernas"]', '["cardiovascular", "glúteos"]', 'intermedio', NULL, NULL, 2, true, NOW()),
('Skipping', 'Salto con cuerda para mejorar coordinación y resistencia', 'cardio', 'cardio', '["cuerda"]', 'Salta sobre la cuerda manteniéndola en movimiento constante', '["pantorrillas"]', '["cardiovascular", "coordinación"]', 'principiante', NULL, NULL, 2, true, NOW()),
('Battle Ropes', 'Ondas con cuerdas pesadas para cardio intensivo', 'cardio', 'cardio', '["cuerdas_batalla"]', 'Agarra las cuerdas y haz ondas alternando o simultáneamente', '["brazos"]', '["core", "hombros"]', 'avanzado', NULL, NULL, 2, true, NOW()),
('Rowing', 'Remo en máquina para cardio de cuerpo completo', 'cardio', 'cardio', '["maquina_remo"]', 'Posición sentado, tira del mango hacia el pecho y extiende controladamente', '["espalda"]', '["piernas", "brazos"]', 'intermedio', NULL, NULL, 2, true, NOW()),
('Bike Sprint', 'Intervalos de alta intensidad en bicicleta estática', 'cardio', 'cardio', '["bicicleta_estatica"]', 'Pedalea a máxima intensidad durante intervalos cortos', '["piernas"]', '["cardiovascular", "glúteos"]', 'intermedio', NULL, NULL, 2, true, NOW()),
('Treadmill HIIT', 'Intervalos de alta intensidad en caminadora', 'cardio', 'cardio', '["caminadora"]', 'Alterna entre sprints de alta velocidad y recuperación activa', '["piernas"]', '["cardiovascular"]', 'intermedio', NULL, NULL, 2, true, NOW()),
('Kettlebell Swings', 'Balanceo de kettlebell para cardio y fuerza', 'cardio', 'cardio', '["kettlebell"]', 'Balancea la kettlebell desde las caderas hasta la altura del pecho', '["glúteos"]', '["core", "hombros"]', 'intermedio', NULL, NULL, 2, true, NOW());

-- PECHO (10 ejercicios)
INSERT INTO ejercicios (nombre, descripcion, categoria, tipo_ejercicio, equipo_necesario, instrucciones, musculos_primarios, musculos_secundarios, nivel_dificultad, video_url, imagen_url, creado_por, activo, created_at) VALUES
('Press de Banca con Barra', 'Ejercicio fundamental para desarrollo del pecho con barra olímpica', 'pecho', 'fuerza', '["banca", "barra", "discos"]', 'Acostado en banca, baja la barra al pecho y empuja hacia arriba controladamente', '["pectorales"]', '["triceps", "deltoides_anterior"]', 'intermedio', NULL, NULL, 2, true, NOW()),
('Press de Banca con Mancuernas', 'Variación con mancuernas para mayor rango de movimiento', 'pecho', 'fuerza', '["banca", "mancuernas"]', 'Acostado, baja las mancuernas al pecho y empuja hacia arriba', '["pectorales"]', '["triceps", "deltoides_anterior"]', 'intermedio', NULL, NULL, 2, true, NOW()),
('Flexiones de Pecho', 'Ejercicio de peso corporal fundamental para pectorales', 'pecho', 'peso_corporal', '[]', 'En posición de plancha, baja el pecho hacia el suelo y empuja hacia arriba', '["pectorales"]', '["triceps", "core"]', 'principiante', NULL, NULL, 2, true, NOW()),
('Press Inclinado con Barra', 'Press de banca en ángulo para trabajar pecho superior', 'pecho', 'fuerza', '["banca_inclinada", "barra", "discos"]', 'En banca inclinada 45°, realiza press de banca enfocando pecho superior', '["pectorales_superior"]', '["triceps", "deltoides"]', 'intermedio', NULL, NULL, 2, true, NOW()),
('Aperturas con Mancuernas', 'Ejercicio de aislamiento para amplitud del pecho', 'pecho', 'aislamiento', '["banca", "mancuernas"]', 'Acostado, abre las mancuernas en arco y junta controladamente', '["pectorales"]', '["deltoides_anterior"]', 'intermedio', NULL, NULL, 2, true, NOW()),
('Dips en Paralelas', 'Ejercicio de peso corporal para pecho inferior y tríceps', 'pecho', 'peso_corporal', '["barras_paralelas"]', 'Suspendido en paralelas, baja el cuerpo y empuja hacia arriba', '["pectorales_inferior"]', '["triceps", "deltoides"]', 'avanzado', NULL, NULL, 2, true, NOW()),
('Press Declinado', 'Press en ángulo negativo para pecho inferior', 'pecho', 'fuerza', '["banca_declinada", "barra"]', 'En banca declinada, realiza press enfocando pecho inferior', '["pectorales_inferior"]', '["triceps"]', 'intermedio', NULL, NULL, 2, true, NOW()),
('Pullover con Mancuerna', 'Ejercicio para expansión de caja torácica', 'pecho', 'aislamiento', '["banca", "mancuerna"]', 'Acostado perpendicular a la banca, baja mancuerna hacia atrás y sube', '["pectorales"]', '["dorsales", "core"]', 'intermedio', NULL, NULL, 2, true, NOW()),
('Press en Máquina', 'Variación controlada en máquina para principiantes', 'pecho', 'maquina', '["maquina_press"]', 'Sentado en máquina, empuja los mangos hacia adelante controladamente', '["pectorales"]', '["triceps", "deltoides"]', 'principiante', NULL, NULL, 2, true, NOW()),
('Flexiones Diamante', 'Flexiones con manos en forma de diamante para tríceps y pecho', 'pecho', 'peso_corporal', '[]', 'Flexiones con manos formando diamante, enfocando tríceps', '["triceps"]', '["pectorales", "core"]', 'avanzado', NULL, NULL, 2, true, NOW());

-- ESPALDA (10 ejercicios)
INSERT INTO ejercicios (nombre, descripcion, categoria, tipo_ejercicio, equipo_necesario, instrucciones, musculos_primarios, musculos_secundarios, nivel_dificultad, video_url, imagen_url, creado_por, activo, created_at) VALUES
('Peso Muerto', 'Ejercicio compuesto fundamental para espalda y posterior', 'espalda', 'compuesto', '["barra", "discos"]', 'Levanta la barra desde el suelo manteniendo espalda recta hasta posición erguida', '["dorsales"]', '["glúteos", "isquiotibiales"]', 'avanzado', NULL, NULL, 2, true, NOW()),
('Dominadas', 'Ejercicio de peso corporal para dorsales y bíceps', 'espalda', 'peso_corporal', '["barra_dominadas"]', 'Colgado de la barra, tira del cuerpo hacia arriba hasta pasar barbilla', '["dorsales"]', '["biceps", "romboides"]', 'avanzado', NULL, NULL, 2, true, NOW()),
('Remo con Barra', 'Ejercicio de tracción horizontal para grosor de espalda', 'espalda', 'fuerza', '["barra", "discos"]', 'Inclinado hacia adelante, tira la barra hacia el abdomen', '["dorsales"]', '["romboides", "biceps"]', 'intermedio', NULL, NULL, 2, true, NOW()),
('Remo con Mancuerna', 'Remo unilateral para trabajo específico de cada lado', 'espalda', 'fuerza', '["banca", "mancuerna"]', 'Apoyado en banca, tira mancuerna hacia la cadera', '["dorsales"]', '["romboides", "biceps"]', 'intermedio', NULL, NULL, 2, true, NOW()),
('Jalones al Pecho', 'Ejercicio en polea para dorsales y anchura', 'espalda', 'maquina', '["maquina_jalones"]', 'Sentado, tira la barra hacia el pecho con agarre amplio', '["dorsales"]', '["romboides", "biceps"]', 'principiante', NULL, NULL, 2, true, NOW()),
('Remo en Polea Baja', 'Tracción horizontal en polea para grosor', 'espalda', 'maquina', '["polea_baja"]', 'Sentado, tira el mango hacia el abdomen manteniendo espalda recta', '["dorsales"]', '["romboides", "biceps"]', 'principiante', NULL, NULL, 2, true, NOW()),
('T-Bar Row', 'Remo con barra T para desarrollo de grosor', 'espalda', 'fuerza', '["barra_t"]', 'Montado en la máquina, tira la barra hacia el pecho', '["dorsales"]', '["romboides", "biceps"]', 'intermedio', NULL, NULL, 2, true, NOW()),
('Hiperextensiones', 'Ejercicio para zona lumbar y erectores espinales', 'espalda', 'peso_corporal', '["banco_hiperextension"]', 'Boca abajo, eleva el torso manteniendo espalda recta', '["erectores_espinales"]', '["glúteos"]', 'principiante', NULL, NULL, 2, true, NOW()),
('Remo Invertido', 'Ejercicio de peso corporal usando barra baja', 'espalda', 'peso_corporal', '["barra_baja"]', 'Colgado bajo la barra, tira el pecho hacia ella', '["dorsales"]', '["biceps", "core"]', 'intermedio', NULL, NULL, 2, true, NOW()),
('Encogimientos de Hombros', 'Ejercicio específico para trapecios superiores', 'espalda', 'aislamiento', '["mancuernas"]', 'De pie, eleva los hombros hacia las orejas y baja controladamente', '["trapecios"]', '[]', 'principiante', NULL, NULL, 2, true, NOW());

-- HOMBROS (4 ejercicios)
INSERT INTO ejercicios (nombre, descripcion, categoria, tipo_ejercicio, equipo_necesario, instrucciones, musculos_primarios, musculos_secundarios, nivel_dificultad, video_url, imagen_url, creado_por, activo, created_at) VALUES
('Press Militar', 'Ejercicio fundamental para deltoides con barra', 'hombros', 'compuesto', '["barra", "discos"]', 'De pie, empuja la barra desde los hombros hacia arriba', '["deltoides"]', '["triceps", "core"]', 'intermedio', NULL, NULL, 2, true, NOW()),
('Elevaciones Laterales', 'Aislamiento para deltoides medios', 'hombros', 'aislamiento', '["mancuernas"]', 'De pie, eleva mancuernas hacia los lados hasta altura de hombros', '["deltoides_medio"]', '[]', 'principiante', NULL, NULL, 2, true, NOW()),
('Press con Mancuernas', 'Press de hombros sentado con mancuernas', 'hombros', 'fuerza', '["banca", "mancuernas"]', 'Sentado, empuja mancuernas desde hombros hacia arriba', '["deltoides"]', '["triceps"]', 'intermedio', NULL, NULL, 2, true, NOW()),
('Elevaciones Posteriores', 'Aislamiento para deltoides posteriores', 'hombros', 'aislamiento', '["mancuernas"]', 'Inclinado hacia adelante, eleva mancuernas hacia atrás', '["deltoides_posterior"]', '["romboides"]', 'principiante', NULL, NULL, 2, true, NOW());

-- BÍCEPS (5 ejercicios)
INSERT INTO ejercicios (nombre, descripcion, categoria, tipo_ejercicio, equipo_necesario, instrucciones, musculos_primarios, musculos_secundarios, nivel_dificultad, video_url, imagen_url, creado_por, activo, created_at) VALUES
('Curl con Barra', 'Ejercicio fundamental para bíceps con barra', 'biceps', 'aislamiento', '["barra", "discos"]', 'De pie, flexiona codos llevando barra hacia el pecho', '["biceps"]', '["antebrazos"]', 'principiante', NULL, NULL, 2, true, NOW()),
('Curl con Mancuernas', 'Curl alterno o simultáneo con mancuernas', 'biceps', 'aislamiento', '["mancuernas"]', 'De pie o sentado, flexiona codos alternando brazos', '["biceps"]', '["antebrazos"]', 'principiante', NULL, NULL, 2, true, NOW()),
('Curl Martillo', 'Variación con agarre neutro para bíceps y braquial', 'biceps', 'aislamiento', '["mancuernas"]', 'Con agarre neutro, flexiona codos como martillo', '["biceps"]', '["braquial", "antebrazos"]', 'principiante', NULL, NULL, 2, true, NOW()),
('Curl en Predicador', 'Curl en banco predicador para aislamiento', 'biceps', 'aislamiento', '["banco_predicador", "barra_o_mancuernas"]', 'Apoyado en banco predicador, flexiona codos controladamente', '["biceps"]', '["antebrazos"]', 'intermedio', NULL, NULL, 2, true, NOW()),
('Curl en Polea', 'Curl con cable para tensión constante', 'biceps', 'aislamiento', '["polea_baja"]', 'De pie frente a polea, flexiona codos manteniendo tensión', '["biceps"]', '["antebrazos"]', 'principiante', NULL, NULL, 2, true, NOW());

-- TRÍCEPS (5 ejercicios)
INSERT INTO ejercicios (nombre, descripcion, categoria, tipo_ejercicio, equipo_necesario, instrucciones, musculos_primarios, musculos_secundarios, nivel_dificultad, video_url, imagen_url, creado_por, activo, created_at) VALUES
('Press Francés', 'Ejercicio de aislamiento acostado para tríceps', 'triceps', 'aislamiento', '["banca", "barra_ez"]', 'Acostado, baja la barra hacia la frente y extiende', '["triceps"]', '[]', 'intermedio', NULL, NULL, 2, true, NOW()),
('Extensiones con Mancuerna', 'Extensión overhead con mancuerna para tríceps', 'triceps', 'aislamiento', '["mancuerna"]', 'De pie o sentado, extiende mancuerna sobre la cabeza', '["triceps"]', '[]', 'principiante', NULL, NULL, 2, true, NOW()),
('Dips en Banco', 'Ejercicio de peso corporal para tríceps', 'triceps', 'peso_corporal', '["banco"]', 'Sentado en borde del banco, baja y sube el cuerpo', '["triceps"]', '["pectorales"]', 'intermedio', NULL, NULL, 2, true, NOW()),
('Extensiones en Polea', 'Extensión de tríceps en polea alta', 'triceps', 'aislamiento', '["polea_alta"]', 'De pie, extiende brazos hacia abajo manteniendo codos fijos', '["triceps"]', '[]', 'principiante', NULL, NULL, 2, true, NOW()),
('Press Cerrado', 'Press de banca con agarre cerrado', 'triceps', 'compuesto', '["banca", "barra"]', 'Press de banca con manos juntas para enfocar tríceps', '["triceps"]', '["pectorales"]', 'intermedio', NULL, NULL, 2, true, NOW());

-- CUÁDRICEPS (6 ejercicios)
INSERT INTO ejercicios (nombre, descripcion, categoria, tipo_ejercicio, equipo_necesario, instrucciones, musculos_primarios, musculos_secundarios, nivel_dificultad, video_url, imagen_url, creado_por, activo, created_at) VALUES
('Sentadilla con Barra', 'Ejercicio fundamental compuesto para piernas', 'cuadriceps', 'compuesto', '["rack", "barra", "discos"]', 'Con barra en espalda, baja hasta que muslos estén paralelos', '["cuadriceps"]', '["glúteos", "core"]', 'intermedio', NULL, NULL, 2, true, NOW()),
('Sentadilla Goblet', 'Sentadilla con mancuerna al pecho', 'cuadriceps', 'compuesto', '["mancuerna"]', 'Sostén mancuerna al pecho y realiza sentadilla profunda', '["cuadriceps"]', '["glúteos", "core"]', 'principiante', NULL, NULL, 2, true, NOW()),
('Prensa de Piernas', 'Ejercicio en máquina para cuádriceps', 'cuadriceps', 'maquina', '["prensa_piernas"]', 'Sentado en máquina, empuja la plataforma con las piernas', '["cuadriceps"]', '["glúteos"]', 'principiante', NULL, NULL, 2, true, NOW()),
('Extensiones de Cuádriceps', 'Aislamiento en máquina para cuádriceps', 'cuadriceps', 'aislamiento', '["maquina_extension"]', 'Sentado, extiende piernas contra la resistencia', '["cuadriceps"]', '[]', 'principiante', NULL, NULL, 2, true, NOW()),
('Zancadas', 'Ejercicio unilateral para piernas y equilibrio', 'cuadriceps', 'compuesto', '["mancuernas_opcional"]', 'Da un paso grande hacia adelante y baja la rodilla trasera', '["cuadriceps"]', '["glúteos", "equilibrio"]', 'intermedio', NULL, NULL, 2, true, NOW()),
('Sentadilla Frontal', 'Sentadilla con barra al frente', 'cuadriceps', 'compuesto', '["rack", "barra"]', 'Con barra al frente, realiza sentadilla manteniendo torso erguido', '["cuadriceps"]', '["core", "glúteos"]', 'avanzado', NULL, NULL, 2, true, NOW());

-- CORE (6 ejercicios)
INSERT INTO ejercicios (nombre, descripcion, categoria, tipo_ejercicio, equipo_necesario, instrucciones, musculos_primarios, musculos_secundarios, nivel_dificultad, video_url, imagen_url, creado_por, activo, created_at) VALUES
('Plancha', 'Ejercicio isométrico fundamental para core', 'core', 'isometrico', '[]', 'Mantén posición de flexión con cuerpo recto', '["core"]', '["hombros", "glúteos"]', 'principiante', NULL, NULL, 2, true, NOW()),
('Abdominales Crunch', 'Flexión de tronco básica para abdominales', 'core', 'aislamiento', '[]', 'Acostado, lleva el pecho hacia las rodillas', '["abdominales"]', '[]', 'principiante', NULL, NULL, 2, true, NOW()),
('Russian Twists', 'Rotación de tronco para oblicuos', 'core', 'aislamiento', '["peso_opcional"]', 'Sentado, rota el tronco de lado a lado', '["oblicuos"]', '["abdominales"]', 'intermedio', NULL, NULL, 2, true, NOW()),
('Dead Bug', 'Ejercicio de estabilidad para core profundo', 'core', 'estabilidad', '[]', 'Acostado, extiende brazo y pierna opuestos', '["core_profundo"]', '["estabilidad"]', 'intermedio', NULL, NULL, 2, true, NOW()),
('L-Sit', 'Ejercicio avanzado de core en paralelas', 'core', 'avanzado', '["paralelas_o_suelo"]', 'Sentado, eleva piernas formando L con el cuerpo', '["core"]', '["hip_flexores"]', 'avanzado', NULL, NULL, 2, true, NOW()),
('Hollow Body Hold', 'Posición hueca para fortalecimiento total del core', 'core', 'isometrico', '[]', 'Acostado, eleva hombros y piernas manteniendo zona lumbar en suelo', '["core"]', '[]', 'intermedio', NULL, NULL, 2, true, NOW());

-- ABDOMEN (3 ejercicios)
INSERT INTO ejercicios (nombre, descripcion, categoria, tipo_ejercicio, equipo_necesario, instrucciones, musculos_primarios, musculos_secundarios, nivel_dificultad, video_url, imagen_url, creado_por, activo, created_at) VALUES
('Crunches Básicos', 'Flexión básica de abdominales', 'abdomen', 'aislamiento', '[]', 'Acostado boca arriba, flexiona el tronco llevando pecho hacia rodillas', '["abdominales"]', '[]', 'principiante', NULL, NULL, 2, true, NOW()),
('Elevaciones de Piernas', 'Ejercicio para abdomen inferior', 'abdomen', 'aislamiento', '[]', 'Acostado, eleva piernas extendidas hacia el techo', '["abdomen_inferior"]', '["hip_flexores"]', 'intermedio', NULL, NULL, 2, true, NOW()),
('Bicicleta', 'Ejercicio dinámico para abdominales y oblicuos', 'abdomen', 'dinamico', '[]', 'Acostado, simula pedalear llevando codo a rodilla opuesta', '["abdominales"]', '["oblicuos"]', 'intermedio', NULL, NULL, 2, true, NOW());

-- OBLICUOS (3 ejercicios)
INSERT INTO ejercicios (nombre, descripcion, categoria, tipo_ejercicio, equipo_necesario, instrucciones, musculos_primarios, musculos_secundarios, nivel_dificultad, video_url, imagen_url, creado_por, activo, created_at) VALUES
('Crunches Laterales', 'Flexión lateral para oblicuos', 'oblicuos', 'aislamiento', '[]', 'De lado, flexiona el tronco llevando codo hacia cadera', '["oblicuos"]', '["abdominales"]', 'principiante', NULL, NULL, 2, true, NOW()),
('Plancha Lateral', 'Posición isométrica lateral para oblicuos', 'oblicuos', 'isometrico', '[]', 'De lado, mantén el cuerpo recto apoyado en antebrazo', '["oblicuos"]', '["core", "hombros"]', 'intermedio', NULL, NULL, 2, true, NOW()),
('Wood Choppers', 'Movimiento diagonal con peso para oblicuos', 'oblicuos', 'funcional', '["mancuerna_o_medicine_ball"]', 'Rota el tronco diagonalmente de arriba hacia abajo', '["oblicuos"]', '["core", "hombros"]', 'intermedio', NULL, NULL, 2, true, NOW());

-- GLÚTEOS (3 ejercicios)
INSERT INTO ejercicios (nombre, descripcion, categoria, tipo_ejercicio, equipo_necesario, instrucciones, musculos_primarios, musculos_secundarios, nivel_dificultad, video_url, imagen_url, creado_por, activo, created_at) VALUES
('Hip Thrust', 'Extensión de cadera para glúteos', 'gluteos', 'aislamiento', '["banco", "barra_opcional"]', 'Apoyado en banco, eleva cadera contrayendo glúteos', '["glúteos"]', '["isquiotibiales"]', 'intermedio', NULL, NULL, 2, true, NOW()),
('Peso Muerto Sumo', 'Variación de peso muerto para glúteos', 'gluteos', 'compuesto', '["barra", "discos"]', 'Con stance amplio, levanta barra enfocando glúteos', '["glúteos"]', '["isquiotibiales", "cuadriceps"]', 'avanzado', NULL, NULL, 2, true, NOW()),
('Puente de Glúteos', 'Ejercicio básico de activación de glúteos', 'gluteos', 'activacion', '[]', 'Acostado, eleva cadera contrayendo glúteos', '["glúteos"]', '["core"]', 'principiante', NULL, NULL, 2, true, NOW());

-- ISQUIOTIBIALES (4 ejercicios)
INSERT INTO ejercicios (nombre, descripcion, categoria, tipo_ejercicio, equipo_necesario, instrucciones, musculos_primarios, musculos_secundarios, nivel_dificultad, video_url, imagen_url, creado_por, activo, created_at) VALUES
('Curl Nórdico', 'Ejercicio avanzado excéntrico para isquiotibiales', 'isquiotibiales', 'excentrico', '[]', 'Arrodillado, baja controladamente hasta posición de plancha', '["isquiotibiales"]', '["glúteos"]', 'avanzado', NULL, NULL, 2, true, NOW()),
('Curl Acostado', 'Curl de piernas en máquina acostado', 'isquiotibiales', 'aislamiento', '["maquina_curl"]', 'Acostado boca abajo, flexiona piernas hacia glúteos', '["isquiotibiales"]', '[]', 'principiante', NULL, NULL, 2, true, NOW()),
('Peso Muerto Rumano', 'Variación de peso muerto para posterior', 'isquiotibiales', 'compuesto', '["barra", "discos"]', 'Mantén piernas semi-rígidas bajando barra', '["isquiotibiales"]', '["glúteos", "zona_lumbar"]', 'intermedio', NULL, NULL, 2, true, NOW()),
('Buenos Días', 'Flexión de cadera para posterior', 'isquiotibiales', 'compuesto', '["barra"]', 'Con barra en espalda, inclina torso hacia adelante', '["isquiotibiales"]', '["glúteos", "zona_lumbar"]', 'intermedio', NULL, NULL, 2, true, NOW());

-- PANTORRILLAS (3 ejercicios)
INSERT INTO ejercicios (nombre, descripcion, categoria, tipo_ejercicio, equipo_necesario, instrucciones, musculos_primarios, musculos_secundarios, nivel_dificultad, video_url, imagen_url, creado_por, activo, created_at) VALUES
('Elevaciones en Máquina', 'Elevaciones de pantorrillas en máquina', 'pantorrillas', 'aislamiento', '["maquina_pantorrillas"]', 'Eleva talones lo más alto posible y baja controladamente', '["pantorrillas"]', '[]', 'principiante', NULL, NULL, 2, true, NOW()),
('Elevaciones con Mancuernas', 'Elevaciones sosteniendo mancuernas', 'pantorrillas', 'aislamiento', '["mancuernas"]', 'De pie con mancuernas, eleva talones y contrae pantorrillas', '["pantorrillas"]', '[]', 'principiante', NULL, NULL, 2, true, NOW()),
('Elevaciones en Escalón', 'Elevaciones usando escalón para mayor rango', 'pantorrillas', 'aislamiento', '["escalon"]', 'Parado en escalón, baja talones y eleva contrayendo', '["pantorrillas"]', '[]', 'intermedio', NULL, NULL, 2, true, NOW());

-- ANTEBRAZOS (3 ejercicios)
INSERT INTO ejercicios (nombre, descripcion, categoria, tipo_ejercicio, equipo_necesario, instrucciones, musculos_primarios, musculos_secundarios, nivel_dificultad, video_url, imagen_url, creado_por, activo, created_at) VALUES
('Curl de Muñeca', 'Flexión de muñeca para antebrazos', 'antebrazos', 'aislamiento', '["barra_o_mancuernas"]', 'Sentado, flexiona muñecas hacia arriba con peso', '["antebrazos_flexores"]', '[]', 'principiante', NULL, NULL, 2, true, NOW()),
('Farmer Walk', 'Caminata sosteniendo peso pesado', 'antebrazos', 'funcional', '["mancuernas_pesadas"]', 'Camina sosteniendo pesos pesados en cada mano', '["antebrazos"]', '["core", "trapecios"]', 'intermedio', NULL, NULL, 2, true, NOW()),
('Curl Inverso', 'Curl con agarre pronado para extensores', 'antebrazos', 'aislamiento', '["barra"]', 'Con agarre inverso, flexiona codos enfocando antebrazos', '["antebrazos_extensores"]', '["biceps"]', 'intermedio', NULL, NULL, 2, true, NOW());

-- ZONA LUMBAR (3 ejercicios)
INSERT INTO ejercicios (nombre, descripcion, categoria, tipo_ejercicio, equipo_necesario, instrucciones, musculos_primarios, musculos_secundarios, nivel_dificultad, video_url, imagen_url, creado_por, activo, created_at) VALUES
('Hiperextensiones', 'Extensión de espalda baja en banco', 'zona_lumbar', 'aislamiento', '["banco_hiperextension"]', 'Boca abajo, eleva torso manteniendo espalda neutra', '["erectores_espinales"]', '["glúteos"]', 'principiante', NULL, NULL, 2, true, NOW()),
('Superman', 'Ejercicio en suelo para zona lumbar', 'zona_lumbar', 'peso_corporal', '[]', 'Boca abajo, eleva pecho y piernas simultáneamente', '["erectores_espinales"]', '["glúteos"]', 'principiante', NULL, NULL, 2, true, NOW()),
('Cat-Cow', 'Estiramiento dinámico para movilidad lumbar', 'zona_lumbar', 'movilidad', '[]', 'En cuadrupedia, alterna entre arquear y redondear espalda', '["erectores_espinales"]', '["core"]', 'principiante', NULL, NULL, 2, true, NOW());

-- =================================================================
-- 2. DIETAS (10 dietas profesionales)
-- =================================================================

INSERT INTO dietas (nombre, descripcion, objetivo_calorias_diarias, duracion_dias, notas_adicionales, creado_por, comidas) VALUES
-- 1. Reto 30 Días: Quema Grasa Extrema
('Reto 30 Días: Quema Grasa Extrema', 'Programa intensivo de 30 días para pérdida acelerada de grasa corporal. Combinado con ejercicio diario para resultados máximos.', 1600, 30, 'Cardio HIIT 5 días/semana. L-Carnitina pre-entreno. Té verde entre comidas. Ayuno intermitente 16:8. Control estricto de porciones. Cheat meal 1 vez por semana.', 2, '[
  {"tipo": "desayuno", "nombre": "Desayuno Quemagrasas", "calorias": 250, "proteinas": 20, "carbohidratos": 25, "grasas": 8, "ingredientes": ["Claras de huevo (4)", "Huevo entero (1)", "Espinacas (100g)", "Tomate (100g)", "Pan integral (1 rebanada)", "Aceite en spray"], "instrucciones": "Preparar tortilla con claras y vegetales. Acompañar con tostada integral.", "dia": 1},
  {"tipo": "almuerzo", "nombre": "Ensalada Power", "calorias": 400, "proteinas": 35, "carbohidratos": 30, "grasas": 12, "ingredientes": ["Pechuga de pollo (150g)", "Lechuga mixta (200g)", "Pepino (100g)", "Tomate (150g)", "Quinoa (50g)", "Aceite de oliva (8ml)", "Limón", "Vinagre"], "instrucciones": "Grillar pollo. Mezclar vegetales con quinoa cocida. Aderezar con aceite, limón y vinagre.", "dia": 1},
  {"tipo": "merienda", "nombre": "Snack Proteico", "calorias": 180, "proteinas": 25, "carbohidratos": 10, "grasas": 4, "ingredientes": ["Yogurt griego natural (150g)", "Fresas (100g)", "Stevia", "Canela"], "instrucciones": "Mezclar yogurt con fresas cortadas. Endulzar con stevia y espolvorear canela.", "dia": 1},
  {"tipo": "cena", "nombre": "Pescado con Vegetales", "calorias": 320, "proteinas": 30, "carbohidratos": 15, "grasas": 12, "ingredientes": ["Filete de pescado (150g)", "Brócoli (200g)", "Calabacín (150g)", "Aceite de oliva (10ml)", "Limón", "Ajo", "Hierbas"], "instrucciones": "Cocinar pescado a la plancha con limón. Saltear vegetales con ajo y hierbas.", "dia": 1}
]'),

-- 2. Plan Mantenimiento Equilibrado
('Plan Mantenimiento Equilibrado', 'Dieta balanceada para mantener peso y composición corporal actual. Flexible y sostenible a largo plazo con alimentos variados.', 2200, 30, 'Ideal para personas en su peso objetivo. Flexibilidad 80/20 (80% alimentos nutritivos, 20% flexibles). Hidratación 2.5L diarios. Ejercicio 3-4 veces por semana.', 2, '[
  {"tipo": "desayuno", "nombre": "Desayuno Balanceado", "calorias": 450, "proteinas": 20, "carbohidratos": 55, "grasas": 18, "ingredientes": ["Avena (60g)", "Plátano (1)", "Nueces (20g)", "Leche (200ml)", "Miel (15g)", "Canela"], "instrucciones": "Cocinar avena con leche. Agregar plátano en rodajas, nueces, miel y canela.", "dia": 1},
  {"tipo": "almuerzo", "nombre": "Bowl Mediterráneo", "calorias": 600, "proteinas": 35, "carbohidratos": 65, "grasas": 20, "ingredientes": ["Pollo (120g)", "Arroz integral (100g)", "Garbanzos (80g)", "Tomate (100g)", "Pepino (100g)", "Aceitunas (15g)", "Aceite de oliva (12ml)", "Limón"], "instrucciones": "Combinar pollo grillado con arroz, garbanzos y vegetales frescos. Aderezar con aceite y limón.", "dia": 1},
  {"tipo": "merienda", "nombre": "Mix Energético", "calorias": 300, "proteinas": 12, "carbohidratos": 35, "grasas": 15, "ingredientes": ["Yogurt natural (100g)", "Granola (40g)", "Almendras (15g)", "Manzana (1)", "Miel (10g)"], "instrucciones": "Servir yogurt con granola, almendras y manzana en cubos. Rociar con miel.", "dia": 1},
  {"tipo": "cena", "nombre": "Cena Completa", "calorias": 550, "proteinas": 30, "carbohidratos": 45, "grasas": 22, "ingredientes": ["Salmón (140g)", "Batata (120g)", "Espárragos (150g)", "Aguacate (1/2)", "Aceite de oliva (10ml)", "Limón"], "instrucciones": "Hornear salmón y batata. Saltear espárragos. Servir con aguacate y aceite de oliva.", "dia": 1}
]'),

-- 3. Plan Alto en Proteínas Pro
('Plan Alto en Proteínas Pro', 'Dieta especializada con alto contenido proteico para maximizar síntesis de proteínas y recuperación muscular. Ideal para atletas y personas muy activas.', 2400, 30, 'Mínimo 2g proteína por kg peso corporal. Hidratación extra por metabolismo proteico. Suplementos: Whey protein y enzimas digestivas. Entrenamientos de fuerza 4-5 veces/semana.', 2, '[
  {"tipo": "desayuno", "nombre": "Desayuno Proteico Supremo", "calorias": 500, "proteinas": 45, "carbohidratos": 35, "grasas": 18, "ingredientes": ["Huevos enteros (3)", "Claras (3)", "Avena (50g)", "Queso cottage (100g)", "Nueces (20g)", "Fresas (100g)"], "instrucciones": "Preparar huevos revueltos. Cocinar avena con agua. Servir con queso cottage, nueces y fresas frescas.", "dia": 1},
  {"tipo": "almuerzo", "nombre": "Power Bowl Proteico", "calorias": 650, "proteinas": 55, "carbohidratos": 45, "grasas": 22, "ingredientes": ["Pechuga de pollo (180g)", "Lentejas (100g)", "Quinoa (60g)", "Espinacas (150g)", "Semillas de hemp (15g)", "Aceite de oliva (10ml)"], "instrucciones": "Cocinar pollo a la parrilla. Hervir lentejas y quinoa. Mezclar sobre espinacas frescas con semillas y aceite.", "dia": 1},
  {"tipo": "merienda", "nombre": "Batido Proteico Doble", "calorias": 400, "proteinas": 50, "carbohidratos": 25, "grasas": 8, "ingredientes": ["Proteína whey (40g)", "Caseína (20g)", "Plátano (1/2)", "Leche descremada (300ml)", "Mantequilla de almendra (15g)"], "instrucciones": "Licuar todas las proteínas con leche. Agregar plátano y mantequilla. Batir hasta cremoso.", "dia": 1},
  {"tipo": "cena", "nombre": "Cena Muscular", "calorias": 550, "proteinas": 50, "carbohidratos": 30, "grasas": 20, "ingredientes": ["Salmón (160g)", "Brócoli (200g)", "Batata (100g)", "Almendras (25g)", "Aceite de coco (10ml)", "Limón"], "instrucciones": "Hornear salmón con limón. Cocer brócoli y batata al vapor. Servir con almendras y aceite de coco.", "dia": 1}
]'),

-- 4. Plan Vegetariano Fitness
('Plan Vegetariano Fitness', 'Dieta vegetariana completa y balanceada para atletas. Rica en proteínas vegetales, vitaminas B12, hierro y omega-3 de fuentes vegetales.', 2300, 30, 'Suplementar B12, D3 y omega-3 vegetal. Combinar proteínas para perfil completo de aminoácidos. Incluir fuentes de hierro con vitamina C. Proteína vegetal en polvo recomendada.', 2, '[
  {"tipo": "desayuno", "nombre": "Bowl Energético Vegetal", "calorias": 480, "proteinas": 25, "carbohidratos": 65, "grasas": 18, "ingredientes": ["Avena (80g)", "Proteína vegetal (20g)", "Chía (15g)", "Plátano (1)", "Almendras (20g)", "Leche de almendra (250ml)", "Arándanos (100g)"], "instrucciones": "Preparar avena con leche vegetal. Agregar proteína, chía remojada, frutas y almendras.", "dia": 1},
  {"tipo": "almuerzo", "nombre": "Buddha Bowl Completo", "calorias": 600, "proteinas": 30, "carbohidratos": 70, "grasas": 22, "ingredientes": ["Quinoa (100g)", "Garbanzos (150g)", "Tofu (100g)", "Aguacate (1/2)", "Espinacas (100g)", "Zanahoria (100g)", "Tahini (20g)", "Limón"], "instrucciones": "Cocinar quinoa y garbanzos. Saltear tofu. Armar bowl con vegetales frescos. Aderezar con tahini y limón.", "dia": 1},
  {"tipo": "merienda", "nombre": "Smoothie Verde Proteico", "calorias": 300, "proteinas": 20, "carbohidratos": 35, "grasas": 8, "ingredientes": ["Proteína vegetal (25g)", "Espinacas (50g)", "Mango (150g)", "Semillas de calabaza (15g)", "Leche de coco (200ml)"], "instrucciones": "Licuar todos los ingredientes hasta obtener consistencia cremosa. Servir inmediatamente.", "dia": 1},
  {"tipo": "cena", "nombre": "Curry de Lentejas", "calorias": 520, "proteinas": 28, "carbohidratos": 60, "grasas": 16, "ingredientes": ["Lentejas rojas (120g)", "Arroz integral (80g)", "Leche de coco (100ml)", "Curry en polvo", "Cebolla (100g)", "Tomate (150g)", "Aceite de oliva (12ml)", "Cilantro"], "instrucciones": "Cocinar lentejas con especias. Preparar curry con vegetales y leche de coco. Servir sobre arroz integral.", "dia": 1}
]'),

-- 5. Plan Definición Extrema
('Plan Definición Extrema', 'Dieta especializada para definición muscular y pérdida de grasa manteniendo masa magra. Perfecto para competidores de fitness y physique.', 1700, 30, 'Carb cycling: días altos/medios/bajos. Refeeds cada 10 días. Cardio LISS diario 45min. Suplementos: L-Carnitina, CLA, té verde. Pesaje diario en ayunas. Control estricto macros.', 2, '[
  {"tipo": "desayuno", "nombre": "Desayuno Cutting", "calorias": 280, "proteinas": 35, "carbohidratos": 20, "grasas": 6, "ingredientes": ["Claras de huevo (6)", "Huevo entero (1)", "Espinacas (100g)", "Tomate (100g)", "Avena (30g)", "Stevia", "Canela"], "instrucciones": "Cocinar claras con vegetales. Preparar avena con stevia y canela. Combinar en plato único.", "dia": 1},
  {"tipo": "almuerzo", "nombre": "Pechuga Lean", "calorias": 380, "proteinas": 45, "carbohidratos": 25, "grasas": 8, "ingredientes": ["Pechuga de pollo (150g)", "Arroz integral (50g cocido)", "Brócoli (200g)", "Espárragos (150g)", "Aceite de oliva (5ml)", "Especias", "Limón"], "instrucciones": "Grillar pechuga con especias. Hervir arroz y vegetales. Rociar con limón y mínimo aceite.", "dia": 1},
  {"tipo": "merienda", "nombre": "Proteína Pura", "calorias": 200, "proteinas": 35, "carbohidratos": 8, "grasas": 3, "ingredientes": ["Proteína whey aislada (30g)", "Agua (400ml)", "Pepino (200g)", "Sal de mar", "Limón"], "instrucciones": "Mezclar proteína con agua fría. Acompañar con pepino en rodajas con sal y limón.", "dia": 1},
  {"tipo": "cena", "nombre": "Pescado Magro", "calorias": 320, "proteinas": 40, "carbohidratos": 15, "grasas": 8, "ingredientes": ["Tilapia (180g)", "Calabacín (300g)", "Apio (200g)", "Cebolla (50g)", "Aceite en spray", "Hierbas aromáticas", "Vinagre"], "instrucciones": "Cocinar pescado a la plancha. Saltear vegetales con spray. Aderezar con hierbas y vinagre.", "dia": 1}
]'),

-- 6. Plan Atletas Elite
('Plan Atletas Elite', 'Dieta de alto rendimiento para atletas profesionales y amateurs avanzados. Optimizada para performance, recuperación y adaptaciones de entrenamiento.', 3000, 30, 'Timing nutricional crucial. Pre/durante/post entreno específico. Hidratación con electrolitos. Suplementos: creatina, beta-alanina, citrulina. Análisis de sangre mensual. Periodización según entrenamiento.', 2, '[
  {"tipo": "desayuno", "nombre": "Desayuno de Campeón", "calorias": 650, "proteinas": 35, "carbohidratos": 80, "grasas": 20, "ingredientes": ["Avena (100g)", "Plátano (2)", "Proteína whey (25g)", "Nueces (30g)", "Miel (25g)", "Leche (300ml)", "Huevos (2)"], "instrucciones": "Preparar avena proteica con frutas. Acompañar con huevos preparados al gusto.", "dia": 1},
  {"tipo": "almuerzo", "nombre": "Comida de Recuperación", "calorias": 800, "proteinas": 50, "carbohidratos": 90, "grasas": 22, "ingredientes": ["Carne magra (180g)", "Arroz basmati (150g)", "Batata (150g)", "Vegetales mixtos (200g)", "Aceite de oliva (15ml)", "Aguacate (1/2)"], "instrucciones": "Preparar carne a la parrilla. Cocinar carbohidratos complejos. Saltear vegetales. Combinar en bowl atlético.", "dia": 1},
  {"tipo": "merienda", "nombre": "Fuel Pre-Entreno", "calorias": 450, "proteinas": 25, "carbohidratos": 60, "grasas": 10, "ingredientes": ["Dátiles (6)", "Almendras (25g)", "Proteína (20g)", "Agua de coco (300ml)", "Sal marina", "Café espresso"], "instrucciones": "Preparar 2 horas antes del entreno. Combinar carbohidratos de acción rápida con proteína.", "dia": 1},
  {"tipo": "cena", "nombre": "Cena Regenerativa", "calorias": 700, "proteinas": 45, "carbohidratos": 60, "grasas": 25, "ingredientes": ["Salmón (200g)", "Quinoa (100g)", "Brócoli (200g)", "Aguacate (1)", "Aceite de oliva (20ml)", "Semillas variadas (20g)"], "instrucciones": "Hornear salmón con hierbas. Preparar quinoa fluffy. Combinar con vegetales y grasas saludables.", "dia": 1}
]'),

-- 7. Plan Flexible IIFYM
('Plan Flexible IIFYM', 'Dieta flexible basada en macronutrientes que permite incluir variedad de alimentos mientras se mantienen los objetivos. Perfecto para estilo de vida sostenible.', 2100, 30, 'Regla 80/20: 80% alimentos nutritivos, 20% flexibles. Tracking de macros obligatorio. Apps recomendadas: MyFitnessPal. Libertad de elección dentro de macros. Balance mental-físico.', 2, '[
  {"tipo": "desayuno", "nombre": "Desayuno Flexible", "calorias": 450, "proteinas": 25, "carbohidratos": 50, "grasas": 18, "ingredientes": ["Pan integral (2 rebanadas)", "Mantequilla de maní (25g)", "Plátano (1)", "Proteína whey (20g)", "Leche (200ml)", "Opcional: mermelada (10g)"], "instrucciones": "Preparar tostadas con mantequilla y plátano. Batido de proteína con leche. Flexibilidad en toppings adicionales.", "dia": 1},
  {"tipo": "almuerzo", "nombre": "Bowl Personalizable", "calorias": 550, "proteinas": 35, "carbohidratos": 55, "grasas": 18, "ingredientes": ["Proteína elegida (150g): pollo/pescado/tofu", "Carbohidrato (100g): arroz/pasta/quinoa", "Vegetales (200g): a elección", "Grasa (15ml): aceite/aguacate/nueces", "Condimentos libres"], "instrucciones": "Combinar proteína + carbohidrato + vegetales + grasa. Ajustar cantidades según macros disponibles.", "dia": 1},
  {"tipo": "merienda", "nombre": "Snack Macro-Amigable", "calorias": 300, "proteinas": 20, "carbohidratos": 30, "grasas": 10, "ingredientes": ["Yogurt griego (150g)", "Granola (30g)", "Frutas del bosque (100g)", "Opcional: chocolate negro (10g)"], "instrucciones": "Mezclar ingredientes base. Añadir extras que encajen en macros diarios restantes.", "dia": 1},
  {"tipo": "cena", "nombre": "Cena Adaptable", "calorias": 500, "proteinas": 30, "carbohidratos": 40, "grasas": 20, "ingredientes": ["Proteína magra (120g)", "Carbohidrato complejo (80g)", "Ensalada grande (300g)", "Aderezo (20ml)", "Postre bajo en calorías opcional"], "instrucciones": "Estructura básica adaptable. Ajustar porciones según macros restantes. Incluir 1 capricho pequeño si cabe en macros.", "dia": 1}
]'),

-- 8. Plan Aumento de Masa Muscular Pro
('Plan Aumento de Masa Muscular Pro', 'Dieta hipercalórica diseñada para maximizar la ganancia de masa muscular magra con ingredientes de supermercado accesibles. Rica en proteínas de calidad y carbohidratos complejos.', 3200, 30, 'Incluir 2-3L de agua diarios. Suplementar con creatina 5g post-entreno. Consumir comida cada 3-4 horas. Pesar alimentos para precisión.', 2, '[
  {"tipo": "desayuno", "nombre": "Avena Proteica con Frutas", "calorias": 650, "proteinas": 35, "carbohidratos": 85, "grasas": 15, "ingredientes": ["Avena en hojuelas (100g)", "Leche entera (250ml)", "Plátano mediano", "Almendras (30g)", "Miel (15g)", "Huevo entero (1)", "Canela"], "instrucciones": "Cocinar avena con leche y huevo revuelto. Agregar plátano en rodajas, almendras y miel. Espolvorear canela.", "dia": 1},
  {"tipo": "almuerzo", "nombre": "Pechuga con Arroz y Vegetales", "calorias": 800, "proteinas": 55, "carbohidratos": 90, "grasas": 18, "ingredientes": ["Pechuga de pollo (200g)", "Arroz blanco (150g cocido)", "Brócoli (150g)", "Aguacate (1/2)", "Aceite de oliva (10ml)", "Sal", "Pimienta", "Ajo"], "instrucciones": "Cocinar pechuga a la plancha con especias. Hervir arroz y brócoli. Servir con aguacate en cubos y aceite de oliva.", "dia": 1},
  {"tipo": "merienda", "nombre": "Batido Post-Entreno", "calorias": 450, "proteinas": 40, "carbohidratos": 50, "grasas": 8, "ingredientes": ["Proteína whey (30g)", "Plátano grande", "Avena (40g)", "Leche descremada (300ml)", "Mantequilla de maní (15g)"], "instrucciones": "Licuar todos los ingredientes hasta obtener consistencia homogénea. Consumir dentro de 30min post-entreno.", "dia": 1},
  {"tipo": "cena", "nombre": "Salmón con Quinoa", "calorias": 750, "proteinas": 45, "carbohidratos": 65, "grasas": 25, "ingredientes": ["Filete de salmón (180g)", "Quinoa (100g)", "Espinacas (200g)", "Tomate cherry (100g)", "Aceite de oliva (15ml)", "Limón", "Nueces (20g)"], "instrucciones": "Cocinar salmón a la plancha. Hervir quinoa. Saltear espinacas con tomates. Aderezar con aceite, limón y nueces.", "dia": 1}
]'),

-- 9. Plan Quema Grasa Efectivo
('Plan Quema Grasa Efectivo', 'Dieta hipocalórica balanceada para pérdida de grasa sostenible manteniendo masa muscular. Enfoque en alimentos de alta saciedad y densidad nutricional.', 1800, 30, 'Beber 3L de agua diarios. Incluir 30min caminata diaria. No saltarse comidas. Control de porciones estricto. Pesarse 1 vez por semana en ayunas.', 2, '[
  {"tipo": "desayuno", "nombre": "Tortilla de Claras con Vegetales", "calorias": 280, "proteinas": 25, "carbohidratos": 20, "grasas": 8, "ingredientes": ["Claras de huevo (4)", "Huevo entero (1)", "Espinacas (100g)", "Tomate (80g)", "Cebolla (30g)", "Pimiento (50g)", "Spray de aceite"], "instrucciones": "Saltear vegetales con spray. Batir claras con huevo entero. Cocinar tortilla a fuego medio. Servir con vegetales salteados.", "dia": 1},
  {"tipo": "almuerzo", "nombre": "Ensalada de Pollo Grillado", "calorias": 450, "proteinas": 40, "carbohidratos": 25, "grasas": 18, "ingredientes": ["Pechuga de pollo (150g)", "Lechuga mixta (150g)", "Pepino (100g)", "Tomate (100g)", "Zanahoria (50g)", "Aceite de oliva (10ml)", "Vinagre balsámico", "Semillas de girasol (15g)"], "instrucciones": "Grillar pollo con especias. Cortar vegetales en trozos. Mezclar con aderezó de aceite y vinagre. Agregar semillas.", "dia": 1},
  {"tipo": "merienda", "nombre": "Yogurt Griego con Berries", "calorias": 200, "proteinas": 20, "carbohidratos": 18, "grasas": 5, "ingredientes": ["Yogurt griego natural (150g)", "Fresas (100g)", "Arándanos (50g)", "Stevia", "Canela"], "instrucciones": "Mezclar yogurt con stevia y canela. Agregar berries frescos. Refrigerar si es necesario.", "dia": 1},
  {"tipo": "cena", "nombre": "Pescado con Verduras al Vapor", "calorias": 350, "proteinas": 35, "carbohidratos": 20, "grasas": 12, "ingredientes": ["Filete de tilapia (180g)", "Brócoli (150g)", "Calabacín (100g)", "Zanahoria (80g)", "Aceite de oliva (8ml)", "Limón", "Hierbas finas", "Ajo"], "instrucciones": "Cocinar pescado a la plancha con limón y hierbas. Cocinar verduras al vapor. Aderezar con aceite de oliva y ajo.", "dia": 1}
]'),

-- 10. Reto 30 Días: Máxima Ganancia Muscular
('Reto 30 Días: Máxima Ganancia Muscular', 'Plan intensivo de 30 días para maximizar ganancia muscular. Alto en proteínas y calorías, diseñado para entrenamientos intensos de fuerza.', 3500, 30, 'Plan para entrenamientos 6 días/semana. Creatina 5g diarios. BCAA durante entreno. Dormir 8+ horas. Hidratación constante. Seguimiento semanal de peso y medidas.', 2, '[
  {"tipo": "desayuno", "nombre": "Desayuno del Campeón", "calorias": 750, "proteinas": 45, "carbohidratos": 75, "grasas": 22, "ingredientes": ["Avena (80g)", "Proteína whey (25g)", "Plátano (1)", "Nueces (25g)", "Leche entera (250ml)", "Miel (20g)", "Huevos (2)"], "instrucciones": "Preparar avena con leche. Agregar proteína, plátano, nueces y miel. Acompañar con huevos revueltos.", "dia": 1},
  {"tipo": "almuerzo", "nombre": "Power Lunch Muscular", "calorias": 900, "proteinas": 60, "carbohidratos": 80, "grasas": 25, "ingredientes": ["Carne de res magra (200g)", "Pasta integral (120g)", "Salsa de tomate (100g)", "Queso parmesano (30g)", "Aceite de oliva (15ml)", "Vegetales mixtos (200g)"], "instrucciones": "Cocinar carne y pasta. Mezclar con salsa y queso. Saltear vegetales. Servir todo junto.", "dia": 1},
  {"tipo": "merienda", "nombre": "Mega Batido Anabólico", "calorias": 550, "proteinas": 50, "carbohidratos": 60, "grasas": 12, "ingredientes": ["Proteína whey (40g)", "Avena (50g)", "Plátano (1)", "Leche (400ml)", "Mantequilla de maní (20g)", "Miel (15g)"], "instrucciones": "Licuar todos los ingredientes hasta cremoso. Tomar inmediatamente post-entreno para máxima absorción.", "dia": 1},
  {"tipo": "cena", "nombre": "Cena Reconstructora", "calorias": 800, "proteinas": 55, "carbohidratos": 60, "grasas": 28, "ingredientes": ["Salmón (200g)", "Arroz integral (100g)", "Aguacate (1)", "Brócoli (150g)", "Aceite de oliva (20ml)", "Almendras (25g)"], "instrucciones": "Hornear salmón con hierbas. Cocinar arroz y brócoli. Servir con aguacate y almendras. Aderezar con aceite.", "dia": 1}
]');

-- =================================================================
-- 3. RUTINAS (3 rutinas especializadas)
-- =================================================================

-- Verificar y limpiar rutinas existentes si es necesario
-- DELETE FROM rutinas WHERE creado_por = 2; -- Descomenta si necesitas limpiar

-- Rutina 1: Quemagrasas
INSERT INTO rutinas (nombre, descripcion, objetivo, nivel_dificultad, duracion_semanas, dias_por_semana, notas_adicionales, creado_por, ejercicios, created_at) VALUES
('Rutina Quemagrasas - Pérdida de Peso', 'Rutina especializada en quemar calorías y reducir peso corporal combinando cardio de alta intensidad con entrenamiento de tonificación. Perfecta para crear un déficit calórico sostenible.', 'perdida_peso', 'intermedio', 4, 5, 'Cardio HIIT 3 días/semana. Descanso activo los días libres. Hidratación constante. Progresión semanal en intensidad. Control de frecuencia cardíaca.', 2, '[
  {"ejercicio_id": 1, "series": 4, "repeticiones": 20, "peso": "corporal", "descanso": 30, "notas": "Máxima intensidad"},
  {"ejercicio_id": 2, "series": 3, "repeticiones": 30, "peso": "corporal", "descanso": 20, "notas": "Ritmo constante"},
  {"ejercicio_id": 3, "series": 3, "repeticiones": 60, "peso": "corporal", "descanso": 30, "notas": "Rodillas al pecho"},
  {"ejercicio_id": 4, "series": 4, "repeticiones": 20, "peso": "corporal", "descanso": 25, "notas": "Velocidad controlada"},
  {"ejercicio_id": 21, "series": 3, "repeticiones": 15, "peso": "corporal", "descanso": 60, "notas": "Forma perfecta"},
  {"ejercicio_id": 46, "series": 3, "repeticiones": 25, "peso": "corporal", "descanso": 45, "notas": "Contracción completa"},
  {"ejercicio_id": 47, "series": 3, "repeticiones": 20, "peso": "corporal", "descanso": 30, "notas": "Rango completo"},
  {"ejercicio_id": 48, "series": 3, "repeticiones": 30, "peso": "corporal", "descanso": 30, "notas": "Alternando lados"}
]', NOW());

-- Rutina 2: HIIT Definición
INSERT INTO rutinas (nombre, descripcion, objetivo, nivel_dificultad, duracion_semanas, dias_por_semana, notas_adicionales, creado_por, ejercicios, created_at) VALUES
('Rutina HIIT Definición - Eliminación de Grasa', 'Programa de alta intensidad diseñado para maximizar la quema de grasa corporal y mejorar la composición corporal a través de entrenamientos funcionales y HIIT.', 'definicion', 'avanzado', 6, 4, 'Intervalos 40 seg trabajo / 20 seg descanso. Tabata los viernes. Suplementación: BCAA durante entreno. Cardio LISS opcional días libres.', 2, '[
  {"ejercicio_id": 1, "series": 6, "repeticiones": 15, "peso": "corporal", "descanso": 20, "notas": "Explosivo en subida"},
  {"ejercicio_id": 4, "series": 5, "repeticiones": 30, "peso": "corporal", "descanso": 15, "notas": "Máxima velocidad"},
  {"ejercicio_id": 12, "series": 4, "repeticiones": 20, "peso": "12-16kg", "descanso": 30, "notas": "Explosión de cadera"},
  {"ejercicio_id": 5, "series": 4, "repeticiones": 12, "peso": "corporal", "descanso": 45, "notas": "Aterrizaje suave"},
  {"ejercicio_id": 43, "series": 4, "repeticiones": 15, "peso": "corporal", "descanso": 60, "notas": "Subida explosiva"},
  {"ejercicio_id": 44, "series": 4, "repeticiones": 60, "peso": "corporal", "descanso": 30, "notas": "Mantener posición"},
  {"ejercicio_id": 45, "series": 3, "repeticiones": 45, "peso": "corporal", "descanso": 30, "notas": "Control del core"},
  {"ejercicio_id": 49, "series": 3, "repeticiones": 20, "peso": "5-8kg", "descanso": 40, "notas": "Rotación completa"}
]', NOW());

-- Rutina 3: Hipertrofia
INSERT INTO rutinas (nombre, descripcion, objetivo, nivel_dificultad, duracion_semanas, dias_por_semana, notas_adicionales, creado_por, ejercicios, created_at) VALUES
('Rutina Hipertrofia - Ganancia de Masa Muscular', 'Programa estructurado para maximizar el crecimiento muscular a través de entrenamiento de fuerza progresivo con volumen optimizado para hipertrofia.', 'ganancia_masa', 'avanzado', 8, 4, 'Progresión lineal semanal. Tiempo bajo tensión 3-1-2-1. Descansos largos entre series. Creatina post-entreno. Alimentación hipercalórica obligatoria.', 2, '[
  {"ejercicio_id": 13, "series": 4, "repeticiones": 8, "peso": "60-80kg", "descanso": 120, "notas": "Progresión semanal +2.5kg"},
  {"ejercicio_id": 17, "series": 3, "repeticiones": 10, "peso": "40-60kg", "descanso": 90, "notas": "Rango completo"},
  {"ejercicio_id": 21, "series": 4, "repeticiones": 12, "peso": "15-25kg cada una", "descanso": 90, "notas": "Control excéntrico"},
  {"ejercicio_id": 33, "series": 4, "repeticiones": 6, "peso": "80-120kg", "descanso": 180, "notas": "Técnica perfecta"},
  {"ejercicio_id": 37, "series": 3, "repeticiones": 10, "peso": "40-60kg", "descanso": 90, "notas": "Agarre amplio"},
  {"ejercicio_id": 39, "series": 3, "repeticiones": 12, "peso": "25-40kg cada una", "descanso": 75, "notas": "Unilateral"},
  {"ejercicio_id": 55, "series": 4, "repeticiones": 10, "peso": "20-35kg cada una", "descanso": 90, "notas": "Contracción pico"},
  {"ejercicio_id": 60, "series": 3, "repeticiones": 12, "peso": "100-150kg", "descanso": 120, "notas": "Profundidad completa"}
]', NOW());

-- =================================================================
-- INSTRUCCIONES FINALES
-- =================================================================

-- 1. Ejecuta este script completo en tu base de datos de producción
-- 2. Verifica que todos los datos se insertaron correctamente:
--    SELECT COUNT(*) FROM ejercicios WHERE creado_por = 2;  -- Debe ser 80
--    SELECT COUNT(*) FROM dietas WHERE creado_por = 2;      -- Debe ser 10  
--    SELECT COUNT(*) FROM rutinas WHERE creado_por = 2;     -- Debe ser 3
-- 3. Si necesitas actualizar algún dato, puedes modificar este script
-- 4. Para limpiar y volver a importar, descomenta las líneas DELETE al inicio

-- ¡Tu aplicación estará completa con todos los datos profesionales!