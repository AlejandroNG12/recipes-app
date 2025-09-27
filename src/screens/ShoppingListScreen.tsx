import React, { useEffect, useState, useCallback, useRef } from 'react';
import {
  Platform,
  View,
  Text,
  TextInput,
  Alert,
  Pressable,
  StyleSheet,
  FlatList,
  KeyboardAvoidingView,
  Animated,
  ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context'
import AsyncStorage from '@react-native-async-storage/async-storage';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useFonts, LuckiestGuy_400Regular } from '@expo-google-fonts/luckiest-guy';
import * as SplashScreen from 'expo-splash-screen';
import { useAndroidBackGoBack } from '../hooks/useAndroidBackGoBack';
/* ---------- Tipos ---------- */
export interface ShoppingItem {
  id: string;
  name: string;
  quantity: number;
  unit: string;
  checked?: boolean;
}
export interface Section {
  title: string;
  data: ShoppingItem[];
}

type Props = NativeStackScreenProps<RootStackParamList, 'ShoppingList'>;

/* ---------- Paleta unificada ---------- */
const ui = {
  bgGray: '#F5F5F5',
  limeHi: '#D6E14B',
  limeLo: '#C3D236',
  lime: '#C8D636',
  cream: '#F8F6E8',
  creamPressed: '#F1EEDC',
  brown: '#4A3A2A',
  brownSoft: '#5B4A3A',
  success: '#28a745',
  danger: '#dc3545',
};

/* ---------- Storage ---------- */
const STORAGE_KEY = '@shopping_sections_v1';

/* ---------- Helpers storage ---------- */
const saveToStorage = async (sections: Section[]) => {
  try {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(sections));
  } catch (e) {
    console.error('Error guardando lista', e);
  }
};
const loadFromStorage = async (): Promise<Section[] | null> => {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Section[]) : null;
  } catch (e) {
    console.error('Error cargando lista', e);
    return null;
  }
};

/* ================================================== */
/*                     Componente                      */
/* ================================================== */
export default function ShoppingListScreen({ route }: Props) {
  useAndroidBackGoBack();
  const [fontsLoaded] = useFonts({ LuckiestGuy_400Regular });
  useEffect(() => {
    if (fontsLoaded) SplashScreen.hideAsync();
  }, [fontsLoaded]);

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;

  useEffect(() => {
    if (!fontsLoaded) return;
    
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 500, useNativeDriver: true }),
      Animated.timing(slideAnim, { toValue: 0, duration: 500, useNativeDriver: true }),
    ]).start();
  }, [fontsLoaded]);

  /* ---------- State ---------- */
  const initialFromParams = route.params?.sections ?? [];
  const [sections, setSections] = useState<Section[]>(initialFromParams);
  const [newSectionName, setNewSectionName] = useState('');
  const [isAddingSection, setIsAddingSection] = useState(false);

  /* ---------- Cargar / Guardar ---------- */
  useEffect(() => {
    (async () => {
      const saved = await loadFromStorage();
      if (saved) setSections(saved);
    })();
  }, []);

  useEffect(() => {
    saveToStorage(sections);
  }, [sections]);

  /* ---------- Computados: dividir en dos bloques ---------- */
  const menuSection: Section = sections.find(s => s.title === 'Menú Semanal') || {
    title: 'Menú Semanal',
    data: [],
  };
  const personalSections: Section[] = sections.filter(s => s.title !== 'Menú Semanal');

  /* ---------- Estadísticas ---------- */
  const getStats = (section: Section) => {
    const total = section.data.length;
    const checked = section.data.filter(item => item.checked).length;
    return { total, checked, progress: total > 0 ? (checked / total) * 100 : 0 };
  };

  /* ---------- Acciones ---------- */
  const addSection = () => {
    const title = newSectionName.trim();
    if (!title) {
      Alert.alert('Error', 'El nombre de la lista es obligatorio');
      return;
    }
    if (sections.some(s => s.title.toLowerCase() === title.toLowerCase())) {
      Alert.alert('Error', 'Ya existe una lista con ese nombre');
      return;
    }
    
    setIsAddingSection(true);
    setTimeout(() => {
      setSections(prev => [...prev, { title, data: [] }]);
      setNewSectionName('');
      setIsAddingSection(false);
    }, 300);
  };

  const addItem = (secIdx: number) => {
    if (Platform.OS === 'ios') {
      // @ts-ignore - prompt es solo iOS
      Alert.prompt(
        'Nuevo producto', 
        'Nombre del producto', 
        [
          { text: 'Cancelar', style: 'cancel' },
          { 
            text: 'Añadir', 
            onPress: (name?: string) => {
              const n = name?.trim();
              if (!n) return;
              setSections(prev => {
                const copy = prev.map(s => ({ ...s, data: [...s.data] }));
                copy[secIdx].data.push({
                  id: Date.now().toString(),
                  name: n,
                  quantity: 1,
                  unit: '',
                  checked: false,
                });
                return copy;
              });
            }
          }
        ]
      );
    } else {
      // Fallback Android: agrega ítem vacío editable
      setSections(prev => {
        const copy = prev.map(s => ({ ...s, data: [...s.data] }));
        copy[secIdx].data.push({
          id: Date.now().toString(),
          name: '',
          quantity: 1,
          unit: '',
          checked: false,
        });
        return copy;
      });
    }
  };

  const updateItem = (
    secIdx: number,
    itemIdx: number,
    field: keyof ShoppingItem,
    value: string | boolean
  ) => {
    setSections(prev => {
      const copy = prev.map(s => ({ ...s, data: [...s.data] }));
      if (field === 'quantity') {
        copy[secIdx].data[itemIdx][field] = parseFloat(value as string) || 0;
      } else {
        // @ts-ignore
        copy[secIdx].data[itemIdx][field] = value;
      }
      return copy;
    });
  };

  const toggleItem = (secIdx: number, itemIdx: number) => {
    const currentValue = sections[secIdx].data[itemIdx].checked;
    updateItem(secIdx, itemIdx, 'checked', !currentValue);
  };

  const removeItem = (secIdx: number, itemIdx: number) => {
    const item = sections[secIdx].data[itemIdx];
    Alert.alert(
      'Eliminar producto',
      `¿Seguro que quieres eliminar "${item.name || 'este producto'}"?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: () => setSections(prev => {
            const copy = prev.map(s => ({ ...s, data: [...s.data] }));
            copy[secIdx].data.splice(itemIdx, 1);
            return copy;
          }),
        },
      ]
    );
  };

  const removeSection = (secIdx: number) => {
    const section = sections[secIdx];
    const hasItems = section.data.length > 0;
    
    Alert.alert(
      'Eliminar lista',
      hasItems 
        ? `¿Seguro que quieres eliminar "${section.title}"? Se perderán ${section.data.length} productos.`
        : `¿Seguro que quieres eliminar "${section.title}"?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: () => setSections(prev => prev.filter((_, i) => i !== secIdx)),
        },
      ]
    );
  };

  const clearCompleted = (secIdx: number) => {
    const section = sections[secIdx];
    const completedCount = section.data.filter(item => item.checked).length;
    
    if (completedCount === 0) {
      Alert.alert('Sin productos completados', 'No hay productos marcados para eliminar');
      return;
    }

    Alert.alert(
      'Limpiar completados',
      `¿Eliminar los ${completedCount} productos marcados como completados?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Limpiar',
          style: 'destructive',
          onPress: () => setSections(prev => {
            const copy = prev.map(s => ({ ...s, data: [...s.data] }));
            copy[secIdx].data = copy[secIdx].data.filter(item => !item.checked);
            return copy;
          }),
        },
      ]
    );
  };

  /* ---------- UI helpers ---------- */
  const ProgressBar = ({ progress, total, checked }: { progress: number, total: number, checked: number }) => (
    <View style={styles.progressContainer}>
      <View style={styles.progressBar}>
        <View style={[styles.progressFill, { width: `${progress}%` }]} />
      </View>
      <Text style={styles.progressText}>
        {checked}/{total} {total === 1 ? 'producto' : 'productos'}
      </Text>
    </View>
  );

  const SectionCard = ({
    section,
    secIdx,
    allowDelete = true,
  }: {
    section: Section;
    secIdx: number;
    allowDelete?: boolean;
  }) => {
    const stats = getStats(section);
    const isMenuSection = section.title === 'Menú Semanal';
    
    return (
      <View style={styles.sectionCard}>
        <View style={styles.sectionHeader}>
          <View style={styles.sectionHeaderTop}>
            <View style={styles.sectionHeaderLeft}>
              <View style={styles.sectionIcon}>
                <Ionicons
                  name={isMenuSection ? 'restaurant' : 'cart'}
                  size={20}
                  color={ui.brown}
                />
              </View>
              <View style={styles.sectionTitleContainer}>
                <Text style={styles.sectionTitle}>{section.title}</Text>
                {stats.total > 0 && <ProgressBar {...stats} />}
              </View>
            </View>
            
            <View style={styles.sectionHeaderRight}>
              <Pressable 
                style={[styles.actionBtn, styles.addBtn]} 
                onPress={() => addItem(secIdx)}
              >
                <Ionicons name="add" size={18} color={ui.brown} />
              </Pressable>
              
              {stats.checked > 0 && (
                <Pressable 
                  style={[styles.actionBtn, styles.clearBtn]} 
                  onPress={() => clearCompleted(secIdx)}
                >
                  <Ionicons name="checkmark-done" size={16} color={ui.success} />
                </Pressable>
              )}
              
              {allowDelete && (
                <Pressable
                  // ✨ sin sombra y 100% redondo
                  style={[styles.actionBtn, styles.deleteBtnNoShadow]} 
                  onPress={() => removeSection(secIdx)}
                >
                  <Ionicons name="trash" size={16} color={ui.danger} />
                </Pressable>
              )}
            </View>
          </View>
        </View>

        {section.data.length === 0 ? (
          <View style={styles.emptyBox}>
            <Ionicons 
              name={isMenuSection ? "restaurant-outline" : "cart-outline"} 
              size={32} 
              color={ui.brown} 
              opacity={0.3}
            />
            <Text style={styles.emptyText}>
              {isMenuSection 
                ? 'Los ingredientes del menú aparecerán aquí' 
                : 'Añade productos a esta lista'
              }
            </Text>
          </View>
        ) : (
          <FlatList
            data={section.data}
            keyExtractor={it => it.id}
            renderItem={({ item, index }) => (
              <View style={[styles.itemRow, item.checked && styles.itemRowChecked]}>
                <Pressable
                  style={styles.checkbox}
                  onPress={() => toggleItem(secIdx, index)}
                >
                  <View style={[
                    styles.checkboxInner,
                    item.checked && styles.checkboxChecked
                  ]}>
                    {item.checked && (
                      <Ionicons name="checkmark" size={14} color="white" />
                    )}
                  </View>
                </Pressable>
                
                <TextInput
                  placeholder="Producto"
                  placeholderTextColor={ui.brownSoft}
                  style={[
                    styles.itemInput, 
                    styles.itemName,
                    item.checked && styles.itemInputChecked
                  ]}
                  value={item.name}
                  onChangeText={t => updateItem(secIdx, index, 'name', t)}
                  editable={!item.checked}
                />
                
                <TextInput
                  placeholder="Cant."
                  placeholderTextColor={ui.brownSoft}
                  style={[
                    styles.itemInput, 
                    styles.itemQty,
                    item.checked && styles.itemInputChecked
                  ]}
                  value={String(item.quantity || '')}
                  keyboardType="numeric"
                  onChangeText={t => updateItem(secIdx, index, 'quantity', t)}
                  editable={!item.checked}
                />

                {/* ✨ Se eliminó el campo de Unidad para que solo se vea Cantidad */}
                {/* (seguimos guardando 'unit' en el estado para compatibilidad, pero no se muestra) */}

                <Pressable
                  style={styles.removeIconBtn}
                  onPress={() => removeItem(secIdx, index)}
                >
                  <Ionicons name="close-circle" size={20} color={ui.danger} />
                </Pressable>
              </View>
            )}
            ItemSeparatorComponent={() => <View style={{ height: 8 }} />}
            ListFooterComponent={<View style={{ height: 8 }} />}
            scrollEnabled={false}
          />
        )}
      </View>
    );
  };

  /* ---------- Render ---------- */
  return (
    <SafeAreaView style={styles.wrapper}>
      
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
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            style={{ flex: 1 }}
          >
            <ScrollView
              style={styles.scrollContent}
              contentContainerStyle={styles.scrollContainer}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
            >
              

              {/* Bloque 2: Mi lista personal */}
              <View style={[styles.blockHeader, { marginTop: 20 }]}>
                <View style={styles.blockHeaderInner}>
                  <Ionicons name="cart" size={18} color={ui.brown} />
                  <Text style={styles.blockHeaderText}>Mi lista personal</Text>
                </View>
              </View>

              {/* Añadir nueva sección personal */}
              <View style={styles.addSectionCard}>
                <View style={styles.addSectionHeader}>
                  <Ionicons name="add-circle" size={20} color={ui.brown} />
                  <Text style={styles.addSectionHeaderText}>Nueva lista</Text>
                </View>
                
                <View style={styles.addSectionRow}>
                  <View style={styles.addSectionField}>
                    <Ionicons name="pricetag" size={18} color={ui.brownSoft} />
                    <TextInput
                      placeholder="Ej: Mercadona, ..."
                      placeholderTextColor={ui.brownSoft}
                      style={[styles.addSectionInput, styles.inputVerticalCenter /* ✨ */]}
                      value={newSectionName}
                      onChangeText={setNewSectionName}
                      onSubmitEditing={addSection}
                    />
                  </View>
                  
                  <Pressable 
                    style={[
                      styles.addSectionBtn,
                      isAddingSection && styles.addSectionBtnLoading
                    ]} 
                    onPress={addSection}
                    disabled={isAddingSection || !newSectionName.trim()}
                  >
                    {isAddingSection ? (
                      <Animated.View style={{ transform: [{ rotate: '45deg' }] }}>
                        <Ionicons name="add" size={20} color={ui.brown} />
                      </Animated.View>
                    ) : (
                      <Ionicons name="add" size={20} color={ui.brown} />
                    )}
                  </Pressable>
                </View>
              </View>

              {personalSections.length === 0 ? (
                <View style={styles.emptyPersonal}>
                  <Ionicons name="list-outline" size={48} color={ui.brown} opacity={0.3} />
                  <Text style={styles.emptyPersonalTitle}>Aún no tienes listas personales</Text>
                  <Text style={styles.emptyPersonalSubtitle}>
                    Crea listas para organizar tus compras por tienda o categoría
                  </Text>
                </View>
              ) : (
                personalSections.map((s) => {
                  const secIdx = sections.findIndex(sec => sec.title === s.title);
                  return (
                    <SectionCard 
                      key={s.title} 
                      section={s} 
                      secIdx={secIdx} 
                      allowDelete 
                    />
                  );
                })
              )}

              <View style={{ height: 20 }} />
              {/* Bloque 1: Del menú semanal */}
              <View style={styles.blockHeader}>
                <View style={styles.blockHeaderInner}>
                  <Ionicons name="restaurant" size={18} color={ui.brown} />
                  <Text style={styles.blockHeaderText}>Del menú semanal</Text>
                </View>
              </View>
              
              <SectionCard
                section={menuSection}
                secIdx={
                  sections.findIndex(s => s.title === 'Menú Semanal') === -1
                    ? sections.length
                    : sections.findIndex(s => s.title === 'Menú Semanal')
                }
                allowDelete={false}
              />
            </ScrollView>
          </KeyboardAvoidingView>
        </LinearGradient>
      </Animated.View>
    </SafeAreaView>
  );
}

/* ================================================== */
/*                       Estilos                       */
/* ================================================== */
const styles = StyleSheet.create({
  wrapper: { 
    flex: 1, 
    backgroundColor: ui.bgGray 
  },
  /* Panel principal */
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
  },
  scrollContent: { 
    flex: 1 
  },
  scrollContainer: { 
    paddingHorizontal: 20, 
    paddingTop: 5, 
    paddingBottom: 20 
  },

  /* Encabezado de bloque */
  blockHeader: {
    marginBottom: 15,
    paddingHorizontal: 4,
  },
  blockHeaderInner: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: ui.cream,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 18,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  blockHeaderText: {
    fontSize: 16,
    fontWeight: '700',
    color: ui.brown,
  },

  /* Tarjeta de sección */
  sectionCard: {
    backgroundColor: ui.cream,
    borderRadius: 20,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 8,
    elevation: 6,
  },
  sectionHeader: {
    marginBottom: 12,
  },
  sectionHeaderTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  sectionHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    flex: 1,
  },
  sectionIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(200, 214, 54, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionTitleContainer: {
    flex: 1,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: ui.brown,
    marginBottom: 6,
  },
  sectionHeaderRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },

  /* Progress bar */
  progressContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  progressBar: {
    flex: 1,
    height: 6,
    backgroundColor: 'rgba(200, 214, 54, 0.3)',
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: ui.success,
    borderRadius: 3,
  },
  progressText: {
    fontSize: 12,
    color: ui.brownSoft,
    fontWeight: '600',
  },

  /* Action buttons (base) */
  actionBtn: {
    width: 36,
    height: 36,
    borderRadius: 18, // redondo
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 2,
  },
  addBtn: {
    backgroundColor: ui.lime,
  },
  clearBtn: {
    backgroundColor: 'rgba(40, 167, 69, 0.1)',
  },
  // ✨ Botón de eliminar sección SIN sombra (round garantizado)
  deleteBtnNoShadow: {
    backgroundColor: 'rgba(220, 53, 69, 0.12)',
    borderRadius: 18,
    // anula sombras/elevation del base:
    elevation: 0,
    shadowColor: 'transparent',
    shadowOpacity: 0,
    shadowRadius: 0,
    shadowOffset: { width: 0, height: 0 },
  },

  /* Checkbox */
  checkbox: {
    padding: 4,
  },
  checkboxInner: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: ui.lime,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'white',
  },
  checkboxChecked: {
    backgroundColor: ui.success,
    borderColor: ui.success,
  },

  /* Item row */
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: 'white',
    paddingHorizontal: 12,
    paddingVertical: 12,
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  itemRowChecked: {
    opacity: 0.6,
    backgroundColor: '#f8f9fa',
  },
  itemInput: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: '#e9ecef',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 15,
    color: ui.brown,
    textAlignVertical: 'center', // ✨ centra verticalmente (Android)
  },
  itemInputChecked: {
    textDecorationLine: 'line-through',
    color: ui.brownSoft,
    backgroundColor: 'transparent',
  },
  itemName: {
    flex: 2,
  },
  itemQty: {
    flex: 0.9, // ✨ un pelín más ancho al quitar "Unidad"
    textAlign: 'center',
  },
  // itemUnit eliminado del UI (se conserva el style si lo quieres reutilizar):
  itemUnit: {
    display: 'none', // ✨ por si alguna referencia queda, no se verá
  },
  removeIconBtn: {
    padding: 6,
    borderRadius: 12,
    backgroundColor: 'rgba(220, 53, 69, 0.1)',
  },

  /* Añadir sección */
  addSectionCard: {
    backgroundColor: ui.cream,
    borderRadius: 20,
    padding: 16,
    marginBottom: 16,
    borderWidth: 2,
    borderColor: 'rgba(200, 214, 54, 0.3)',
    borderStyle: 'dashed',
  },
  addSectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 12,
  },
  addSectionHeaderText: {
    fontSize: 16,
    fontWeight: '600',
    color: ui.brown,
  },
  addSectionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  addSectionField: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: 'white',
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: '#e9ecef',
  },
  addSectionInput: {
    flex: 1,
    fontSize: 15,
    color: ui.brown,
  },
  // ✨ reutilizable para centrar verticalmente inputs sueltos
  inputVerticalCenter: {
    textAlignVertical: 'center',
  },
  addSectionBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: ui.lime,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.15,
    shadowRadius: 6,
    elevation: 4,
  },
  addSectionBtnLoading: {
    opacity: 0.7,
  },

  /* Estados vacíos */
  emptyBox: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 32,
    gap: 12,
    backgroundColor: 'white',
    borderRadius: 16,
    borderWidth: 2,
    borderColor: '#f1f3f4',
    borderStyle: 'dashed',
  },
  emptyText: {
    color: ui.brownSoft,
    fontSize: 14,
    textAlign: 'center',
    opacity: 0.8,
  },
  emptyPersonal: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
    paddingHorizontal: 20,
    gap: 12,
  },
  emptyPersonalTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: ui.brown,
    textAlign: 'center',
  },
  emptyPersonalSubtitle: {
    fontSize: 14,
    color: ui.brownSoft,
    textAlign: 'center',
    opacity: 0.8,
    lineHeight: 20,
  },
});
