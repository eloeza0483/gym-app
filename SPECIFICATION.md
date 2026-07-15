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

## 4. PostgreSQL Database Schema (Core Engine)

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
    name VARCHAR(150) NOT NULL,
    body_part VARCHAR(50) NOT NULL, -- Parte del cuerpo objetivo (ej: 'chest')
    equipment VARCHAR(100) NOT NULL, -- Equipamiento necesario (ej: 'dumbbell')
    target VARCHAR(100) NOT NULL, -- Músculo objetivo primario (ej: 'biceps')
    instructions TEXT, -- Instrucciones paso a paso del ejercicio
    gif_url TEXT, -- URL del GIF de animación
    image_url TEXT -- URL de la imagen de miniatura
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
    target_sets INT NOT NULL,
    target_reps VARCHAR(50) NOT NULL,
    target_rpe INT
);

-- 8. SESIONES DE ENTRENAMIENTO REALIZADAS POR EL ALUMNO
CREATE TABLE workout_sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    student_id UUID REFERENCES users(id) ON DELETE CASCADE,
    template_id UUID REFERENCES routine_templates(id) ON DELETE SET NULL,
    name VARCHAR(100) NOT NULL,
    started_at TIMESTAMP NOT NULL,
    completed_at TIMESTAMP,
    notes TEXT,
    is_synced BOOLEAN DEFAULT FALSE, -- Bandera clave para arquitectura offline-first
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 9. EJERCICIOS EJECUTADOS EN LA SESIÓN
CREATE TABLE session_exercises (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_id UUID REFERENCES workout_sessions(id) ON DELETE CASCADE,
    exercise_id UUID REFERENCES exercises(id) ON DELETE RESTRICT,
    order_position INT NOT NULL
);

-- 10. SERIES REALES REGISTRADAS (El núcleo del tracking en el Gym)
CREATE TABLE session_sets (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_exercise_id UUID REFERENCES session_exercises(id) ON DELETE CASCADE,
    set_number INT NOT NULL,
    planned_reps VARCHAR(50),
    planned_rpe INT,
    actual_weight DECIMAL(6,2),
    actual_reps INT,
    actual_rpe INT,
    is_completed BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 11. HISTORIAL DE RÉCORDS PERSONALES (PRs)
CREATE TABLE personal_records (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    student_id UUID REFERENCES users(id) ON DELETE CASCADE,
    exercise_id UUID REFERENCES exercises(id) ON DELETE CASCADE,
    max_weight DECIMAL(6,2) NOT NULL,
    reps_at_max_weight INT NOT NULL,
    estimated_1rm DECIMAL(6,2),
    achieved_at TIMESTAMP NOT NULL,
    UNIQUE(student_id, exercise_id)
);

---
-- INDEXACIÓN CRÍTICA PARA RENDIMIENTO MÓVIL
CREATE INDEX idx_workout_sessions_student ON workout_sessions(student_id, completed_at);
CREATE INDEX idx_session_sets_exercise ON session_exercises(session_id, exercise_id);
CREATE INDEX idx_pr_student_exercise ON personal_records(student_id, exercise_id);
```

5. API Contracts (JSON Payloads)
   GET /api/v1/student/today-workout
   {
   "success": true,
   "data": {
   "session_name": "Torso Lunes - Enfoque Fuerza",
   "coach": { "name": "Carlos Mendoza", "avatar_url": "https://url.com/avatar.jpg" },
   "exercises": [
   {
   "exercise_id": "f3b392a1-1234-4567-89ab-cdef12345678",
   "name": "Press de Banca Plano",
   "muscle_group": "Pecho",
   "video_url": "https://youtube.com/watch?v=video",
   "order_position": 1,
   "last_session_history": [
   { "set_number": 1, "weight": 60.0, "reps": 10 }
   ],
   "planned_sets": [
   { "set_number": 1, "planned_reps": "10", "planned_rpe": 8 }
   ]
   }
   ]
   }
   }

POST /api/v1/student/sync-workout
{
"student_id": "uuid-student-here",
"started_at": "2026-07-12T18:00:00Z",
"completed_at": "2026-07-12T19:15:00Z",
"notes": "Good session",
"executed_exercises": [
{
"exercise_id": "f3b392a1-1234-4567-89ab-cdef12345678",
"order_position": 1,
"sets": [
{
"set_number": 1,
"actual_weight": 65.0,
"actual_reps": 10,
"actual_rpe": 8,
"is_completed": true
}
]
}
]
}

6. Target Directory Tree (Expo Router)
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
