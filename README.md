# 🚕 TAXIUBER - App de Transporte tipo Uber

Aplicación completa de transporte privado con backend, frontend web y app móvil.

## 📋 Estructura del Proyecto

```
TAXIUBER/
├── backend/          # API REST + WebSocket (Node.js + Express + MongoDB)
├── frontend/         # Web App (React + Vite + Leaflet/OSM)
├── mobile/           # App Móvil (Flutter + Google Maps)
└── README.md
```

---

## 🚀 Requisitos Previos

- **Node.js** v18 o superior
- **MongoDB** (local o Atlas)
- **Flutter SDK** (para la app móvil)
- **Google Cloud Platform** cuenta (para APIs de Google)

---

## ⚙️ Configuración de Google Cloud

1. Ve a [Google Cloud Console](https://console.cloud.google.com)
2. Crea un proyecto o selecciona uno existente
3. Habilita las APIs necesarias:
   - **Maps SDK** (para Android/iOS)
   - **Places API** (búsqueda de direcciones)
   - **Directions API** (cálculo de rutas)
4. Ve a "Credenciales" → "Crear credenciales" → "ID de cliente de OAuth"
   - Para Web: Configura el origen autorizado como `http://localhost:3000`
   - Para Android: Agrega tu SHA-1 fingerprint
   - Para iOS: Agrega tu Bundle ID
5. Copia el **Client ID** y pégalo en:
   - `backend/.env` → `GOOGLE_CLIENT_ID`
   - `frontend/.env` → `VITE_GOOGLE_CLIENT_ID`

---

## 🖥️ Backend (Node.js + Express + MongoDB + Socket.io)

### Instalación

```bash
cd backend
npm install
```

### Configuración

Edita `backend/.env`:

```env
PORT=4000
MONGODB_URI=mongodb://localhost:27017/taxiuber
JWT_SECRET=tu_secreto_super_seguro_123
GOOGLE_CLIENT_ID=tu_google_client_id.apps.googleusercontent.com
```

### Ejecución

```bash
# Desarrollo (con nodemon)
npm run dev

# Producción
npm start
```

### Endpoints API

| Método | Ruta | Descripción |
|--------|------|-------------|
| POST | `/api/auth/google` | Login con Google |
| PUT | `/api/auth/rol` | Cambiar rol (pasajero/conductor) |
| GET | `/api/auth/perfil` | Obtener perfil |
| PUT | `/api/auth/perfil` | Actualizar perfil |
| POST | `/api/rides` | Solicitar viaje |
| PUT | `/api/rides/:id/aceptar` | Conductor acepta viaje |
| PUT | `/api/rides/:id/estado` | Actualizar estado del viaje |
| GET | `/api/rides/activo` | Obtener viaje activo |
| GET | `/api/rides/mis-viajes` | Historial de viajes |
| PUT | `/api/drivers/ubicacion` | Actualizar ubicación |
| PUT | `/api/drivers/estado` | Cambiar estado online/offline |
| GET | `/api/drivers/cercanos` | Conductores cercanos |

### Eventos Socket.io

| Evento | Dirección | Descripción |
|--------|-----------|-------------|
| `driver:ubicacion` | Conductor → Server | Actualizar ubicación en tiempo real |
| `driver:online` | Conductor → Server | Ponerse en línea |
| `driver:offline` | Conductor → Server | Ponerse fuera de línea |
| `passenger:solicitar_viaje` | Pasajero → Server | Solicitar viaje (notifica a conductores) |
| `driver:nuevo_viaje` | Server → Conductor | Nuevo viaje disponible |
| `driver:aceptar_viaje` | Conductor → Server | Aceptar viaje |
| `ride:ubicacion_conductor` | Server → Pasajero | Ubicación del conductor en tiempo real |
| `ride:estado_actualizado` | Server → Todos | Cambio de estado del viaje |
| `passenger:conductor_asignado` | Server → Pasajero | Conductor asignado |

---

## 🌐 Frontend Web (React + Vite + Leaflet)

### Instalación

```bash
cd frontend
npm install
```

### Configuración

Edita `frontend/.env`:

```env
VITE_GOOGLE_CLIENT_ID=tu_google_client_id.apps.googleusercontent.com
VITE_API_URL=/api
VITE_SOCKET_URL=http://localhost:4000
VITE_WHATSAPP_NUMBER=+51972351913
```

### Ejecución

```bash
# Desarrollo
npm run dev

# Build producción
npm run build
```

### Características

- ✅ Login con Google
- ✅ Selección de rol (Pasajero/Conductor)
- ✅ Mapa interactivo con OpenStreetMap (sin API key)
- ✅ Búsqueda de direcciones con Nominatim
- ✅ Cálculo de rutas con OSRM
- ✅ Tarifa estimada en tiempo real
- ✅ Seguimiento del conductor en vivo (WebSocket)
- ✅ Botón flotante de WhatsApp
- ✅ Diseño responsive y moderno

---

## 📱 App Móvil (Flutter)

### Requisitos

- Flutter SDK 3.0+
- Android Studio / Xcode

### Configuración

1. Abre `mobile/pubspec.yaml`
2. Ejecuta:

```bash
cd mobile
flutter pub get
```

3. Configura Google Services:

   **Android:** Coloca `google-services.json` en `android/app/`
   **iOS:** Coloca `GoogleService-Info.plist` en `ios/Runner/`

4. Corre la app:

```bash
flutter run
```

### Características

- ✅ Login con Google Sign-In
- ✅ Mapa con Google Maps
- ✅ Geolocalización en tiempo real
- ✅ Solicitud y aceptación de viajes
- ✅ Estados del viaje (máquina de estados)
- ✅ Comunicación por WhatsApp
- ✅ Diseño moderno con Material 3

---

## 🗺️ APIs de Mapas

El frontend web usa **OpenStreetMap** (gratuito, sin API key):
- **Mapas:** OpenStreetMap tiles
- **Geocoding:** Nominatim API
- **Routing:** OSRM API

La app móvil usa **Google Maps** (requiere API key):
- **Mapas:** Google Maps SDK
- **Geocoding:** Google Places API
- **Routing:** Google Directions API

---

## 💰 Cálculo de Tarifas

```
Tarifa Base: S/. 5.00
Precio por km: S/. 2.50
Tarifa = Base + (Distancia × PrecioPorKm)
```

---

## 🐛 Solución de Problemas

### Backend no conecta a MongoDB
```bash
# Verificar que MongoDB está corriendo
mongod --version
# O usar MongoDB Atlas (nube)
```

### Google Sign-In no funciona
- Verifica que `GOOGLE_CLIENT_ID` está correcto en `.env`
- Asegura que los orígenes autorizados están configurados

### WebSocket no conecta
- El frontend web usa proxy de Vite (dev) o configura CORS
- Verifica que el backend está corriendo en puerto 4000

---

## 📄 Licencia

Este proyecto es de uso educativo y personal.

## 👨‍💻 Contacto

WhatsApp: [+51972351913](https://wa.me/51972351913)
