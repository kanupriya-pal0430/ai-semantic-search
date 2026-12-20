export const CATEGORIES = ['shoes', 'bags', 'shirts', 'jackets', 'watches'] as const;
export const COLORS = ['red', 'blue', 'black', 'white', 'green', 'brown'] as const;

export interface Product {
  id: string;
  name: string;
  category: (typeof CATEGORIES)[number];
  color: (typeof COLORS)[number];
  price: number; // INR
  rating: number;
}

const rows: Array<[string, Product['category'], Product['color'], number, number]> = [
  ['Trail Runner', 'shoes', 'red', 1899, 4.4],
  ['Court Classic', 'shoes', 'white', 2499, 4.6],
  ['Street Slip-on', 'shoes', 'black', 999, 4.0],
  ['Marathon Pro', 'shoes', 'blue', 4299, 4.8],
  ['Leather Derby', 'shoes', 'brown', 3599, 4.3],
  ['Festive Mojari', 'shoes', 'red', 1499, 4.2],
  ['City Backpack', 'bags', 'black', 1799, 4.5],
  ['Canvas Tote', 'bags', 'white', 599, 4.1],
  ['Weekend Duffel', 'bags', 'blue', 2899, 4.6],
  ['Leather Satchel', 'bags', 'brown', 4999, 4.7],
  ['Hiking Daypack', 'bags', 'green', 2199, 4.4],
  ['Oxford Shirt', 'shirts', 'white', 1299, 4.5],
  ['Linen Shirt', 'shirts', 'green', 1599, 4.3],
  ['Denim Shirt', 'shirts', 'blue', 1399, 4.2],
  ['Check Flannel', 'shirts', 'red', 1199, 4.0],
  ['Rain Shell', 'jackets', 'blue', 3499, 4.5],
  ['Puffer Jacket', 'jackets', 'black', 4499, 4.7],
  ['Bomber Jacket', 'jackets', 'green', 2999, 4.1],
  ['Field Watch', 'watches', 'green', 2799, 4.4],
  ['Dress Watch', 'watches', 'brown', 5999, 4.8],
  ['Digital Sport', 'watches', 'black', 1299, 4.2],
  ['Minimal Dial', 'watches', 'white', 3299, 4.3],
];

export const PRODUCTS: Product[] = rows.map(([name, category, color, price, rating], i) => ({
  id: `p${i + 1}`, name, category, color, price, rating,
}));
