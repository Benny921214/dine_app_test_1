
import React, { useState, useEffect } from 'react';
import { Plus, Search, Edit2, Trash2, Database, Download, MapPin, Star } from 'lucide-react';
import { Restaurant } from '../types';
import { getAllRestaurants, deleteRestaurant, createRestaurant, updateRestaurant, searchGooglePlaces, importGooglePlace, getBackendUrl } from '../services/restaurantService';
import RestaurantEditor from '../components/RestaurantEditor';

const Admin: React.FC = () => {
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [filter, setFilter] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showEditor, setShowEditor] = useState(false);
  const [loading, setLoading] = useState(false);

  // Import State
  const [showImport, setShowImport] = useState(false);
  const [importQuery, setImportQuery] = useState('');
  const [importResults, setImportResults] = useState<any[]>([]);
  const [searchingImport, setSearchingImport] = useState(false);
  
  // Location for search bias
  const [userLocation, setUserLocation] = useState<{lat: number, lng: number} | null>(null);

  useEffect(() => {
    loadData();
    
    // Get location for better search results
    if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
            (position) => {
                setUserLocation({
                    lat: position.coords.latitude,
                    lng: position.coords.longitude
                });
            },
            (error) => {
                console.warn("Admin location access denied for search bias", error);
            }
        );
    }
  }, []);

  // Auto-search effect with debounce
  useEffect(() => {
    const timer = setTimeout(() => {
      if (importQuery.trim()) {
        handleImportSearch();
      } else {
        setImportResults([]);
      }
    }, 500); // 500ms debounce

    return () => clearTimeout(timer);
  }, [importQuery]);

  const loadData = async () => {
    setLoading(true);
    try {
        const data = await getAllRestaurants();
        if (Array.isArray(data)) {
            setRestaurants(data);
        } else {
            console.error("Invalid data format", data);
            setRestaurants([]);
        }
    } catch (e) {
        console.error("Load failed", e);
        setRestaurants([]);
    } finally {
        setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
      if (confirm('Are you sure you want to delete this restaurant?')) {
          await deleteRestaurant(id);
          // Optimistic delete
          setRestaurants(prev => prev.filter(r => r.id !== id));
      }
  };

  const handleSave = async (data: Partial<Restaurant>) => {
      try {
        if (data.id) {
            const updated = await updateRestaurant(data.id, data);
            setRestaurants(prev => prev.map(r => r.id === updated.id ? updated : r));
        } else {
            const created = await createRestaurant(data);
            setRestaurants(prev => [...prev, created]);
        }
        setShowEditor(false);
        setEditingId(null);
      } catch (e) {
          alert("Failed to save. Backend might be offline.");
      }
  };

  const handleImportSearch = async () => {
      if (!importQuery.trim()) {
          setImportResults([]);
          return;
      }
      
      setSearchingImport(true);
      try {
        const results = await searchGooglePlaces(
            importQuery,
            userLocation?.lat,
            userLocation?.lng
        );
        setImportResults(Array.isArray(results) ? results : []);
      } catch (e) {
          // Suppress error logging, as searchGooglePlaces handles it
          setImportResults([]);
      } finally {
        setSearchingImport(false);
      }
  };

  const handleImport = async (placeId: string) => {
      setLoading(true);
      try {
          const newRestaurant = await importGooglePlace(placeId);
          setShowImport(false);
          setImportQuery('');
          setImportResults([]);
          // Manually add to state so we don't rely on loadData() re-fetching (which might fail in offline mode)
          setRestaurants(prev => [...prev, newRestaurant]);
      } catch (e: any) {
          alert("Import failed: " + e.message);
      } finally {
          setLoading(false);
      }
  };

  const filtered = restaurants.filter(r => r.name.toLowerCase().includes(filter.toLowerCase()));

  return (
    <div className="min-h-screen bg-gray-100 pb-20">
      <div className="bg-white shadow px-6 py-4 flex justify-between items-center sticky top-0 z-10">
        <h1 className="text-xl font-bold flex items-center gap-2"><Database className="text-primary"/> Admin Dashboard</h1>
        <div className="flex gap-2">
            <button onClick={() => setShowImport(true)} className="bg-blue-50 text-blue-600 px-4 py-2 rounded-lg font-bold text-sm flex items-center gap-1">
                <Download size={16} /> Import from Google
            </button>
            <button onClick={() => { setEditingId(null); setShowEditor(true); }} className="bg-primary text-white px-4 py-2 rounded-lg font-bold text-sm flex items-center gap-1">
                <Plus size={16} /> Add New
            </button>
        </div>
      </div>

      <div className="p-6 max-w-4xl mx-auto">
        <div className="mb-6 relative">
            <input 
                type="text" 
                placeholder="Search database..." 
                className="w-full pl-10 pr-4 py-3 rounded-xl border-none shadow-sm"
                value={filter}
                onChange={e => setFilter(e.target.value)}
            />
            <Search className="absolute left-3 top-3.5 text-gray-400" size={20} />
        </div>

        {loading && restaurants.length === 0 && <div className="text-center py-10">Loading...</div>}

        <div className="bg-white rounded-xl shadow-sm overflow-hidden">
            <table className="w-full text-left">
                <thead className="bg-gray-50 border-b">
                    <tr>
                        <th className="p-4 text-sm font-semibold text-gray-600">Restaurant</th>
                        <th className="p-4 text-sm font-semibold text-gray-600 hidden md:table-cell">Address</th>
                        <th className="p-4 text-sm font-semibold text-gray-600 text-right">Actions</th>
                    </tr>
                </thead>
                <tbody className="divide-y">
                    {filtered.map(r => (
                        <tr key={r.id} className="hover:bg-gray-50">
                            <td className="p-4">
                                <div className="font-bold text-gray-900">{r.name}</div>
                                <div className="text-xs text-gray-500 md:hidden">{r.address}</div>
                                <div className="text-xs text-gray-400 mt-1">{r.photos?.length || 0} photos • {r.rating}★</div>
                            </td>
                            <td className="p-4 hidden md:table-cell text-sm text-gray-600">{r.address}</td>
                            <td className="p-4 text-right">
                                <div className="flex justify-end gap-2">
                                    <button onClick={() => { setEditingId(r.id); setShowEditor(true); }} className="p-2 text-blue-600 hover:bg-blue-50 rounded"><Edit2 size={18}/></button>
                                    <button onClick={() => handleDelete(r.id)} className="p-2 text-red-600 hover:bg-red-50 rounded"><Trash2 size={18}/></button>
                                </div>
                            </td>
                        </tr>
                    ))}
                    {filtered.length === 0 && !loading && (
                        <tr><td colSpan={3} className="p-8 text-center text-gray-400">No restaurants found in database.</td></tr>
                    )}
                </tbody>
            </table>
        </div>
      </div>

      {/* Import Modal */}
      {showImport && (
          <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
              <div className="bg-white rounded-xl w-full max-w-lg p-6 max-h-[85vh] flex flex-col shadow-2xl">
                  <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
                      <Download size={24} className="text-blue-600" />
                      Import from Google Maps
                  </h2>
                  <div className="relative mb-4">
                      <MapPin size={16} className="absolute left-3 top-3.5 text-gray-400" />
                      <input 
                        type="text" 
                        placeholder="Type to search Google Maps..." 
                        className="w-full pl-9 p-3 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                        value={importQuery}
                        onChange={e => setImportQuery(e.target.value)}
                        autoFocus
                      />
                      {searchingImport && (
                          <div className="absolute right-3 top-3.5 animate-spin w-4 h-4 border-2 border-blue-500 border-t-transparent rounded-full"></div>
                      )}
                  </div>
                  
                  <div className="flex-1 overflow-y-auto space-y-3 pr-1">
                      {importResults.map(res => (
                          <div key={res.place_id} className="p-3 border rounded-lg hover:bg-blue-50 transition-colors flex gap-3 items-start group">
                              <div className="w-16 h-16 bg-gray-200 rounded-md shrink-0 overflow-hidden relative">
                                  {res.photos && res.photos[0] ? (
                                      <img 
                                        src={`${getBackendUrl()}/api/photo/${res.photos[0].photo_reference}?maxwidth=100`} 
                                        className="w-full h-full object-cover" 
                                        alt=""
                                        onError={(e) => { e.currentTarget.style.display='none'; }}
                                      />
                                  ) : (
                                      <div className="w-full h-full flex items-center justify-center text-gray-400 text-xs">No Pic</div>
                                  )}
                              </div>
                              
                              <div className="flex-1 min-w-0">
                                  <div className="font-bold text-gray-900 truncate">{res.name}</div>
                                  <div className="text-xs text-gray-500 truncate">{res.formatted_address}</div>
                                  <div className="flex items-center gap-2 text-xs mt-1">
                                      {res.rating && (
                                          <span className="flex items-center text-orange-500 font-bold bg-orange-50 px-1.5 rounded">
                                              {res.rating} <Star size={10} className="ml-0.5 fill-orange-500" />
                                          </span>
                                      )}
                                      {res.user_ratings_total && <span className="text-gray-400">({res.user_ratings_total})</span>}
                                      {res.opening_hours?.open_now !== undefined && (
                                          <span className={`font-medium ${res.opening_hours.open_now ? "text-green-600" : "text-red-500"}`}>
                                              {res.opening_hours.open_now ? "Open" : "Closed"}
                                          </span>
                                      )}
                                  </div>
                              </div>
                              
                              <button 
                                onClick={() => handleImport(res.place_id)} 
                                className="bg-white border border-green-600 text-green-600 hover:bg-green-600 hover:text-white px-3 py-1.5 rounded-lg text-sm font-bold whitespace-nowrap self-center transition-colors shadow-sm"
                              >
                                  Import
                              </button>
                          </div>
                      ))}
                      
                      {!searchingImport && importQuery && importResults.length === 0 && (
                          <div className="text-gray-400 text-center py-8">
                              No results found.
                          </div>
                      )}
                      
                      {!importQuery && (
                          <div className="text-gray-400 text-center py-8 flex flex-col items-center gap-2">
                              <Search size={32} className="opacity-20" />
                              <p>Start typing to find places</p>
                          </div>
                      )}
                  </div>
                  
                  <button onClick={() => setShowImport(false)} className="mt-4 w-full py-3 bg-gray-100 hover:bg-gray-200 rounded-xl text-gray-700 font-bold transition-colors">
                      Cancel
                  </button>
              </div>
          </div>
      )}

      {/* Editor Modal */}
      {showEditor && (
          <RestaurantEditor 
            initialData={editingId ? restaurants.find(r => r.id === editingId) : undefined}
            onSave={handleSave}
            onCancel={() => setShowEditor(false)}
          />
      )}
    </div>
  );
};

export default Admin;
