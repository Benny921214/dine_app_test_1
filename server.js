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
    origin: "*", // Allow all for local dev
    methods: ["GET", "POST"]
  }
});

app.use(cors());
app.use(express.json());

const GOOGLE_API_KEY = process.env.API_KEY; 
const PORT = 3001;

// In-memory store for groups
// Structure: { [groupId]: { members: [], restaurants: [], votes: { [userId]: { likes: [], dislikes: [] } }, config: {} } }
const groups = {};

// Helper: Fetch Google Places
async function searchPlaces(query, type = 'restaurant') {
  try {
    const response = await axios.get('https://maps.googleapis.com/maps/api/place/textsearch/json', {
      params: {
        query: query,
        type: type,
        key: GOOGLE_API_KEY,
        language: 'zh-TW' // Force Traditional Chinese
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
  const url = `https://maps.googleapis.com/maps/api/place/photo?maxwidth=800&photo_reference=${reference}&key=${GOOGLE_API_KEY}`;
  try {
    const response = await axios.get(url, { responseType: 'stream' });
    response.data.pipe(res);
  } catch (error) {
    res.status(404).send('Image not found');
  }
});

// API: Create/Join Group & Fetch Data
app.post('/api/group/start', async (req, res) => {
  const { groupId, config } = req.body;
  const area = config.area || 'Hsinchu';
  const foodType = config.isVegetarian ? 'Vegetarian' : 'Food';
  
  // 1. Fetch Real Data
  const query = `${area} ${foodType} restaurant`;
  const rawPlaces = await searchPlaces(query);
  
  // 2. Format Data
  const restaurants = rawPlaces.map(p => ({
    id: p.place_id,
    googlePlaceId: p.place_id,
    name: p.name, // EXACT NAME
    rating: p.rating || 0,
    userRatingsTotal: p.user_ratings_total,
    address: p.formatted_address, // EXACT ADDRESS
    lat: p.geometry.location.lat,
    lng: p.geometry.location.lng,
    isOpen: p.opening_hours?.open_now ?? true,
    priceLevel: p.price_level,
    // Construct Photo URL pointing to our proxy
    images: p.photos ? p.photos.map(ph => `http://${req.headers.host}/api/photo/${ph.photo_reference}`) : ['https://via.placeholder.com/400?text=No+Photo'],
    // Helpers
    avgCostMin: (p.price_level || 1) * 150,
    avgCostMax: (p.price_level || 1) * 300,
    avgWaitMin: 15, // Estimate
    avgWaitMax: 45, // Estimate
    foodTypes: p.types ? p.types.filter(t => t !== 'restaurant' && t !== 'point_of_interest') : [],
    description: `${p.rating}★ (${p.user_ratings_total || 0} reviews). ${p.formatted_address}`,
    services: p.business_status === 'OPERATIONAL' ? ['Open'] : ['Closed']
  })).slice(0, config.swipingAmount || 15);

  // 3. Init Group State
  groups[groupId] = {
    members: [],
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
        // Handle reconnecting to non-existent room (maybe restart app logic)
        socket.emit('error', 'Group expired or not found');
        return;
    }
    
    // Add member if not exists
    if (!groups[groupId].members.includes(userName)) {
        groups[groupId].members.push(userName);
    }
    
    // Broadcast member update
    io.to(groupId).emit('update_members', groups[groupId].members);
  });

  socket.on('submit_votes', ({ groupId, userName, likes, dislikes }) => {
    if (!groups[groupId]) return;

    groups[groupId].votes[userName] = { likes, dislikes };
    
    // Check if everyone voted (simple logic: matches active members count)
    // For now, we just broadcast progress or trigger calculation
    const totalMembers = groups[groupId].members.length;
    const votedMembers = Object.keys(groups[groupId].votes).length;

    if (votedMembers >= totalMembers) {
      // Calculate results
      const allLikes = Object.values(groups[groupId].votes).flatMap(v => v.likes);
      
      // Count frequency
      const counts = {};
      allLikes.forEach(id => { counts[id] = (counts[id] || 0) + 1; });
      
      // Sort restaurants by likes
      const rankedIds = Object.keys(counts).sort((a, b) => counts[b] - counts[a]);
      const topPicks = groups[groupId].restaurants.filter(r => rankedIds.slice(0, 5).includes(r.id));
      
      io.to(groupId).emit('voting_complete', topPicks);
    }
  });
  
  socket.on('final_choice', ({ groupId, restaurantId }) => {
      // Simple logic: First person to click "Confirm" sets the winner (or add another voting phase)
      const r = groups[groupId].restaurants.find(r => r.id === restaurantId);
      io.to(groupId).emit('winner_declared', r);
  });
});

httpServer.listen(PORT, '0.0.0.0', () => {
  console.log(`Server running on http://0.0.0.0:${PORT}`);
});
