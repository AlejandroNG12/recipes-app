import React, { useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ViewStyle,
  Animated,
  Linking,
} from 'react-native';
import { Image } from 'expo-image';
import { Recipe } from '../types/recipe';
import { Ionicons } from '@expo/vector-icons';

// Paleta unificada con Home y Searcher
const ui = {
  bgGray: '#F5F5F5',
  lime: '#B8D42F',
  limeLight: '#C8E155',
  limeDark: '#A8C428',
  cream: '#FEFBF3',
  brown: '#3D2F1F',
  brownSoft: '#4A3A2A',
  shadow: 'rgba(0,0,0,0.12)',
  white: '#FFFFFF',
  accent: '#E8A87C',
};

interface Props {
  recipe: Recipe;
  onPress: () => void;
}

const RecipeImage = ({ src }: { src: Recipe['image'] }) => {
  const isLocal = typeof src === 'number';
  const isRemote = typeof src === 'string' && src.length > 0;

  if (isLocal) {
    // require('...') => number
    return (
      <Image
        source={src}
        style={styles.photo}
        contentFit="cover"
        transition={200}
        cachePolicy="memory-disk"
      />
    );
  }

  if (isRemote) {
    return (
      <Image
        source={{ uri: src as string }}
        style={styles.photo}
        contentFit="cover"
        transition={200}
        cachePolicy="memory-disk"
      />
    );
  }

  // Placeholder con icono si no hay imagen
  return (
    <View style={[styles.photo, styles.placeholder]}>
      <Ionicons name="restaurant" size={32} color={ui.brownSoft} style={{ opacity: 0.5 }} />
    </View>
  );
};

export const RecipeCard = ({ recipe, onPress }: Props) => {
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const shadowAnim = useRef(new Animated.Value(0)).current;

  const handlePressIn = () => {
    Animated.parallel([
      Animated.spring(scaleAnim, {
        toValue: 0.98,
        useNativeDriver: true,
        tension: 300,
        friction: 10,
      }),
      Animated.timing(shadowAnim, {
        toValue: 1,
        duration: 150,
        useNativeDriver: false,
      }),
    ]).start();
  };

  const handlePressOut = () => {
    Animated.parallel([
      Animated.spring(scaleAnim, {
        toValue: 1,
        useNativeDriver: true,
        tension: 300,
        friction: 10,
      }),
      Animated.timing(shadowAnim, {
        toValue: 0,
        duration: 200,
        useNativeDriver: false,
      }),
    ]).start();
  };

  const animatedShadowOpacity = shadowAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.15, 0.25], // iOS
  });

  const animatedElevation = shadowAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [5, 9], // Android
  });

  const handleOpenUrl = () => {
    if (recipe.url) Linking.openURL(recipe.url);
  };

  return (
    <Pressable onPress={onPress} onPressIn={handlePressIn} onPressOut={handlePressOut}>
      {/* NODO EXTERIOR: SÓLO SOMBRA (JS) */}
      <Animated.View
        style={[
          styles.cardShadowWrapper,
          {
            shadowOpacity: animatedShadowOpacity, // iOS
            elevation: animatedElevation as any,   // Android
          },
        ]}
      >
        {/* NODO INTERIOR: ESCALA (NATIVO) */}
        <Animated.View style={[styles.card, { transform: [{ scale: scaleAnim }] }]}>
          {/* Imagen */}
          <View style={styles.imageContainer}>
            <RecipeImage src={recipe.image} />
            <View style={styles.imageOverlay} />
          </View>

          {/* Contenido */}
          <View style={styles.content}>
            <Text style={styles.title} numberOfLines={2}>
              {recipe.title}
            </Text>

            <View style={styles.tagsContainer}>
              {recipe.categories.slice(0, 3).map((cat) => (
                <View key={cat} style={styles.tag}>
                  <Text style={styles.tagText}>{cat}</Text>
                </View>
              ))}
              {recipe.categories.length > 3 && (
                <View style={[styles.tag, styles.tagMore]}>
                  <Text style={styles.tagMoreText}>+{recipe.categories.length - 3}</Text>
                </View>
              )}
            </View>

            <View style={styles.footer}>
              <View style={styles.timeContainer}>
                <Ionicons name="time" size={16} color={ui.brownSoft} />
                <Text style={styles.timeText}>{recipe.time} min</Text>
              </View>

              <View style={styles.actions}>
                <View
                  style={[
                    styles.mealTypeIndicator,
                    recipe.mealType === 'comida' ? styles.lunchIndicator : styles.dinnerIndicator,
                  ]}
                >
                  <Text style={styles.mealTypeText}>
                    {recipe.mealType === 'comida' ? 'Comida' : 'Cena'}
                  </Text>
                </View>

                {recipe.url && (
                  <Pressable onPress={handleOpenUrl} style={styles.linkButton}>
                    <Ionicons name="link" size={18} color={ui.lime} />
                  </Pressable>
                )}
              </View>
            </View>
          </View>
        </Animated.View>
      </Animated.View>
    </Pressable>
  );
};

const R = 20;

const styles = StyleSheet.create({
  cardShadowWrapper: {
    marginVertical: 6,
    marginHorizontal: 2,
    borderRadius: R,
    shadowColor: ui.shadow,
    shadowOffset: { width: 0, height: 4 },
    shadowRadius: 12,
    elevation: 5,
  },

  card: {
    backgroundColor: ui.cream,
    borderRadius: R,
    overflow: 'hidden',
    borderWidth: 0.5,
    borderColor: 'rgba(117, 160, 68, 0.8)',
  } as ViewStyle,

  imageContainer: {
    height: 160,
    position: 'relative',
    backgroundColor: ui.bgGray,
  },

  photo: {
    width: '100%',
    height: '100%',
  },

  placeholder: {
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: ui.bgGray,
  },

  imageOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.05)',
  },

  content: { 
    padding: 16, 
    backgroundColor: 'rgba(126, 165, 54, 0.06)',
  },

  title: {
    fontSize: 18,
    fontWeight: '700',
    color: ui.brown,
    marginBottom: 10,
    lineHeight: 22,
  },

  tagsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 12,
    gap: 6,
  } as ViewStyle,

  tag: {
    backgroundColor: ui.accent,
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 4,
    shadowColor: ui.shadow,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 1,
  } as ViewStyle,

  tagText: {
    fontSize: 12,
    fontWeight: '600',
    color: ui.white,
  },

  tagMore: {
    backgroundColor: ui.brownSoft,
  },

  tagMoreText: {
    fontSize: 12,
    fontWeight: '600',
    color: ui.cream,
  },

  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  } as ViewStyle,

  timeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  timeText: {
    fontSize: 14,
    fontWeight: '600',
    color: ui.brownSoft,
    marginLeft: 4,
  },

  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  } as ViewStyle,

  mealTypeIndicator: {
    width: 50,
    height: 24,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },

  lunchIndicator: {
    backgroundColor: ui.lime,
  },

  dinnerIndicator: {
    backgroundColor: ui.limeDark,
  },

  mealTypeText: {
    fontSize: 12,
    fontWeight: '700',
    color: ui.white,
  },

  linkButton: {
    padding: 4,
    borderRadius: 8,
    backgroundColor: 'rgba(184, 212, 47, 0.1)',
  } as ViewStyle,
});
