
import { Restaurant, Group } from '../types';
import { MOCK_RESTAURANTS } from '../mockData';

export const getBackendUrl = () => {
    let hostname = window.location.hostname;
    // Force HTTP because local node server usually runs on HTTP. 
    // This avoids issues where frontend is HTTPS (e.g. CodeSandbox) but backend is HTTP.
    // Note: If mixed content blocking occurs, browser settings or a proxy is needed.
    if (!hostname) hostname = 'localhost';
    return `http://${hostname}:3001`;
};

// --- CLIENT FACING ---

export const getNearbyRestaurants = async (lat: number, lng: number, radius: number = 5000): Promise<Restaurant[]> => {
    try {
        const url = `${getBackendUrl()}/api/restaurants/nearby?lat=${lat}&lng=${lng}&radius=${radius}`;
        const response = await fetch(url);
        if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
        const data = await response.json();
        return data.success ? data.restaurants : [];
    } catch (e) {
        // Log warning instead of error to reduce console noise
        console.warn("Backend unavailable (nearby), returning MOCK_RESTAURANTS.");
        // Fallback to mock data directly instead of throwing
        return MOCK_RESTAURANTS;
    }
};

export const startGroupSession = async (group: Group): Promise<Restaurant[]> => {
    try {
        const response = await fetch(`${getBackendUrl()}/api/group/start`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                groupId: group.id,
                config: {
                    area: group.area,
                    isVegetarian: group.isVegetarian,
                    swipingAmount: group.swipingAmount
                }
            })
        });
        const data = await response.json();
        return data.success ? data.restaurants : [];
    } catch (e) {
        console.warn("Start Session Failed (Backend Offline), returning mock subset.");
        // Fallback: Return a subset of mock restaurants
        return MOCK_RESTAURANTS.slice(0, 5);
    }
};

// --- ADMIN FACING ---

export const getAllRestaurants = async (): Promise<Restaurant[]> => {
    try {
        const response = await fetch(`${getBackendUrl()}/api/restaurants`);
        if (!response.ok) throw new Error('Failed to connect');
        return await response.json();
    } catch (e) {
        console.warn("Backend unavailable (getAll), returning mock data.");
        // Return Mock Data so Admin panel is usable in demo mode
        return MOCK_RESTAURANTS;
    }
};

export const createRestaurant = async (data: Partial<Restaurant>): Promise<Restaurant> => {
    try {
        const response = await fetch(`${getBackendUrl()}/api/restaurants`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });
        if (!response.ok) throw new Error("Backend error");
        return await response.json();
    } catch (e) {
        console.warn("Backend unavailable (create), returning mock object.");
        return {
            ...data,
            id: Math.random().toString(36).substring(7),
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
            photos: data.photos || [],
            categories: data.categories || []
        } as Restaurant;
    }
};

export const updateRestaurant = async (id: string, data: Partial<Restaurant>): Promise<Restaurant> => {
    try {
        const response = await fetch(`${getBackendUrl()}/api/restaurants/${id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });
        if (!response.ok) throw new Error("Backend error");
        return await response.json();
    } catch (e) {
        console.warn("Backend unavailable (update), returning mock object.");
        return {
            ...MOCK_RESTAURANTS[0], // fallback base
            ...data,
            id: id,
            updatedAt: new Date().toISOString()
        } as Restaurant;
    }
};

export const deleteRestaurant = async (id: string): Promise<boolean> => {
    try {
        const response = await fetch(`${getBackendUrl()}/api/restaurants/${id}`, {
            method: 'DELETE'
        });
        return response.ok;
    } catch (e) {
        console.warn("Backend unavailable (delete), simulating success.");
        return true;
    }
};

export const searchGooglePlaces = async (query: string, lat?: number, lng?: number) => {
    try {
        let url = `${getBackendUrl()}/api/admin/search-google?query=${encodeURIComponent(query)}`;
        if (lat && lng) url += `&lat=${lat}&lng=${lng}`;
        const response = await fetch(url);
        if (!response.ok) throw new Error("Backend error");
        return await response.json();
    } catch (e) {
        console.warn("Backend unavailable (search), returning mock results.");
        // Return dummy data for UI testing
        return [
            {
                place_id: 'mock_place_' + Date.now(),
                name: 'Mock Result: ' + query,
                formatted_address: '123 Offline Mode Ave, Demo City',
                rating: 4.5,
                user_ratings_total: 120,
                opening_hours: { open_now: true },
                photos: []
            }
        ];
    }
};

export const importGooglePlace = async (placeId: string): Promise<Restaurant> => {
    try {
        const response = await fetch(`${getBackendUrl()}/api/admin/import`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ placeId })
        });
        if (!response.ok) {
            const err = await response.json().catch(() => ({ error: 'Unknown error' }));
            throw new Error(err.error || 'Import failed');
        }
        return await response.json();
    } catch (e) {
        console.warn("Backend unavailable (import), creating mock entry.");
        // Simulate a successful import for demo purposes
        return {
            id: 'mock_imported_' + Date.now(),
            name: 'Imported Mock Restaurant',
            address: '123 Demo Street, Hsinchu',
            lat: 24.8,
            lng: 121.0,
            rating: 4.2,
            priceLevel: 2,
            avgCostMin: 150,
            avgCostMax: 300,
            avgWaitMin: 10,
            avgWaitMax: 30,
            mealTimeHours: 1.5,
            opening_hours: 'Mon-Sun: 10:00 - 22:00',
            isOpen: true,
            phone: '0912-345-678',
            photos: [],
            categories: ['Mock Data', 'Demo'],
            description: 'This is a mock restaurant created because the backend is offline or unreachable.',
            distanceKm: 1.2,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        } as Restaurant;
    }
};
