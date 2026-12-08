export type FoodCategory = "dishes" | "protein" | "carbs" | "snacks";

export interface Food {
  name: string;
  portion: string;
  kcal: number;
  protein: number;
  category: FoodCategory;
}

// Built-in vegetarian library (values per portion shown, about 1 tsp oil per cooked dish).
export const FOODS: Food[] = [
  { name: "Soya-besan chilla + soy milk", portion: "60 g besan, 30 g soya, 250 ml soy milk", kcal: 490, protein: 37, category: "dishes" },
  { name: "Protein oats", portion: "60 g oats, whey, 200 ml milk, chia, banana", kcal: 610, protein: 41, category: "dishes" },
  { name: "Tofu bhurji toast", portion: "200 g tofu, 2 bread, 200 ml milk", kcal: 630, protein: 46, category: "dishes" },
  { name: "Moong chilla + tofu (pesarattu)", portion: "80 g moong dal, 100 g tofu", kcal: 470, protein: 34, category: "dishes" },
  { name: "Soya poha", portion: "50 g poha, 40 g soya, peanuts", kcal: 480, protein: 29, category: "dishes" },
  { name: "Soya thali", portion: "2 phulka, dal, 40 g soya curry, salad", kcal: 555, protein: 36, category: "dishes" },
  { name: "Soya pulao", portion: "70 g rice, 50 g soya, veg", kcal: 515, protein: 33, category: "dishes" },
  { name: "Mushroom soya masala + 2 roti", portion: "200 g mushroom, 50 g soya", kcal: 495, protein: 38, category: "dishes" },
  { name: "Rajma chawal + paneer tikka", portion: "60 g rajma, 60 g rice, 100 g paneer", kcal: 715, protein: 38, category: "dishes" },
  { name: "Soya chole + 2 roti", portion: "60 g chana, 30 g soya", kcal: 590, protein: 35, category: "dishes" },
  { name: "Matar tofu + 2 roti", portion: "150 g tofu, peas", kcal: 575, protein: 35, category: "dishes" },
  { name: "Paneer kathi rolls + sprouts", portion: "2 roti, 125 g paneer, 125 g sprouts", kcal: 660, protein: 41, category: "dishes" },
  { name: "Tofu mushroom stir-fry + roti", portion: "200 g tofu, 150 g mushroom", kcal: 510, protein: 41, category: "dishes" },
  { name: "Soya keema + 2 roti", portion: "50 g soya, peas", kcal: 530, protein: 37, category: "dishes" },
  { name: "Moong chilla + soya bhurji", portion: "80 g moong, 40 g soya", kcal: 485, protein: 41, category: "dishes" },
  { name: "Protein khichdi", portion: "40 g rice, 40 g moong, 40 g soya", kcal: 515, protein: 36, category: "dishes" },
  { name: "Tofu veg fried rice", portion: "200 g tofu, 60 g rice", kcal: 595, protein: 38, category: "dishes" },
  { name: "Soya biryani", portion: "60 g rice, 60 g soya", kcal: 515, protein: 37, category: "dishes" },
  { name: "Soya chunks (dry)", portion: "50 g", kcal: 173, protein: 26, category: "protein" },
  { name: "Firm tofu", portion: "100 g", kcal: 145, protein: 15, category: "protein" },
  { name: "Low-fat paneer", portion: "100 g", kcal: 200, protein: 20, category: "protein" },
  { name: "Whey protein", portion: "1 scoop, 30 g", kcal: 120, protein: 24, category: "protein" },
  { name: "Whey + banana", portion: "1 scoop + 1 banana", kcal: 220, protein: 25, category: "protein" },
  { name: "Edamame", portion: "100 g shelled", kcal: 120, protein: 11, category: "protein" },
  { name: "Sprouted moong", portion: "100 g", kcal: 100, protein: 7, category: "protein" },
  { name: "Toor / moong dal (dry)", portion: "40 g, 1 bowl cooked", kcal: 140, protein: 9.5, category: "protein" },
  { name: "Rajma (dry)", portion: "60 g", kcal: 200, protein: 14, category: "protein" },
  { name: "Kabuli chana (dry)", portion: "60 g", kcal: 215, protein: 12, category: "protein" },
  { name: "Roti / phulka", portion: "1, 30 g atta", kcal: 100, protein: 3.5, category: "carbs" },
  { name: "Rice (cooked)", portion: "150 g", kcal: 195, protein: 4, category: "carbs" },
  { name: "Whole-wheat bread", portion: "1 slice", kcal: 75, protein: 3.5, category: "carbs" },
  { name: "Oats", portion: "60 g", kcal: 235, protein: 8, category: "carbs" },
  { name: "Poha (dry)", portion: "50 g", kcal: 175, protein: 3.5, category: "carbs" },
  { name: "Besan", portion: "60 g", kcal: 230, protein: 13, category: "carbs" },
  { name: "Banana", portion: "1 medium", kcal: 105, protein: 1.3, category: "carbs" },
  { name: "Apple", portion: "1 medium", kcal: 95, protein: 0.5, category: "carbs" },
  { name: "Toned milk", portion: "250 ml", kcal: 150, protein: 8, category: "snacks" },
  { name: "Soy milk, unsweetened", portion: "250 ml", kcal: 100, protein: 8, category: "snacks" },
  { name: "Roasted soya nuts", portion: "30 g", kcal: 130, protein: 12, category: "snacks" },
  { name: "Roasted chana", portion: "30 g", kcal: 110, protein: 6, category: "snacks" },
  { name: "Sattu drink", portion: "40 g sattu", kcal: 160, protein: 9, category: "snacks" },
  { name: "Peanuts", portion: "25 g", kcal: 145, protein: 6, category: "snacks" },
  { name: "Peanut butter", portion: "1 tbsp, 15 g", kcal: 90, protein: 4, category: "snacks" },
  { name: "Chai with sugar", portion: "1 cup", kcal: 90, protein: 3, category: "snacks" },
  { name: "Oil or ghee", portion: "1 tsp", kcal: 45, protein: 0, category: "snacks" },
  { name: "Mixed veg / salad", portion: "100 g", kcal: 40, protein: 2, category: "snacks" },
  { name: "Mushrooms", portion: "100 g", kcal: 22, protein: 3, category: "snacks" },
];
