import type { Product } from "../../lib/supabase";

export const products: Product[] = [
  { id: "berry-blush", name: "Berry Blush", description: "Vanilla · Berries · Cloud cream", price_paise: 149900, category: "floral", tag: "BESTSELLER", image_url: "https://images.unsplash.com/photo-1565958011703-44f9829ba187?auto=format&fit=crop&w=900&q=85" },
  { id: "midnight-fudge", name: "Midnight Fudge", description: "Dark cocoa · Ganache · Crunch", price_paise: 139900, category: "chocolate", tag: "CHOCOLATE LOVE", image_url: "https://images.unsplash.com/photo-1578985545062-69928b1d9587?auto=format&fit=crop&w=900&q=85" },
  { id: "garden-party", name: "Garden Party", description: "Vanilla bean · Floral buttercream", price_paise: 169900, category: "floral", tag: "BAKER'S PICK", image_url: "https://images.unsplash.com/photo-1558301211-0d8c8dbee6ec?auto=format&fit=crop&w=900&q=85" },
  { id: "salted-caramel", name: "Salted Caramel", description: "Caramel · Chocolate · Sea salt", price_paise: 159900, category: "chocolate", tag: "A LITTLE INDULGENCE", image_url: "https://images.unsplash.com/photo-1606313564200-e75d5e30476c?auto=format&fit=crop&w=900&q=85" }
];