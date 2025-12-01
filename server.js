import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import axios from 'axios';
import dotenv from 'dotenv';

dotenv.config();

const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: "*", 
    methods: ["GET", "POST"]
  }
});

app.use(cors());
app.use(express.json());

const GOOGLE_API_KEY = process.env.API_KEY; 
const PORT = 3001;

// In-memory store
const groups = {};

// Helper: Fetch Google Places
async function searchPlaces(query, type = 'restaurant') {
  if (!GOOGLE_API_KEY) {
    console.warn("⚠️ No API_KEY provided in .env. Using fallback mock data.");
    return []; 
  }

  try {
    const response = await axios.get('https://maps.googleapis.com/maps/api/place/textsearch/json', {
      params: {
        query: query,
        type: type,
        key: GOOGLE_API_KEY,
        language: 'zh-TW'
      }
    });
    return response.data.results;
  } catch (error) {
    console.error("Google API Error:", error.message);
    return [];
  }
}

// API: Proxy Photo
app.get('/api/photo/:reference', async (req, res) => {
  const { reference } = req.params;
  if (!GOOGLE_API_KEY) return res.redirect('https://via.placeholder.com/400?text=No+API+Key');
  
  const url = `https://maps.googleapis.com/maps/api/place/photo?maxwidth=800&photo_reference=${reference}&key=${GOOGLE_API_KEY}`;
  try {
    const response = await axios.get(url, { responseType: 'stream' });
    response.data.pipe(res);
  } catch (error) {
    res.redirect('https://via.placeholder.com/400?text=Image+Error');
  }
});

// API: Create/Join Group & Fetch Data
app.post('/api/group/start', async (req, res) => {
  const { groupId, config } = req.body;
  const area = config.area || 'Hsinchu';
  const foodType = config.isVegetarian ? 'Vegetarian' : 'Food';
  
  console.log(`[Start Session] Group: ${groupId}, Area: ${area}`);

  // 1. Fetch Real Data
  const query = `${area} ${foodType} restaurant`;
  let rawPlaces = await searchPlaces(query);
  
  // Fallback if API fails or returns nothing
  if (!rawPlaces || rawPlaces.length === 0) {
      console.log("Using Mock Data Fallback");
      rawPlaces = [
          { place_id: 'm1', name: 'Mock Noodle (No API Key)', rating: 4.5, formatted_address: 'Localhost St. 1', geometry: { location: { lat: 0, lng: 0 } }, price_level: 2, types: ['food'], user_ratings_total: 100, photos: [] },
          { place_id: 'm2', name: 'Local Burger (No API Key)', rating: 4.2, formatted_address: 'Localhost St. 2', geometry: { location: { lat: 0, lng: 0 } }, price_level: 3, types: ['food'], user_ratings_total: 50, photos: [] },
          { place_id: 'm3', name: 'Dev Pizza (No API Key)', rating: 4.8, formatted_address: 'Localhost St. 3', geometry: { location: { lat: 0, lng: 0 } }, price_level: 2, types: ['food'], user_ratings_total: 200, photos: [] }
      ];
  }
  
  // 2. Format Data
  const restaurants = rawPlaces.map(p => ({
    id: p.place_id,
    googlePlaceId: p.place_id,
    name: p.name,
    rating: p.rating || 0,
    userRatingsTotal: p.user_ratings_total,
    address: p.formatted_address || p.vicinity || 'Address unavailable',
    lat: p.geometry?.location?.lat || 0,
    lng: p.geometry?.location?.lng || 0,
    isOpen: p.opening_hours?.open_now ?? true,
    priceLevel: p.price_level,
    images: (p.photos && p.photos.length > 0) 
        ? p.photos.map(ph => `http://${req.headers.host}/api/photo/${ph.photo_reference}`) 
        : ['https://via.placeholder.com/400?text=No+Google+Photo'],
    avgCostMin: (p.price_level || 1) * 150,
    avgCostMax: (p.price_level || 1) * 300,
    avgWaitMin: 15,
    avgWaitMax: 45,
    foodTypes: p.types ? p.types.filter(t => t !== 'restaurant' && t !== 'point_of_interest') : [],
    description: `${p.rating}★ (${p.user_ratings_total || 0} reviews). ${p.formatted_address || ''}`,
    services: []
  })).slice(0, config.swipingAmount || 15);

  // 3. Init Group State
  // CRITICAL FIX: Preserve existing members if they joined via socket before Start was pressed
  const existingMembers = groups[groupId] ? groups[groupId].members : [];
  
  groups[groupId] = {
    members: existingMembers, // <--- FIX HERE: Keep the members!
    restaurants: restaurants,
    votes: {},
    status: 'VOTING',
    config: config
  };

  res.json({ success: true, restaurants });
});

// Socket Logic
io.on('connection', (socket) => {
  console.log('User connected:', socket.id);

  socket.on('join_room', ({ groupId, userName }) => {
    socket.join(groupId);
    
    if (!groups[groupId]) {
       groups[groupId] = { members: [], votes: {}, restaurants: [] };
    }
    
    if (!groups[groupId].members.includes(userName)) {
        groups[groupId].members.push(userName);
    }
    
    console.log(`User ${userName} joined ${groupId}. Total: ${groups[groupId].members.length}`);
    io.to(groupId).emit('update_members', groups[groupId].members);
  });

  socket.on('submit_votes', ({ groupId, userName, likes, dislikes }) => {
    if (!groups[groupId]) return;

    groups[groupId].votes[userName] = { likes, dislikes };
    console.log(`User ${userName} voted in ${groupId}`);
    
    const totalMembers = groups[groupId].members.length;
    const currentVotes = Object.keys(groups[groupId].votes).length;

    console.log(`Votes: ${currentVotes}/${totalMembers}`);

    // Check completion
    if (totalMembers > 0 && currentVotes >= totalMembers) {
      const allLikes = Object.values(groups[groupId].votes).flatMap(v => v.likes);
      const counts = {};
      allLikes.forEach(id => { counts[id] = (counts[id] || 0) + 1; });
      const rankedIds = Object.keys(counts).sort((a, b) => counts[b] - counts[a]);
      const topPicks = groups[groupId].restaurants.filter(r => rankedIds.slice(0, 5).includes(r.id));
      
      console.log(`Voting complete for ${groupId}. Emitting results.`);
      io.to(groupId).emit('voting_complete', topPicks);
    }
  });
  
  socket.on('final_choice', ({ groupId, restaurantId }) => {
      const r = groups[groupId].restaurants.find(item => item.id === restaurantId);
      if(r) {
        console.log(`Winner in ${groupId}: ${r.name}`);
        io.to(groupId).emit('winner_declared', r);
      }
  });
});

httpServer.listen(PORT, '0.0.0.0', () => {
  console.log(`Backend running on http://0.0.0.0:${PORT}`);
});