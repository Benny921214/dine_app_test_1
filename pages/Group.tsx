import React, { useState, useEffect } from 'react';
import { ArrowLeft, Plus, X, Info, Clock, DollarSign, Star, MapPin, ChevronLeft } from 'lucide-react';
import { motion, useMotionValue, useTransform, PanInfo } from 'framer-motion';
import { MOCK_GROUPS, MOCK_RESTAURANTS, AREAS } from '../mockData';
import { Group, Restaurant } from '../types';
import RestaurantDetail from '../components/RestaurantDetail';

// --- Sub-Components ---

// 1. Group List View
const GroupListView = ({ groups, onCreateClick, onGroupClick }: { groups: Group[], onCreateClick: () => void, onGroupClick: (g: Group) => void }) => (
  <div className="p-6 space-y-6 pt-12">
    <button 
        onClick={onCreateClick}
        className="w-full py-4 border-2 border-dashed border-primary text-primary font-bold rounded-xl flex items-center justify-center gap-2 hover:bg-red-50 transition-colors"
    >
        <Plus size={24} /> ADD NEW GROUP
    </button>

    <div className="space-y-4">
        <h2 className="font-bold text-gray-500 text-sm uppercase tracking-wider">Your Groups</h2>
        {groups.map(group => (
            <div 
                key={group.id} 
                onClick={() => onGroupClick(group)}
                className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 flex flex-col gap-1 cursor-pointer active:scale-98 transition-transform"
            >
                <div className="flex justify-between items-start">
                    <h3 className="font-bold text-lg">{group.name}</h3>
                    <span className="text-xs font-medium text-gray-400 bg-gray-100 px-2 py-1 rounded">{group.area}</span>
                </div>
                <p className="text-gray-500 text-sm truncate">{group.note}</p>
                <div className="flex justify-between text-xs text-gray-400 mt-2">
                    <span>{group.date} @ {group.time}</span>
                    <span>{group.members.length} members</span>
                </div>
            </div>
        ))}
    </div>
  </div>
);

// 2. Create Group Form
const CreateGroupForm = ({ onBack, onCreate }: { onBack: () => void, onCreate: (g: Group) => void }) => {
    const [formData, setFormData] = useState({
        name: '', 
        note: '', 
        area: '', 
        date: '', 
        time: '', 
        swiping: '10', 
        vegetarian: false,
        priceRange: '200-600',
        maxWait: '15 min'
    });

    const handleSubmit = () => {
        const newGroup: Group = {
            id: Date.now().toString(),
            name: formData.name || 'New Group',
            note: formData.note,
            area: formData.area,
            date: formData.date,
            time: formData.time,
            swipingAmount: parseInt(formData.swiping) || 10,
            isVegetarian: formData.vegetarian,
            members: ['You'],
            inviteLink: 'https://dine.decide/join/' + Date.now(),
            idealPriceRange: formData.priceRange,
            maxWaitTime: formData.maxWait
        };
        onCreate(newGroup);
    };

    return (
        <div className="p-6 pt-8 min-h-screen bg-white pb-20">
            <h2 className="text-2xl font-bold mb-6">Create New Group</h2>
            <div className="space-y-4">
                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Group Name</label>
                    <input type="text" className="w-full p-3 border rounded-lg bg-gray-50" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} placeholder="e.g. Friday Dinner" />
                </div>
                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Note</label>
                    <textarea className="w-full p-3 border rounded-lg bg-gray-50" rows={2} value={formData.note} onChange={e => setFormData({...formData, note: e.target.value})} placeholder="Any special notes..." />
                </div>
                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Ideal Area</label>
                    <select className="w-full p-3 border rounded-lg bg-gray-50" value={formData.area} onChange={e => setFormData({...formData, area: e.target.value})}>
                        <option value="">Select Area</option>
                        {AREAS.map(a => <option key={a} value={a}>{a}</option>)}
                    </select>
                </div>
                <div className="flex gap-4">
                    <div className="flex-1">
                        <label className="block text-sm font-medium text-gray-700 mb-1">Date</label>
                        <input type="text" placeholder="MM/DD" className="w-full p-3 border rounded-lg bg-gray-50" value={formData.date} onChange={e => setFormData({...formData, date: e.target.value})} />
                    </div>
                    <div className="flex-1">
                        <label className="block text-sm font-medium text-gray-700 mb-1">Time</label>
                        <input type="text" placeholder="HH:MM" className="w-full p-3 border rounded-lg bg-gray-50" value={formData.time} onChange={e => setFormData({...formData, time: e.target.value})} />
                    </div>
                </div>
                
                <div className="flex gap-4">
                    <div className="flex-1">
                        <label className="block text-sm font-medium text-gray-700 mb-1">Ideal Price</label>
                        <input type="text" placeholder="200-600" className="w-full p-3 border rounded-lg bg-gray-50" value={formData.priceRange} onChange={e => setFormData({...formData, priceRange: e.target.value})} />
                    </div>
                     <div className="flex-1">
                        <label className="block text-sm font-medium text-gray-700 mb-1">Max Wait</label>
                        <input type="text" placeholder="15 min" className="w-full p-3 border rounded-lg bg-gray-50" value={formData.maxWait} onChange={e => setFormData({...formData, maxWait: e.target.value})} />
                    </div>
                </div>

                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Swiping Amount</label>
                    <input type="number" className="w-full p-3 border rounded-lg bg-gray-50" value={formData.swiping} onChange={e => setFormData({...formData, swiping: e.target.value})} />
                </div>
                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Are there vegetarians in your group?</label>
                    <div className="flex gap-4">
                        <button 
                            onClick={() => setFormData({...formData, vegetarian: true})}
                            className={`flex-1 py-3 rounded-lg border ${formData.vegetarian ? 'bg-green-100 border-green-500 text-green-800 font-bold' : 'border-gray-200'}`}
                        >Yes</button>
                        <button 
                            onClick={() => setFormData({...formData, vegetarian: false})}
                            className={`flex-1 py-3 rounded-lg border ${!formData.vegetarian ? 'bg-gray-200 border-gray-400 text-gray-800 font-bold' : 'border-gray-200'}`}
                        >No</button>
                    </div>
                </div>
            </div>

            <div className="flex gap-4 mt-8 pb-8">
                <button onClick={onBack} className="flex-1 py-3 border border-gray-300 rounded-xl font-bold text-gray-600">Back</button>
                <button onClick={handleSubmit} className="flex-1 py-3 bg-primary text-white rounded-xl font-bold shadow-lg">Create</button>
            </div>
        </div>
    );
};

// 3. Group Detail View
const GroupDetailView = ({ group, onBack, onStart }: { group: Group, onBack: () => void, onStart: () => void }) => (
    <div className="p-6 pt-8 min-h-screen bg-gray-50 pb-24">
        <div className="bg-white rounded-2xl p-6 shadow-sm space-y-4 mb-6">
            <div className="flex justify-between items-start">
                 <h1 className="text-2xl font-bold text-gray-900">{group.name}</h1>
                 <button className="text-primary text-sm font-bold">Edit</button>
            </div>
            {group.note && <p className="text-gray-600 bg-gray-100 p-3 rounded-lg text-sm">{group.note}</p>}
            
            <div className="grid grid-cols-2 gap-y-3 text-sm text-gray-600">
                <div><span className="font-semibold block text-xs text-gray-400">Date & Time</span>{group.date} @ {group.time}</div>
                <div><span className="font-semibold block text-xs text-gray-400">Area</span>{group.area}</div>
                <div><span className="font-semibold block text-xs text-gray-400">Ideal Price</span>{group.idealPriceRange}</div>
                <div><span className="font-semibold block text-xs text-gray-400">Max Wait</span>{group.maxWaitTime}</div>
                <div><span className="font-semibold block text-xs text-gray-400">Swiping</span>{group.swipingAmount} cards</div>
                <div><span className="font-semibold block text-xs text-gray-400">Vegetarian</span>{group.isVegetarian ? 'Yes' : 'No'}</div>
            </div>

            <div className="bg-blue-50 p-3 rounded-lg border border-blue-100">
                <div className="text-xs text-blue-500 font-bold mb-1">Invite Link</div>
                <div className="text-sm text-blue-700 truncate select-all">{group.inviteLink}</div>
            </div>
        </div>

        <div className="bg-white rounded-2xl p-6 shadow-sm">
            <div className="flex justify-between items-center mb-4">
                <h3 className="font-bold text-lg">Members</h3>
                <button className="text-primary text-sm font-bold">See all</button>
            </div>
            <div className="space-y-2">
                {group.members.map((m, i) => (
                    <div key={i} className="flex items-center gap-3">
                        <div className="w-8 h-8 bg-gray-200 rounded-full flex items-center justify-center text-xs font-bold">{m[0]}</div>
                        <span className="text-gray-700">{m}</span>
                    </div>
                ))}
            </div>
        </div>

        <div className="fixed bottom-0 left-0 right-0 p-4 bg-white border-t border-gray-200 flex gap-3 items-center justify-between z-10">
             <button onClick={onBack} className="px-6 py-3 border border-gray-300 rounded-xl font-bold text-gray-600">Back</button>
             <button className="px-6 py-3 border border-gray-300 rounded-xl font-bold text-gray-600">History</button>
             <button onClick={onStart} className="flex-1 py-3 bg-primary text-white rounded-xl font-bold shadow-lg">Start</button>
        </div>
    </div>
);

// 4. Swiping View (Tinder Style)
const SwipingView = ({ restaurants, onFinish, onOpenDetail, onBack }: { restaurants: Restaurant[], onFinish: (likes: string[], dislikes: string[]) => void, onOpenDetail: (r: Restaurant) => void, onBack: () => void }) => {
    const [currentIndex, setCurrentIndex] = useState(restaurants.length - 1);
    const [likes, setLikes] = useState<string[]>([]);
    const [dislikes, setDislikes] = useState<string[]>([]);
    
    const x = useMotionValue(0);
    const rotate = useTransform(x, [-200, 200], [-20, 20]);
    
    // Requirements: Left swipe = Like, Right swipe = Dislike (User Specified)
    // Opacity logic needs to match
    const likeOpacity = useTransform(x, [-150, -50], [1, 0]); // Left -> Like (Green)
    const nopeOpacity = useTransform(x, [50, 150], [0, 1]); // Right -> Dislike (Red)
    
    const handleDragEnd = (event: any, info: PanInfo) => {
        const offset = info.offset.x;
        const velocity = info.velocity.x;

        if (offset < -100 || velocity < -500) {
            // Left Swipe (Like)
            setLikes([...likes, restaurants[currentIndex].id]);
            setCurrentIndex(prev => prev - 1);
        } else if (offset > 100 || velocity > 500) {
            // Right Swipe (Dislike)
            setDislikes([...dislikes, restaurants[currentIndex].id]);
            setCurrentIndex(prev => prev - 1);
        }
    };

    useEffect(() => {
        if (currentIndex < 0) {
            onFinish(likes, dislikes);
        }
    }, [currentIndex, likes, dislikes, onFinish]);

    if (currentIndex < 0) return <div className="flex items-center justify-center h-screen bg-primary text-white font-bold text-xl">Compiling Results...</div>;

    return (
        <div className="fixed inset-0 bg-gray-100 z-50 overflow-hidden flex flex-col items-center justify-center">
            {/* Header / Back Button */}
            <div className="absolute top-0 left-0 right-0 p-4 z-50 flex justify-between items-center">
                <button onClick={onBack} className="p-2 bg-white rounded-full shadow-md text-gray-700">
                    <ChevronLeft size={24} />
                </button>
                <div className="bg-white/80 backdrop-blur-md px-4 py-1 rounded-full text-xs font-bold text-gray-600 shadow-sm">
                    {restaurants.length - 1 - currentIndex} / {restaurants.length}
                </div>
                <div className="w-10"></div> {/* Spacer */}
            </div>

            <div className="relative w-full max-w-sm h-[75vh] px-4 mt-8">
                {restaurants.map((r, index) => {
                    if (index > currentIndex) return null;
                    const isFront = index === currentIndex;
                    return (
                        <motion.div
                            key={r.id}
                            style={{ 
                                x: isFront ? x : 0, 
                                rotate: isFront ? rotate : 0, 
                                zIndex: index,
                                display: index > currentIndex ? 'none' : 'block'
                            }}
                            drag={isFront ? "x" : false}
                            dragConstraints={{ left: 0, right: 0 }}
                            onDragEnd={handleDragEnd}
                            className="absolute inset-x-4 top-0 bottom-0 bg-white rounded-3xl shadow-2xl overflow-hidden cursor-grab active:cursor-grabbing border border-gray-200 flex flex-col"
                        >
                            <div className="relative h-3/5 bg-gray-300 pointer-events-none group">
                                <img src={r.images[0]} alt={r.name} className="w-full h-full object-cover" />
                                
                                {/* Overlay Badges */}
                                <div className="absolute bottom-2 right-2 bg-black/60 text-white text-xs px-2 py-1 rounded backdrop-blur-sm flex items-center">
                                    <MapPin size={10} className="mr-1"/> {r.distanceKm} KM
                                </div>

                                {/* Swipe Indicators - Left=Like, Right=Dislike */}
                                <motion.div style={{ opacity: likeOpacity }} className="absolute top-6 right-6 border-4 border-green-500 text-green-500 font-bold text-4xl px-4 py-1 rounded-lg transform rotate-12 bg-white/50 backdrop-blur-sm">LIKE</motion.div>
                                <motion.div style={{ opacity: nopeOpacity }} className="absolute top-6 left-6 border-4 border-red-500 text-red-500 font-bold text-4xl px-4 py-1 rounded-lg transform -rotate-12 bg-white/50 backdrop-blur-sm">NOPE</motion.div>
                            </div>

                            <div className="p-5 h-2/5 flex flex-col relative bg-white">
                                <div className="flex-1">
                                    <div className="flex justify-between items-start mb-1">
                                        <h2 className="text-xl font-bold leading-tight line-clamp-2">{r.name}</h2>
                                        <div className="flex items-center text-yellow-500 font-bold bg-yellow-50 px-2 py-1 rounded-lg shrink-0 ml-2 text-xs">
                                            <Star size={12} fill="#EAB308" className="mr-1"/>{r.rating}
                                        </div>
                                    </div>
                                    
                                    <div className="text-xs text-gray-500 mb-2">{r.address}</div>
                                    
                                    <div className="grid grid-cols-2 gap-2 text-xs text-gray-600 mb-2">
                                        <span className="flex items-center gap-1 bg-gray-50 px-2 py-1.5 rounded"><DollarSign size={12}/> ${r.avgCostMin}-{r.avgCostMax}</span>
                                        <span className="flex items-center gap-1 bg-gray-50 px-2 py-1.5 rounded"><Clock size={12}/> Wait: {r.avgWaitMin}m</span>
                                        <span className="flex items-center gap-1 bg-gray-50 px-2 py-1.5 rounded col-span-2 truncate"><Info size={12} className="shrink-0"/> {r.foodTypes.join(', ')}</span>
                                    </div>
                                </div>
                                
                                <div className="flex justify-between items-center mt-2 pt-2 border-t border-gray-100">
                                     <div className="text-xs text-gray-400 flex flex-col items-center w-16">
                                        <ArrowLeft size={16} className="text-green-500 mb-1"/> 
                                        <span className="font-bold text-green-500">Like</span>
                                     </div>
                                     <button 
                                        onPointerDown={(e) => e.stopPropagation()} 
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            onOpenDetail(r);
                                        }}
                                        className="flex-1 mx-4 py-3 bg-gray-900 text-white rounded-xl text-sm font-bold shadow-lg active:scale-95 transition-transform"
                                    >
                                        See Detail
                                    </button>
                                    <div className="text-xs text-gray-400 flex flex-col items-center w-16">
                                        <span className="transform rotate-180 inline-block text-red-500 mb-1"><ArrowLeft size={16}/></span>
                                        <span className="font-bold text-red-500">Nope</span>
                                     </div>
                                </div>
                            </div>
                        </motion.div>
                    );
                })}
            </div>
            <div className="absolute bottom-8 text-gray-400 text-xs font-medium animate-pulse">
                 Swipe Left to Like / Right to Dislike
            </div>
        </div>
    );
};

// 5. Results View
const ResultsView = ({ likes, onClose }: { likes: string[], onClose: () => void }) => {
    const likedRestaurants = MOCK_RESTAURANTS.filter(r => likes.includes(r.id));

    return (
        <div className="fixed inset-0 bg-gray-50 z-40 p-6 overflow-y-auto pb-24 pt-12 animate-in slide-in-from-bottom-20 duration-500">
            <h1 className="text-2xl font-bold text-center mb-6">Voting Results</h1>
            <div className="space-y-4">
                {likedRestaurants.length === 0 ? (
                    <div className="text-center text-gray-500 mt-20 flex flex-col items-center">
                         <div className="bg-gray-200 p-4 rounded-full mb-4"><X size={32} /></div>
                         No restaurants were liked!
                    </div>
                ) : (
                    likedRestaurants.map((r, idx) => (
                        <div key={r.id} className="bg-white p-4 rounded-xl shadow border border-gray-100 relative overflow-hidden">
                             <div className="absolute top-0 left-0 bg-yellow-400 text-white px-3 py-1 rounded-br-xl font-bold z-10">#{idx + 1}</div>
                             <div className="flex gap-4 mt-2">
                                <img src={r.images[0]} className="w-20 h-20 rounded-lg object-cover bg-gray-200 shrink-0" alt=""/>
                                <div className="flex-1">
                                    <h3 className="font-bold text-lg leading-tight mb-1">{r.name}</h3>
                                    <div className="flex items-center text-xs text-gray-500 mb-2">
                                        <Star size={12} fill="#9ca3af" className="mr-1"/> {r.rating} • {r.area}
                                    </div>
                                    <div className="flex -space-x-2">
                                        <div className="w-6 h-6 rounded-full bg-blue-500 border-2 border-white flex items-center justify-center text-[10px] text-white font-bold">A</div>
                                        <div className="w-6 h-6 rounded-full bg-green-500 border-2 border-white flex items-center justify-center text-[10px] text-white font-bold">B</div>
                                        <div className="w-6 h-6 rounded-full bg-purple-500 border-2 border-white flex items-center justify-center text-[10px] text-white font-bold">Y</div>
                                        <span className="text-xs text-gray-400 pl-3 self-center">liked this</span>
                                    </div>
                                </div>
                             </div>
                        </div>
                    ))
                )}
            </div>
            <button onClick={onClose} className="fixed bottom-6 left-6 right-6 bg-gray-900 text-white py-4 rounded-xl font-bold shadow-lg">Close to Group</button>
        </div>
    );
};

// --- Main Component ---
const GroupPage: React.FC = () => {
  const [view, setView] = useState<'LIST' | 'CREATE' | 'DETAIL' | 'SWIPE' | 'RESULTS'>('LIST');
  const [groups, setGroups] = useState<Group[]>(MOCK_GROUPS);
  const [selectedGroup, setSelectedGroup] = useState<Group | null>(null);
  const [detailRestaurant, setDetailRestaurant] = useState<Restaurant | null>(null);
  const [sessionLikes, setSessionLikes] = useState<string[]>([]);
  const [sessionRestaurants, setSessionRestaurants] = useState<Restaurant[]>([]);

  const handleCreate = (newGroup: Group) => {
      setGroups([...groups, newGroup]);
      setSelectedGroup(newGroup);
      setView('DETAIL');
  };

  const handleStartSession = () => {
      if (!selectedGroup) return;
      
      let pool = [...MOCK_RESTAURANTS];
      
      // Filter by Area if specified
      if (selectedGroup.area) {
         const areaMatches = pool.filter(r => r.area === selectedGroup.area);
         if (areaMatches.length > 0) pool = areaMatches;
      }

      // Filter by Vegetarian if needed
      if (selectedGroup.isVegetarian) {
          pool = pool.filter(r => r.services.some(s => s.includes('素食') || s.includes('Vegetarian')) || r.description.toLowerCase().includes('vegetarian'));
      }

      // Slice by swiping amount
      const count = selectedGroup.swipingAmount > 0 ? selectedGroup.swipingAmount : 10;
      // In a real app, this would be randomized but consistent for the group ID
      // For now, we just take the first N
      const sessionSet = pool.slice(0, count);
      
      setSessionRestaurants(sessionSet);
      setView('SWIPE');
  };

  const handleSwipeFinish = (likes: string[]) => {
      setSessionLikes(likes);
      setView('RESULTS');
  };

  return (
    <div className="min-h-screen bg-gray-50">
        {view === 'LIST' && (
            <GroupListView 
                groups={groups} 
                onCreateClick={() => setView('CREATE')}
                onGroupClick={(g) => { setSelectedGroup(g); setView('DETAIL'); }}
            />
        )}

        {view === 'CREATE' && (
            <CreateGroupForm 
                onBack={() => setView('LIST')}
                onCreate={handleCreate}
            />
        )}

        {view === 'DETAIL' && selectedGroup && (
            <GroupDetailView 
                group={selectedGroup}
                onBack={() => setView('LIST')}
                onStart={handleStartSession}
            />
        )}

        {view === 'SWIPE' && (
            <SwipingView 
                restaurants={sessionRestaurants} 
                onFinish={handleSwipeFinish}
                onOpenDetail={setDetailRestaurant}
                onBack={() => setView('DETAIL')}
            />
        )}

        {view === 'RESULTS' && (
            <ResultsView 
                likes={sessionLikes}
                onClose={() => setView('DETAIL')}
            />
        )}

        {/* Modal for Restaurant Detail during Swipe */}
        {detailRestaurant && (
            <RestaurantDetail 
                restaurant={detailRestaurant} 
                onClose={() => setDetailRestaurant(null)} 
            />
        )}
    </div>
  );
};

export default GroupPage;