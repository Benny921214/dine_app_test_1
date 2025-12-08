
export interface RestaurantPhoto {
  id: string;
  url: string;
  isPrimary: boolean;
  source: 'GOOGLE' | 'UPLOAD' | 'URL';
  uploadedAt?: string;
}

export interface Restaurant {
  id: string;
  name: string;
  address: string;
  lat: number;
  lng: number;
  
  description: string;
  categories: string[];
  
  rating: number;
  userRatingsTotal?: number;
  priceLevel: number; // 0-4
  
  // Computed for UI
  distanceKm: number;
  
  // Estimates
  avgCostMin: number;
  avgCostMax: number;
  avgWaitMin: number;
  avgWaitMax: number;
  
  opening_hours: string; // Simplified string for display
  isOpen: boolean;
  
  phone: string;
  
  photos: RestaurantPhoto[];
  
  googlePlaceId?: string;
  
  createdAt?: string;
  updatedAt?: string;
  
  // Legacy/UI compat fields
  images?: string[]; // Deprecated in favor of photos, but kept for compat if needed
  area?: string;
  foodTypes?: string[]; // mapped to categories
  services?: string[];
  mealTimeHours?: number;
}

export interface HistoryItem {
  restaurantName: string;
  date: string;
  image: string;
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
  isAnonymous: boolean;
  members: string[];
  inviteLink: string;
  idealPriceRange: string;
  maxWaitTime: string;
  history: HistoryItem[];
  status: 'PLANNING' | 'VOTING' | 'COMPLETED';
}

export type SortOption = 'price_high' | 'price_low' | 'rating_high' | 'rating_low' | 'wait_high' | 'wait_low' | 'dist_high' | 'dist_low';

export interface FilterState {
  sort: SortOption;
  openNow: boolean;
  area: string;
}
