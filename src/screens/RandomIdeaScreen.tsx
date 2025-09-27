import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Image,
  ActivityIndicator,
  ScrollView,
  Pressable,
  Animated,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context'
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useNavigation } from '@react-navigation/native';
import { RootStackParamList } from '../navigation/index';
import { Recipe } from '../types/recipe';
import { collection, onSnapshot, query } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { Linking } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useFonts, LuckiestGuy_400Regular } from '@expo-google-fonts/luckiest-guy';
import * as SplashScreen from 'expo-splash-screen';
import { useAndroidBackGoBack } from '../hooks/useAndroidBackGoBack';
/* ---------------- Paleta unificada ---------------- */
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

type RandomNav = NativeStackNavigationProp<RootStackParamList, 'RandomIdea'>;

export default function RandomRecipeScreen() {
  useAndroidBackGoBack();
  const navigation = useNavigation<RandomNav>();
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [mealFilter, setMealFilter] = useState<'comida' | 'cena' | 'ambas'>('ambas');
  const [randomRecipe, setRandomRecipe] = useState<Recipe | null>(null);
  const [history, setHistory] = useState<Recipe[]>([]);
  const [loading, setLoading] = useState(false);

  /* ---------------- Animaciones mejoradas ---------------- */
  const spinAnim = useRef(new Animated.Value(0)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;
  const cardAnim = useRef(new Animated.Value(0)).current;
  const historyAnim = useRef(new Animated.Value(0)).current;

  const [fontsLoaded] = useFonts({ LuckiestGuy_400Regular });

  useEffect(() => {
    if (fontsLoaded) SplashScreen.hideAsync();
  }, [fontsLoaded]);

  useEffect(() => {
    if (!fontsLoaded) return;
    
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 500,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 500,
        useNativeDriver: true,
      }),
    ]).start();
  }, [fontsLoaded]);

  /* ---------------- Firestore ---------------- */
  useEffect(() => {
    const q = query(collection(db, 'recipes'));
    const unsub = onSnapshot(q, snap => {
      const list = snap.docs.map(doc => ({ id: doc.id, ...(doc.data() as Omit<Recipe, 'id'>) }));
      setRecipes(list);
    });
    return unsub;
  }, []);

  const animateSpinner = () => {
    spinAnim.setValue(0);
    Animated.timing(spinAnim, {
      toValue: 1,
      duration: 1200,
      useNativeDriver: true,
    }).start();
  };

  const animateCard = () => {
    cardAnim.setValue(0);
    Animated.spring(cardAnim, {
      toValue: 1,
      tension: 80,
      friction: 8,
      useNativeDriver: true,
    }).start();
  };

  const animateHistory = () => {
    historyAnim.setValue(0);
    Animated.timing(historyAnim, {
      toValue: 1,
      duration: 600,
      delay: 300,
      useNativeDriver: true,
    }).start();
  };

  const pickRandom = () => {
    const eligible = recipes.filter(r => mealFilter === 'ambas' || r.mealType === mealFilter);
    if (!eligible.length) return;
    
    setLoading(true);
    setRandomRecipe(null);
    animateSpinner();
    
    setTimeout(() => {
      const pick = eligible[Math.floor(Math.random() * eligible.length)];
      setRandomRecipe(pick);
      setHistory(prev => [pick, ...prev.filter(h => h.id !== pick.id)].slice(0, 5));
      setLoading(false);
      animateCard();
      if (history.length >= 0) animateHistory();
    }, 1200);
  };

  const spin = spinAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '720deg'],
  });

  const cardScale = cardAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.8, 1],
  });

  const cardOpacity = cardAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 1],
  });

  /* ---------------- Render ---------------- */
  return (
    <SafeAreaView style={styles.container}>
      
      {/* Panel principal con gradiente */}
      <Animated.View
        style={[
          styles.panelShadow,
          {
            opacity: fadeAnim,
            transform: [{ translateY: slideAnim }],
          },
        ]}
      >
        <LinearGradient
          colors={[ui.limeHi, ui.limeLo]}
          start={{ x: 0.1, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.panel}
        >
          {/* Selector comida/cena/ambas mejorado */}
          <View style={styles.filterSection}>
            <View style={styles.filterHeader}>
              <Ionicons name="filter" size={20} color={ui.brown} />
              <Text style={styles.filterLabel}>Tipo de comida</Text>
            </View>
            <View style={styles.radioGroup}>
              {[
                { key: 'comida', label: 'Comida', icon: 'sunny' },
                { key: 'cena', label: 'Cena', icon: 'moon' },
                { key: 'ambas', label: 'Ambas', icon: 'restaurant' }
              ].map(opt => (
                <Pressable
                  key={opt.key}
                  style={[styles.chip, mealFilter === opt.key && styles.chipActive]}
                  onPress={() => setMealFilter(opt.key as any)}
                >
                  <Ionicons 
                    name={opt.icon as any} 
                    size={16} 
                    color={mealFilter === opt.key ? ui.cream : ui.brown} 
                    style={styles.chipIcon}
                  />
                  <Text style={mealFilter === opt.key ? styles.chipTextActive : styles.chipText}>
                    {opt.label}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>

          {/* Botón sorpresa mejorado */}
          <View style={styles.surpriseContainer}>
            <Pressable 
              style={[styles.surpriseBtn, loading && styles.surpriseBtnLoading]} 
              onPress={pickRandom} 
              disabled={loading || recipes.length === 0}
            >
              {loading ? (
                <View style={styles.loadingContainer}>
                  <Animated.View style={{ transform: [{ rotate: spin }] }}>
                    <Ionicons name="refresh" size={24} color={ui.cream} />
                  </Animated.View>
                  <Text style={styles.surpriseTextLoading}>Buscando...</Text>
                </View>
              ) : (
                <View style={styles.surpriseContent}>
                  <Ionicons name="dice" size={24} color={ui.cream} />
                  <Text style={styles.surpriseText}>Pulsa para no calentarte más la cabeza</Text>
                </View>
              )}
            </Pressable>
            {recipes.length === 0 && (
              <Text style={styles.noRecipesText}>No hay recetas disponibles</Text>
            )}
          </View>

          <ScrollView 
            style={styles.scrollContainer}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
          >
            {/* Receta seleccionada mejorada */}
            {randomRecipe && !loading && (
              <Animated.View 
                style={[
                  styles.recipeCard,
                  {
                    opacity: cardOpacity,
                    transform: [{ scale: cardScale }],
                  }
                ]}
              >
                {/* Imagen de la receta */}
                <View style={styles.imageContainer}>
                  {randomRecipe.image ? (
                    <Image source={{ uri: randomRecipe.image }} style={styles.recipeImage} />
                  ) : (
                    <View style={[styles.recipeImage, styles.imagePlaceholder]}>
                      <Ionicons name="image-outline" size={40} color={ui.brown} opacity={0.3} />
                      <Text style={styles.placeholderText}>Sin imagen</Text>
                    </View>
                  )}
                  
                  {/* Badge del tipo de comida */}
                  <View style={styles.mealTypeBadge}>
                    <Ionicons 
                      name={randomRecipe.mealType === 'cena' ? 'moon' : 'sunny'} 
                      size={14} 
                      color={ui.brown} 
                    />
                    <Text style={styles.mealTypeText}>
                      {randomRecipe.mealType === 'cena' ? 'Cena' : 'Comida'}
                    </Text>
                  </View>
                </View>

                {/* Información de la receta */}
                <View style={styles.recipeInfo}>
                  <Text style={styles.recipeTitle}>{randomRecipe.title}</Text>
                  
                  <View style={styles.recipeMetrics}>
                    <View style={styles.metric}>
                      <Ionicons name="time" size={16} color={ui.brownSoft} />
                      <Text style={styles.metricText}>{randomRecipe.time} min</Text>
                    </View>
                    {randomRecipe.categories && randomRecipe.categories.length > 0 && (
                      <View style={styles.metric}>
                        <Ionicons name="pricetag" size={16} color={ui.brownSoft} />
                        <Text style={styles.metricText}>{randomRecipe.categories[0]}</Text>
                      </View>
                    )}
                  </View>

                  {/* Categorías completas */}
                  {randomRecipe.categories && randomRecipe.categories.length > 1 && (
                    <View style={styles.categoriesContainer}>
                      {randomRecipe.categories.slice(1).map((cat, i) => (
                        <View key={i} style={styles.categoryTag}>
                          <Text style={styles.categoryTagText}>{cat}</Text>
                        </View>
                      ))}
                    </View>
                  )}

                  {/* Botones de acción */}
                  <View style={styles.actionButtons}>
                    <Pressable
                      style={styles.detailButton}
                      onPress={() => navigation.navigate('RecipeDetail', { recipe: randomRecipe })}
                    >
                      <Ionicons name="book" size={18} color={ui.brown} />
                      <Text style={styles.detailButtonText}>Ver receta</Text>
                    </Pressable>

                    {randomRecipe.url && (
                      <Pressable
                        style={styles.linkButton}
                        onPress={() => Linking.openURL(randomRecipe.url!)}
                      >
                        <Ionicons name="link" size={18} color={ui.brown} />
                        
                      </Pressable>
                    )}

                    <Pressable 
                      style={styles.refreshButton} 
                      onPress={pickRandom}
                    >
                      <Ionicons name="refresh" size={18} color={ui.brown} />
                      <Text style={styles.refreshButtonText}>Otra</Text>
                    </Pressable>
                  </View>
                </View>
              </Animated.View>
            )}

            {/* Historial mejorado */}
            {history.length > 0 && (
              <Animated.View 
                style={[
                  styles.historySection,
                  {
                    opacity: historyAnim,
                    transform: [{ 
                      translateY: historyAnim.interpolate({
                        inputRange: [0, 1],
                        outputRange: [20, 0],
                      })
                    }],
                  }
                ]}
              >
                <View style={styles.historySectionHeader}>
                  <Ionicons name="time" size={20} color={ui.brown} />
                  <Text style={styles.historySectionTitle}>Recetas recientes</Text>
                </View>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.historyScrollContent}
                >
                  {history.map((recipe, i) => (
                    <Pressable 
                      key={`${recipe.id}-${i}`} 
                      onPress={() => setRandomRecipe(recipe)} 
                      style={styles.historyCard}
                    >
                      <View style={styles.historyImageContainer}>
                        {recipe.image ? (
                          <Image source={{ uri: recipe.image }} style={styles.historyImage} />
                        ) : (
                          <View style={[styles.historyImage, styles.historyImagePlaceholder]}>
                            <Ionicons name="image-outline" size={20} color={ui.brown} opacity={0.4} />
                          </View>
                        )}
                      </View>
                      <Text numberOfLines={2} style={styles.historyTitle}>
                        {recipe.title}
                      </Text>
                      <View style={styles.historyMeta}>
                        <Ionicons name="time" size={12} color={ui.brownSoft} />
                        <Text style={styles.historyTime}>{recipe.time}min</Text>
                      </View>
                    </Pressable>
                  ))}
                </ScrollView>
              </Animated.View>
            )}
          </ScrollView>
        </LinearGradient>
      </Animated.View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: ui.bgGray,
  },

  headerSection: {
    backgroundColor: ui.bgGray,
    paddingBottom: 20,
    paddingHorizontal: 20,
    marginTop: 30,
  },
  headerTitle: {
    fontSize: 32,
    color: ui.lime,
    textAlign: 'center',
    letterSpacing: 1,
    fontFamily: 'LuckiestGuy_400Regular',
  },
  headerSubtitle: {
    fontSize: 16,
    color: ui.brown,
    textAlign: 'center',
    marginTop: 4,
    opacity: 0.8,
  },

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
  panel: {
    flex: 1,
    borderRadius: 40,
    overflow: 'hidden',
    paddingHorizontal: 20,
    paddingTop: 25,
  },

  filterSection: {
    marginBottom: 25,
  },
  filterHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    justifyContent: 'center',
  },
  filterLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: ui.brown,
    marginLeft: 8,
  },
  radioGroup: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 20,
    backgroundColor: ui.cream,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  chipActive: {
    backgroundColor: ui.brown,
    shadowOpacity: 0.15,
    shadowRadius: 6,
    elevation: 4,
  },
  chipIcon: {
    marginRight: 6,
  },
  chipText: {
    color: ui.brown,
    fontWeight: '600',
    fontSize: 14,
  },
  chipTextActive: {
    color: ui.cream,
    fontWeight: '700',
    fontSize: 14,
  },

  surpriseContainer: {
    alignItems: 'center',
    marginBottom: 25,
    paddingHorizontal: 12,
  },
  surpriseBtn: {
    paddingVertical: 18,
    paddingHorizontal: 40,
    backgroundColor: ui.brown,
    borderRadius: 30,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 6,
  },
  surpriseBtnLoading: {
    opacity: 0.8,
  },
  surpriseContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 10,
    justifyContent: 'center',
  },
  loadingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  surpriseText: {
    color: ui.cream,
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: 0.5,
    textAlign: 'center',
  },
  surpriseTextLoading: {
    color: ui.cream,
    fontSize: 16,
    fontWeight: '600',
  },
  noRecipesText: {
    marginTop: 10,
    color: ui.brownSoft,
    fontSize: 14,
    opacity: 0.7,
  },

  scrollContainer: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 20,
  },

  recipeCard: {
    backgroundColor: ui.cream,
    borderRadius: 25,
    marginBottom: 25,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 8,
    overflow: 'hidden',
  },

  imageContainer: {
    position: 'relative',
  },
  recipeImage: {
    width: '100%',
    height: 220,
  },
  imagePlaceholder: {
    backgroundColor: '#e0e0e0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  placeholderText: {
    marginTop: 8,
    color: ui.brown,
    opacity: 0.5,
    fontSize: 14,
  },
  mealTypeBadge: {
    position: 'absolute',
    top: 15,
    right: 15,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: ui.lime,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 15,
    gap: 4,
  },
  mealTypeText: {
    fontSize: 12,
    fontWeight: '600',
    color: ui.brown,
  },

  recipeInfo: {
    padding: 20,
  },
  recipeTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: ui.brown,
    marginBottom: 12,
    lineHeight: 28,
  },
  recipeMetrics: {
    flexDirection: 'row',
    gap: 20,
    marginBottom: 15,
  },
  metric: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  metricText: {
    fontSize: 14,
    color: ui.brownSoft,
    fontWeight: '500',
  },

  categoriesContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 20,
  },
  categoryTag: {
    backgroundColor: ui.bgGray,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  categoryTagText: {
    fontSize: 12,
    color: ui.brown,
    fontWeight: '500',
  },

  actionButtons: {
    flexDirection: 'row',
    gap: 10,
    flexWrap: 'wrap',
  },
  detailButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: ui.lime,
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 20,
    gap: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    flex: 1,
    justifyContent: 'center',
  },
  detailButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: ui.brown,
  },
  linkButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: ui.bgGray,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 20,
    gap: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  linkButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: ui.brown,
  },
  refreshButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: ui.bgGray,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 20,
    gap: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  refreshButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: ui.brown,
  },

  historySection: {
    marginBottom: 20,
  },
  historySectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 15,
    paddingHorizontal: 4,
  },
  historySectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: ui.brown,
    marginLeft: 8,
  },
  historyScrollContent: {
    paddingHorizontal: 4,
    gap: 12,
  },
  historyCard: {
    width: 120,
    backgroundColor: ui.cream,
    borderRadius: 16,
    padding: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 4,
  },
  historyImageContainer: {
    marginBottom: 8,
  },
  historyImage: {
    width: '100%',
    height: 80,
    borderRadius: 12,
  },
  historyImagePlaceholder: {
    backgroundColor: '#e0e0e0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  historyTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: ui.brown,
    marginBottom: 6,
    lineHeight: 16,
  },
  historyMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  historyTime: {
    fontSize: 11,
    color: ui.brownSoft,
    fontWeight: '500',
  },
});