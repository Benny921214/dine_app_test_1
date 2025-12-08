
import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import axios from 'axios';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

dotenv.config();

const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: "*", 
    methods: ["GET", "POST", "PUT", "DELETE"]
  }
});

// Increase payload size for base64 image uploads
app.use(express.json({ limit: '50mb' }));
app.use(cors());

const GOOGLE_API_KEY = process.env.API_KEY; 
const PORT = 3001;

// --- DATABASE SETUP ---
const DB_FILE = path.resolve('database.json');

// Initialize DB if not exists
if (!fs.existsSync(DB_FILE)) {
    const initialData = {
        restaurants: []
    };
    fs.writeFileSync(DB_FILE, JSON.stringify(initialData, null, 2));
}

// Database Helpers
function readDB() {
    try {
        const data = fs.readFileSync(DB_FILE, 'utf-8');
        return JSON.parse(data);
    } catch (e) {
        console.error("DB Read Error", e);
        return { restaurants: [] };
    }
}

function writeDB(data) {
    try {
        fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2));
    } catch (e) {
        console.error("DB Write Error", e);
    }
}

// --- GEOMETRY HELPERS ---
function deg2rad(deg) {
  return deg * (Math.PI/180);
}

function getDistanceFromLatLonInKm(lat1, lon1, lat2, lon2) {
  if (!lat1 || !lon1 || !lat2 || !lon2) return 0;
  var R = 6371; // Radius of the earth in km
  var dLat = deg2rad(lat2-lat1);  
  var dLon = deg2rad(lon2-lon1);
  var a =
    Math.sin(dLat/2) * Math.sin(dLat/2) +
    Math.cos(deg2rad(lat1)) * Math.cos(deg2rad(lat2)) *
    Math.sin(dLon/2) * Math.sin(dLon/2)
    ;
  var c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  var d = R * c; // Distance in km
  return parseFloat(d.toFixed(1));
}

// --- ROUTES ---

// 1. GET ALL RESTAURANTS (with optional filtering)
app.get('/api/restaurants', (req, res) => {
    const db = readDB();
    res.json(db.restaurants);
});

// 2. GET NEARBY RESTAURANTS (The main consumer endpoint)
app.get('/api/restaurants/nearby', (req, res) => {
    const { lat, lng, radius } = req.query;
    const userLat = parseFloat(lat);
    const userLng = parseFloat(lng);
    const searchRadius = parseInt(radius) || 5000; // meters

    if (isNaN(userLat) || isNaN(userLng)) {
        return res.status(400).json({ error: "Invalid coordinates" });
    }

    const db = readDB();
    
    // Filter by distance
    const results = db.restaurants.map(r => {
        const dist = getDistanceFromLatLonInKm(userLat, userLng, r.lat, r.lng);
        return { ...r, distanceKm: dist };
    }).filter(r => r.distanceKm * 1000 <= searchRadius);

    // Sort by distance default
    results.sort((a, b) => a.distanceKm - b.distanceKm);

    res.json({ success: true, restaurants: results });
});

// 3. CREATE RESTAURANT
app.post('/api/restaurants', (req, res) => {
    const db = readDB();
    const newRestaurant = {
        id: Math.random().toString(36).substring(7),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        photos: [],
        categories: [],
        ...req.body
    };
    
    db.restaurants.push(newRestaurant);
    writeDB(db);
    res.json(newRestaurant);
});

// 4. UPDATE RESTAURANT
app.put('/api/restaurants/:id', (req, res) => {
    const db = readDB();
    const idx = db.restaurants.findIndex(r => r.id === req.params.id);
    
    if (idx === -1) return res.status(404).json({ error: "Not found" });

    const updated = {
        ...db.restaurants[idx],
        ...req.body,
        updatedAt: new Date().toISOString()
    };
    
    db.restaurants[idx] = updated;
    writeDB(db);
    res.json(updated);
});

// 5. DELETE RESTAURANT
app.delete('/api/restaurants/:id', (req, res) => {
    const db = readDB();
    const initialLength = db.restaurants.length;
    db.restaurants = db.restaurants.filter(r => r.id !== req.params.id);
    
    if (db.restaurants.length === initialLength) {
        return res.status(404).json({ error: "Not found" });
    }
    
    writeDB(db);
    res.json({ success: true });
});

// 6. IMPORT FROM GOOGLE PLACES
app.post('/api/admin/import', async (req, res) => {
    const { placeId } = req.body;
    
    if (!GOOGLE_API_KEY) return res.status(500).json({ error: "No API Key configured" });

    try {
        const response = await axios.get('https://maps.googleapis.com/maps/api/place/details/json', {
            params: {
                place_id: placeId,
                fields: 'name,formatted_address,geometry,photos,rating,price_level,opening_hours,formatted_phone_number,types,editorial_summary',
                key: GOOGLE_API_KEY,
                language: 'zh-TW'
            }
        });

        const data = response.data.result;
        if (!data) return res.status(404).json({ error: "Place not found" });

        const db = readDB();
        
        // Check if exists
        const exists = db.restaurants.find(r => r.googlePlaceId === placeId);
        if (exists) return res.status(400).json({ error: "Restaurant already exists" });

        // Transform Photos
        const protocol = req.protocol;
        const host = req.get('host');
        
        const photos = (data.photos || []).slice(0, 5).map(p => ({
            id: Math.random().toString(36).substring(7),
            // Store a URL that points to our own proxy
            url: `${protocol}://${host}/api/photo/${p.photo_reference}`,
            isPrimary: false,
            source: 'GOOGLE',
            uploadedAt: new Date().toISOString()
        }));

        if (photos.length > 0) photos[0].isPrimary = true;

        const newRestaurant = {
            id: Math.random().toString(36).substring(7),
            googlePlaceId: placeId,
            name: data.name,
            address: data.formatted_address,
            lat: data.geometry.location.lat,
            lng: data.geometry.location.lng,
            phone: data.formatted_phone_number || '',
            rating: data.rating || 0,
            priceLevel: data.price_level || 1,
            description: data.editorial_summary?.overview || (data.types ? data.types.join(', ') : 'Imported from Google'),
            categories: data.types || [],
            opening_hours: data.opening_hours ? (data.opening_hours.weekday_text?.join('\n') || 'See Maps') : 'Unknown',
            isOpen: data.opening_hours?.open_now ?? true,
            photos: photos,
            // Defaults
            avgCostMin: (data.price_level || 1) * 150,
            avgCostMax: (data.price_level || 1) * 300,
            avgWaitMin: 15,
            avgWaitMax: 45,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };

        db.restaurants.push(newRestaurant);
        writeDB(db);
        
        res.json(newRestaurant);

    } catch (e) {
        console.error("Import Error", e);
        res.status(500).json({ error: e.message });
    }
});

// 7. SEARCH GOOGLE PLACES (Helper for Admin to find Place IDs)
app.get('/api/admin/search-google', async (req, res) => {
    const { query, lat, lng } = req.query;
    
    if (!GOOGLE_API_KEY) return res.status(500).json({ error: "No API Key" });

    try {
        const params = {
            query: query,
            key: GOOGLE_API_KEY,
            language: 'zh-TW'
        };
        
        if (lat && lng) {
            params.location = `${lat},${lng}`;
            params.radius = 5000;
        }

        const response = await axios.get('https://maps.googleapis.com/maps/api/place/textsearch/json', { params });
        res.json(response.data.results);
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});


// Proxy Photo
app.get('/api/photo/:reference', async (req, res) => {
  const { reference } = req.params;
  const maxWidth = req.query.maxwidth || 400;
  
  const url = `https://maps.googleapis.com/maps/api/place/photo?maxwidth=${maxWidth}&photo_reference=${reference}&key=${GOOGLE_API_KEY}`;
  try {
    const response = await axios.get(url, { responseType: 'stream' });
    
    // Forward Content-Type if available to ensure browser treats it as image
    if (response.headers['content-type']) {
        res.set('Content-Type', response.headers['content-type']);
    } else {
        res.set('Content-Type', 'image/jpeg');
    }
    
    res.set('Cache-Control', 'public, max-age=86400');
    response.data.pipe(res);
  } catch (error) {
    // Return a fallback image on error
    res.redirect('https://via.placeholder.com/400?text=Image+Error');
  }
});


// Socket.IO Logic
const groups = {};
io.on('connection', (socket) => {
  socket.on('join_room', ({ groupId, userName }) => {
    socket.join(groupId);
    if (!groups[groupId]) groups[groupId] = { members: [], votes: {}, restaurants: [] };
    if (!groups[groupId].members.includes(userName)) groups[groupId].members.push(userName);
    io.to(groupId).emit('update_members', groups[groupId].members);
  });

  socket.on('submit_votes', ({ groupId, userName, likes, dislikes }) => {
    if (!groups[groupId]) return;
    groups[groupId].votes[userName] = { likes, dislikes };
    
    const totalMembers = groups[groupId].members.length;
    const currentVotes = Object.keys(groups[groupId].votes).length;

    if (totalMembers > 0 && currentVotes >= totalMembers) {
      const allLikes = Object.values(groups[groupId].votes).flatMap(v => v.likes);
      const counts = {};
      allLikes.forEach(id => { counts[id] = (counts[id] || 0) + 1; });
      const rankedIds = Object.keys(counts).sort((a, b) => counts[b] - counts[a]);
      const topPicks = groups[groupId].restaurants.filter(r => rankedIds.slice(0, 5).includes(r.id));
      io.to(groupId).emit('voting_complete', topPicks);
    }
  });
  
  socket.on('final_choice', ({ groupId, restaurantId }) => {
      const r = groups[groupId].restaurants.find(item => item.id === restaurantId);
      if(r) io.to(groupId).emit('winner_declared', r);
  });
});

// Group Start Endpoint
app.post('/api/group/start', async (req, res) => {
    const { groupId, config } = req.body;
    const db = readDB();
    
    // Simple filter logic for group session
    let results = db.restaurants;
    
    if (config.area && config.area !== 'All Nearby') {
        results = results.filter(r => r.address.includes(config.area) || (r.area && r.area.includes(config.area)));
    }
    
    // Shuffle and slice
    results = results.sort(() => 0.5 - Math.random()).slice(0, config.swipingAmount || 15);

    // Init Group
    if(!groups[groupId]) {
        groups[groupId] = { members: [], restaurants: results, votes: {}, status: 'VOTING', config };
    } else {
        groups[groupId].restaurants = results;
    }

    res.json({ success: true, restaurants: results });
});


httpServer.listen(PORT, '0.0.0.0', () => {
  console.log(`Backend running on http://0.0.0.0:${PORT}`);
  console.log(`Persistent Database: ${DB_FILE}`);
});
