// src/navigation/index.ts

import { Recipe } from '../types/recipe';

/** Tipos compartidos por navegación */
export interface ShoppingItem { 
  id: string; 
  name: string; 
  unit: string; 
  quantity: number; 
}

export interface Section { 
  title: string; 
  data: ShoppingItem[]; 
}

/** Param list del root stack (lo usa App.tsx) */
export type RootStackParamList = {
  Login: undefined;
  Home: undefined;
  Searcher: undefined;
  RecipeDetail: { recipe: Recipe };
  EditRecipe: { recipe: Recipe };
  AddRecipe: undefined;
  RandomIdea: undefined;
  WeeklyMenu: undefined;

  // Estos dos tipos parecen sobrar en el Stack como pantallas;
  // los dejamos SOLO como tipos auxiliares si los necesitas en props:
  ShoppingItem: { id: string; name: string; unit: string; quantity: number };
  Section: { title: string; data: ShoppingItem[] };

  // Pasa 'sections' como opcional (tu pantalla ya lo maneja con route.params?.sections ?? [])
  ShoppingList: { sections?: Section[] };
};
