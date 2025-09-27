// src/declarations.d.ts
declare module 'firebase/auth/react-native' {
  import type { FirebaseApp } from 'firebase/app';
  import type { Auth, PersistenceValue } from 'firebase/auth';
  import type AsyncStorageType from '@react-native-async-storage/async-storage';

  /** Inicializa Auth para React Native con persistencia en AsyncStorage */
  export function initializeAuth(
    app: FirebaseApp,
    options: { persistence: PersistenceValue }
  ): Auth;

  /** Obtiene la persistencia basada en AsyncStorage */
  export function getReactNativePersistence(
    storage: typeof AsyncStorageType
  ): PersistenceValue;
}
