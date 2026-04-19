export interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  imageUrl: string;
  category: string;
  stock: number;
}

export interface Settings {
  brandName: string;
  whatsapp: string;
  phone: string;
  instagram: string;
  facebook: string;
  tiktok: string;
  youtube: string;
  address: string;
  mapUrl: string;
  promoBannerUrl: string;
  primaryColor: string;
  secondaryColor: string;
  assistantPrompt: string;
}

export interface Order {
  id?: string;
  customerName: string;
  items: { productName: string; quantity: number; price: number }[];
  total: number;
  createdAt: any;
}
