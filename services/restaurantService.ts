import { Restaurant, Group } from '../types';
import { MOCK_RESTAURANTS } from '../mockData';

// Get the backend URL based on current window location
const getBackendUrl = () => {
    const hostname = window.location.hostname;
    // Assume backend runs on port 3001
    return `http://${hostname}:3001`;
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
        if (data.success && data.restaurants.length > 0) {
            return data.restaurants;
        }
        throw new Error("No restaurants found");
    } catch (e) {
        console.error("Backend Error, falling back to mock:", e);
        return MOCK_RESTAURANTS;
    }
};

export const fetchRestaurantsFromAI = async (
    area: string, 
    foodType?: string, 
    date?: string, 
    time?: string
): Promise<Restaurant[]> => {
    // This function is now legacy or can be redirected to the same backend logic
    // For Home Page browsing, we could add a GET endpoint, but for now reuse the logic
    try {
        const response = await fetch(`${getBackendUrl()}/api/group/start`, { // Reuse for simplicity
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                groupId: 'browse-mode',
                config: { area, isVegetarian: false, swipingAmount: 20 }
            })
        });
        const data = await response.json();
        return data.restaurants || MOCK_RESTAURANTS;
    } catch (e) {
        return MOCK_RESTAURANTS;
    }
};
