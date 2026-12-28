# tousapp — App móvil (React Native + Expo)

Aplicación móvil nativa para **Android** e **iOS** conectada a tu backend en **`https://tousapp.com.ar`** (o a tu servidor local en WiFi).

## Qué incluye
- **Autenticación y registro reales** con contraseña (`scrypt` + bloqueo temporal tras 5 intentos fallidos), cambio de contraseña, cierre en todos los dispositivos y validación de slug único `tousapp.com.ar/<slug>`.
- **Sesión segura** con tokens SHA-256 guardados cifrados con `expo-secure-store` (nunca en almacenamiento plano).
- **Chats** con lista de conversaciones y envío de mensajes sincronizado.
- **Buscar** con filtros por rubro y ficha del comercio con **galería multifoto**.
- **Actividad** con resumen en ARS e historial de pedidos/turnos.
- **Ajustes** con modo oscuro/claro, seguridad de cuenta, enlace `tousapp.com.ar/<slug>`, **carga de producto con varias fotos** (`expo-image-picker`, hasta 8 fotos) y **carga masiva** desde texto pegado.
- **Deep links** configurados para `tousapp.com.ar` (`applinks:tousapp.com.ar` en iOS e `intentFilters` en Android).

## Cómo correrla en tu PC y celular (Expo Go)

```bash
cd mobile
npm install
cp .env.example .env
npx expo start
```

- Para probar contra tu backend local en WiFi, editá `mobile/.env`:
  ```env
  EXPO_PUBLIC_API_URL=http://<IP-DE-TU-PC>:3000
  ```
- Para producción dejá:
  ```env
  EXPO_PUBLIC_API_URL=https://tousapp.com.ar
  ```
- Escaneá el QR con **Expo Go** desde tu celular Android o iPhone.

## Generar APK / AAB / IPA para tiendas (EAS Build)

```bash
npm install -g eas-cli
cd mobile
eas login
eas build --platform android
eas build --platform ios
```
