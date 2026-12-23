export type { Product } from "../services/supabase";

export type CartLine = {
  productId: string;
  quantity: number;
};

export type CustomerDetails = {
  name: string;
  phone: string;
};
