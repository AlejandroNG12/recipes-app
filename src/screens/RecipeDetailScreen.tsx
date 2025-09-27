import React, { useRef, useEffect } from 'react';
import {
  View,
  Text,
  Image,
  StyleSheet,
  ScrollView,
  ImageSourcePropType,
  Alert,
  Pressable,
  Animated,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context'
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/index';
import { Recipe } from '../types/recipe';
import { deleteDoc, doc } from 'firebase/firestore';
import { db, storage } from '../lib/firebase';
import { ref, deleteObject } from 'firebase/storage';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import * as Linking from 'expo-linking';
import { useFonts, LuckiestGuy_400Regular } from '@expo-google-fonts/luckiest-guy';
import * as SplashScreen from 'expo-splash-screen';
//import { useAndroidBackGoBack } from '../hooks/useAndroidBackGoBack';
type Props = NativeStackScreenProps<RootStackParamList, 'RecipeDetail'>;

// Paleta
const ui = {
  bgGray: '#F5F5F5',
  limeHi: '#D6E14B',
  limeLo: '#C3D236',
  lime: '#C8D636',
  cream: '#F8F6E8',
  creamPressed: '#F1EEDC',
  brown: '#4A3A2A',
  brownSoft: '#5B4A3A',
};

export default function RecipeDetailScreen({ route, navigation }: Props) {
  //useAndroidBackGoBack();
  const { recipe } = route.params;
  const [fontsLoaded] = useFonts({ LuckiestGuy_400Regular });
  
  // Animaciones
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;
  const titleOpacity = useRef(new Animated.Value(0)).current;
  const titleTranslate = useRef(new Animated.Value(-12)).current;
  
  const buttonAnims = useRef([
    { opacity: new Animated.Value(0), translate: new Animated.Value(20) },
    { opacity: new Animated.Value(0), translate: new Animated.Value(20) },
  ]).current;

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
  })

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 400,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 400,
        useNativeDriver: true,
      }),
    ]).start();

    const sequences = buttonAnims.map((anim, i) =>
      Animated.parallel([
        Animated.timing(anim.opacity, {
          toValue: 1,
          duration: 350,
          delay: 200 + i * 150,
          useNativeDriver: true,
        }),
        Animated.timing(anim.translate, {
          toValue: 0,
          duration: 350,
          delay: 200 + i * 150,
          useNativeDriver: true,
        }),
      ])
    );
    Animated.stagger(150, sequences).start();
  }, []);

  // Imagen hero
  const heroSrc: ImageSourcePropType | null =
    typeof recipe.image === 'number'
      ? recipe.image
      : recipe.image && recipe.image.length > 0
      ? { uri: recipe.image }
      : null;

  const getFilename = (url: string) => {
    try {
      return decodeURIComponent(url.split('/o/')[1].split('?alt=media')[0]);
    } catch {
      return null;
    }
  };

  const handleDelete = () => {
    Alert.alert(
      'Eliminar receta',
      '¿Seguro que deseas eliminar esta receta?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteDoc(doc(db, 'recipes', recipe.id));
              if (typeof recipe.image === 'string' && recipe.image) {
                const file = getFilename(recipe.image);
                if (file) await deleteObject(ref(storage, file));
              }
              navigation.goBack();
            } catch (e) {
              console.error('Error eliminando receta:', e);
              Alert.alert('Error', 'No se pudo eliminar la receta');
            }
          },
        },
      ],
      { cancelable: true }
    );
  };

  const handleEdit = () => {
    navigation.replace('EditRecipe', { recipe });
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Header con título */}
      <View style={styles.headerSection}>
        <Animated.View
          style={{
            opacity: fadeAnim,
            transform: [{ translateY: slideAnim }],
            alignItems: 'center',
          }}
        >
          <Text style={styles.recipeTitle} numberOfLines={2}>
            {recipe.title}
          </Text>
        </Animated.View>
      </View>

      {/* Panel principal */}
      <Animated.View
        style={[
          styles.panelShadow,
          { opacity: fadeAnim, transform: [{ translateY: slideAnim }] },
        ]}
      >
        <LinearGradient
          colors={[ui.limeHi, ui.limeLo]}
          start={{ x: 0.1, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.panel}
        >
          <ScrollView
            style={styles.scrollContent}
            contentContainerStyle={styles.scrollContainer}
            showsVerticalScrollIndicator={false}
          >
            {/* Imagen */}
            {heroSrc ? (
              <View style={styles.heroContainer}>
                <Image source={heroSrc} style={styles.hero} />
              </View>
            ) : (
              <View style={[styles.heroContainer, styles.heroPlaceholder]}>
                <Ionicons name="image-outline" size={60} color={ui.brown} opacity={0.3} />
                <Text style={styles.placeholderText}>Sin imagen</Text>
              </View>
            )}

            {/* Tiempo debajo de la imagen */}
            <View style={styles.timeBelowImage}>
              <Ionicons name="time" size={18} color={ui.brownSoft} />
              <Text style={styles.timeText}>{recipe.time} min</Text>
            </View>

            {/* Categorías debajo del tiempo con wrap */}
            {Array.isArray(recipe.categories) && recipe.categories.length > 0 && (
              <View style={styles.categoriesWrap}>
                {recipe.categories.map((cat, i) => (
                  <Text key={`${cat}-${i}`} style={styles.categoryItem}>
                    {cat}{i < recipe.categories.length - 1 ? ' · ' : ''}
                  </Text>
                ))}
              </View>
            )}

            {/* Ingredientes */}
            {Array.isArray(recipe.ingredients) && recipe.ingredients.length > 0 && (
              <View style={styles.section}>
                <View style={styles.sectionHeader}>
                  <Ionicons name="list" size={24} color={ui.brown} />
                  <Text style={styles.sectionTitle}>Ingredientes</Text>
                </View>
                <View style={styles.sectionContent}>
                  {recipe.ingredients.map((ing, i) => (
                    <View key={i} style={styles.ingredientRow}>
                      {/* ⬇️ antes era un Text "•" */}
                      <View style={styles.ingredientDot} />
                      <Text style={styles.ingredientText}>
                        <Text style={styles.ingredientName}>{ing.name}</Text>
                        <Text style={styles.ingredientQuantity}>
                          {' '}— {ing.quantity} {ing.unit}
                        </Text>
                      </Text>
                    </View>
                  ))}
                </View>
              </View>
            )}

            {/* Pasos */}
            {Array.isArray(recipe.steps) && recipe.steps.length > 0 && (
              <View style={styles.section}>
                <View style={styles.sectionHeader}>
                  <Ionicons name="checkmark-done" size={24} color={ui.brown} />
                  <Text style={styles.sectionTitle}>Preparación</Text>
                </View>
                <View style={styles.sectionContent}>
                  {recipe.steps.map((step, i) => (
                    <View key={i} style={styles.stepRow}>
                      <View style={styles.stepNumber}>
                        <Text style={styles.stepNumberText}>{i + 1}</Text>
                      </View>
                      <Text style={styles.stepText}>{step}</Text>
                    </View>
                  ))}
                </View>
              </View>
            )}

            {/* Enlace */}
            {recipe.url && (
              <View style={styles.section}>
                <View style={styles.linkContainer}>
                  <View style={styles.linkTextContainer}>
                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                      <Ionicons name="link" size={24} color={ui.brown} />
                      <Text style={styles.linkLabel}>  Enlace al tutorial</Text>
                    </View>
                    <Text style={styles.linkUrl} numberOfLines={1}>
                      {recipe.url}
                    </Text>
                  </View>

                  <Pressable
                    style={styles.openButton}
                    onPress={() => Linking.openURL(recipe.url!)}
                  >
                    <Text style={styles.openButtonText}>Abrir</Text>
                    <Ionicons name="open-outline" size={18} color={ui.brown} />
                  </Pressable>
                </View>
              </View>
            )}

            <View style={styles.bottomSpacer} />
          </ScrollView>

          {/* Botones */}
          <View style={styles.floatingButtons}>
            <AnimatedActionButton
              icon="create"
              label="Editar"
              onPress={handleEdit}
              anim={buttonAnims[0]}
              isPrimary={true}
            />
            <AnimatedActionButton
              icon="trash"
              label="Eliminar"
              onPress={handleDelete}
              anim={buttonAnims[1]}
              isPrimary={false}
            />
          </View>
        </LinearGradient>
      </Animated.View>
    </SafeAreaView>
  );
}

function AnimatedActionButton({
  icon,
  label,
  onPress,
  anim,
  isPrimary,
}: {
  icon: React.ComponentProps<typeof Ionicons>['name'];
  label: string;
  onPress: () => void;
  anim: { opacity: Animated.Value; translate: Animated.Value };
  isPrimary: boolean;
}) {
  const pressAnim = useRef(new Animated.Value(1)).current;

  const handlePressIn = () => {
    Animated.spring(pressAnim, {
      toValue: 0.9,
      useNativeDriver: true,
      tension: 300,
      friction: 10,
    }).start();
  };

  const handlePressOut = () => {
    Animated.spring(pressAnim, {
      toValue: 1,
      useNativeDriver: true,
      tension: 300,
      friction: 10,
    }).start();
  };

  return (
    <Pressable onPress={onPress} onPressIn={handlePressIn} onPressOut={handlePressOut}>
      <Animated.View
        style={[
          styles.actionButton,
          isPrimary ? styles.actionButtonPrimary : styles.actionButtonSecondary,
          {
            opacity: anim.opacity,
            transform: [{ scale: pressAnim }, { translateY: anim.translate }],
          },
        ]}
      >
        <Ionicons name={icon} size={24} color={isPrimary ? ui.brown : '#dc3545'} />
        <Text
          style={[
            styles.actionButtonText,
            isPrimary ? styles.actionButtonTextPrimary : styles.actionButtonTextSecondary,
          ]}
        >
          {label}
        </Text>
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: ui.bgGray },
  headerSection: {
    backgroundColor: ui.bgGray,
    paddingTop: Platform.select({ ios: 8, android: 0 }),
    paddingBottom: 20,
    paddingHorizontal: 20,
  },
  recipeTitle: {
    fontSize: 28,
    color: ui.brownSoft,
    textAlign: 'center',
    lineHeight: 32,
    fontFamily: 'LuckiestGuy_400Regular',
  },
  category: { 
    fontSize: 16, 
    color: ui.brown,
    opacity: 0.8 },

  panelShadow: {
    flex: 1,
    marginHorizontal: 8,
    marginBottom: 12,
    borderRadius: 40,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.12,
    shadowRadius: 16,
    elevation: 8,
  },
  panel: { flex: 1, 
    borderRadius: 40, 
    overflow: 'hidden' 
  },
  scrollContent: { 
    flex: 1 
  },
  scrollContainer: { 
    paddingHorizontal: 20, 
    paddingTop: 25, 
    paddingBottom: 20 
  },

  heroContainer: {
    borderRadius: 20,
    marginBottom: 10,
    backgroundColor: ui.cream,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 6,
  },
  hero: { width: '100%', height: 200, borderRadius: 20 },
  heroPlaceholder: { height: 200, alignItems: 'center', justifyContent: 'center' },
  placeholderText: { marginTop: 8, color: ui.brown, opacity: 0.5, fontSize: 16 },

  timeBelowImage: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
    marginBottom: 20,
  },
  timeText: {
    marginLeft: 6,
    fontSize: 15,
    fontWeight: '600',
    color: ui.brownSoft,
  },

  section: { marginBottom: 25 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 15 },
  sectionTitle: { fontSize: 20, fontWeight: 'bold', color: ui.brown, marginLeft: 8 },
  sectionContent: {
    backgroundColor: ui.cream,
    borderRadius: 18,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 4,
  },

  // ⬇️ Ajustes de ingredientes
  ingredientRow: { 
    flexDirection: 'row', 
    alignItems: 'center',   // centrado vertical
    marginBottom: 8 
  },
  ingredientDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: ui.lime,
    marginRight: 12,
    alignSelf: 'center',
  },
  ingredientText: { flex: 1, fontSize: 16, lineHeight: 22 },
  ingredientName: { color: ui.brown, fontWeight: '600' },
  ingredientQuantity: { color: ui.brownSoft },

  // ⬇️ Ajustes de pasos
  stepRow: { 
    flexDirection: 'row', 
    alignItems: 'center',   // antes 'flex-start'
    marginBottom: 12 
  },
  stepNumber: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: ui.lime,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
    // marginTop eliminado
  },
  stepNumberText: { fontSize: 14, fontWeight: 'bold', color: ui.brown },
  stepText: { flex: 1, fontSize: 16, lineHeight: 22, color: ui.brown },

  linkContainer: {
    backgroundColor: ui.cream,
    borderRadius: 18,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 4,
  },
  linkText: {
    flex: 1,
    fontSize: 14,
    color: ui.brown,
    textDecorationLine: 'underline',
    marginRight: 10,
  },

  bottomSpacer: { height: 100 },

  floatingButtons: {
    position: 'absolute',
    bottom: 20,
    left: 20,
    right: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 15,
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderRadius: 25,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 6,
    gap: 8,
  },
  actionButtonPrimary: { backgroundColor: ui.cream },
  actionButtonSecondary: { backgroundColor: ui.cream },
  actionButtonText: { fontSize: 16, fontWeight: '600' },
  actionButtonTextPrimary: { color: ui.brown },
  actionButtonTextSecondary: { color: '#dc3545' },

  categoriesWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 20,
  },

  categoryItem: {
    fontSize: 16,
    color: ui.brown,
    opacity: 0.85,
    fontWeight: '500'
  },

  linkTextContainer: {
    flex: 1,
    marginRight: 12,
  },
  linkLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: ui.brown,
    marginBottom: 4,
  },
  linkUrl: {
    fontSize: 13,
    color: ui.brownSoft,
    opacity: 0.8,
  },
  openButton: {
    backgroundColor: ui.lime,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  openButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: ui.brown,
  },
});
