import React, { useRef, useEffect } from 'react';
import Constants from 'expo-constants';
import { useFonts, LuckiestGuy_400Regular } from '@expo-google-fonts/luckiest-guy';
import * as SplashScreen from 'expo-splash-screen';
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  Animated,
  Image,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context'
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { RootStackParamList } from '../navigation/index';
// Paleta ajustada + tonos para gradiente / pressed
const ui = {
  bgGray: '#F5F5F5',
  limeHi: '#D6E14B',       // inicio gradiente
  limeLo: '#C3D236',       // fin gradiente (muy sutil)
  lime:   '#C8D636',       // referencia
  cream: '#F8F6E8',
  creamPressed: '#F1EEDC',
  brown: '#4A3A2A',
  brownSoft: '#5B4A3A',
};

type Nav = NativeStackNavigationProp<RootStackParamList, 'Home'>;

const BUTTONS: {
  label: string;
  icon: React.ComponentProps<typeof Ionicons>['name'];
  screen: 'Searcher' | 'AddRecipe' | 'RandomIdea' | 'WeeklyMenu';
}[] = [
  { label: 'Buscar receta',   icon: 'search',         screen: 'Searcher'    },
  { label: 'Añadir receta',    icon: 'add-circle',     screen: 'AddRecipe'   },
  { label: 'Receta sorpresa', icon: 'shuffle',        screen: 'RandomIdea'  },
  { label: 'Menú semanal',    icon: 'calendar',       screen: 'WeeklyMenu'  },
];

const APP_VERSION = Constants.expoConfig?.version ?? '1.0.0';

export default function HomeScreen() {
  const navigation = useNavigation<Nav>();

  const [fontsLoaded] = useFonts({ LuckiestGuy_400Regular });

  // Animaciones cabecera
  const titleOpacity = useRef(new Animated.Value(0)).current;
  const titleTranslate = useRef(new Animated.Value(-12)).current;

  // Animaciones tarjetas
  const buttonAnims = useRef(
    BUTTONS.map(() => ({
      opacity: new Animated.Value(0),
      translate: new Animated.Value(16),
    }))
  ).current;

  useEffect(() => {
    if (fontsLoaded) SplashScreen.hideAsync();
  }, [fontsLoaded]);

  useEffect(() => {
    if (!fontsLoaded) return;

    Animated.parallel([
      Animated.timing(titleOpacity, {
        toValue: 1,
        duration: 500,
        useNativeDriver: true,
      }),
      Animated.timing(titleTranslate, {
        toValue: 0,
        duration: 500,
        useNativeDriver: true,
      }),
    ]).start();

    const sequences = buttonAnims.map((anim, i) =>
      Animated.parallel([
        Animated.timing(anim.opacity, {
          toValue: 1,
          duration: 350,
          delay: i * 120,
          useNativeDriver: true,
        }),
        Animated.timing(anim.translate, {
          toValue: 0,
          duration: 350,
          delay: i * 120,
          useNativeDriver: true,
        }),
      ])
    );
    Animated.stagger(120, sequences).start();
  }, [fontsLoaded]);

  if (!fontsLoaded) return null;

  return (
    <SafeAreaView style={styles.container}>
      {/* Cabecera */}
      <View style={styles.titleSection}>
        <Animated.View
          style={{
            opacity: titleOpacity,
            transform: [{ translateY: titleTranslate }],
            alignItems: 'center',
          }}
        >
          <Text style={styles.titleBig}>RECETAS</Text>
          <Text style={styles.titleSmall}>de tu Madre</Text>
        </Animated.View>
      </View>

      {/* Panel con Sombra + Gradiente */}
      <View style={styles.panelShadow}>
        <LinearGradient
          colors={[ui.limeHi, ui.limeLo]}
          start={{ x: 0.1, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.panel}
        >
          <Text style={styles.question}>¿Qué quieres hacer?</Text>

          <View style={styles.grid}>
            {BUTTONS.map(({ label, icon, screen }, idx) => (
              <AnimatedButton
                key={screen}
                iconName={icon}
                label={label}
                onPress={() => navigation.navigate(screen)}
                anim={buttonAnims[idx]}
              />
            ))}
          </View>

          {/* Footer */}
          <View style={styles.footer}>
            <Text style={styles.version}>Versión Android {APP_VERSION}</Text>
            <View style={styles.logoContainer}>
              <Image
                source={require('../../assets/logo_color.png')}
                style={styles.logo}
                resizeMode="contain"
              />
            </View>
          </View>
        </LinearGradient>
      </View>
    </SafeAreaView>
  );
}

function AnimatedButton({
  iconName,
  label,
  onPress,
  anim,
}: {
  iconName: React.ComponentProps<typeof Ionicons>['name'];
  label: string;
  onPress: () => void;
  anim: { opacity: Animated.Value; translate: Animated.Value };
}) {
  const pressAnim = useRef(new Animated.Value(1)).current;
  const glowAnim = useRef(new Animated.Value(0)).current;

  const handlePressIn = () => {
    Animated.parallel([
      Animated.spring(pressAnim, { 
        toValue: 0.92, 
        useNativeDriver: true,
        tension: 300,
        friction: 10
      }),
      Animated.timing(glowAnim, {
        toValue: 1,
        duration: 150,
        useNativeDriver: true
      })
    ]).start();
  };
  
  const handlePressOut = () => {
    Animated.parallel([
      Animated.spring(pressAnim, { 
        toValue: 1, 
        useNativeDriver: true,
        tension: 300,
        friction: 10
      }),
      Animated.timing(glowAnim, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true
      })
    ]).start();
  };

  // const scale = press.interpolate({ inputRange: [0, 1], outputRange: [1, 0.965] });
  // const moveY = press.interpolate({ inputRange: [0, 1], outputRange: [0, 2] });
  // const iconOpacity = press.interpolate({ inputRange: [0, 1], outputRange: [1, 0.9] });

  return (
    <Pressable
      onPress={onPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      style={styles.tileWrapper}
    >
      <Animated.View
        style={[
          styles.tile,
          {
            opacity: anim.opacity,
            transform: [{ scale: pressAnim }, { translateY: anim.translate }],
          },
        ]}
      >
        {/* Efecto de brillo sutil en press */}
        <Animated.View
          style={[
            StyleSheet.absoluteFill,
            {
              backgroundColor: 'rgba(255,255,255,0.3)',
              borderRadius: R - 5,
              opacity: glowAnim,
            }
          ]}
        />
        <Ionicons name={iconName} size={48} color={ui.brown} style={{ zIndex: 1 }} />
        <Text style={styles.tileLabel}>{label}</Text>
      </Animated.View>
    </Pressable>
  );
}


const R = 25;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: ui.bgGray,
  },
  titleSection: {
    backgroundColor: ui.bgGray,
    paddingTop: Platform.select({ ios: 8, android: 12 }),
    paddingBottom: 25,
    paddingHorizontal: 20,
    marginTop: 30,
  },
  titleBig: {
    fontSize: 48,
    fontFamily: 'LuckiestGuy_400Regular',
    color: ui.lime,
    letterSpacing: 3,
    textAlign: 'center',
  },
  titleSmall: {
    fontSize: 24,
    fontWeight: '400',
    color: ui.brown,
    textAlign: 'center',
    marginTop: -5,
    fontFamily: 'LuckiestGuy_400Regular',
  },

  // Sombra sutil para el panel completo (da profundidad contra el gris)
  panelShadow: {
    flex: 1,
    marginHorizontal: 8,
    marginBottom: 12,
    borderRadius: 40,
    // iOS
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.12,
    shadowRadius: 16,
    // Android
    elevation: 8,
  },

  // El propio panel ahora es un LinearGradient
  panel: {
    flex: 1,
    borderRadius: 40,
    paddingHorizontal: 20,
    paddingTop: 30,
    paddingBottom: 25,
    overflow: 'hidden',
  },
  question: {
    textAlign: 'center',
    fontSize: 18,
    color: ui.brown,
    marginTop: 25,
    marginBottom: 50,
    fontFamily: 'LuckiestGuy_400Regular',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    paddingHorizontal: 5,
    flex: 1,
  },
  tileRippleWrapper: {
  borderRadius: R-5,   // igual que la tarjeta
  overflow: 'hidden',    // para que el ripple respete los bordes
  },


  // Tarjetas con más profundidad
  tileWrapper: {
    width: '48%',
    marginBottom: 15,
  },
  tile: {
    backgroundColor: ui.cream,
    borderRadius: R - 5,
    paddingVertical: 35,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 140,
    // iOS shadow
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.18,
    shadowRadius: 12,
    // Android elevation
    elevation: 8,
  },
  tileLabel: {
    marginTop: 12,
    textAlign: 'center',
    fontSize: 16,
    fontWeight: '600',
    color: ui.brown,
    lineHeight: 20,
  },

  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    position: 'absolute',
    bottom: 15,
    left: 20,
    right: 20,
  },
  version: {
    fontSize: 13,
    color: ui.brown,
    opacity: 0.8,
    fontWeight: '500',
  },
  logoContainer: {
    backgroundColor: ui.cream,
    borderRadius: 25,
    padding: 8,
    // Sombra ligera
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.12,
    shadowRadius: 6,
    elevation: 4,
  },
  logo: {
    width: 40,
    height: 40,
  },
});
