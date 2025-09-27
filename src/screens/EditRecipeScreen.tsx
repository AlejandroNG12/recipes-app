import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  Image,
  StyleSheet,
  Alert,
  ScrollView,
  ActivityIndicator,
  Pressable,
  Animated,
  Modal,
  FlatList,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context'
import * as ImagePicker from 'expo-image-picker';
import { useFonts, LuckiestGuy_400Regular } from '@expo-google-fonts/luckiest-guy';
import * as SplashScreen from 'expo-splash-screen';
import {
  getDownloadURL,
  ref,
  uploadBytesResumable,
  deleteObject,
} from 'firebase/storage';
import {
  doc,
  updateDoc,
} from 'firebase/firestore';
import { db, storage } from '../lib/firebase';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/index';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view';
import { useAndroidBackGoBack } from '../hooks/useAndroidBackGoBack';

type EditRecipeProps = NativeStackScreenProps<RootStackParamList, 'EditRecipe'>;

// Misma paleta que HomeScreen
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

type MealType = 'comida' | 'cena';

export default function EditRecipeScreen({ route, navigation }: EditRecipeProps) {
  useAndroidBackGoBack();

  /* ---------------- State ---------------- */
  const { recipe } = route.params;
  const [title, setTitle] = useState(recipe.title);
  const [categories, setCategories] = useState(recipe.categories.join(', '));
  const [time, setTime] = useState(String(recipe.time));
  const [imageUri, setImageUri] = useState<string | null>(
    typeof recipe.image === 'string' ? recipe.image : null
  );
  const [url, setUrl] = useState(recipe.url ?? '');
  const [uploading, setUploading] = useState(false);
  const [ingredients, setIngredients] = useState(recipe.ingredients ?? []);
  const [steps, setSteps] = useState(recipe.steps ?? []);

  // NUEVO: tipo de receta (comida/cena)
  const initialMealType = ((recipe as any).mealType as MealType) ?? 'comida';
  const [mealType, setMealType] = useState<MealType>(initialMealType);

  // Animaciones
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;

  const [fontsLoaded] = useFonts({ LuckiestGuy_400Regular });

  const titleOpacity = useRef(new Animated.Value(0)).current;
  const titleTranslate = useRef(new Animated.Value(-12)).current;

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
  });

  useEffect(() => {
    // Animación de entrada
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
  }, []);

  /* ---------------- Image Picker ---------------- */
  const pickImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permiso denegado', 'Necesitamos acceso a tus fotos');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.8,
    });
    if (!result.canceled && result.assets.length) {
      setImageUri(result.assets[0].uri);
    }
  };

  /* ---------------- Ingredient and Step Handlers ---------------- */
  const addIngredient = () =>
    setIngredients(prev => [...prev, { name: '', quantity: '', unit: 'g' }]);
  const updateIngredient = (idx: number, field: keyof typeof ingredients[0], val: string) => {
    const copy = [...ingredients];
    copy[idx][field] = val;
    setIngredients(copy);
  };
  const removeIngredient = (idx: number) =>
    setIngredients(prev => prev.filter((_, i) => i !== idx));

  /* ---------------- Step Handlers ---------------- */
  const addStep = () => setSteps(prev => [...prev, '']);
  const updateStep = (idx: number, val: string) => {
    const copy = [...steps];
    copy[idx] = val;
    setSteps(copy);
  };
  const removeStep = (idx: number) =>
    setSteps(prev => prev.filter((_, i) => i !== idx));

  /* ---------------- Helper to get storage path from URL ---------------- */
  const getStoragePath = (urlStr: string) => {
    try {
      return decodeURIComponent(urlStr.split('/o/')[1].split('?alt=media')[0]);
    } catch {
      return null;
    }
  };

  /* ---------------- Save Changes ---------------- */
  const handleSave = async () => {
    if (!title.trim()) {
      Alert.alert('Error', 'Título obligatorio');
      return;
    }
    let newImageUrl = typeof recipe.image === 'string' ? recipe.image : '';

    /* If imageUri is set, upload new image */
    if (imageUri && imageUri !== recipe.image) {
      try {
        setUploading(true);
        const oldPath = getStoragePath(recipe.image as string);
        if (oldPath) await deleteObject(ref(storage, oldPath));
        const blob = await (await fetch(imageUri)).blob();
        const filename = `img_${Date.now()}.jpg`;
        const storageRef = ref(storage, `recipes/${filename}`);
        await new Promise<void>((res, rej) =>
          uploadBytesResumable(storageRef, blob)
            .on('state_changed', null, rej, res)
        );
        newImageUrl = await getDownloadURL(storageRef);
      } catch (e) {
        Alert.alert('Error', 'No se pudo actualizar imagen');
        setUploading(false);
        return;
      }
    }

    /* --------- Update recipe in Firestore --------- */
    try {
      const docRef = doc(db, 'recipes', recipe.id);
      await updateDoc(docRef, {
        title: title.trim(),
        categories: categories.split(',').map(c => c.trim()).filter(Boolean),
        time: Number(time) || 0,
        image: newImageUrl,
        ingredients,
        steps,
        url: url.trim() || '',
        mealType, // <-- NUEVO CAMPO
      });

      navigation.replace('RecipeDetail', {
        recipe: {
          ...recipe,
          title: title.trim(),
          categories: categories.split(',').map(c=>c.trim()).filter(Boolean),
          time: Number(time) || 0,
          image: newImageUrl,
          ingredients,
          steps,
          url: url.trim() || '',
          mealType, // <-- devolverlo al detail
        } as any,
      });
    } catch (e) {
      Alert.alert('Error', 'No se pudo guardar los cambios');
    } finally {
      setUploading(false);
    }
  };

  /* ---------------- Render ---------------- */
  return (
    <SafeAreaView style={styles.container}>
      <Animated.View 
        style={[
          styles.panelShadow,
          { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }
        ]}
      >
        <LinearGradient
          colors={[ui.limeHi, ui.limeLo]}
          start={{ x: 0.1, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.panel}
        >
          <KeyboardAwareScrollView
            style={{ flex: 1 }}
            contentContainerStyle={{ paddingBottom: 40 }}
            enableOnAndroid={true}
            extraScrollHeight={80}
            keyboardShouldPersistTaps="handled"
          >
            <ScrollView 
              style={styles.scrollContent} 
              contentContainerStyle={styles.scrollContainer}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
            >
              {/* Información básica */}
              <View style={styles.section}>
                <View style={styles.sectionHeader}>
                  <Ionicons name="information-circle" size={24} color={ui.brown} />
                  <Text style={styles.sectionTitle}>Información básica</Text>
                </View>
                <View style={styles.sectionContent}>
                  <StyledInput
                    value={title}
                    onChangeText={setTitle}
                    placeholder="Título de la receta"
                    icon="restaurant"
                  />
                  <StyledInput
                    value={categories}
                    onChangeText={setCategories}
                    placeholder="Categorías (separadas por coma)"
                    icon="pricetag"
                  />
                  <StyledInput
                    value={time}
                    onChangeText={setTime}
                    placeholder="Tiempo en minutos"
                    keyboardType="numeric"
                    icon="time"
                  />
                  <StyledInput
                    value={url}
                    onChangeText={setUrl}
                    placeholder="Enlace del tutorial (opcional)"
                    autoCapitalize="none"
                    icon="link"
                  />

                  {/* NUEVO: selector de tipo de receta */}
                  <View style={{ marginTop: 6 }}>
                    <Text style={styles.labelSmall}>Tipo de receta</Text>
                    <MealTypeToggle value={mealType} onChange={setMealType} />
                  </View>
                </View>
              </View>

              {/* Imagen */}
              <View style={styles.section}>
                <View style={styles.sectionHeader}>
                  <Ionicons name="camera" size={24} color={ui.brown} />
                  <Text style={styles.sectionTitle}>Imagen</Text>
                </View>
                <Pressable style={styles.imageContainer} onPress={pickImage}>
                  {imageUri ? (
                    <View style={styles.imageWrapper}>
                      <Image source={{ uri: imageUri }} style={styles.imagePreview} />
                      <View style={styles.imageOverlay}>
                        <Ionicons name="camera" size={32} color="white" />
                        <Text style={styles.imageOverlayText}>Cambiar foto</Text>
                      </View>
                    </View>
                  ) : (
                    <View style={styles.imagePlaceholder}>
                      <Ionicons name="camera" size={48} color={ui.brown} opacity={0.3} />
                      <Text style={styles.placeholderText}>Tocar para añadir imagen</Text>
                    </View>
                  )}
                </Pressable>
              </View>

              {/* Ingredientes */}
              <View style={styles.section}>
                <View style={styles.sectionHeader}>
                  <Ionicons name="list" size={24} color={ui.brown} />
                  <Text style={styles.sectionTitle}>Ingredientes</Text>
                  <ActionButton icon="add" onPress={addIngredient} size="small" />
                </View>
                <View style={styles.sectionContent}>
                  {ingredients.map((ing, idx) => (
                    <View key={idx} style={styles.ingredientRow}>
                      <View style={styles.ingredientInputs}>
                        <TextInput
                          placeholder="Ingrediente"
                          value={ing.name}
                          onChangeText={t => updateIngredient(idx, 'name', t)}
                          style={[styles.input, styles.ingredientNameInput]}
                          placeholderTextColor={ui.brownSoft}
                        />
                        <TextInput
                          placeholder="Cant."
                          value={ing.quantity}
                          keyboardType="numeric"
                          onChangeText={t => updateIngredient(idx, 'quantity', t)}
                          style={[styles.input, styles.quantityInput]}
                          placeholderTextColor={ui.brownSoft}
                        />
                        <View style={styles.pickerWrapper}>
                          <UnitSelect
                            value={ing.unit}
                            onChange={(v) => updateIngredient(idx, 'unit', v)}
                          />
                        </View>
                      </View>
                      <ActionButton 
                        icon="trash" 
                        onPress={() => removeIngredient(idx)} 
                        size="small"
                        variant="danger"
                      />
                    </View>
                  ))}
                </View>
              </View>

              {/* Pasos */}
              <View style={styles.section}>
                <View style={styles.sectionHeader}>
                  <Ionicons name="checkmark-done" size={24} color={ui.brown} />
                  <Text style={styles.sectionTitle}>Pasos de preparación</Text>
                  <ActionButton icon="add" onPress={addStep} size="small" />
                </View>
                <View style={styles.sectionContent}>
                  {steps.map((step, idx) => (
                    <View key={idx} style={styles.stepRow}>
                      <View style={styles.stepNumber}>
                        <Text style={styles.stepNumberText}>{idx + 1}</Text>
                      </View>
                      <TextInput
                        placeholder="Describe este paso de la receta..."
                        value={step}
                        onChangeText={t => updateStep(idx, t)}
                        style={[styles.input, styles.stepInput]}
                        multiline
                        placeholderTextColor={ui.brownSoft}
                      />
                      <ActionButton 
                        icon="trash" 
                        onPress={() => removeStep(idx)} 
                        size="small"
                        variant="danger"
                      />
                    </View>
                  ))}
                </View>
              </View>

              {/* Espacio para botón flotante */}
              <View style={styles.bottomSpacer} />
            </ScrollView>

            {/* Botón flotante para guardar */}
            <View style={styles.floatingButtonContainer}>
              {uploading ? (
                <View style={styles.loadingContainer}>
                  <ActivityIndicator size="large" color={ui.brown} />
                  <Text style={styles.loadingText}>Guardando cambios...</Text>
                </View>
              ) : (
                <Pressable style={styles.saveButton} onPress={handleSave}>
                  <LinearGradient
                    colors={[ui.cream, '#F0EDD8']}
                    style={styles.saveButtonGradient}
                  >
                    <Ionicons name="checkmark-circle" size={24} color={ui.brown} />
                    <Text style={styles.saveButtonText}>Guardar cambios</Text>
                  </LinearGradient>
                </Pressable>
              )}
            </View>
          </KeyboardAwareScrollView>
        </LinearGradient>
      </Animated.View>
    </SafeAreaView>
  );
}

/* ------------ NUEVO: MealTypeToggle ------------ */
function MealTypeToggle({
  value,
  onChange,
}: {
  value: MealType;
  onChange: (val: MealType) => void;
}) {
  return (
    <View style={styles.segmentOuter}>
      <Pressable
        onPress={() => onChange('comida')}
        style={[
          styles.segmentItem,
          value === 'comida' && styles.segmentItemActive,
        ]}
      >
        <Ionicons
          name="sunny"
          size={16}
          color={value === 'comida' ? ui.brown : ui.brownSoft}
          style={{ marginRight: 6 }}
        />
        <Text
          style={[
            styles.segmentItemText,
            value === 'comida' && styles.segmentItemTextActive,
          ]}
        >
          Comida
        </Text>
      </Pressable>

      <Pressable
        onPress={() => onChange('cena')}
        style={[
          styles.segmentItem,
          value === 'cena' && styles.segmentItemActive,
        ]}
      >
        <Ionicons
          name="moon"
          size={16}
          color={value === 'cena' ? ui.brown : ui.brownSoft}
          style={{ marginRight: 6 }}
        />
        <Text
          style={[
            styles.segmentItemText,
            value === 'cena' && styles.segmentItemTextActive,
          ]}
        >
          Cena
        </Text>
      </Pressable>
    </View>
  );
}

/* ------------ UnitSelect (tu selector de unidades) ------------ */
const UNITS = ['g', 'ml', 'taza', 'pieza', 'cdta', 'cda'] as const;

function UnitSelect({
  value,
  onChange,
  options = UNITS as readonly string[],
  label = 'Unidad',
}: {
  value: string;
  onChange: (val: string) => void;
  options?: readonly string[];
  label?: string;
}) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Pressable
        onPress={() => setOpen(true)}
        style={styles.unitField}
        android_ripple={{ color: 'rgba(0,0,0,0.06)' }}
      >
        <Text style={styles.unitFieldText}>{value || label}</Text>
        <Ionicons name="chevron-down" size={18} color="#6b6b6b" />
      </Pressable>

      <Modal
        visible={open}
        transparent
        animationType="fade"
        onRequestClose={() => setOpen(false)}
      >
        <View style={styles.unitModalBackdrop}>
          <View style={styles.unitModalCard}>
            <View style={styles.unitModalHeader}>
              <Text style={styles.unitModalTitle}>Selecciona unidad</Text>
              <Pressable onPress={() => setOpen(false)} hitSlop={10}>
                <Ionicons name="close" size={20} color="#6b6b6b" />
              </Pressable>
            </View>

            <FlatList
              data={[...options]}
              keyExtractor={(it) => it}
              ItemSeparatorComponent={() => <View style={styles.unitDivider} />}
              renderItem={({ item }) => {
                const selected = item === value;
                return (
                  <Pressable
                    onPress={() => {
                      onChange(item);
                      setOpen(false);
                    }}
                    style={({ pressed }) => [
                      styles.unitRow,
                      pressed && styles.unitRowPressed,
                    ]}
                    android_ripple={{ color: 'rgba(0,0,0,0.05)' }}
                  >
                    <Text
                      style={[styles.unitRowText, selected && styles.unitRowTextSelected]}
                    >
                      {item}
                    </Text>
                  </Pressable>
                );
              }}
              bounces={false}
            />
          </View>
        </View>
      </Modal>
    </>
  );
}

/* ------------ Componentes auxiliares ------------ */
function StyledInput({ icon, ...props }: any) {
  return (
    <View style={styles.inputContainer}>
      <Ionicons name={icon} size={20} color={ui.brownSoft} style={styles.inputIcon} />
      <TextInput
        {...props}
        style={styles.styledInput}
        placeholderTextColor={ui.brownSoft}
      />
    </View>
  );
}

function ActionButton({ 
  icon, 
  onPress, 
  size = 'normal', 
  variant = 'primary' 
}: {
  icon: string;
  onPress: () => void;
  size?: 'small' | 'normal';
  variant?: 'primary' | 'danger';
}) {
  const isSmall = size === 'small';
  const isDanger = variant === 'danger';
  
  return (
    <Pressable 
      style={[
        styles.actionButton, 
        isSmall && styles.actionButtonSmall,
        isDanger && styles.actionButtonDanger
      ]} 
      onPress={onPress}
    >
      <Ionicons 
        name={icon as any} 
        size={isSmall ? 14 : 18} 
        color={isDanger ? '#dc3545' : ui.brown} 
      />
    </Pressable>
  );
}

/* ---------------- Estilos ---------------- */
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: ui.bgGray,
  },
  inputIcon: {
    marginRight: 8,
    opacity: 0.7,
  },
  styledInput: {
    flex: 1,
    backgroundColor: 'transparent',
    borderWidth: 0,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 14
  },
  bottomSpacer: {
    height: 60,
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
  },
  scrollContent: {
    flex: 1,
  },
  scrollContainer: {
    paddingHorizontal: 10,
    paddingTop: 25,
    paddingBottom: 20,
  },

  section: {
    marginBottom: 25,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 15,
    justifyContent: 'space-between',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: ui.brown,
    marginLeft: 8,
    flex: 1,
  },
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

  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    backgroundColor: 'white',
    borderRadius: 12,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: '#ddd',
  },

  /* ---------- Label pequeña ---------- */
  labelSmall: {
    fontSize: 12,
    color: ui.brownSoft,
    marginBottom: 8,
    opacity: 0.9,
  },

  /* ---------- Imagen ---------- */
  imageContainer: {
    borderRadius: 16,
    overflow: 'hidden',
    marginBottom: 10,
  },
  imageWrapper: {
    position: 'relative',
  },
  imagePreview: {
    width: '100%',
    height: 180,
    borderRadius: 16,
  },
  imageOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.35)',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 16,
  },
  imageOverlayText: {
    color: 'white',
    fontWeight: '600',
    marginTop: 6,
  },
  imagePlaceholder: {
    height: 180,
    borderRadius: 16,
    backgroundColor: ui.cream,
    alignItems: 'center',
    justifyContent: 'center',
  },
  placeholderText: {
    color: ui.brownSoft,
    fontSize: 16,
    marginTop: 8,
    opacity: 0.7,
    textAlign: 'center',
  },

  /* ---------- Ingredientes ---------- */
  ingredientRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 12,
  },
  ingredientInputs: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  input: {
    backgroundColor: 'white',
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 14,
    flex: 1,
  },
  ingredientNameInput: {
    flex: 2,
  },
  quantityInput: {
    maxWidth: 55,
    textAlign: 'center',
  },
  pickerWrapper: {
    width: 80,
  },

  /* ---------- UnitSelect ---------- */
  unitField: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
    backgroundColor: 'white',
    height: 40,
  },
  unitFieldText: {
    fontSize: 14,
    color: ui.brownSoft,
  },
  unitModalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.35)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  unitModalCard: {
    width: '80%',
    maxHeight: '60%',
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 16,
  },
  unitModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  unitModalTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: ui.brown,
  },
  unitDivider: {
    height: 1,
    backgroundColor: '#eee',
  },
  unitRow: {
    paddingVertical: 12,
    paddingHorizontal: 8,
  },
  unitRowPressed: {
    backgroundColor: '#f2f2f2',
  },
  unitRowText: {
    fontSize: 15,
    color: ui.brownSoft,
  },
  unitRowTextSelected: {
    fontWeight: '700',
    color: ui.brown,
  },

  /* ---------- Pasos ---------- */
  stepRow: {
    flexDirection: 'row',
    marginBottom: 12,
    alignItems: 'center',
    justifyContent: "space-between",
  },
  stepNumber: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: ui.lime,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
    marginTop: 2,
  },
  stepNumberText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: ui.brown,
  },
  stepInput: {
    flex: 1,
    backgroundColor: 'white',
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 14,
    minHeight: 40,
    marginRight: 8,
  },

  /* ---------- Guardar ---------- */
  floatingButtonContainer: {
    position: 'absolute',
    bottom: 20,
    left: 20,
    right: 20,
  },
  saveButton: {
    borderRadius: 25,
    overflow: 'hidden',
  },
  saveButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: 25,
    gap: 8,
  },
  saveButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: ui.brown,
  },
  loadingContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  loadingText: {
    color: ui.brown,
  },

  /* ---------- Botones pequeños ---------- */
  actionButton: {
    padding: 8,
    borderRadius: 8,
    backgroundColor: ui.cream,
    marginLeft: 0,
    alignItems: 'center',
  },
  actionButtonSmall: {
    padding: 6,
    borderRadius: 6,
    alignItems: 'center',
  },
  actionButtonDanger: {
    backgroundColor: '#fdf2f2',
    alignItems: 'center',
  },

  /* ---------- Segment control mealType ---------- */
  segmentOuter: {
    flexDirection: 'row',
    backgroundColor: 'white',
    borderColor: '#ddd',
    borderWidth: 1,
    borderRadius: 12,
    padding: 4,
    gap: 4,
  },
  segmentItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: 8,
  },
  segmentItemActive: {
    backgroundColor: ui.cream,
  },
  segmentItemText: {
    color: ui.brownSoft,
    fontWeight: '600',
  },
  segmentItemTextActive: {
    color: ui.brown,
  },
});
