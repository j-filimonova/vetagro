export type Role = 'FARMER' | 'SELLER' | 'ADMIN';

export interface User {
  id: number;
  email: string;
  name: string;
  role: Role;
}

export interface Seller {
  id: number;
  name: string;
  rating: number | null;
  reviewsCount: number;
}

export interface Product {
  id: number;
  name: string;
  description: string;
  price: number;
  category: string;
  animals: string[];
  requiresPrescription: boolean;
  stock: number;
  seller: Seller;
}

export interface Service {
  id: number;
  name: string;
  description: string;
  price: number;
  animals: string[];
  durationMin: number;
  seller: Seller;
}

export interface Order {
  id: number;
  status: string;
  total: number;
  createdAt: string;
  items: { id: number; quantity: number; price: number; product: { id: number; name: string } }[];
}

export interface Booking {
  id: number;
  date: string;
  comment: string;
  status: string;
  service: { id: number; name: string; price: number };
  user: { id: number; name: string };
}

export interface Review {
  id: number;
  rating: number;
  text: string;
  createdAt: string;
  author: { name: string };
}
