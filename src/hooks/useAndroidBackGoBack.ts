import { useCallback } from 'react';
import { BackHandler, Platform } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';

export function useAndroidBackGoBack() {
  const navigation = useNavigation();

  useFocusEffect(
    useCallback(() => {
      if (Platform.OS !== 'android') return;

      const onBack = () => {
        // si hay a dónde volver, vuelve y consume el evento
        if (navigation.canGoBack()) {
          navigation.goBack();
          return true;
        }
        // sin historial -> consumimos igualmente para NO salir a Expo Go
        return true;
      };

      const sub = BackHandler.addEventListener('hardwareBackPress', onBack);
      return () => sub.remove();
    }, [navigation])
  );
}
