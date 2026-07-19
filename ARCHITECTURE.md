# Arquitectura del Módulo del Coach (Entrenador)

Este documento detalla la estructura, flujo de navegación y responsabilidades de las pantallas asociadas al rol de **Coach** en la aplicación.

---

## 1. Mapa de Enrutamiento (File-based Routing)

El enrutamiento del coach se gestiona mediante Expo Router utilizando rutas basadas en archivos dentro del grupo de pestañas privadas `(coach)`.

```text
src/app/(coach)/
├── _layout.tsx           # Layout principal del Coach (Barra de pestañas inferior)
├── dashboard.tsx         # Panel de Control (Actividad de alumnos y alertas rápidas)
├── students.tsx          # Directorio de Alumnos (Gestión de accesos y rutinas individuales)
├── templates/
│   └── index.tsx         # Biblioteca de Plantillas (Creación de rutinas tipo Push/Pull/Legs)
└── settings.tsx          # Configuración del Perfil (Ajustes de cuenta del coach)
```

---

## 2. Responsabilidad de Pantallas (Vistas)

### Pestaña 1: Panel (Dashboard)
- **Ruta:** `src/app/(coach)/dashboard.tsx`
- **Responsabilidad:** Vista de inicio diaria. Muestra el feed de las últimas series registradas por los alumnos y dispara alertas visuales si un alumno no ha entrenado en más de 5 días.

### Pestaña 2: Alumnos (Students)
- **Ruta:** `src/app/(coach)/students.tsx`
- **Responsabilidad:** Listado de los alumnos asignados. Permite:
  - Ver el código de invitación único.
  - Pausar o activar el acceso del alumno.
  - Entrar al perfil de un alumno para ver sus marcas históricas o editar su rutina activa.

### Pestaña 3: Plantillas (Templates)
- **Ruta:** `src/app/(coach)/templates/index.tsx`
- **Responsabilidad:** Catálogo personal de rutinas base del coach. Aquí puede estructurar entrenamientos tipo bloque (Push day, Leg day) con acordeones colapsables para asociarlos rápidamente a cualquier alumno sin empezar desde cero.

### Pestaña 4: Configuración (Settings)
- **Ruta:** `src/app/(coach)/settings.tsx`
- **Responsabilidad:** Gestión de su perfil como entrenador, acceso a soporte y botón de cerrar sesión definitivo.

---

## 3. Estado en Memoria y Sincronización Local (MMKV)

El rol de Coach requiere acceder a datos offline cuando se encuentra en el gimnasio realizando asesorías en persona. Las siguientes claves se gestionarán en la caché local MMKV:

| Clave MMKV | Tipo de Datos | Descripción |
|---|---|---|
| `user_role` | `string` | Define los permisos (`"coach"`) del flujo actual. |
| `coach_templates` | `Array<Template>` | Caché local de las plantillas creadas por el entrenador. |
| `students_cache` | `Array<Student>` | Listado de alumnos y sus estados para visualización offline. |
