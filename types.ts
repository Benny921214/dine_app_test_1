export interface Restaurant {
  id: string;
  name: string;
  rating: number;
  userRatingsTotal?: number;
  distanceKm: number; // Calculated or from API
  priceLevel?: number; // 0-4 scale
  avgCostMin: number; // Estimate based on priceLevel
  avgCostMax: number; // Estimate based on priceLevel
  avgWaitMin: number; // Mock or estimate
  avgWaitMax: number; // Mock or estimate
  mealTimeHours: number;
  hours: string; // formatted string or open_now
  address: string;
  phone: string;
  services: string[];
  foodTypes: string[];
  seats: number;
  area: string;
  isOpen: boolean;
  images: string[]; // URLs (proxied from Google)
  description: string; // Generated summary
  lat: number;
  lng: number;
  googlePlaceId: string;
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
