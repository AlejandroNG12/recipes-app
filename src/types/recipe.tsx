export interface Recipe {
  id: string;               // documento Firestore o clave mock
  title: string;
  categories: string[];     // etiquetas (“Breakfast”, “Smoothies”…)
  mealType: 'comida' | 'cena' | 'ambas';  // NUEVO: distingue comidas de cenas
  time: number;             // minutos
  image: any;               // ImageSourcePropType si quieres ser estricto
  ingredients?: { name: string; quantity: string; unit: string }[];
  steps?: string[];
  url?: string;  

}
interface Ingredient {
  name: string;
  quantity: string;
  unit: string;
}