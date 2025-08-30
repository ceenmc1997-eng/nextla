-- =====================================================
-- NEXTLEVEL FITNESS - RESPALDO COMPLETO DE BASE DE DATOS
-- Fecha: 14 de agosto de 2025
-- Estado: PRODUCCIÓN ACTIVA
-- Propósito: Migración segura a nueva cuenta de Replit
-- =====================================================

-- ========== RESPALDO DE USUARIOS ==========
DELETE FROM users WHERE id IN (5, 18, 19);

INSERT INTO users (id, email, password, nombre, rol, plan_membresia, estado_pago, fecha_inicio_membresia, fecha_expiracion_membresia, telefono, precio_mensual_personalizado, precio_trimestral_personalizado, precio_semestral_personalizado, edad, peso, altura, nivel_actividad, objetivo, experiencia, entrenamientos_por_semana, lesiones, registro_completo, created_at) VALUES
(5, 'entrenador@nextlevelfitnessjl.com', 'd274953079bb0272385e99dc5061bdae71162ff7094348f8ec310c8f5b7a380602787114313603eeea4c5eea0a1a8ef09995f3ca5f2dc2340f0085e24871a2be.0cad0150de173a6339c01f4ba6858b45', 'Jose Luis', 'entrenador', 'premium', 'pagado', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, true, '2025-07-04 19:10:27.278297'),

(18, 'valeria.martinq@gmail.com', 'f27afc7c08ab60cde6604ef8b5691ca2b6a1b454c34884f65e189fd345f444ea7eee7488c54d67f5bb8c02c73ae58a889c5b80c11a3b38d372fcc1b8a7f4aaa9.f24bb04194828dbeee94921cfea70882', 'Valeria Martín ', 'usuario', 'mensual', 'pagado', '2025-07-29 00:08:49.938', '2025-08-28 00:08:49.938', '3313247467', 10.00, NULL, NULL, NULL, 83.00, NULL, 'moderado', 'perder_peso', 'avanzado', 3, 'Ninguna ', true, '2025-07-28 23:25:58.753346'),

(19, 'marcelahg29@gmail.com', '62a2c2d02bdb238e0d7f7987cd096a5dca56f29549f574fdf8fa1f85cd244fd8b6741c54eb835c8ce9564afa1742bd5b9e2c2a9c3146b5cee9ff71e08d61e181.c6ab1d6d8f86bbcd5d1948ccfdc48eeb', 'Marcela hernandez ', 'usuario', 'mensual', 'pendiente', NULL, NULL, '3317926585', NULL, NULL, NULL, NULL, 68.88, NULL, 'moderado', 'perder_peso', 'intermedio', 5, E'Dolor de lumbar \n', true, '2025-07-30 01:39:14.230322');

-- Actualizar secuencia de usuarios
SELECT setval('users_id_seq', (SELECT MAX(id) FROM users));

-- ========== RESPALDO DE EJERCICIOS ==========
DELETE FROM ejercicios WHERE id IN (14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42, 43, 44, 45, 46, 47);

INSERT INTO ejercicios (id, nombre, descripcion, categoria, tipo_ejercicio, nivel_dificultad, equipo_necesario, instrucciones, musculos_primarios, musculos_secundarios, video_url, imagen_url, creado_por, activo, created_at) VALUES

-- BICEPS
(32, 'Curl con mancuerna ', 'Curl con mancuernas (bíceps) – ejecución breve: Aísla el músculo bíceps braquial, desarrollando fuerza y volumen en la parte frontal del brazo mediante la flexión del codo.', 'biceps', 'fuerza', 'principiante', '[]', '1. Posición inicial: De pie, con una mancuerna en cada mano, brazos extendidos a los costados y palmas mirando hacia adelante. 2. Postura: Espalda recta, hombros relajados, codos pegados al torso. 3. Inicio: Flexiona los codos y eleva las mancuernas hasta la altura del pecho, sin mover los codos hacia adelante. 4. Regreso: Baja lentamente las mancuernas a la posición inicial, controlando el peso. 5. Respiración: Inhala al bajar, exhala al subir. Consejo: Evita balancear el cuerpo o usar impulso. Mantén los codos fijos para mayor aislamiento del bíceps.', '[]', '[]', '', '', 5, true, '2025-07-26 02:35:35.203569'),

(33, 'Curl predicador en máquina ', 'Curl predicador en máquina – ejecución breve: Aísla el bíceps, especialmente la porción larga, eliminando el impulso y enfocando toda la carga en la flexión del codo.', 'biceps', 'fuerza', 'principiante', '[]', '1. Posición inicial: Siéntate en la máquina con los brazos apoyados completamente sobre el banco inclinado (predicador), y toma el maneral con agarre supino (palmas arriba). 2. Ajuste: Asegúrate de que los hombros estén alineados con el eje de la máquina y los codos bien apoyados. 3. Inicio: Flexiona los codos para llevar el maneral hacia arriba, sin despegar los brazos del soporte. 4. Regreso: Baja el peso lentamente hasta casi extender los brazos, sin bloquear los codos. 5. Respiración: Inhala al bajar, exhala al subir. Consejo: Mantén los brazos fijos y no rebotes en la parte baja. Prioriza el control en todo el recorrido.', '[]', '[]', '', '', 5, true, '2025-07-26 02:37:04.386392'),

(34, 'Curl concentrado con mancuerna ', 'Curl concentrado con mancuerna – ejecución breve: Aísla al máximo el bíceps braquial, especialmente la cabeza larga, eliminando el impulso y permitiendo una contracción máxima.', 'biceps', 'fuerza', 'principiante', '[]', '1. Posición inicial: Siéntate en un banco, con las piernas abiertas. Sostén una mancuerna con una mano y apoya el codo sobre la parte interna del muslo. 2. Postura: Torso levemente inclinado hacia adelante, espalda recta y brazo extendido hacia abajo. 3. Inicio: Flexiona el codo y lleva la mancuerna hacia el hombro, concentrando la contracción en el bíceps. 4. Regreso: Baja de forma lenta y controlada hasta casi extender el brazo por completo. 5. Respiración: Inhala al bajar, exhala al subir. Consejo: No muevas el hombro ni uses impulso. Mantén la mirada en el bíceps para mejorar la conexión mente-músculo.', '[]', '[]', '', '', 5, true, '2025-07-26 02:38:56.144036'),

(35, 'Curl martillo con mancuerna ', 'Curl martillo con mancuerna – ejecución breve: Trabaja el braquial y braquiorradial (antebrazo), además del bíceps, ayudando a dar grosor al brazo.', 'biceps', 'fuerza', 'principiante', '[]', '1. Posición inicial: De pie, con una mancuerna en cada mano, brazos a los lados y palmas mirando hacia el torso (agarre neutro). 2. Postura: Espalda recta, abdomen firme, codos pegados al cuerpo. 3. Inicio: Flexiona los codos y eleva las mancuernas hacia los hombros, manteniendo el agarre tipo martillo todo el tiempo. 4. Regreso: Baja lentamente las mancuernas hasta la posición inicial. 5. Respiración: Inhala al bajar, exhala al subir. Consejo: Evita mover los hombros o usar impulso. Mantén el movimiento limpio para mayor efectividad.', '[]', '[]', '', '', 5, true, '2025-07-26 02:40:23.068027'),

-- CUADRICEPS  
(21, 'Sentadilla con barra ', 'Sentadilla con barra (Back Squat) – ejecución breve: Ejercicio base para tren inferior, trabaja principalmente cuádriceps, glúteos e isquiotibiales.', 'cuadriceps', 'fuerza', 'principiante', '[]', '1. Posición inicial: Coloca la barra sobre la parte alta de la espalda (trapecios), no sobre el cuello. Pies a la altura de los hombros, ligeramente apuntando hacia afuera. 2. Agarre: Sujeta la barra firmemente con ambas manos y codos hacia abajo. 3. Descenso: Baja flexionando caderas y rodillas, llevando los glúteos hacia atrás. Mantén el pecho erguido y la espalda recta. 4. Profundidad: Llega al menos a que los muslos queden paralelos al suelo (o más profundo si la movilidad lo permite). 5. Ascenso: Empuja con los talones para volver a la posición inicial. 6. Respiración: Inhala al bajar, exhala al subir. Consejo: Mantén el abdomen contraído y evita que las rodillas colapsen hacia adentro.', '[]', '[]', '', '/uploads/exercises/exercise-1753805227089-619728132.jpeg', 5, true, '2025-07-25 18:15:15.902123'),

(22, 'Leg Press ( prensa ) ', 'Leg Press (Prensa de piernas) – ejecución breve: Ejercicio guiado para trabajar cuádriceps, glúteos e isquiotibiales con buena estabilidad.', 'cuadriceps', 'fuerza', 'principiante', '[]', '1. Posición inicial: Siéntate en la máquina con la espalda y glúteos bien apoyados. Coloca los pies en la plataforma a la altura de los hombros. 2. Ajuste: Asegúrate de que las rodillas formen un ángulo de 90° al bajar. 3. Inicio: Empuja la plataforma extendiendo las piernas sin bloquear completamente las rodillas. 4. Regreso: Baja la plataforma de forma controlada hasta que las rodillas estén cerca del pecho. 5. Respiración: Inhala al bajar, exhala al empujar. Consejo: No levantes los glúteos del asiento y mantén siempre los pies planos sobre la plataforma para evitar lesiones.', '[]', '[]', '', '', 5, true, '2025-07-25 18:26:12.442469'),

(23, 'Aductor máquina ', 'Aductor en máquina – ejecución breve: Ejercicio específico para trabajar los músculos aductores (parte interna de los muslos).', 'cuadriceps', 'fuerza', 'principiante', '[]', '1. Posición inicial: Siéntate en la máquina con la espalda recta y bien apoyada. Coloca los pies en los apoyos y ajusta el rango de apertura de piernas. 2. Ajuste: Asegura que las almohadillas estén en la parte interna de las piernas, cerca de las rodillas. 3. Inicio: Junta las piernas contrayendo los aductores hasta que se toquen o casi se toquen. 4. Regreso: Vuelve lentamente a la posición inicial sin soltar de golpe. 5. Respiración: Inhala al abrir, exhala al cerrar. Consejo: Realiza el movimiento de forma controlada, evitando impulso. Mantén el core activado para mayor estabilidad.', '[]', '[]', '', '', 5, true, '2025-07-25 18:28:47.305459'),

(45, 'Hack squad', 'Hack Squat – ejecución breve: Ejercicio enfocado en cuádriceps, también trabaja glúteos y femorales. Ideal para ganar fuerza y masa en piernas con soporte de espalda.', 'cuadriceps', 'fuerza', 'principiante', '[]', '1. Posición inicial: Colócate en la máquina Hack Squat, espalda apoyada, pies separados al ancho de los hombros en la plataforma. 2. Postura: Asegura hombros bajo los cojines, abdomen firme y mirada al frente. 3. Inicio: Libera el seguro, flexiona las rodillas bajando el trineo de forma controlada hasta que los muslos estén casi paralelos al suelo. 4. Regreso: Empuja con los talones y extiende las piernas hasta casi bloquear (sin bloquear del todo). 5. Respiración: Inhala al bajar, exhala al subir. Consejo: No levantes los talones, mantén la espalda bien apoyada y no cierres demasiado el ángulo de la rodilla para proteger las articulaciones.', '[]', '[]', '', '', 5, true, '2025-07-26 03:27:03.908737'),

(46, 'Desplante con mancuernas caminando ', 'Desplante con mancuernas caminando – ejecución breve: Trabaja cuádriceps, glúteos e isquiotibiales, además de mejorar equilibrio, coordinación y fuerza funcional.', 'cuadriceps', 'fuerza', 'principiante', '[]', '1. Posición inicial: De pie, con una mancuerna en cada mano a los lados del cuerpo, brazos extendidos. 2. Postura: Espalda recta, abdomen firme, mirada al frente. 3. Inicio: Da un paso largo hacia adelante con una pierna, bajando hasta que ambas rodillas queden a 90°, sin tocar el suelo con la rodilla trasera. 4. Cambio: Empuja con la pierna delantera para levantarte y avanzar con la otra pierna, repitiendo el movimiento alternado. 5. Respiración: Inhala al bajar, exhala al subir y avanzar. Consejo: Mantén el torso erguido y no dejes que la rodilla delantera sobrepase la punta del pie. Controla el paso para evitar perder el equilibrio.', '[]', '[]', '', '', 5, true, '2025-07-26 03:30:54.74708');

-- PECHO
INSERT INTO ejercicios (id, nombre, descripcion, categoria, tipo_ejercicio, nivel_dificultad, equipo_necesario, instrucciones, musculos_primarios, musculos_secundarios, video_url, imagen_url, creado_por, activo, created_at) VALUES

(15, 'Press de banca con barra ', 'Press de banca con barra – ejercicio base para el desarrollo del pecho', 'pecho', 'fuerza', 'intermedio', '[]', 'Ejecuta el press de banca manteniendo una postura correcta y movimiento controlado', '[]', '[]', '', '', 5, true, '2025-07-25 17:50:00'),

(16, 'Press de banca inclinada para pecho ', 'Press de banca inclinado con barra (ejecución breve): Enfocado en la parte superior del pecho (pectorales claviculares)', 'pecho', 'fuerza', 'principiante', '[]', '1. Posición inicial: Siéntate y recuéstate en una banca inclinada a 30°–45°. Pies firmes en el suelo. 2. Agarre: Toma la barra con un agarre un poco más ancho que los hombros. 3. Inicio: Baja la barra controladamente hasta la parte superior del pecho (zona clavicular). 4. Empuje: Empuja la barra hacia arriba extendiendo los brazos sin bloquear los codos. 5. Respiración: Inhala al bajar, exhala al subir.', '[]', '[]', '', '', 5, true, '2025-07-25 17:53:36.430561'),

(17, 'Press de banca plana con mancuernas ', 'Press de banca plano con mancuernas (ejecución breve): Trabaja el pecho, deltoides frontales y tríceps, con mayor activación estabilizadora que con barra.', 'pecho', 'fuerza', 'principiante', '[]', '1. Posición inicial: Acuéstate en una banca plana con una mancuerna en cada mano, pies firmes en el suelo. 2. Agarre: Sostén las mancuernas a los lados del pecho, con las palmas mirando hacia adelante. 3. Inicio: Baja las mancuernas de forma controlada hasta que estén al nivel del pecho, manteniendo los codos a unos 45°. 4. Empuje: Empuja ambas mancuernas hacia arriba hasta extender los brazos, sin juntar completamente al final. 5. Respiración: Inhala al bajar, exhala al subir.', '[]', '[]', '', '', 5, true, '2025-07-25 17:57:22.66238'),

(18, 'Press inclinado con mancuerna ', 'Press inclinado con mancuernas (ejecución breve): Enfocado en la parte superior del pecho, con mayor rango y activación estabilizadora.', 'pecho', 'fuerza', 'principiante', '[]', '1. Posición inicial: Siéntate en una banca inclinada a 30°–45°, con una mancuerna en cada mano. 2. Agarre: Sostén las mancuernas a la altura del pecho superior, palmas hacia adelante. 3. Inicio: Baja controladamente las mancuernas hacia los lados del pecho (zona clavicular), manteniendo los codos a unos 45°. 4. Empuje: Empuja las mancuernas hacia arriba hasta extender los brazos, sin bloquear codos ni juntar del todo. 5. Respiración: Inhala al bajar, exhala al subir.', '[]', '[]', '', '', 5, true, '2025-07-25 18:00:42.223345'),

(19, 'Pec deck pectotal ', 'Pec deck – ejercicio de aislamiento para pecho', 'pecho', 'fuerza', 'principiante', '[]', 'Ejercicio de aislamiento en máquina para trabajar el pecho', '[]', '[]', '', '', 5, true, '2025-07-25 18:05:00'),

(20, 'Press plano hammer', 'Press plano en máquina Hammer Strength – ejecución breve: Ejercicio guiado que trabaja principalmente el pecho medio, con estabilidad y enfoque en la fuerza.', 'pecho', 'fuerza', 'principiante', '[]', '1. Posición inicial: Siéntate con la espalda bien apoyada y los pies firmes en el suelo. Ajusta el asiento para que las manijas estén a la altura media del pecho. 2. Agarre: Sujeta las manijas con ambas manos, palmas hacia adelante. 3. Inicio: Empuja hacia adelante de forma controlada, extendiendo los brazos sin bloquear los codos. 4. Regreso: Regresa lentamente hasta que los codos queden ligeramente por detrás del torso. 5. Respiración: Inhala al regresar, exhala al empujar. Consejo: Mantén los hombros retraídos y el pecho elevado para mayor activación del pectoral y protección de los hombros.', '[]', '[]', '', '', 5, true, '2025-07-25 18:10:19.246773');

-- HOMBROS, ESPALDA, GLUTEOS, ISQUIOTIBIALES, TRICEPS
INSERT INTO ejercicios (id, nombre, descripcion, categoria, tipo_ejercicio, nivel_dificultad, equipo_necesario, instrucciones, musculos_primarios, musculos_secundarios, video_url, imagen_url, creado_por, activo, created_at) VALUES

-- HOMBROS
(29, 'Elevaciones laterales ', 'Elevaciones laterales con mancuernas (hombro) – ejecución breve: Ejercicio que aísla principalmente el deltoides medio, ayudando a dar forma y anchura a los hombros mediante la abducción del brazo (elevar los brazos hacia los lados).', 'hombros', 'fuerza', 'principiante', '[]', '1. Posición inicial: De pie, con una mancuerna en cada mano a los lados del cuerpo, palmas mirando hacia adentro. 2. Postura: Espalda recta, abdomen contraído, rodillas ligeramente flexionadas. 3. Inicio: Eleva los brazos lateralmente hasta la altura de los hombros, con codos ligeramente doblados. 4. Regreso: Baja de forma controlada a la posición inicial, manteniendo tensión constante. 5. Respiración: Inhala al bajar, exhala al elevar. Consejo: No uses impulso con la espalda. Mantén los codos ligeramente más altos que las muñecas para mayor activación del deltoide.', '[]', '[]', '', '', 5, true, '2025-07-26 02:27:01.165392'),

(30, 'Elevaciones frontal con disco ', 'Elevación frontal con disco (hombro) – ejecución breve: Trabaja principalmente el deltoides anterior (parte frontal del hombro), ayudando a desarrollar la musculatura frontal de los hombros.', 'hombros', 'fuerza', 'principiante', '[]', '1. Posición inicial: De pie, sosteniendo un disco con ambas manos por los lados, brazos extendidos hacia abajo. 2. Postura: Espalda recta, abdomen contraído, pies a la anchura de los hombros. 3. Inicio: Eleva el disco hacia adelante hasta la altura de los hombros, manteniendo los brazos extendidos. 4. Regreso: Baja el disco de forma controlada hasta la posición inicial. 5. Respiración: Inhala al bajar, exhala al elevar. Consejo: No uses impulso ni balancees el cuerpo. Mantén el control durante todo el movimiento.', '[]', '[]', '', '', 5, true, '2025-07-26 02:29:15'),

(31, 'Elevaciones posteriores inclinadas con mancuerna ', 'Elevaciones posteriores inclinadas con mancuernas – ejecución breve: Trabaja el deltoide posterior (parte trasera del hombro) y músculos estabilizadores de la escápula, ayudando a mejorar la postura y el desarrollo completo del hombro.', 'hombros', 'fuerza', 'principiante', '[]', '1. Posición inicial: Sentado o de pie, inclina el torso hacia adelante (espalda recta), con una mancuerna en cada mano colgando bajo el pecho. 2. Postura: Mantén el abdomen contraído y la espalda recta durante todo el movimiento. 3. Inicio: Abre los brazos hacia los lados, elevando las mancuernas hasta la altura de los hombros. 4. Regreso: Baja de forma controlada hasta la posición inicial. 5. Respiración: Inhala al bajar, exhala al elevar. Consejo: No uses impulso y mantén los codos ligeramente flexionados para proteger las articulaciones.', '[]', '[]', '', '', 5, true, '2025-07-26 02:31:30'),

(39, 'Press militar con mancuerna ', 'Press militar con mancuernas – desarrollo completo de hombros', 'hombros', 'fuerza', 'principiante', '[]', 'Ejercicio base para el desarrollo de los deltoides', '[]', '[]', '', '', 5, true, '2025-07-26 03:05:00'),

(40, 'Remo al mentón ', 'Remo al mentón – trabaja deltoides y trapecios', 'hombros', 'fuerza', 'principiante', '[]', 'Ejercicio compuesto para hombros y trapecios', '[]', '[]', '', '', 5, true, '2025-07-26 03:06:00'),

-- ESPALDA
(14, 'Remo sentado con polea ', '¿Para qué sirve? Sirve para fortalecer y dar grosor a la espalda, enfocándose en los dorsales, romboides y trapecios.', 'espalda', 'fuerza', 'principiante', '[]', 'Ejecución corta: Siéntate con la espalda recta, toma el agarre y tira hacia el abdomen contrayendo la espalda, mantén los codos pegados al cuerpo y controla el regreso.', '[]', '[]', '', '', 5, true, '2025-07-06 15:55:49.475121'),

(36, 'Pulldown al pecho agarre abierto ', 'Pulldown al pecho (agarre abierto) – ejecución breve: Ejercicio para dorsales, enfocado en la parte ancha de la espalda. También activa bíceps y romboides como estabilizadores.', 'espalda', 'fuerza', 'principiante', '[]', '1. Posición inicial: Siéntate en la máquina con las piernas aseguradas bajo el soporte y toma la barra con agarre amplio (más allá del ancho de hombros), palmas hacia adelante. 2. Postura: Espalda recta, pecho arriba y mirada al frente. 3. Inicio: Jala la barra hacia el pecho, controlando el movimiento y manteniendo los codos hacia abajo y atrás. 4. Regreso: Extiende los brazos lentamente sin perder tensión en la espalda. 5. Respiración: Inhala al subir la barra, exhala al bajarla hacia el pecho. Consejo: No balancees el torso. Mantén el pecho elevado para una mejor contracción dorsal.', '[]', '[]', '', '', 5, true, '2025-07-26 02:45:56.628798'),

(37, 'Jalón cerrado al pecho en v ', 'Jalón cerrado al pecho – ejecución breve: Trabaja el dorsal ancho con mayor énfasis en el grosor de la espalda media. También involucra bíceps y romboides.', 'espalda', 'fuerza', 'principiante', '[]', '1. Posición inicial: Siéntate en la máquina con las piernas fijas bajo el soporte. Sujeta el maneral en forma de V (agarre neutro, palmas enfrentadas). 2. Postura: Espalda recta, pecho elevado, hombros relajados y mirada al frente. 3. Inicio: Jala el maneral hacia el pecho, llevando los codos hacia abajo y atrás, pegados al torso. 4. Regreso: Extiende lentamente los brazos sin soltar la tensión muscular. 5. Respiración: Inhala al subir el peso, exhala al jalar hacia el pecho. Consejo: Mantén el control, evita balanceos y no dejes que los hombros se eleven al extender los brazos.', '[]', '[]', '', '', 5, true, '2025-07-26 02:49:38.474466'),

(38, 'Jalón al pecho agarre invertido con barra en polea ', 'Jalón al pecho con barra (agarre invertido) – ejecución breve: Trabaja principalmente los dorsales y bíceps, con mayor activación del bíceps braquial gracias al agarre supino.', 'espalda', 'fuerza', 'principiante', '[]', '1. Posición inicial: Siéntate en la máquina con las piernas bien aseguradas. Sujeta la barra con las palmas hacia ti (agarre supino), a la altura de los hombros. 2. Postura: Espalda recta, pecho elevado, mirada al frente. 3. Inicio: Jala la barra hacia la parte alta del pecho, llevando los codos hacia abajo y ligeramente al frente. 4. Regreso: Extiende los brazos de forma controlada hasta casi estirarlos completamente. 5. Respiración: Inhala al subir la barra, exhala al bajarla.', '[]', '[]', '', '', 5, true, '2025-07-26 03:07:31.928903'),

-- GLUTEOS
(24, 'Abductor máquina ', 'Abductor en máquina – ejecución breve: Ejercicio enfocado en los músculos abductores (glúteo medio, glúteo menor y tensor de la fascia lata), que se encargan de abrir las piernas.', 'gluteos', 'fuerza', 'principiante', '[]', '1. Posición inicial: Siéntate en la máquina con la espalda bien apoyada y los pies en los apoyos. Las almohadillas deben quedar por fuera de las rodillas. 2. Ajuste: Selecciona un rango cómodo de apertura inicial. 3. Inicio: Abre las piernas empujando contra las almohadillas, contrayendo los glúteos. 4. Regreso: Vuelve lentamente a la posición inicial, manteniendo el control. 5. Respiración: Inhala al regresar, exhala al abrir. Consejo: No uses impulso. Mantén el abdomen firme y realiza el movimiento con control para máxima activación del glúteo medio.', '[]', '[]', '', '', 5, true, '2025-07-25 18:31:10.511254'),

(25, 'Hip Thrust con barra ', 'Hip Thrust con barra – ejecución breve: Ejercicio clave para desarrollar fuerza y volumen en los glúteos, también activa isquiotibiales y core.', 'gluteos', 'fuerza', 'principiante', '[]', '1. Posición inicial: Apoya la parte alta de la espalda sobre un banco firme. Rueda la barra hasta colocarla sobre la parte frontal de la cadera (usa acolchado si es necesario). 2. Pies: Planta los pies firmemente al ancho de los hombros, con rodillas formando un ángulo de 90° al subir. 3. Inicio: Empuja la barra hacia arriba contrayendo los glúteos, hasta que el torso quede paralelo al suelo. 4. Pico de contracción: Haz una breve pausa arriba, manteniendo la pelvis neutra y sin arquear la espalda. 5. Descenso: Baja de forma controlada hasta que los glúteos queden cerca del suelo. 6. Respiración: Inhala al bajar, exhala al subir. Consejo: Mira hacia el frente durante el movimiento y enfoca la fuerza en los talones para una mejor activación de glúteos.', '[]', '[]', '', '', 5, true, '2025-07-25 18:34:20.237972'),

(26, 'Patada para glúteo en polea ', 'Patada para glúteo en polea (Kickback) – ejecución breve: Ejercicio de aislamiento para trabajar principalmente el glúteo mayor.', 'gluteos', 'fuerza', 'principiante', '[]', '1. Posición inicial: Coloca un strap o tobillera en la polea baja y engánchala en el tobillo. 2. Postura: Inclínate ligeramente hacia adelante, apoyándote con las manos en la máquina o un soporte, con el abdomen contraído y la espalda recta. 3. Inicio: Lleva la pierna hacia atrás y ligeramente hacia arriba, contrayendo el glúteo al máximo. 4. Pico de contracción: Haz una breve pausa arriba. 5. Regreso: Vuelve lentamente a la posición inicial sin dejar que el peso tire de tu pierna. 6. Respiración: Inhala al regresar, exhala al patear hacia atrás. Consejo: Mantén la pierna de apoyo semiflexionada y evita arquear la espalda para que el esfuerzo se concentre en el glúteo.', '[]', '[]', '', '', 5, true, '2025-07-25 18:39:38.875328'),

-- ISQUIOTIBIALES
(27, 'Peso muerto con barra ', 'Peso muerto con barra – ejercicio base para isquiotibiales', 'isquiotibiales', 'fuerza', 'principiante', '[]', 'Ejercicio fundamental para el desarrollo de la cadena posterior', '[]', '[]', '', '', 5, true, '2025-07-25 18:45:00'),

(28, 'Leg curl  acostado en máquina ', 'Leg Curl acostado en máquina – ejecución breve: Ejercicio de aislamiento que trabaja principalmente los isquiotibiales (parte posterior del muslo).', 'isquiotibiales', 'fuerza', 'principiante', '[]', '1. Posición inicial: Acuéstate boca abajo en la máquina con las piernas extendidas. Ajusta la almohadilla justo por encima de los talones (a nivel del tendón de Aquiles). 2. Postura: Agarra las manijas laterales y mantén la pelvis y caderas pegadas al banco. 3. Inicio: Flexiona las rodillas llevando los talones hacia los glúteos, contrayendo los isquiotibiales. 4. Pico de contracción: Pausa un segundo en la parte alta. 5. Regreso: Baja lentamente hasta estirar casi por completo las piernas, sin soltar el peso. 6. Respiración: Inhala al bajar, exhala al subir. Consejo: Evita levantar las caderas o usar impulso. Haz el movimiento controlado para máxima activación y evitar lesiones.', '[]', '[]', '', '', 5, true, '2025-07-25 18:47:08.80418'),

(47, 'Leg curl sentado ', 'Leg Curl sentado en máquina – aislamiento para isquiotibiales', 'isquiotibiales', 'fuerza', 'principiante', '[]', 'Ejercicio de aislamiento para isquiotibiales en posición sentada', '[]', '[]', '', '', 5, true, '2025-07-26 03:32:00'),

-- TRICEPS
(41, 'Extensión de tríceps en polea barra plana ', 'Extensión de tríceps en polea con barra plana – aislamiento para tríceps', 'triceps', 'fuerza', 'principiante', '[]', 'Ejercicio de aislamiento para tríceps en polea', '[]', '[]', '', '', 5, true, '2025-07-26 03:10:00'),

(42, 'Extensión de tríceps en polea con soga ', 'Extensión de tríceps en polea con soga – aislamiento para tríceps', 'triceps', 'fuerza', 'principiante', '[]', 'Ejercicio de aislamiento con soga para mayor rango de movimiento', '[]', '[]', '', '', 5, true, '2025-07-26 03:11:00'),

(43, 'Triceps copa con mancuerna ', 'Tríceps copa con mancuerna – ejercicio de aislamiento', 'triceps', 'fuerza', 'principiante', '[]', 'Ejercicio overhead para tríceps con mancuerna', '[]', '[]', '', '', 5, true, '2025-07-26 03:12:00'),

(44, 'Press francés ', 'Press francés – ejercicio clásico para tríceps', 'triceps', 'fuerza', 'principiante', '[]', 'Ejercicio acostado para desarrollo de tríceps', '[]', '[]', '', '', 5, true, '2025-07-26 03:13:00');

-- Actualizar secuencia de ejercicios
SELECT setval('ejercicios_id_seq', (SELECT MAX(id) FROM ejercicios));

-- ========== RESPALDO DE RUTINAS ==========
DELETE FROM rutinas WHERE id = 6;

INSERT INTO rutinas (id, nombre, descripcion, objetivo, nivel_dificultad, duracion_semanas, duracion_dias, dias_por_semana, tiempo_estimado, equipo_necesario, notas_adicionales, creado_por, activa, created_at) VALUES
(6, 'Rutina M1', '', 'tonificacion', 'principiante', 4, 30, 3, 90, '[]', '', 5, true, '2025-07-29 00:55:09.396372');

-- Actualizar secuencia de rutinas
SELECT setval('rutinas_id_seq', (SELECT MAX(id) FROM rutinas));

-- ========== RESPALDO DE RUTINA_EJERCICIOS ==========
DELETE FROM rutina_ejercicios WHERE rutina_id = 6;

INSERT INTO rutina_ejercicios (id, rutina_id, ejercicio_id, dia, orden, series, repeticiones, peso, descanso, notas, tiempo_ejecucion) VALUES
-- DIA 1 - Tren inferior y espalda
(63, 6, 28, 1, 1, 4, '15', '', 60, '', NULL),  -- Leg curl acostado
(64, 6, 47, 1, 2, 4, '15', '', 60, '', NULL),  -- Leg curl sentado  
(65, 6, 24, 1, 3, 5, '20', '', 60, '', NULL),  -- Abductor máquina
(66, 6, 25, 1, 4, 4, '15', '', 60, '', NULL),  -- Hip Thrust con barra
(67, 6, 26, 1, 5, 5, '15', '', 60, '', NULL),  -- Patada para glúteo
(68, 6, 14, 1, 6, 3, '15', '', 60, '', NULL),  -- Remo sentado
(69, 6, 37, 1, 7, 3, '15', '', 60, '', NULL),  -- Jalón cerrado al pecho
(70, 6, 37, 1, 8, 3, '15', '', 60, '', NULL),  -- Jalón cerrado al pecho (repetido)

-- DIA 2 - Piernas
(71, 6, 21, 2, 2, 4, '12', '', 60, '', NULL),  -- Sentadilla con barra
(72, 6, 22, 2, 3, 4, '12', '', 60, '', NULL),  -- Leg Press
(73, 6, 45, 2, 3, 4, '12', '', 60, '', NULL),  -- Hack squat (mismo orden que leg press)
(74, 6, 46, 2, 4, 4, '15', '', 60, '', NULL),  -- Desplante con mancuernas
(75, 6, 23, 2, 5, 5, '20', '', 60, '', NULL),  -- Aductor máquina

-- DIA 3 - Tren superior completo
(76, 6, 29, 3, 1, 3, '15', '', 60, '', NULL),  -- Elevaciones laterales
(77, 6, 39, 3, 2, 3, '15', '', 60, '', NULL),  -- Press militar con mancuerna
(78, 6, 30, 3, 3, 3, '15', '', 60, '', NULL),  -- Elevaciones frontales con disco
(79, 6, 32, 3, 4, 3, '12', '', 60, '', NULL),  -- Curl con mancuerna
(80, 6, 33, 3, 5, 3, '12', '', 60, '', NULL),  -- Curl predicador
(81, 6, 35, 3, 6, 3, '12', '', 60, '', NULL),  -- Curl martillo
(82, 6, 41, 3, 7, 3, '12', '', 60, '', NULL),  -- Extensión tríceps polea barra
(83, 6, 42, 3, 8, 3, '12', '', 60, '', NULL),  -- Extensión tríceps polea soga
(84, 6, 43, 3, 9, 3, '12', '', 60, '', NULL),  -- Tríceps copa
(85, 6, 19, 3, 10, 4, '15', '', 60, '', NULL); -- Pec deck

-- Actualizar secuencia de rutina_ejercicios
SELECT setval('rutina_ejercicios_id_seq', (SELECT MAX(id) FROM rutina_ejercicios));

-- ========== RESPALDO DE RUTINAS ASIGNADAS ==========
DELETE FROM rutina_asignada WHERE id IN (6, 7);

INSERT INTO rutina_asignada (id, usuario_id, rutina_id, entrenador_id, fecha_asignacion, fecha_inicio, fecha_fin, activa, progreso) VALUES
(6, 18, 6, 5, '2025-07-29 01:19:25.567522', '2025-07-29 00:00:00', '2025-08-27 00:00:00', false, NULL),
(7, 18, 6, 5, '2025-07-29 01:48:01.888734', '2025-07-29 00:00:00', '2025-08-27 00:00:00', false, NULL);

-- Actualizar secuencia de rutina_asignada
SELECT setval('rutina_asignada_id_seq', (SELECT MAX(id) FROM rutina_asignada));

-- ========== RESPALDO DE DIETAS ==========
DELETE FROM dietas WHERE id IN (1, 2);

INSERT INTO dietas (id, nombre, descripcion, objetivo_calorias_diarias, duracion_dias, notas_adicionales, creado_por, comidas, created_at) VALUES
(1, 'Plan Hipocalórico Moderado', 'Plan nutricional hipocalórico diseñado para la reducción gradual de peso corporal. Incluye distribución balanceada de macronutrientes con énfasis en proteínas de alto valor biológico y micronutrientes esenciales.', 1600, 15, 'SUPLEMENTACIÓN BÁSICA: • Multivitamínico de alta calidad diario • Omega-3: 1-2g con las comidas principales • Vitamina D: 2000-4000 UI según exposición solar', 5, '[{"tipo":"desayuno","nombre":"Desayuno ","calorias":0,"proteinas":16,"carbohidratos":20,"grasas":0,"ingredientes":["Claras de huevo","fresa","avena","cafe o té verde sin azúcar"],"instrucciones":"5 claras de huevo \n1 tortilla de maíz \nLicuado con \n4 fresas y 2 cucharadas de avena \n","dia":2},{"tipo":"almuerzo","nombre":"Pollo100gr ","calorias":0,"proteinas":0,"carbohidratos":0,"grasas":0,"ingredientes":[],"instrucciones":"","dia":2},{"tipo":"merienda","nombre":"1 lata atún ","calorias":0,"proteinas":0,"carbohidratos":0,"grasas":0,"ingredientes":[],"instrucciones":"","dia":2},{"tipo":"cena","nombre":"Salmón con quinoa ","calorias":350,"proteinas":0,"carbohidratos":0,"grasas":0,"ingredientes":["Salmón"],"instrucciones":"","dia":2}]', '2025-07-26 03:57:03.10266'),

(2, 'Plan Quema de grasa 1600kcal semana 1-2', 'Plan nutricional hipocalórico diseñado para la reducción gradual de peso corporal. Incluye distribución balanceada de macronutrientes con énfasis en proteínas de alto valor biológico y micronutrientes esenciales.', 1600, 15, 'SUPLEMENTACIÓN RECOMENDADA: • Proteína whey: 25-30g post-entreno para preservar masa muscular • 1 cápsula Termogenico antes de entrenar para optimizar la quema de grasas TIMING NUTRICIONAL: • Pre-entreno (30-45 min antes): Café negro • Post-entreno (inmediato): Batido de proteínas con agua • Comida completa: 1-2 horas después del entreno HIDRATACIÓN: • Mínimo 2.5 litros de agua al día • +500ml durante cada sesión de entrenamiento • Agregar limón y sal marina para mejor absorción RECOMENDACIONES ESPECIALES: • Evitar carbohidratos simples después de las 18:00h • puede realizar 1 comidas trampa controladas por semana , 1 comida NO UN DÍA • Priorizar el descanso: 7-8 horas de sueño diarias', 5, '[{"tipo":"desayuno","nombre":"Desayuno claras de huevo ","calorias":370,"proteinas":26,"carbohidratos":32,"grasas":6,"ingredientes":["Claras de huevo","avena","fresas","café negro"],"instrucciones":"5 claras de huevo \n1 huevo entero\n( se puede preparar revuelto o a la mexicana , jitomate y cebolla) \n\n40gr avena en crudo ( se puede hacer en licuado con agua y fresa o cocida con canela en polvo ) \n5 fresas ","dia":1}]', '2025-07-26 05:25:07.648661');

-- Actualizar secuencia de dietas
SELECT setval('dietas_id_seq', (SELECT MAX(id) FROM dietas));

-- ========== RESPALDO DE DIETAS ASIGNADAS ==========
DELETE FROM dieta_asignada WHERE id IN (1, 2);

INSERT INTO dieta_asignada (id, usuario_id, dieta_id, entrenador_id, fecha_asignacion, fecha_inicio, fecha_fin, activa) VALUES
(1, 18, 1, 5, '2025-07-29 01:58:07.785', '2025-07-28 00:00:00', '2025-08-11 00:00:00', false),
(2, 18, 2, 5, '2025-07-29 15:59:42.477', '2025-07-29 00:00:00', '2025-08-12 00:00:00', false);

-- Actualizar secuencia de dieta_asignada
SELECT setval('dieta_asignada_id_seq', (SELECT MAX(id) FROM dieta_asignada));

-- ========== RESPALDO DE PAGOS ==========
DELETE FROM pagos WHERE usuario_id = 18;

INSERT INTO pagos (id, usuario_id, stripe_session_id, stripe_payment_intent_id, plan_membresia, monto, moneda, estado, metodo_pago, stripe_customer_id, fecha_pago, error_message, created_at) VALUES
(14, 18, 'cs_live_a1p1bWm6Yu71NEAtrO07bDoDLEBNW7E216h11X68shcAaxM2ED2MKRWB8c', NULL, 'mensual', '799', 'MXN', 'pending', 'stripe', NULL, NULL, NULL, '2025-07-28 23:39:13.852288'),
(15, 18, 'cs_live_a1yKkTCdSANLG8UHoAIEDS78DmPCZk1IsG0xjiRWAuJwIuxr8gCWXXUR9M', NULL, 'mensual', '799', 'MXN', 'pending', 'stripe', NULL, NULL, NULL, '2025-07-29 00:01:04.262324'),
(16, 18, NULL, NULL, 'mensual', '1', 'MXN', 'pending', 'stripe', NULL, NULL, NULL, '2025-07-29 00:05:38.322298'),
(17, 18, NULL, NULL, 'mensual', '1', 'MXN', 'pending', 'stripe', NULL, NULL, NULL, '2025-07-29 00:05:42.001455'),
(18, 18, NULL, NULL, 'mensual', '1', 'MXN', 'pending', 'stripe', NULL, NULL, NULL, '2025-07-29 00:06:02.538528'),
(19, 18, NULL, NULL, 'mensual', '1', 'MXN', 'pending', 'stripe', NULL, NULL, NULL, '2025-07-29 00:06:06.146269'),
(20, 18, NULL, NULL, 'mensual', '5', 'MXN', 'pending', 'stripe', NULL, NULL, NULL, '2025-07-29 00:06:31.412646'),
(21, 18, 'cs_live_a1Tk5glzH1F0xZ9qeoeTZ4hlJTxEfgJC67QtzYcILh3eweNexqTZeIvsh1', 'pi_3Rq161G4BmjaL48x0eCcJ8gH', 'mensual', '10', 'MXN', 'completed', 'stripe', NULL, '2025-07-29 00:08:49.889', NULL, '2025-07-29 00:06:49.217988');

-- Actualizar secuencia de pagos  
SELECT setval('pagos_id_seq', (SELECT MAX(id) FROM pagos));

-- =====================================================
-- DATOS ESTADÍSTICOS DEL RESPALDO
-- =====================================================

-- Total usuarios: 3 (1 entrenador, 2 usuarios)
-- Total ejercicios activos: 34
-- Total rutinas activas: 1 ('Rutina M1' con 23 ejercicios)
-- Total dietas: 2 ('Plan Hipocalórico' y 'Plan Quema grasa')
-- Total pagos exitosos: 1 (Valeria $800 MXN)
-- Usuario con membresía activa: Valeria Martín (hasta 28/08/2025)

-- ARCHIVOS MULTIMEDIA:
-- - /uploads/exercises/exercise-1753805227089-619728132.jpeg (sentadilla)
-- - press-banca-exercise.mp4 (3.3MB)
-- - sentadillas-exercise.jpg (739KB)

-- =====================================================
-- INSTRUCCIONES DE RESTAURACIÓN:
-- 1. Crear nueva base de datos PostgreSQL
-- 2. Ejecutar este script SQL completo
-- 3. Verificar que todas las secuencias estén correctas
-- 4. Restaurar archivos de uploads/
-- 5. Configurar variables de entorno
-- 6. Ejecutar npm run db:push para sincronizar schema
-- =====================================================

-- FIN DEL RESPALDO COMPLETO