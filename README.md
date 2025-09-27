# Recetas de tu Madre

Aplicación móvil hecha con **Expo + React Native** y **Firebase** para gestionar recetas, menú semanal y lista de la compra.

## Requisitos
- **Node.js 20** (recomendado usar nvm-windows)
- **npm**
- **Expo** (se usa `npx expo ...`)
- Cuenta en **Expo** para builds EAS

## Scripts útiles
- `npm start` → arranca el dev server (`npx expo start`)
- `npm run android` → abre en emulador Android si está disponible
- `npm run lint` → (opcional) ejecutar ESLint si lo configuras
- `npm test` → (opcional) tests con @testing-library/react-native

## Entorno
Configura variables sensibles en **EAS Secrets**. Para referencia, crea un `.env.example` (no subas `.env` real).

## Build con EAS
- APK (pruebas internas): `npx eas build -p android --profile preview`
- AAB (Play Store): `npx eas build -p android --profile production`

Asegúrate de tener `eas.json` con `cli.appVersionSource` definido y perfiles `preview/production`.
