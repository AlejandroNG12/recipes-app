
import React, { useRef, useEffect } from 'react';
import { Animated } from 'react-native';
import { RecipeCard } from './RecipeCard';
import { Recipe } from '../types/recipe';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/index';
import { useNavigation } from '@react-navigation/native';

type Nav = NativeStackNavigationProp<RootStackParamList, 'Searcher'>;

export function AnimatedRecipeCard({
  recipe,
  index,
}: {
  recipe: Recipe;
  index: number;
}) {
  const navigation = useNavigation<Nav>();
  const anim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(anim, {
      toValue: 1,
      duration: 300,
      delay: index * 50,
      useNativeDriver: true,
    }).start();
  }, []);

  const style = {
    opacity: anim,
    transform: [
      {
        translateY: anim.interpolate({
          inputRange: [0, 1],
          outputRange: [20, 0],
        }),
      },
    ],
  };

  return (
    <Animated.View style={style}>
      <RecipeCard
        recipe={recipe}
        onPress={() =>
          navigation.navigate('RecipeDetail', { recipe })
        }
      />
    </Animated.View>
  );
}
