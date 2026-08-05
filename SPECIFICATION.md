# PRODUCT LOG: GYM PROGRESSION TRACKER (MVP B2B2C)

## 1. Executive Summary & Business Logic

- **Product:** Mobile-first app for personal trainers (Coaches) to assign workouts and track clients (Students).
- **Core Strategy:** Minimal friction for the Coach on mobile, ultra-fast one-handed recording for the Student.
- **Data Architecture:** Strictly Offline-First. The mobile client must functional normally without internet in commercial gym basements, caching data locally and syncing in the background when connection is restored.

---

## 2. Actor Workflows & User Stories

### Rol: Coach (Manager)

1. **US-01 (Routine Templates):** As a Coach, I want to create workout templates (e.g., Push/Pull/Legs) on my mobile UI using a collapsible accordion system so I can assign them to multiple clients rapidly.
2. **US-02 (Dashboard Monitoring):** As a Coach, I want a dedicated mobile dashboard showing real-time client activity feeds and inactivity alerts (e.g., "Student X has not trained in 6 days") with quick actions to message them via WhatsApp.
3. **US-03 (Auto-Progression Pilot):** As a Coach, I want to enable an "Auto-Progression" toggle for a client, automatically adding +2.5kg/+5lbs to their target weight next week if they completed all planned sets successfully.
4. **US-04 (Access Control):** As a Coach, I want to pause or deactivate a student's profile directly from my app if external monthly payments are pending.

### Rol: Student (Executor)

5. **US-05 (Coach Connection):** As a Student, I want to bind my account to my coach using a unique 6-character invitation code (e.g., GYM-7X92) shared via WhatsApp.
6. **US-06 (Active Workout UI):** As a Student, I want a zero-friction "Workout Mode" screen with large inputs to tick off sets, record actual weight/reps, and trigger rest timers.
7. **US-07 (Load History Compass):** As a Student, I want to see last week's exact lifted weights printed next to today's inputs while training, ensuring progressive overload.
8. **US-08 (PR Trophies):** As a Student, I want a screen showcasing my Personal Records (PRs) per exercise with estimated 1RM calculations.

---

## 3. Tech Stack

- **Frontend Híbrido:** React Native + Expo (Managed Workflow), Expo Router for file-based routing, NativeWind for Tailwind CSS styles.
- **Local Storage:** `react-native-mmkv` (High-performance caching) + `@react-native-community/netinfo` for network boundary listeners.
- **Biblioteca de Ejercicios:** Catálogo estático basado en `exercises-dataset` (JSON + GIFs) sembrado en el backend PostgreSQL y consumido bajo demanda (con caché selectiva de rutinas en el móvil).
- **Backend / Database:** PostgreSQL (Core Relational Engine) conectado a una API REST en Node/Laravel.

---

## 4. Autenticación

> Resuelve el hueco "Autenticación sin definir" detectado en el benchmark de Hevy (2026-08-02).

- **JWT de acceso** de vida corta (~15 min) + **refresh token** de vida larga (~30-90 días) almacenado de forma segura en el dispositivo.
- `student_id` / `professional_id` **nunca se reciben del cliente**: siempre se derivan del JWT en el servidor. Ningún endpoint debe aceptar un id de usuario en el body o query string que no coincida con el token (ver corrección en `POST /sync-workout`, sección 6).
- Por ser offline-first en el alumno: si el access token expira mientras no hay señal, el registro **local** (MMKV) no se bloquea — solo se bloquea el `sync` hasta refrescar el token al recuperar conexión. El refresh debe intentarse de forma silenciosa al recuperar red, antes de reintentar la sincronización pendiente.

## 5. PostgreSQL Database Schema (Core Engine)

```sql
-- 1. TABLA DE USUARIOS (Estructura base del sistema)
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(20) NOT NULL, -- 'professional' o 'student'
    name VARCHAR(100) NOT NULL,
    avatar_url TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 2. ROLES DE PROFESIONALES (Permite expandir a Nutriólogos o Fisioterapeutas después)
CREATE TABLE professional_roles (
    id SERIAL PRIMARY KEY,
    name VARCHAR(50) UNIQUE NOT NULL -- 'trainer', 'nutritionist'
);

-- 3. PERFIL DEL PROFESIONAL (Abstracción que reemplaza a coach_profiles)
CREATE TABLE professional_profiles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    role_id INT REFERENCES professional_roles(id), -- Asigna el tipo de profesional
    invite_code VARCHAR(10) UNIQUE NOT NULL, -- Código de vinculación (Ej: GYM-7X92)
    bio TEXT,
    brand_color VARCHAR(7), -- Marca blanca ligera: color de acento HEX (ej. '#FF5733')
    logo_url TEXT, -- Marca blanca ligera: logo mostrado en la app del alumno
    is_active BOOLEAN DEFAULT TRUE
);

-- 4. RELACIONES MÚLTIPLES (Reemplaza student_profiles; un alumno puede tener Coach y Nutriólogo)
CREATE TABLE student_relations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    student_id UUID REFERENCES users(id) ON DELETE CASCADE,
    professional_id UUID REFERENCES users(id) ON DELETE CASCADE, -- ID del profesional asignado
    status VARCHAR(20) DEFAULT 'active', -- 'active', 'paused'
    auto_progression BOOLEAN DEFAULT FALSE, -- Piloto automático para entrenamientos de fuerza
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(student_id, professional_id)
);

-- 5. BIBLIOTECA DE EJERCICIOS (Modelada con campos del dataset de ejercicios)
CREATE TABLE exercises (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    professional_id UUID REFERENCES users(id) ON DELETE CASCADE, -- NULL si es ejercicio global del sistema
    name VARCHAR(150) NOT NULL, -- Nombre ya traducido/curado para mostrar en la app
    name_en VARCHAR(150), -- Nombre original en inglés del exercises-dataset (mientras se traduce el resto del catálogo)
    body_part VARCHAR(50) NOT NULL, -- Parte del cuerpo objetivo (ej: 'chest')
    equipment VARCHAR(100) NOT NULL, -- Equipamiento necesario (ej: 'dumbbell')
    target VARCHAR(100) NOT NULL, -- Músculo objetivo primario (ej: 'biceps')
    tracking_type VARCHAR(20) NOT NULL DEFAULT 'weight_reps', -- 'weight_reps' | 'duration' | 'bodyweight_assisted' | 'distance'
    instructions TEXT, -- Instrucciones paso a paso del ejercicio
    gif_url TEXT, -- URL del GIF de animación (medio propio generado con IA, ver benchmark 3.7)
    image_url TEXT, -- URL de la imagen de miniatura
    media_status VARCHAR(20) NOT NULL DEFAULT 'pending', -- 'pending' | 'approved' | 'rejected' — curación humana del catálogo IA
    CONSTRAINT chk_tracking_type CHECK (tracking_type IN ('weight_reps', 'duration', 'bodyweight_assisted', 'distance')),
    CONSTRAINT chk_media_status CHECK (media_status IN ('pending', 'approved', 'rejected'))
);

-- 6. PLANTILLAS DE RUTINAS
CREATE TABLE routine_templates (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    professional_id UUID REFERENCES users(id) ON DELETE CASCADE,
    name VARCHAR(100) NOT NULL, -- Ej: 'Torso Lunes - Enfoque Fuerza'
    description TEXT
);

-- 7. EJERCICIOS DENTRO DE LA PLANTILLA
CREATE TABLE template_exercises (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    template_id UUID REFERENCES routine_templates(id) ON DELETE CASCADE,
    exercise_id UUID REFERENCES exercises(id),
    order_position INT NOT NULL,
    superset_group VARCHAR(10), -- Etiqueta opcional para agrupar en superserie (ej. 'A', 'B')
    rest_seconds INT -- Descanso planeado entre series; alimenta el rest timer automático
);

-- 8. SERIES PLANEADAS DENTRO DE CADA EJERCICIO DE LA PLANTILLA
-- Sustituye los campos planos target_sets/target_reps/target_rpe de la v1: cada serie
-- ahora es su propia fila para poder distinguir Normal / Calentamiento / Drop Set / Al
-- Fallo (ya soportado en el creador de plantillas del Coach, pero antes no existía en el
-- esquema — las series de calentamiento se hubieran contado como volumen real).
CREATE TABLE template_sets (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    template_exercise_id UUID REFERENCES template_exercises(id) ON DELETE CASCADE,
    set_number INT NOT NULL,
    set_type VARCHAR(20) NOT NULL DEFAULT 'normal', -- 'normal' | 'warmup' | 'drop' | 'failure'
    target_reps VARCHAR(50), -- Ej: '8-10', '12', 'Fallo' (weight_reps / bodyweight_assisted)
    target_rpe INT,
    target_duration_seconds INT, -- Usado cuando exercises.tracking_type = 'duration'
    target_distance_meters DECIMAL(8,2), -- Usado cuando exercises.tracking_type = 'distance'
    CONSTRAINT chk_set_type CHECK (set_type IN ('normal', 'warmup', 'drop', 'failure'))
);

-- 9. PROGRAMAS ASIGNADOS AL ALUMNO (cola flexible de rutinas)
-- Antes no existía ninguna tabla que conectara "esta plantilla, a este alumno, este
-- día" — GET /next-workout no tenía de dónde leer qué toca. Un programa agrupa una
-- secuencia ordenada de plantillas ("días"); el alumno siempre abre "la siguiente"
-- según current_position, sin importar el día calendario. Así se perdonan faltas sin
-- romper el programa (decisión de Programación del benchmark, 2026-08-02).
CREATE TABLE student_programs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    student_id UUID REFERENCES users(id) ON DELETE CASCADE,
    professional_id UUID REFERENCES users(id) ON DELETE CASCADE,
    name VARCHAR(100) NOT NULL, -- Ej: 'Fuerza - Agosto 2026'
    is_active BOOLEAN DEFAULT TRUE,
    current_position INT NOT NULL DEFAULT 1, -- Puntero a program_days.day_position
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 10. DÍAS DEL PROGRAMA (la cola en sí: qué plantilla toca en cada posición)
CREATE TABLE program_days (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    program_id UUID REFERENCES student_programs(id) ON DELETE CASCADE,
    template_id UUID REFERENCES routine_templates(id) ON DELETE RESTRICT,
    day_position INT NOT NULL, -- Orden en la cola (1, 2, 3...) — NO es día de la semana
    UNIQUE(program_id, day_position)
);

-- 11. SESIONES DE ENTRENAMIENTO REALIZADAS POR EL ALUMNO
CREATE TABLE workout_sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    student_id UUID REFERENCES users(id) ON DELETE CASCADE,
    template_id UUID REFERENCES routine_templates(id) ON DELETE SET NULL,
    client_uuid UUID UNIQUE NOT NULL, -- Generado en el móvil al crear la sesión (idempotencia:
                                       -- si el POST se reintenta por mala señal, el servidor lo
                                       -- detecta por este valor y no duplica la sesión).
    name VARCHAR(100) NOT NULL,
    is_freestyle BOOLEAN DEFAULT FALSE, -- TRUE si el alumno entrenó libre (no fue lo asignado por el coach)
    started_at TIMESTAMP NOT NULL,
    completed_at TIMESTAMP,
    notes TEXT,
    is_synced BOOLEAN DEFAULT FALSE, -- Bandera clave para arquitectura offline-first
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 12. EJERCICIOS EJECUTADOS EN LA SESIÓN
CREATE TABLE session_exercises (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_id UUID REFERENCES workout_sessions(id) ON DELETE CASCADE,
    exercise_id UUID REFERENCES exercises(id) ON DELETE RESTRICT,
    order_position INT NOT NULL,
    superset_group VARCHAR(10) -- Copia denormalizada del agrupamiento planeado en la plantilla
);

-- 13. COMENTARIOS CONTEXTUALES (Coach ↔ Alumno, sobre una sesión o un ejercicio puntual)
-- Reemplaza la necesidad de un chat general: el coach comenta algo concreto y el
-- alumno responde ahí mismo (decisión de Comunicación del benchmark, 2026-08-02).
CREATE TABLE comments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    author_id UUID REFERENCES users(id) ON DELETE CASCADE,
    session_id UUID REFERENCES workout_sessions(id) ON DELETE CASCADE,
    session_exercise_id UUID REFERENCES session_exercises(id) ON DELETE CASCADE, -- NULL si el comentario es sobre toda la sesión
    body TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 14. SERIES REALES REGISTRADAS (el núcleo del tracking en el gym)
CREATE TABLE session_sets (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_exercise_id UUID REFERENCES session_exercises(id) ON DELETE CASCADE,
    set_number INT NOT NULL,
    set_type VARCHAR(20) NOT NULL DEFAULT 'normal', -- Copiado de template_sets al generar la sesión;
                                                     -- excluye 'warmup' del cálculo de PRs y volumen real.
    planned_reps VARCHAR(50),
    planned_rpe INT,
    -- Columnas de resultado real. Cuáles aplican depende de exercises.tracking_type:
    actual_weight DECIMAL(6,2), -- 'weight_reps'
    actual_reps INT, -- 'weight_reps' | 'bodyweight_assisted'
    actual_duration_seconds INT, -- 'duration'
    actual_distance_meters DECIMAL(8,2), -- 'distance'
    assist_weight DECIMAL(6,2), -- 'bodyweight_assisted': negativo = asistido, positivo = lastrado
    actual_rpe INT,
    is_completed BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_session_set_type CHECK (set_type IN ('normal', 'warmup', 'drop', 'failure'))
);

-- 15. HISTORIAL DE RÉCORDS PERSONALES (PRs)
-- Es un LOG de eventos, no un valor único que se sobrescribe: antes el UNIQUE(student_id,
-- exercise_id) obligaba a pisar el PR anterior y era imposible graficar su evolución. El
-- "PR actual" de un alumno para un ejercicio es ahora la fila más reciente por
-- (student_id, exercise_id, pr_type). También se detecta por 3 criterios en vez de solo
-- peso máximo, para poder celebrar cuando sube reps al mismo peso o el volumen total.
CREATE TABLE personal_records (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    student_id UUID REFERENCES users(id) ON DELETE CASCADE,
    exercise_id UUID REFERENCES exercises(id) ON DELETE CASCADE,
    session_set_id UUID REFERENCES session_sets(id) ON DELETE SET NULL, -- Serie que originó el PR
    pr_type VARCHAR(20) NOT NULL, -- 'max_weight' | 'est_1rm' | 'volume'
    value DECIMAL(8,2) NOT NULL, -- kg, kg estimados (1RM) o kg totales (volumen), según pr_type
    reps_at_value INT,
    achieved_at TIMESTAMP NOT NULL,
    CONSTRAINT chk_pr_type CHECK (pr_type IN ('max_weight', 'est_1rm', 'volume'))
);

---
-- INDEXACIÓN CRÍTICA PARA RENDIMIENTO MÓVIL
CREATE INDEX idx_workout_sessions_student ON workout_sessions(student_id, completed_at);
CREATE INDEX idx_session_sets_exercise ON session_exercises(session_id, exercise_id);
CREATE INDEX idx_pr_student_exercise ON personal_records(student_id, exercise_id, pr_type, achieved_at DESC);
CREATE INDEX idx_program_days_program ON program_days(program_id, day_position);
CREATE INDEX idx_comments_session ON comments(session_id);
```

6. API Contracts (JSON Payloads)

   > `student_id` no viaja en ningún payload de este apartado: el servidor lo obtiene siempre del JWT (`Authorization` header). Antes `POST /sync-workout` lo recibía en el body, lo que permitía que cualquiera escribiera sesiones en la cuenta de otro alumno (IDOR) — corregido 2026-08-02.

   GET /api/v1/student/next-workout

   > Renombrado desde `today-workout`: con la cola flexible ya no es "lo de hoy", es "la siguiente rutina en la cola" sin importar el día calendario.

   {
   "success": true,
   "data": {
   "program_name": "Fuerza - Agosto 2026",
   "day_position": 3,
   "session_name": "Torso Lunes - Enfoque Fuerza",
   "coach": { "name": "Carlos Mendoza", "avatar_url": "https://url.com/avatar.jpg" },
   "exercises": [
   {
   "exercise_id": "f3b392a1-1234-4567-89ab-cdef12345678",
   "name": "Press de Banca Plano",
   "tracking_type": "weight_reps",
   "muscle_group": "Pecho",
   "video_url": "https://youtube.com/watch?v=video",
   "order_position": 1,
   "superset_group": null,
   "rest_seconds": 90,
   "last_session_history": [
   { "set_number": 1, "weight": 60.0, "reps": 10 }
   ],
   "planned_sets": [
   { "set_number": 1, "set_type": "warmup", "planned_reps": "10", "planned_rpe": null },
   { "set_number": 2, "set_type": "normal", "planned_reps": "8-10", "planned_rpe": 8 }
   ]
   }
   ]
   }
   }

POST /api/v1/student/sync-workout
{
"client_uuid": "b3f1c2a0-generated-on-device",
"template_id": "uuid-de-la-plantilla-o-null-si-freestyle",
"is_freestyle": false,
"started_at": "2026-07-12T18:00:00Z",
"completed_at": "2026-07-12T19:15:00Z",
"notes": "Good session",
"executed_exercises": [
{
"exercise_id": "f3b392a1-1234-4567-89ab-cdef12345678",
"order_position": 1,
"superset_group": null,
"sets": [
{
"set_number": 1,
"set_type": "normal",
"actual_weight": 65.0,
"actual_reps": 10,
"actual_rpe": 8,
"is_completed": true
}
]
}
]
}

   > `client_uuid` se genera en el móvil al crear la sesión localmente y viaja igual en cada reintento. El servidor hace upsert por ese valor (`ON CONFLICT (client_uuid) DO NOTHING` o `DO UPDATE`), así una mala señal que dispare reintentos del POST nunca duplica la sesión.

7. Target Directory Tree (Expo Router)
   app/
   ├── \_layout.tsx # Auth router & role guard validation
   ├── index.tsx # Login & Public Entry point
   ├── (coach)/ # COACH PROTECTED FLOW
   │ ├── \_layout.tsx # Coach Tab Bar UI Navigation
   │ ├── dashboard.tsx # Alerts, feeds and metrics
   │ ├── students.tsx # Client profiles & status toggle
   │ └── templates/
   │ ├── index.tsx # Template list view
   │ └── create.tsx # Accordion-based routine builder
   └── (student)/ # STUDENT PROTECTED FLOW
   ├── \_layout.tsx # Student Tab Bar UI Navigation
   ├── home.tsx # Today's workout view & coach card
   ├── active-workout.tsx # One-handed workout mode (Live Tracker)
   └── progress.tsx # PR historic charts & records
   src/
   ├── components/ # Custom UI buttons, inputs and cards
   ├── database/ # MMKV Local storage initialization
   │ └── localStore.ts # Offline-first caching engine methods
   ├── hooks/ # Custom triggers (useSync, useNetwork)
   └── services/ # Axios configuration instance
