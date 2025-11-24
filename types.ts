export interface Restaurant {
  id: string;
  name: string;
  rating: number;
  distanceKm: number;
  avgCostMin: number;
  avgCostMax: number;
  avgWaitMin: number;
  avgWaitMax: number;
  mealTimeHours: number;
  hours: string;
  address: string;
  phone: string;
  services: string[];
  foodTypes: string[];
  seats: number;
  area: string;
  isOpen: boolean;
  images: string[];
  description: string;
  lat: number;
  lng: number;
}

export interface Group {
  id: string;
  name: string;
  note: string;
  area: string;
  date: string;
  time: string;
  swipingAmount: number;
  isVegetarian: boolean;
  members: string[];
  inviteLink: string;
  idealPriceRange: string;
  maxWaitTime: string;
}

export type SortOption = 'price_high' | 'price_low' | 'rating_high' | 'rating_low' | 'wait_high' | 'wait_low' | 'dist_high' | 'dist_low';

export interface FilterState {
  sort: SortOption;
  openNow: boolean;
  area: string;
}