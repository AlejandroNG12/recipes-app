import React, { useEffect, useState, useCallback, useRef } from 'react';
import {
  View, Text, StyleSheet, ScrollView, Image,
  Dimensions, Pressable, Modal, FlatList, TextInput,
  Animated, Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context'
import { collection, query, onSnapshot } from 'firebase/firestore';
import { useNavigation } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { db } from '../lib/firebase';
import { Recipe } from '../types/recipe';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { RootStackParamList } from '../navigation';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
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

/* ---------------- Constantes ---------------- */
const { width } = Dimensions.get('window');
const CELL_WIDTH = (width - 60) / 3;
const DAYS = ['Lunes','Martes','Miércoles','Jueves','Viernes','Sábado','Domingo'];
const MEALS: ('comida'|'cena')[] = ['comida','cena'];
const SHOPPING_STORAGE_KEY = '@shopping_sections_v1';
const MENU_STORAGE_KEY = '@weekly_menu_v1'; // Nueva clave para el menú

/* --------------- Tipados auxiliares --------------- */
interface ShoppingItem { id:string; name:string; unit:string; quantity:number; }
interface Section { title:string; data:ShoppingItem[]; }
type MenuData = Record<string, Record<'comida'|'cena',Recipe|null>>;

type Nav = NativeStackNavigationProp<RootStackParamList,'WeeklyMenu'>;

/* --------------- Helpers de storage --------------- */
const saveMenuToStorage = async (menu: MenuData) => {
  try {
    await AsyncStorage.setItem(MENU_STORAGE_KEY, JSON.stringify(menu));
  } catch (e) {
    console.error('Error guardando menú:', e);
  }
};

const loadMenuFromStorage = async (): Promise<MenuData | null> => {
  try {
    const raw = await AsyncStorage.getItem(MENU_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (e) {
    console.error('Error cargando menú:', e);
    return null;
  }
};

const createEmptyMenu = (): MenuData => {
  const obj: any = {};
  DAYS.forEach(d => obj[d] = {comida: null, cena: null});
  return obj;
};

export default function WeeklyMenuScreen() {
  useAndroidBackGoBack();
  
  /* --------------- State --------------- */
  const nav = useNavigation<Nav>();
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [menu, setMenu] = useState<MenuData>(createEmptyMenu);
  const [modalVisible, setModal] = useState(false);
  const [selDay, setSelDay] = useState('');
  const [selMeal, setSelMeal] = useState<'comida'|'cena'>('comida');
  const [search, setSearch] = useState('');
  const [isAutocompleting, setIsAutocompleting] = useState(false);
  const [menuLoaded, setMenuLoaded] = useState(false);

  /* ---------------- Animaciones ---------------- */
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;
  const autocompleteAnim = useRef(new Animated.Value(0)).current;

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

  /* --------------- Cargar menú persistente --------------- */
  useEffect(() => {
    const loadSavedMenu = async () => {
      const savedMenu = await loadMenuFromStorage();
      if (savedMenu) {
        setMenu(savedMenu);
      }
      setMenuLoaded(true);
    };
    loadSavedMenu();
  }, []);

  /* --------------- Guardar menú automáticamente --------------- */
  useEffect(() => {
    if (menuLoaded) {
      saveMenuToStorage(menu);
    }
  }, [menu, menuLoaded]);

  /* --------------- cargar recetas --------------- */
  useEffect(() => onSnapshot(query(collection(db,'recipes')), snap => {
    setRecipes(snap.docs.map(d => ({id: d.id, ...(d.data() as any)})));
  }), []);

  /* --------------- helpers --------------- */
  const imgSrc = (img: Recipe['image']|undefined) =>
    typeof img === 'number' ? img : (img && img.trim() ? {uri: img} : null);

  const assignRecipe = (day: string, meal: 'comida'|'cena', r: Recipe) => {
    setMenu(p => ({...p, [day]: {...p[day], [meal]: r}}));
    setModal(false);
    setSearch('');
  };

  const clearSlot = (day: string, meal: 'comida'|'cena') => {
    Alert.alert(
      'Quitar receta',
      `¿Seguro que quieres quitar la receta de ${meal} del ${day}?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        { 
          text: 'Quitar', 
          style: 'destructive',
          onPress: () => setMenu(p => ({...p, [day]: {...p[day], [meal]: null}}))
        }
      ]
    );
  };

  /* ---------- Nuevo: Limpiar todo el menú ---------- */
  const clearWholeMenu = () => {
    if (!hasRecipes()) {
      Alert.alert('Menú vacío', 'El menú ya está vacío');
      return;
    }

    Alert.alert(
      'Limpiar menú completo',
      '¿Seguro que quieres eliminar todas las recetas del menú semanal?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Limpiar todo',
          style: 'destructive',
          onPress: () => {
            setMenu(createEmptyMenu());
          }
        }
      ]
    );
  };

  /* ---------- Verificar si hay recetas ---------- */
  const hasRecipes = () => {
    return Object.values(menu).some(dayObj => dayObj.comida || dayObj.cena);
  };

  /* ---------- autocompletar mejorado ---------- */
  const autocomplete = () => {
    if (recipes.length === 0) {
      Alert.alert('Sin recetas', 'Necesitas tener recetas guardadas para autocompletar');
      return;
    }

    if (hasRecipes()) {
      Alert.alert(
        'Autocompletar menú',
        'Esto reemplazará todas las recetas actuales del menú. ¿Continuar?',
        [
          { text: 'Cancelar', style: 'cancel' },
          {
            text: 'Continuar',
            style: 'destructive',
            onPress: () => performAutocomplete()
          }
        ]
      );
    } else {
      performAutocomplete();
    }
  };

  const performAutocomplete = () => {
    setIsAutocompleting(true);
    
    Animated.loop(
      Animated.timing(autocompleteAnim, {
        toValue: 1,
        duration: 1000,
        useNativeDriver: true,
      })
    ).start();

    setTimeout(() => {
      const poolCo = [...recipes.filter(r => r.mealType !== 'cena')];
      const poolCe = [...recipes.filter(r => r.mealType !== 'comida')];
      const used = new Set<string>();
      
      const pick = (pool: Recipe[]) => {
        const available = pool.filter(r => !used.has(r.id));
        if (available.length === 0) return null;
        const selected = available[Math.floor(Math.random() * available.length)];
        used.add(selected.id);
        return selected;
      };

      const next: MenuData = {};
      DAYS.forEach(d => {
        next[d] = {
          comida: pick(poolCo) || null,
          cena: pick(poolCe) || null
        };
      });
      
      setMenu(next);
      setIsAutocompleting(false);
      autocompleteAnim.stopAnimation();
      autocompleteAnim.setValue(0);
    }, 1500);
  };

  /* ---------- construir lista compra mejorada ---------- */
  const buildShopping = (): Section => {
    const map: Record<string, ShoppingItem> = {};
    let recipeCount = 0;

    Object.values(menu).forEach(dayObj => {
      MEALS.forEach(m => {
        const recipe = dayObj[m];
        if (recipe?.ingredients) {
          recipeCount++;
          recipe.ingredients.forEach(ing => {
            const k = `${ing.name.toLowerCase().trim()}|${ing.unit.toLowerCase().trim()}`;
            if (!map[k]) {
              map[k] = {
                id: k,
                name: ing.name,
                unit: ing.unit,
                quantity: 0
              };
            }
            map[k].quantity += parseFloat(ing.quantity) || 0;
          });
        }
      });
    });

    return {
      title: 'Menú Semanal',
      data: Object.values(map)
    };
  };

  const sendToShopping = useCallback(async () => {
    const section = buildShopping();

    try {
      const raw = await AsyncStorage.getItem(SHOPPING_STORAGE_KEY);
      let prev: Section[] = raw ? JSON.parse(raw) : [];
      
      // Reemplazar la sección del menú semanal si existe
      prev = prev.filter(s => s.title !== 'Menú Semanal');
      prev.push(section);
      
      await AsyncStorage.setItem(SHOPPING_STORAGE_KEY, JSON.stringify(prev));
      
      // Navegar directamente sin confirmación
      nav.navigate('ShoppingList', { sections: prev });
    } catch(e) {
      console.error('Error al guardar lista:', e);
      Alert.alert('Error', 'No se pudo actualizar la lista de compra');
    }
  }, [menu, nav]);

  /* ---------- exportar PDF mejorado ---------- */
  const exportPDF = async () => {
    if (!hasRecipes()) {
      Alert.alert('Menú vacío', 'Agrega algunas recetas al menú primero');
      return;
    }

    const rows = DAYS.map(d =>
      `<tr>
        <td style="font-weight:bold;background:#f0f0f0;padding:10px">${d}</td>
        <td style="padding:10px">${menu[d].comida?.title || '<em style="color:#999">Sin asignar</em>'}</td>
        <td style="padding:10px">${menu[d].cena?.title || '<em style="color:#999">Sin asignar</em>'}</td>
      </tr>`
    ).join('');

    const html = `
      <html>
        <head>
          <style>
            body { font-family: Arial, sans-serif; margin: 20px; }
            h2 { color: #4A3A2A; text-align: center; margin-bottom: 30px; }
            table { width: 100%; border-collapse: collapse; margin-top: 20px; }
            th { background: #C8D636; color: #4A3A2A; padding: 12px; font-weight: bold; }
            td { border: 1px solid #ddd; padding: 10px; }
            em { color: #999; font-style: italic; }
            .footer { margin-top: 30px; text-align: center; color: #666; font-size: 12px; }
          </style>
        </head>
        <body>
          <h2>🍽️ Menú Semanal</h2>
          <table>
            <thead>
              <tr><th>Día</th><th>Comida</th><th>Cena</th></tr>
            </thead>
            <tbody>${rows}</tbody>
          </table>
          <div class="footer">
            Generado el ${new Date().toLocaleDateString('es-ES')} desde tu app de recetas
          </div>
        </body>
      </html>
    `;

    try {
      const {uri} = await Print.printToFileAsync({html});
      await Sharing.shareAsync(uri, { 
        mimeType: 'application/pdf',
        dialogTitle: 'Compartir menú semanal'
      });
    } catch(e) {
      console.error(e);
      Alert.alert('Error', 'No se pudo generar el PDF');
    }
  };

  const spinRotation = autocompleteAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  /* ---------------- render ---------------- */
  return (
    <SafeAreaView style={styles.container}>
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
          {/* Controles superiores */}
          <View style={styles.topControls}>
            <Pressable 
              style={[styles.controlBtn, styles.autocompleteBtn, isAutocompleting && styles.autocompleteBtnLoading]}
              onPress={autocomplete}
              disabled={isAutocompleting || recipes.length === 0}
            >
              {isAutocompleting ? (
                <Animated.View style={{ transform: [{ rotate: spinRotation }] }}>
                  <Ionicons name="refresh" size={18} color={ui.cream} />
                </Animated.View>
              ) : (
                <Ionicons name="shuffle" size={18} color={ui.cream} />
              )}
              <Text style={styles.controlBtnText}>
                {isAutocompleting ? 'Generando...' : 'Autocompletar'}
              </Text>
            </Pressable>

            <Pressable 
              style={[styles.controlBtn, styles.clearBtn]}
              onPress={clearWholeMenu}
            >
              <Ionicons name="trash" size={18} color={ui.cream} />
              <Text style={styles.controlBtnText}>Limpiar</Text>
            </Pressable>
          </View>

          <ScrollView 
            style={styles.scrollContent} 
            contentContainerStyle={styles.scrollContainer}
            showsVerticalScrollIndicator={false}
          >
            {/* Header de la tabla */}
            <View style={styles.tableHeader}>
              <View style={styles.dayHeaderCell} />
              {MEALS.map(meal => (
                <View key={meal} style={styles.mealHeaderCell}>
                  <Ionicons 
                    name={meal === 'comida' ? 'sunny' : 'moon'} 
                    size={18} 
                    color={ui.brown} 
                  />
                  <Text style={styles.mealHeaderText}>
                    {meal.charAt(0).toUpperCase() + meal.slice(1)}
                  </Text>
                </View>
              ))}
            </View>

            {/* Filas de días */}
            {DAYS.map(day => (
              <View key={day} style={styles.dayRow}>
                <View style={styles.dayLabelCell}>
                  <Text style={styles.dayLabelText}>{day}</Text>
                </View>
                
                {MEALS.map(meal => {
                  const recipe = menu[day][meal];
                  return (
                    <View key={`${day}-${meal}`} style={styles.mealCellContainer}>
                      <Pressable
                        style={[styles.mealCell, recipe && styles.mealCellFilled]}
                        onPress={() => {
                          setSelDay(day);
                          setSelMeal(meal);
                          setModal(true);
                        }}
                      >
                        {recipe ? (
                          <>
                            {imgSrc(recipe.image) ? (
                              <Image source={imgSrc(recipe.image)!} style={styles.mealImage} />
                            ) : (
                              <View style={styles.mealImagePlaceholder}>
                                <Ionicons name="image-outline" size={24} color={ui.brown} opacity={0.3} />
                              </View>
                            )}
                            <Text style={styles.mealTitle} numberOfLines={2}>
                              {recipe.title}
                            </Text>
                            <View style={styles.mealMeta}>
                              <Ionicons name="time" size={12} color={ui.brownSoft} />
                              <Text style={styles.mealTime}>{recipe.time}min</Text>
                            </View>
                          </>
                        ) : (
                          <View style={styles.emptyMealCell}>
                            <Ionicons name="add" size={32} color={ui.brown} opacity={0.4} />
                            <Text style={styles.addText}>Agregar</Text>
                          </View>
                        )}
                      </Pressable>
                      
                      {/* Botón para quitar receta */}
                      {recipe && (
                        <Pressable
                          style={styles.removeBtn}
                          onPress={() => clearSlot(day, meal)}
                        >
                          <Ionicons name="close" size={16} color={ui.brown} />
                        </Pressable>
                      )}
                    </View>
                  );
                })}
              </View>
            ))}
          </ScrollView>

          {/* Botones inferiores */}
          <View style={styles.bottomControls}>
            <Pressable style={styles.bottomBtn} onPress={sendToShopping}>
              <Ionicons name="list" size={20} color={ui.brown} />
              <Text style={styles.bottomBtnText}>Lista de compra</Text>
            </Pressable>
            
            <Pressable style={styles.bottomBtn} onPress={exportPDF}>
              <Ionicons name="document-text" size={20} color={ui.brown} />
              <Text style={styles.bottomBtnText}>Exportar PDF</Text>
            </Pressable>
          </View>
        </LinearGradient>
      </Animated.View>

      {/* Modal de selección */}
      <Modal visible={modalVisible} animationType="slide" presentationStyle="pageSheet">
        <SafeAreaView style={styles.modalContainer}>
          <LinearGradient
            colors={[ui.limeHi, ui.limeLo]}
            start={{ x: 0.1, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.modalGradient}
          >
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                Receta para {selDay}
              </Text>
              <View style={styles.modalMealBadge}>
                <Ionicons 
                  name={selMeal === 'comida' ? 'sunny' : 'moon'} 
                  size={16} 
                  color={ui.brown} 
                />
                <Text style={styles.modalMealText}>
                  {selMeal.charAt(0).toUpperCase() + selMeal.slice(1)}
                </Text>
              </View>
            </View>

            <View style={styles.searchContainer}>
              <Ionicons name="search" size={20} color={ui.brownSoft} />
              <TextInput
                style={styles.searchInput}
                placeholder="Buscar recetas..."
                placeholderTextColor={ui.brownSoft}
                value={search}
                onChangeText={setSearch}
              />
              {search.length > 0 && (
                <Pressable onPress={() => setSearch('')}>
                  <Ionicons name="close-circle" size={20} color={ui.brownSoft} />
                </Pressable>
              )}
            </View>

            <FlatList
              data={recipes.filter(r => r.title.toLowerCase().includes(search.toLowerCase()))}
              keyExtractor={item => item.id}
              style={styles.recipesList}
              contentContainerStyle={styles.recipesListContent}
              renderItem={({ item }) => (
                <Pressable
                  style={styles.recipeItem}
                  onPress={() => assignRecipe(selDay, selMeal, item)}
                >
                  {imgSrc(item.image) ? (
                    <Image source={imgSrc(item.image)!} style={styles.recipeThumb} />
                  ) : (
                    <View style={styles.recipeThumbPlaceholder}>
                      <Ionicons name="image-outline" size={24} color={ui.brown} opacity={0.3} />
                    </View>
                  )}
                  <View style={styles.recipeItemInfo}>
                    <Text style={styles.recipeItemTitle}>{item.title}</Text>
                    <View style={styles.recipeItemMeta}>
                      <Ionicons name="time" size={14} color={ui.brownSoft} />
                      <Text style={styles.recipeItemTime}>{item.time} min</Text>
                      {item.categories && item.categories.length > 0 && (
                        <>
                          <Text style={styles.separator}>•</Text>
                          <Text style={styles.recipeItemCategory}>{item.categories[0]}</Text>
                        </>
                      )}
                    </View>
                  </View>
                  <Ionicons name="chevron-forward" size={20} color={ui.brownSoft} />
                </Pressable>
              )}
              ListEmptyComponent={
                <View style={styles.emptyState}>
                  <Ionicons name="search" size={48} color={ui.brown} opacity={0.3} />
                  <Text style={styles.emptyStateText}>
                    {search ? 'No se encontraron recetas' : 'No hay recetas disponibles'}
                  </Text>
                </View>
              }
            />

            <Pressable style={styles.closeModalBtn} onPress={() => setModal(false)}>
              <Text style={styles.closeModalBtnText}>Cerrar</Text>
            </Pressable>
          </LinearGradient>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: ui.bgGray,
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
    paddingTop: 20,

  },

  /* Controles superiores */
  topControls: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingBottom: 15,
    gap: 12,
  },
  controlBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 20,
    gap: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.15,
    shadowRadius: 6,
    elevation: 4,
  },
  autocompleteBtn: {
    backgroundColor: ui.brown,
  },
  autocompleteBtnLoading: {
    opacity: 0.8,
  },
  clearBtn: {
    backgroundColor: '#dc3545',
  },
  controlBtnText: {
    color: ui.cream,
    fontSize: 14,
    fontWeight: '600',
  },

  scrollContent: {
    flex: 1,
  },
  scrollContainer: {
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  tableHeader: {
    flexDirection: 'row',
    marginBottom: 15,
    paddingHorizontal: 4,
  },
  dayHeaderCell: {
    width: 80,
  },
  mealHeaderCell: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: ui.cream,
    marginHorizontal: 4,
    paddingVertical: 12,
    borderRadius: 15,
    gap: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  mealHeaderText: {
    fontSize: 14,
    fontWeight: '600',
    color: ui.brown,
  },
  dayRow: {
    flexDirection: 'row',
    marginBottom: 12,
    alignItems: 'center',
  },
  dayLabelCell: {
    width: 80,
    paddingRight: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayLabelText: {
    fontSize: 15,
    fontWeight: '800',
    color: ui.brown,
  },
  mealCellContainer: {
    flex: 1,
    marginHorizontal: 4,
    position: 'relative',
  },
  mealCell: {
    backgroundColor: ui.cream,
    borderRadius: 20,
    padding: 12,
    minHeight: 120,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 4,
  },
  mealCellFilled: {
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 6,
  },
  mealImage: {
    width: '100%',
    height: 60,
    borderRadius: 12,
    marginBottom: 8,
  },
  mealImagePlaceholder: {
    width: '100%',
    height: 60,
    borderRadius: 12,
    backgroundColor: '#e0e0e0',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  mealTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: ui.brown,
    marginBottom: 6,
    lineHeight: 16,
  },
  mealMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  mealTime: {
    fontSize: 11,
    color: ui.brownSoft,
    fontWeight: '500',
  },
  emptyMealCell: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  addText: {
    fontSize: 13,
    color: ui.brown,
    opacity: 0.6,
    fontWeight: '500',
  },
  removeBtn: {
    position: 'absolute',
    top: -6,
    right: -6,
    backgroundColor: ui.lime,
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 3,
  },
  bottomControls: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingVertical: 20,
    gap: 15,
    borderTopWidth: 1,
    borderTopColor: 'rgba(74, 58, 42, 0.1)',
  },
  bottomBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: ui.cream,
    paddingVertical: 14,
    borderRadius: 20,
    gap: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.15,
    shadowRadius: 6,
    elevation: 4,
    position: 'relative',
  },
  bottomBtnText: {
    fontSize: 14,
    fontWeight: '600',
    color: ui.brown,
  },
  badge: {
    position: 'absolute',
    top: -6,
    right: -6,
    backgroundColor: '#dc3545',
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  badgeText: {
    color: 'white',
    fontSize: 11,
    fontWeight: '700',
  },
  
  // Modal styles
  modalContainer: {
    flex: 1,
    backgroundColor: ui.bgGray,
  },
  modalGradient: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 20,
  },
  modalHeader: {
    alignItems: 'center',
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: ui.brown,
    marginBottom: 8,
  },
  modalMealBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: ui.cream,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 15,
    gap: 6,
  },
  modalMealText: {
    fontSize: 14,
    fontWeight: '600',
    color: ui.brown,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: ui.cream,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 20,
    marginBottom: 20,
    gap: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: ui.brown,
  },
  recipesList: {
    flex: 1,
  },
  recipesListContent: {
    paddingBottom: 20,
  },
  recipeItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: ui.cream,
    padding: 16,
    borderRadius: 20,
    marginBottom: 12,
    gap: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 4,
  },
  recipeThumb: {
    width: 60,
    height: 60,
    borderRadius: 12,
  },
  recipeThumbPlaceholder: {
    width: 60,
    height: 60,
    borderRadius: 12,
    backgroundColor: '#e0e0e0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  recipeItemInfo: {
    flex: 1,
  },
  recipeItemTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: ui.brown,
    marginBottom: 4,
    lineHeight: 20,
  },
  recipeItemMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  recipeItemTime: {
    fontSize: 13,
    color: ui.brownSoft,
    fontWeight: '500',
  },
  separator: {
    fontSize: 13,
    color: ui.brownSoft,
    opacity: 0.5,
  },
  recipeItemCategory: {
    fontSize: 13,
    color: ui.brownSoft,
    fontWeight: '500',
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
    gap: 16,
  },
  emptyStateText: {
    fontSize: 16,
    color: ui.brownSoft,
    textAlign: 'center',
    opacity: 0.8,
  },
  closeModalBtn: {
    backgroundColor: ui.brown,
    paddingVertical: 16,
    paddingHorizontal: 32,
    borderRadius: 25,
    alignItems: 'center',
    marginTop: 20,
    marginBottom: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 6,
  },
  closeModalBtnText: {
    fontSize: 16,
    fontWeight: '600',
    color: ui.cream,
  },
});