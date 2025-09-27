import React, { useState, useEffect } from 'react';
import { Alert, BackHandler, Platform } from 'react-native';
import {
  NavigationContainer,
  createNavigationContainerRef,
} from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from './src/lib/firebase';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import HomeScreen from './src/screens/HomeScreen';
import LoginScreen from './src/screens/LoginScreen';
import RecipeSearcherScreen from './src/screens/RecipeSearcherScreen';
import RecipeDetailScreen from './src/screens/RecipeDetailScreen';
import AddRecipeScreen from './src/screens/AddRecipeScreen';
import EditRecipeScreen from './src/screens/EditRecipeScreen';
import RandomIdeaScreen from './src/screens/RandomIdeaScreen';
import WeeklyMenuScreen from './src/screens/WeeklyMenuScreen';
import ShoppingListScreen from './src/screens/ShoppingListScreen';
import { useFonts, LuckiestGuy_400Regular } from '@expo-google-fonts/luckiest-guy';
import * as SplashScreen from 'expo-splash-screen';

import { RootStackParamList } from './src/navigation';

export const navigationRef = createNavigationContainerRef<RootStackParamList>();
const Stack = createNativeStackNavigator<RootStackParamList>();

export default function App() {
  const [user, setUser] = useState<object | null>(null);
  const [loading, setLoading] = useState(true);
  const [fontsLoaded] = useFonts({ LuckiestGuy_400Regular });
    useEffect(() => {
      if (fontsLoaded) SplashScreen.hideAsync();
    }, [fontsLoaded]);

  // 🔐 Autenticación
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (usr) => {
      setUser(usr as unknown as object | null);
      setLoading(false);
    });
    return unsub;
  }, []);

  // 🔙 Back físico en Android: SOLO interceptar en Home (confirmar salida)
  useEffect(() => {
    if (Platform.OS !== 'android') return;

    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (!navigationRef.isReady()) return true;

      const current = navigationRef.getCurrentRoute()?.name;

      // ✅ En Home pedimos confirmación para salir
      if (current === 'Home') {
        Alert.alert('Salir', '¿Deseas salir de la app?', [
          { text: 'Cancelar', style: 'cancel' },
          { text: 'Salir', style: 'destructive', onPress: () => BackHandler.exitApp() },
        ]);
        return true; // consumimos el evento SOLO en Home
      }

      // ✅ En el resto de pantallas NO interceptamos:
      // React Navigation hará pop automáticamente
      return false;
    });

    return () => sub.remove();
  }, []);

  // 🪵 Logs de navegación
  const onReady = () => {
    const state = navigationRef.getRootState();
    console.log(
      'NAV READY state.index=',
      state?.index,
      'route=',
      navigationRef.getCurrentRoute()?.name
    );
  };
  const onStateChange = () => {
    const state = navigationRef.getRootState();
    const route = navigationRef.getCurrentRoute();
    console.log('NAV STATE index=', state?.index, 'route=', route?.name);
  };

  if (loading) return null;

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <NavigationContainer ref={navigationRef} onReady={onReady} onStateChange={onStateChange}>
          {!user ? (
            // Stack de autenticación
            <Stack.Navigator screenOptions={{ headerShown: false }}>
              <Stack.Screen name="Login" component={LoginScreen} />
            </Stack.Navigator>
          ) : (
            // Stack principal
            <Stack.Navigator
              initialRouteName="Home"
              screenOptions={{
                headerShown: true,
                headerStyle: {
                  backgroundColor: '#C8D636',   // color de fondo
                },
                headerTintColor: '#fff',        // color de texto e iconos
                headerTitleStyle: {
                  fontSize: 25,
                  fontFamily: 'LuckiestGuy_400Regular', // 👈 fuente cargada con expo-font
                },
                gestureEnabled: true,
                animation: 'slide_from_right',
              }}
            >
              <Stack.Screen name="Home"  component={HomeScreen} options={{ headerShown: false }} />
              <Stack.Screen name="Searcher" component={RecipeSearcherScreen} options={{ title: 'Buscador de recetas' }} />
              <Stack.Screen name="RecipeDetail" component={RecipeDetailScreen} options={{ title: 'Descripción' }} />
              <Stack.Screen name="AddRecipe" component={AddRecipeScreen} options={{ title: 'Nueva receta' }}/>
              <Stack.Screen name="EditRecipe" component={EditRecipeScreen} options={{ title: 'Editar receta' }}/>
              <Stack.Screen name="RandomIdea" component={RandomIdeaScreen} options={{ title: 'Receta sorpresa' }}/>
              <Stack.Screen name="WeeklyMenu" component={WeeklyMenuScreen} options={{ title: 'Menú semanal' }}/>
              <Stack.Screen name="ShoppingList" component={ShoppingListScreen} options={{ title: 'Lista de la compra' }}/>
            </Stack.Navigator>
          )}
        </NavigationContainer>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
