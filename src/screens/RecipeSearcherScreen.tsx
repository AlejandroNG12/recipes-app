import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  View,
  FlatList,
  TextInput,
  Pressable,
  Text,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  Animated,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { collection, onSnapshot, query } from 'firebase/firestore';

import { db } from '../lib/firebase';
import { RecipeCard } from '../components/RecipeCard';
import { Recipe } from '../types/recipe';
import { RootStackParamList } from '../navigation';

// Paleta unificada con Home
const ui = {
  bgGray: '#F5F5F5',
  limeHi: '#D6E14B',
  limeLo: '#C3D236',
  lime: '#C8D636',
  cream: '#F8F6E8',
  brown: '#4A3A2A',
  brownSoft: '#5B4A3A',
  shadow: 'rgba(0,0,0,0.12)',
  white: '#FFFFFF',
};

type Nav = NativeStackNavigationProp<RootStackParamList, 'Searcher'>;

/* -------------------------------------------------- */
/*  Tarjeta animada                                   */
/* -------------------------------------------------- */
function AnimatedRecipeCard({ recipe, index }: { recipe: Recipe; index: number }) {
  const navigation = useNavigation<Nav>();
  const anim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(anim, {
      toValue: 1,
      duration: 400,
      delay: index * 80,
      useNativeDriver: true,
    }).start();
  }, []);

  return (
    <Animated.View
      style={{
        opacity: anim,
        transform: [
          { translateY: anim.interpolate({ inputRange: [0, 1], outputRange: [30, 0] }) },
          { scale: anim.interpolate({ inputRange: [0, 1], outputRange: [0.95, 1] }) },
        ],
        marginBottom: 0,
      }}
    >
      <RecipeCard
        recipe={recipe}
        onPress={() => navigation.navigate('RecipeDetail', { recipe })}
      />
    </Animated.View>
  );
}

/* -------------------------------------------------- */
/*  Chip animado                                      */
/* -------------------------------------------------- */
function AnimatedChip({
  title,
  selected,
  onPress,
}: {
  title: string;
  selected: boolean;
  onPress: () => void;
}) {
  const scaleAnim = useRef(new Animated.Value(1)).current;

  const handlePressIn = () => {
    Animated.spring(scaleAnim, {
      toValue: 0.95,
      useNativeDriver: true,
      tension: 300,
    }).start();
  };

  const handlePressOut = () => {
    Animated.spring(scaleAnim, {
      toValue: 1,
      useNativeDriver: true,
      tension: 300,
    }).start();
  };

  return (
    <Pressable onPress={onPress} onPressIn={handlePressIn} onPressOut={handlePressOut}>
      <Animated.View
        style={[
          styles.chip,
          selected && styles.chipSelected,
          { transform: [{ scale: scaleAnim }] },
        ]}
      >
        <Text style={[styles.chipText, selected && styles.chipTextSelected]}>{title}</Text>
      </Animated.View>
    </Pressable>
  );
}

/* ------------ Pantalla principal ----------- */
export default function RecipeSearcherScreen() {
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [loading, setLoading] = useState(true);

  const [queryText, setQueryText] = useState('');
  const [mealFilter, setMealFilter] = useState<'comida' | 'cena' | 'ambas'>('ambas');

  const [categorySearch, setCategorySearch] = useState('');
  const [selectedCats, setSelectedCats] = useState<string[]>([]);
  const [categoriesList, setCategoriesList] = useState<string[]>([]);

  // Estado filtros
  const [filtersExpanded, setFiltersExpanded] = useState(false);

  // Animaciones
  const searchAnim = useRef(new Animated.Value(0)).current;
  const filtersHeightAnim = useRef(new Animated.Value(0)).current; // JS (height)
  const filtersOpacityAnim = useRef(new Animated.Value(0)).current; // nativo (opacity)

  useEffect(() => {
    Animated.timing(searchAnim, {
      toValue: 1,
      duration: 250,
      useNativeDriver: true,
    }).start();
  }, []);

  // Animación de expansión/colapso de filtros
  useEffect(() => {
    if (filtersExpanded) {
      Animated.parallel([
        Animated.timing(filtersHeightAnim, {
          toValue: 1,
          duration: 300,
          useNativeDriver: false,
        }),
        Animated.timing(filtersOpacityAnim, {
          toValue: 1,
          duration: 200,
          delay: 100,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(filtersOpacityAnim, {
          toValue: 0,
          duration: 150,
          useNativeDriver: true,
        }),
        Animated.timing(filtersHeightAnim, {
          toValue: 0,
          duration: 250,
          delay: 100,
          useNativeDriver: false,
        }),
      ]).start();
    }
  }, [filtersExpanded]);

  /* ------- Firestore ------- */
  useEffect(() => {
    const unsub = onSnapshot(query(collection(db, 'recipes')), (snap) => {
      const list = snap.docs.map((d) => ({ id: d.id, ...(d.data() as any) }));
      setRecipes(list);
      setLoading(false);

      const cats = new Set<string>();
      list.forEach((r) => r.categories.forEach(cats.add, cats));
      setCategoriesList([...cats]);
    });
    return unsub;
  }, []);

  /* -------- Filtrado de recetas ---------- */
  const filteredRecipes = useMemo(() => {
    return recipes
      .filter((r) => (mealFilter === 'ambas' ? true : r.mealType === mealFilter))
      .filter((r) => (!queryText ? true : r.title.toLowerCase().includes(queryText.toLowerCase())))
      .filter((r) =>
        selectedCats.length === 0
          ? true
          : selectedCats.some((c) => r.categories.map((s) => s.toLowerCase()).includes(c.toLowerCase())),
      )
      .sort((a, b) => a.title.localeCompare(b.title));
  }, [recipes, mealFilter, queryText, selectedCats]);

  /* -------- Orden y filtrado de chips ---------- */
  const displayedCategories = useMemo(() => {
    const search = categorySearch.trim().toLowerCase();
    const pool = search ? categoriesList.filter((c) => c.toLowerCase().includes(search)) : categoriesList;

    const unselected = pool.filter((c) => !selectedCats.includes(c));
    return [...selectedCats, ...unselected];
  }, [categoriesList, categorySearch, selectedCats]);

  const toggleCat = (cat: string) => {
    setSelectedCats((prev) => (prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]));
  };

  // Contador de filtros activos
  const getActiveFiltersCount = () => {
    let count = 0;
    if (mealFilter !== 'ambas') count++;
    if (selectedCats.length > 0) count += selectedCats.length;
    return count;
  };

  const clearAllFilters = () => {
    setMealFilter('ambas');
    setSelectedCats([]);
    setCategorySearch('');
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Panel principal */}
      <Animated.View
        style={[
          styles.panel,
          {
            opacity: searchAnim,
            transform: [
              {
                translateY: searchAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [30, 0],
                }),
              },
            ],
          },
        ]}
      >
        {/* Buscador principal */}
        <View style={styles.searchSection}>
          <View style={styles.searchBar}>
            <Ionicons name="search" size={22} color={ui.brown} />
            <TextInput
              value={queryText}
              onChangeText={setQueryText}
              placeholder="¿Qué receta buscas?"
              placeholderTextColor={ui.brownSoft}
              style={styles.searchInput}
            />
            {queryText ? (
              <Pressable onPress={() => setQueryText('')}>
                <Ionicons name="close-circle" size={20} color={ui.brownSoft} />
              </Pressable>
            ) : null}
          </View>
        </View>

        {/* Botón para expandir/contraer filtros */}
        <View style={styles.filterToggleSection}>
          <Pressable style={styles.filterToggleButton} onPress={() => setFiltersExpanded(!filtersExpanded)}>
            <View style={styles.filterToggleContent}>
              <Ionicons name="funnel" size={20} color={ui.brown} />
              <Text style={styles.filterToggleText}>
                Filtros {getActiveFiltersCount() > 0 && `(${getActiveFiltersCount()})`}
              </Text>
              <Ionicons name={filtersExpanded ? 'chevron-up' : 'chevron-down'} size={20} color={ui.brown} />
            </View>
          </Pressable>

          {/* Botón de limpiar filtros (solo visible si hay filtros activos) */}
          {getActiveFiltersCount() > 0 && (
            <Pressable style={styles.clearFiltersButton} onPress={clearAllFilters}>
              <Ionicons name="refresh" size={16} color={ui.brownSoft} />
              <Text style={styles.clearFiltersText}>Limpiar</Text>
            </Pressable>
          )}
        </View>

        {/* Sección de filtros expandible */}
        <Animated.View
          style={[
            styles.filtersContainer,
            {
              height: filtersHeightAnim.interpolate({
                inputRange: [0, 1],
                outputRange: [0, 230],
              }),
            },
          ]}
        >
          {/* Fade dentro */}
          <Animated.View style={{ opacity: filtersOpacityAnim }}>
            <View style={styles.filtersContent}>
              {/* Filtros de comida/cena */}
              <View style={styles.filterSection}>
                <Text style={styles.filterSectionTitle}>Tipo de comida</Text>
                <View style={styles.mealChipsRow}>
                  {(['comida', 'cena', 'ambas'] as const).map((opt) => (
                    <AnimatedChip
                      key={opt}
                      title={opt === 'ambas' ? 'Ambas' : opt.charAt(0).toUpperCase() + opt.slice(1)}
                      selected={mealFilter === opt}
                      onPress={() => setMealFilter(opt)}
                    />
                  ))}
                </View>
              </View>

              {/* Buscador de categorías */}
              <View style={styles.filterSection}>
                <Text style={styles.filterSectionTitle}>Categorías</Text>
                <View style={styles.categorySearchBar}>
                  <Ionicons name="search" size={18} color={ui.brown} />
                  <TextInput
                    value={categorySearch}
                    onChangeText={setCategorySearch}
                    placeholder="Buscar categorías..."
                    placeholderTextColor={ui.brownSoft}
                    style={styles.categorySearchInput}
                  />
                </View>

                {/* Chips de categoría */}
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.categoryChipContainer}
                  style={styles.categoryScrollView}
                >
                  {displayedCategories.map((cat) => (
                    <AnimatedChip key={cat} title={cat} selected={selectedCats.includes(cat)} onPress={() => toggleCat(cat)} />
                  ))}
                </ScrollView>
              </View>
            </View>
          </Animated.View>
        </Animated.View>

        {/* Contador de resultados */}
        <View style={styles.resultCounter}>
          <Text style={styles.counterText}>
            {loading
              ? 'Cargando...'
              : `${filteredRecipes.length} receta${filteredRecipes.length !== 1 ? 's' : ''} encontrada${
                  filteredRecipes.length !== 1 ? 's' : ''
                }`}
          </Text>
        </View>
      </Animated.View>

      {/* Línea separadora
      <Animated.View
        style={[
          styles.separator,
          {
            opacity: searchAnim,
            transform: [
              {
                translateY: searchAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [30, 0],
                }),
              },
            ],
          },
        ]}
      /> */}

      {/* Lista de resultados */}
      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={ui.lime} />
          <Text style={styles.loadingText}>Cargando recetas...</Text>
        </View>
      ) : (
        <FlatList
          data={filteredRecipes}
          keyExtractor={(item) => item.id}
          renderItem={({ item, index }) => <AnimatedRecipeCard recipe={item} index={index} />}
          contentContainerStyle={styles.listContainer}
          showsVerticalScrollIndicator={false}
        />
      )}
    </SafeAreaView>
  );
}

/* ---------------- Estilos ---------------- */
const R = 25; // Radio consistente con Home

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: ui.cream,
  },
  
  panel: {
    backgroundColor: ui.lime,
    marginHorizontal: 8,
    borderRadius: R,
    paddingHorizontal: 20,
    paddingTop: 15,
    paddingBottom: 20,
    shadowColor: ui.shadow,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 12,
    elevation: 12,
    marginBottom: 10,
  },

  searchSection: {
    marginBottom: 15,
  },

  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: ui.cream,
    borderRadius: R - 5,
    paddingHorizontal: 16,
    height: 50,
    shadowColor: ui.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 6,
    elevation: 3,
  },

  searchInput: {
    flex: 1,
    marginLeft: 12,
    fontSize: 16,
    color: ui.brown,
    fontWeight: '500',
  },

  filterToggleSection: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },

  filterToggleButton: {
    flex: 1,
    backgroundColor: ui.cream,
    borderRadius: R - 5,
    paddingHorizontal: 16,
    paddingVertical: 12,
    shadowColor: ui.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 4,
    elevation: 2,
  },

  filterToggleContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  filterToggleText: {
    fontSize: 16,
    fontWeight: '600',
    color: ui.brown,
    flex: 1,
    marginLeft: 8,
  },

  clearFiltersButton: {
    backgroundColor: ui.cream,
    borderRadius: R - 5,
    paddingHorizontal: 12,
    paddingVertical: 12,
    marginLeft: 8,
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: ui.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 4,
    elevation: 2,
  },

  clearFiltersText: {
    fontSize: 14,
    fontWeight: '600',
    color: ui.brownSoft,
    marginLeft: 4,
  },

  filtersContainer: {
    overflow: 'hidden',
  },

  filtersContent: {
    paddingTop: 5,
  },

  filterSection: {
    marginBottom: 20,
  },

  filterSectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: ui.brown,
    marginBottom: 12,
  },

  mealChipsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },

  categorySearchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: ui.cream,
    borderRadius: R - 10,
    paddingHorizontal: 12,
    height: 40,
    marginBottom: 12,
    shadowColor: ui.shadow,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.5,
    shadowRadius: 3,
    elevation: 2,
  },

  categorySearchInput: {
    flex: 1,
    marginLeft: 8,
    fontSize: 14,
    color: ui.brown,
  },

  categoryScrollView: {
    marginTop: 8,
  },

  categoryChipContainer: {
    paddingRight: 20,
  },

  chip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: ui.cream,
    borderRadius: 18,
    marginRight: 8,
    shadowColor: ui.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 4,
    elevation: 2,
    borderWidth: 0.5,
    borderColor: 'rgba(255,255,255,0.8)',
  },

  chipSelected: {
    backgroundColor: ui.brown,
    shadowOffset: { width: 0, height: 4 },
    shadowRadius: 8,
    elevation: 4,
  },

  chipText: {
    fontSize: 13,
    fontWeight: '600',
    color: ui.brown,
  },

  chipTextSelected: {
    color: ui.cream,
    fontWeight: '700',
  },

  resultCounter: {
    marginTop: 5,
  },

  counterText: {
    fontSize: 14,
    fontWeight: '600',
    color: ui.brown,
    opacity: 0.8,
  },

  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: 40,
  },

  loadingText: {
    marginTop: 15,
    fontSize: 16,
    fontWeight: '600',
    color: ui.brownSoft,
  },

  listContainer: {
    paddingTop: 0,
    paddingBottom: 20,
    marginHorizontal: 8,
  },

  separator: {
    height: 2,
    backgroundColor: ui.brown,
    marginHorizontal: 12,
    marginBottom: 10,
    marginTop: 1,
  },
});
