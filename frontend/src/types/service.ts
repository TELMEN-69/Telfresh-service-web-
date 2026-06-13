export interface Service {
  id: string;
  category: string;
  title: string;
  location: string;
  district: string;
  rating: number;
  price: number;
  lat?: number;
  lng?: number;
  image?: string;
  gallery?: string[];
  employeesCount?: number;
  languages?: string[];
  description: string;
}