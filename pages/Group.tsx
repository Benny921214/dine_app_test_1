import React, { useState, useEffect, useRef } from 'react';
import { Plus, X, Info, Clock, DollarSign, Star, MapPin, ChevronLeft, Heart, Share2, Sparkles, Edit2, Crown, Check, History, Users, Wifi, WifiOff } from 'lucide-react';
import { motion, useMotionValue, useTransform, PanInfo, useAnimation } from 'framer-motion';
import { useSearchParams } from 'react-router-dom';
import { io, Socket } from 'socket.io-client';
import { MOCK_GROUPS, AREAS } from '../mockData';
import { Group, Restaurant } from '../types';
import RestaurantDetail from '../components/RestaurantDetail';
import { startGroupSession } from '../services/restaurantService';

// --- Sub-Components ---

// 1. Group List View
const GroupListView = ({ groups, onCreateClick, onGroupClick }: { groups: Group[], onCreateClick: () => void, onGroupClick: (g: Group) => void }) => (
  <div className="p-6 space-y-6 pt-12 pb-24">
    <button 
        onClick={onCreateClick}
        className="w-full py-4 border-2 border-dashed border-primary text-primary font-bold rounded-xl flex items-center justify-center gap-2 hover:bg-red-50 transition-colors"
    >
        <Plus size={24} /> ADD NEW GROUP
    </button>

    <div className="space-y-4">
        <h2 className="font-bold text-gray-500 text-sm uppercase tracking-wider">Your Groups</h2>
        {groups.length === 0 && <p className="text-gray-400 text-center py-4">No groups yet.</p>}
        {groups.map(group => (
            <div 
                key={group.id} 
                onClick={() => onGroupClick(group)}
                className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 flex flex-col gap-1 cursor-pointer active:scale-98 transition-transform"
            >
                <div className="flex justify-between items-start">
                    <h3 className="font-bold text-lg">{group.name}</h3>
                    {group.status === 'COMPLETED' ? (
                        <span className="text-xs font-bold text-white bg-green-500 px-2 py-1 rounded">Done</span>
                    ) : (
                        <span className="text-xs font-medium text-gray-400 bg-gray-100 px-2 py-1 rounded">{group.area}</span>
                    )}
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

// 2. Group Form (Create / Edit)
interface GroupFormProps {
    initialData?: Group;
    onBack: () => void;
    onSubmit: (g: Group) => void;
    isEdit?: boolean;
}

const GroupForm: React.FC<GroupFormProps> = ({ initialData, onBack, onSubmit, isEdit }) => {
    const [formData, setFormData] = useState({
        name: initialData?.name || '', 
        note: initialData?.note || '', 
        area: initialData?.area || '', 
        date: initialData?.date || '', 
        time: initialData?.time || '', 
        swiping: initialData?.swipingAmount?.toString() || '15', 
        vegetarian: initialData?.isVegetarian || false,
        anonymous: initialData?.isAnonymous || false,
        priceRange: initialData?.idealPriceRange || '200-600',
        maxWait: initialData?.maxWaitTime || '15 min'
    });

    const handleSubmit = () => {
        const id = initialData?.id || Math.random().toString(36).substring(7);
        // We use window.location.host to allow local network joining
        // Note: Port 3000 is usually frontend, 3001 backend. Link should point to frontend.
        const inviteLink = `${window.location.protocol}//${window.location.host}/#/group?join=${id}`;

        const newGroup: Group = {
            id,
            name: formData.name || 'New Group',
            note: formData.note,
            area: formData.area,
            date: formData.date,
            time: formData.time,
            swipingAmount: parseInt(formData.swiping) || 15,
            isVegetarian: formData.vegetarian,
            isAnonymous: formData.anonymous,
            members: initialData?.members || ['You'],
            inviteLink: initialData?.inviteLink || inviteLink,
            idealPriceRange: formData.priceRange,
            maxWaitTime: formData.maxWait,
            history: initialData?.history || [],
            status: initialData?.status || 'PLANNING'
        };
        onSubmit(newGroup);
    };

    return (
        <div className="p-6 pt-8 min-h-screen bg-white pb-24 animate-in slide-in-from-right duration-300">
            <h2 className="text-2xl font-bold mb-6">{isEdit ? 'Edit Group' : 'Create New Group'}</h2>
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
                    <label className="block text-sm font-medium text-gray-700 mb-1">Ideal Area (for Google Maps)</label>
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
                
                <div className="space-y-2">
                    <label className="flex items-center justify-between p-3 border rounded-lg bg-gray-50 cursor-pointer">
                        <span className="text-sm font-medium text-gray-700">Vegetarian Options Required?</span>
                        <input type="checkbox" checked={formData.vegetarian} onChange={e => setFormData({...formData, vegetarian: e.target.checked})} className="w-5 h-5 text-primary rounded" />
                    </label>

                    <label className="flex items-center justify-between p-3 border rounded-lg bg-gray-50 cursor-pointer">
                        <span className="text-sm font-medium text-gray-700">Anonymous Voting?</span>
                        <input type="checkbox" checked={formData.anonymous} onChange={e => setFormData({...formData, anonymous: e.target.checked})} className="w-5 h-5 text-primary rounded" />
                    </label>
                </div>
            </div>

            <div className="flex gap-4 mt-8 pb-8">
                <button onClick={onBack} className="flex-1 py-3 border border-gray-300 rounded-xl font-bold text-gray-600">Back</button>
                <button onClick={handleSubmit} className="flex-1 py-3 bg-primary text-white rounded-xl font-bold shadow-lg">{isEdit ? 'Save Changes' : 'Create Group'}</button>
            </div>
        </div>
    );
};

// 3. Group Detail View
const GroupDetailView = ({ group, onBack, onStart, onEdit, loading, realMembers, isConnected }: { group: Group, onBack: () => void, onStart: () => void, onEdit: () => void, loading?: boolean, realMembers: string[], isConnected: boolean }) => {
    
    const displayLink = `${window.location.protocol}//${window.location.host}/#/group?join=${group.id}`;

    return (
    <div className="p-6 pt-8 min-h-screen bg-gray-50 pb-32">
        {/* Connection Status */}
        <div className={`fixed top-4 right-4 z-50 px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1 shadow-md ${isConnected ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
            {isConnected ? <Wifi size={12}/> : <WifiOff size={12}/>}
            {isConnected ? 'Connected' : 'Disconnected'}
        </div>

        {/* Group Info Card */}
        <div className="bg-white rounded-2xl p-6 shadow-sm space-y-4 mb-6">
            <div className="flex justify-between items-start">
                 <h1 className="text-2xl font-bold text-gray-900">{group.name}</h1>
                 <button onClick={onEdit} className="text-primary text-sm font-bold flex items-center gap-1">
                    <Edit2 size={14} /> Edit
                 </button>
            </div>
            {group.note && <p className="text-gray-600 bg-gray-100 p-3 rounded-lg text-sm">{group.note}</p>}
            
            <div className="grid grid-cols-2 gap-y-3 text-sm text-gray-600">
                <div><span className="font-semibold block text-xs text-gray-400">Date & Time</span>{group.date} @ {group.time}</div>
                <div><span className="font-semibold block text-xs text-gray-400">Area</span>{group.area}</div>
                <div><span className="font-semibold block text-xs text-gray-400">Ideal Price</span>{group.idealPriceRange}</div>
                <div><span className="font-semibold block text-xs text-gray-400">Swiping</span>{group.swipingAmount} cards</div>
            </div>

            <div className="bg-blue-50 p-3 rounded-lg border border-blue-100 relative">
                <div className="text-xs text-blue-500 font-bold mb-1 flex items-center gap-1"><Share2 size={12}/> Invite Friends (Use same Wi-Fi)</div>
                <div className="text-sm text-blue-700 break-all">{displayLink}</div>
                <p className="text-[10px] text-blue-400 mt-1">Make sure backend is running on {window.location.hostname}:3001</p>
            </div>
        </div>

        {/* Action Buttons */}
        <div className="flex gap-3 items-center justify-between mb-6">
             <button onClick={onBack} className="px-6 py-4 border border-gray-300 rounded-xl font-bold text-gray-600 bg-white shadow-sm active:scale-95 transition-transform">Back</button>
             
             <button className="px-6 py-4 border border-gray-300 rounded-xl font-bold text-gray-600 bg-white shadow-sm active:scale-95 transition-transform relative">
                <History size={20} />
                {group.history && group.history.length > 0 && <span className="absolute top-2 right-2 w-2 h-2 bg-red-500 rounded-full"></span>}
             </button>

             <button onClick={onStart} disabled={loading || !isConnected} className="flex-1 py-4 bg-primary text-white rounded-xl font-bold shadow-lg hover:bg-red-500 active:scale-95 transition-transform flex justify-center items-center gap-2 disabled:opacity-50 disabled:grayscale">
                 {loading ? <Sparkles className="animate-spin" size={20}/> : <Sparkles size={20}/>}
                 {loading ? "Loading..." : (group.status === 'COMPLETED' ? "Restart" : "Start Session")}
             </button>
        </div>

        {/* Members List (Real-time) */}
        <div className="bg-white rounded-2xl p-6 shadow-sm mb-6">
            <div className="flex justify-between items-center mb-4">
                <h3 className="font-bold text-lg flex items-center gap-2"><Users size={18}/> Active Members</h3>
            </div>
            <div className="space-y-2">
                {realMembers.length > 0 ? realMembers.map((m, i) => (
                    <div key={i} className="flex items-center gap-3 animate-in fade-in slide-in-from-bottom-2">
                        <div className="w-8 h-8 bg-green-100 text-green-700 rounded-full flex items-center justify-center text-xs font-bold">{m[0].toUpperCase()}</div>
                        <span className="text-gray-700">{m}</span>
                        {i === 0 && <span className="text-xs bg-gray-200 px-2 rounded">Host</span>}
                    </div>
                )) : <div className="text-gray-400 text-sm">Waiting for people to join...</div>}
            </div>
        </div>
    </div>
    );
};

// 4. Swiping View
const SwipingView = ({ restaurants, onFinish, onOpenDetail, onBack }: { restaurants: Restaurant[], onFinish: (likes: string[], dislikes: string[]) => void, onOpenDetail: (r: Restaurant) => void, onBack: () => void }) => {
    const [currentIndex, setCurrentIndex] = useState(restaurants.length - 1);
    const [likes, setLikes] = useState<string[]>([]);
    const [dislikes, setDislikes] = useState<string[]>([]);
    
    const x = useMotionValue(0);
    const controls = useAnimation();
    
    const rotate = useTransform(x, [-200, 200], [-25, 25]);
    const likeOpacity = useTransform(x, [20, 150], [0, 1]);
    const nopeOpacity = useTransform(x, [-150, -20], [1, 0]);
    
    const handleSwipe = async (direction: 'like' | 'nope') => {
        const targetX = direction === 'like' ? 500 : -500;
        await controls.start({
            x: targetX,
            rotate: direction === 'like' ? 20 : -20,
            opacity: 0,
            transition: { duration: 0.3 }
        });
        
        const r = restaurants[currentIndex];
        if (direction === 'like') {
             setLikes(prev => [...prev, r.id]);
        } else {
             setDislikes(prev => [...prev, r.id]);
        }

        setCurrentIndex(prev => prev - 1);
        x.set(0);
        controls.set({ x: 0, rotate: 0, opacity: 1 });
    };

    const handleDragEnd = (event: any, info: PanInfo) => {
        const offset = info.offset.x;
        const velocity = info.velocity.x;
        if (offset > 100 || velocity > 500) handleSwipe('like');
        else if (offset < -100 || velocity < -500) handleSwipe('nope');
        else controls.start({ x: 0, rotate: 0, transition: { type: "spring", stiffness: 300, damping: 20 } });
    };

    useEffect(() => {
        if (currentIndex < 0) {
            onFinish(likes, dislikes);
        }
    }, [currentIndex, likes, dislikes, onFinish]);

    if (currentIndex < 0) return <div className="flex flex-col items-center justify-center h-screen bg-white text-gray-800 font-bold text-xl animate-pulse">
        <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mb-4"></div>
        Syncing votes...
    </div>;

    return (
        <div className="fixed inset-0 bg-slate-50 z-50 overflow-hidden flex flex-col">
            <div className="flex justify-between items-center p-4 pt-6">
                <button onClick={onBack} className="p-3 bg-white rounded-full shadow-sm text-gray-500 hover:bg-gray-100">
                    <ChevronLeft size={24} />
                </button>
                <div className="flex flex-col items-center">
                    <span className="font-bold text-gray-800">Discover</span>
                    <span className="text-xs text-gray-400">{restaurants.length - 1 - currentIndex} / {restaurants.length}</span>
                </div>
                <div className="w-12"></div>
            </div>

            <div className="flex-1 relative w-full max-w-md mx-auto px-4 pb-32 flex items-center justify-center">
                {restaurants.map((r, index) => {
                    if (index > currentIndex) return null;
                    if (index < currentIndex - 1) return null; 

                    const isFront = index === currentIndex;
                    return (
                        <motion.div
                            key={r.id}
                            style={{ x: isFront ? x : 0, rotate: isFront ? rotate : 0, zIndex: index }}
                            animate={isFront ? controls : {}}
                            drag={isFront ? "x" : false}
                            dragConstraints={{ left: 0, right: 0 }}
                            onDragEnd={handleDragEnd}
                            className="absolute w-[calc(100%-32px)] aspect-[3/4] max-h-[65vh] bg-white rounded-3xl shadow-xl overflow-hidden cursor-grab active:cursor-grabbing border border-gray-100 select-none"
                        >
                            <div className="relative h-2/3">
                                <img src={r.images[0]} alt={r.name} className="w-full h-full object-cover pointer-events-none" onError={(e) => e.currentTarget.src = 'https://via.placeholder.com/400?text=No+Photo'} />
                                <div className="absolute inset-0 bg-gradient-to-b from-black/10 via-transparent to-black/60" />
                                <motion.div style={{ opacity: likeOpacity }} className="absolute top-8 left-8 border-4 border-green-500 text-green-500 font-extrabold text-4xl px-4 py-1 rounded-lg transform -rotate-12 bg-black/10 backdrop-blur-sm tracking-widest">LIKE</motion.div>
                                <motion.div style={{ opacity: nopeOpacity }} className="absolute top-8 right-8 border-4 border-red-500 text-red-500 font-extrabold text-4xl px-4 py-1 rounded-lg transform rotate-12 bg-black/10 backdrop-blur-sm tracking-widest">NOPE</motion.div>
                                <div className="absolute bottom-0 left-0 right-0 p-5 text-white">
                                    <h2 className="text-3xl font-bold leading-tight drop-shadow-md mb-1">{r.name}</h2>
                                    <div className="flex items-center gap-2 text-sm font-medium opacity-90">
                                        <div className="flex items-center gap-1"><MapPin size={14} /> {r.address}</div>
                                    </div>
                                    <div className="text-xs opacity-75 mt-1">
                                        ⭐ {r.rating} ({r.userRatingsTotal})
                                    </div>
                                </div>
                            </div>
                            <div className="h-1/3 p-5 flex flex-col justify-between bg-white relative">
                                <div className="space-y-2">
                                    <p className="text-gray-500 text-sm line-clamp-3">{r.description}</p>
                                    <div className="flex justify-between items-center">
                                        <div className="text-xs text-gray-400 uppercase tracking-wide font-bold">{r.foodTypes?.slice(0,3).join(' • ')}</div>
                                        <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(r.name + ' ' + r.address)}`} target="_blank" rel="noreferrer" onClick={(e) => e.stopPropagation()} className="flex items-center gap-1.5 text-xs font-bold text-blue-500 bg-blue-50 px-3 py-1.5 rounded-full hover:bg-blue-100 transition-colors" onPointerDownCapture={(e) => e.stopPropagation()}>
                                            <MapPin size={14} /> Google Maps
                                        </a>
                                    </div>
                                </div>
                                <button onClick={(e) => { e.stopPropagation(); onOpenDetail(r); }} className="absolute bottom-5 right-5 w-10 h-10 bg-gray-100 rounded-full flex items-center justify-center text-gray-400 hover:bg-gray-200 hover:text-gray-600 transition-colors">
                                    <Info size={20} />
                                </button>
                            </div>
                        </motion.div>
                    );
                })}
            </div>

            <div className="absolute bottom-36 left-0 right-0 flex justify-center items-center gap-6 z-50">
                <button onClick={() => handleSwipe('nope')} className="w-16 h-16 bg-white rounded-full shadow-lg text-red-500 flex items-center justify-center border border-gray-100 hover:scale-110 active:scale-95 transition-transform"><X size={32} strokeWidth={3} /></button>
                <button onClick={() => onOpenDetail(restaurants[currentIndex])} className="w-12 h-12 bg-white rounded-full shadow-lg text-blue-400 flex items-center justify-center border border-gray-100 hover:scale-110 active:scale-95 transition-transform"><Info size={24} strokeWidth={2.5} /></button>
                <button onClick={() => handleSwipe('like')} className="w-16 h-16 bg-gradient-to-tr from-green-400 to-green-600 rounded-full shadow-lg text-white flex items-center justify-center hover:scale-110 active:scale-95 transition-transform shadow-green-200"><Heart size={32} strokeWidth={3} fill="white" /></button>
            </div>
        </div>
    );
};

// 5. Voting View (Top 5)
const VotingView = ({ topRestaurants, isAnonymous, onVote, onOpenDetail }: { topRestaurants: Restaurant[], isAnonymous: boolean, onVote: (id: string) => void, onOpenDetail: (r: Restaurant) => void }) => {
    const [selectedId, setSelectedId] = useState<string | null>(null);

    return (
        <div className="fixed inset-0 bg-gray-50 z-40 p-6 overflow-y-auto pb-32 pt-12 animate-in slide-in-from-bottom-20 duration-500">
            <h1 className="text-2xl font-bold text-center mb-2">Final Voting</h1>
            <p className="text-center text-gray-500 text-sm mb-6">Group Consensus: Top Picks</p>

            <div className="space-y-4">
                {topRestaurants.map((r, idx) => (
                    <div 
                        key={r.id} 
                        onClick={() => onOpenDetail(r)}
                        className={`bg-white p-4 rounded-xl shadow border relative overflow-hidden cursor-pointer transition-all ${selectedId === r.id ? 'ring-2 ring-primary border-transparent' : 'border-gray-100'}`}
                    >
                        <div className="absolute top-0 left-0 bg-yellow-400 text-white px-3 py-1 rounded-br-xl font-bold z-10 text-sm">#{idx + 1}</div>
                        <div className="flex gap-4 mt-2">
                            <img src={r.images[0]} className="w-20 h-20 rounded-lg object-cover bg-gray-200 shrink-0" alt="" onError={(e) => e.currentTarget.src = 'https://via.placeholder.com/100'}/>
                            <div className="flex-1">
                                <h3 className="font-bold text-lg leading-tight mb-1">{r.name}</h3>
                                <div className="flex items-center text-xs text-gray-500 mb-2">
                                    <Star size={12} fill="#9ca3af" className="mr-1"/> {r.rating} • {r.address}
                                </div>
                            </div>
                            <div className="flex items-center">
                                <button 
                                    onClick={(e) => { e.stopPropagation(); setSelectedId(r.id); }}
                                    className={`w-8 h-8 rounded-full border-2 flex items-center justify-center ${selectedId === r.id ? 'bg-primary border-primary text-white' : 'border-gray-300'}`}
                                >
                                    {selectedId === r.id && <Check size={16} />}
                                </button>
                            </div>
                        </div>
                    </div>
                ))}
            </div>

            <button 
                disabled={!selectedId}
                onClick={() => selectedId && onVote(selectedId)} 
                className="fixed bottom-32 left-6 right-6 bg-primary disabled:bg-gray-400 text-white py-4 rounded-xl font-bold shadow-lg transition-colors"
            >
                Confirm Vote
            </button>
        </div>
    );
};

// 6. Final Result View
const FinalResultView = ({ winner, onClose }: { winner: Restaurant, onClose: () => void }) => {
    return (
        <div className="fixed inset-0 bg-white z-50 flex flex-col items-center justify-center p-8 text-center animate-in zoom-in duration-500">
            <div className="w-24 h-24 bg-yellow-100 rounded-full flex items-center justify-center mb-6 animate-bounce">
                <Crown size={48} className="text-yellow-500 fill-yellow-500" />
            </div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">We have a winner!</h1>
            <p className="text-gray-500 mb-8">Get ready for a great meal.</p>

            <div className="w-full bg-gray-50 rounded-2xl p-6 shadow-sm border border-gray-100 mb-8">
                 <img src={winner.images[0]} className="w-full h-48 rounded-xl object-cover mb-4" alt="" onError={(e) => e.currentTarget.src = 'https://via.placeholder.com/400'}/>
                 <h2 className="text-2xl font-bold">{winner.name}</h2>
                 <p className="text-gray-600">{winner.address}</p>
            </div>

            <div className="flex gap-4 w-full">
                <a 
                    href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(winner.name + ' ' + winner.address)}`}
                    target="_blank"
                    rel="noreferrer"
                    className="flex-1 bg-blue-600 text-white py-4 rounded-xl font-bold shadow-lg flex items-center justify-center gap-2"
                >
                    <MapPin size={20} /> Navigate
                </a>
                <button onClick={onClose} className="flex-1 bg-gray-100 text-gray-800 py-4 rounded-xl font-bold">Close</button>
            </div>
        </div>
    );
};


// --- Main Page Component ---
const GroupPage: React.FC = () => {
  const [view, setView] = useState<'LIST' | 'CREATE' | 'EDIT' | 'DETAIL' | 'SWIPE' | 'VOTING' | 'WINNER'>('LIST');
  const [searchParams, setSearchParams] = useSearchParams();
  const [loading, setLoading] = useState(false);
  const [isConnected, setIsConnected] = useState(false);
  
  // Persistent Groups State using LocalStorage
  const [groups, setGroups] = useState<Group[]>(() => {
      try {
          const saved = localStorage.getItem('dine_decide_groups');
          return saved ? JSON.parse(saved) : MOCK_GROUPS;
      } catch (e) {
          return MOCK_GROUPS;
      }
  });

  const [selectedGroup, setSelectedGroup] = useState<Group | null>(null);
  const [detailRestaurant, setDetailRestaurant] = useState<Restaurant | null>(null);
  
  // Session State
  const [sessionRestaurants, setSessionRestaurants] = useState<Restaurant[]>([]);
  const [topPicks, setTopPicks] = useState<Restaurant[]>([]);
  const [winner, setWinner] = useState<Restaurant | null>(null);
  
  // Socket State
  const socketRef = useRef<Socket | null>(null);
  const [realMembers, setRealMembers] = useState<string[]>([]);
  const [userName, setUserName] = useState(`User${Math.floor(Math.random()*100)}`);

  useEffect(() => {
      localStorage.setItem('dine_decide_groups', JSON.stringify(groups));
  }, [groups]);

  // Handle Socket & Join
  useEffect(() => {
      const joinGroupId = searchParams.get('join');
      
      if (joinGroupId) {
          // Find or create temp group for joiner
          let targetGroup = groups.find(g => g.id === joinGroupId);
          if (!targetGroup) {
              targetGroup = { ...MOCK_GROUPS[0], id: joinGroupId, name: 'Joined Group', members: [] };
          }
          setSelectedGroup(targetGroup);
          setView('DETAIL');
      }

      // Initialize Socket connection
      const backendUrl = `http://${window.location.hostname}:3001`;
      console.log(`Connecting to backend at: ${backendUrl}`);
      
      const socket = io(backendUrl);
      socketRef.current = socket;

      socket.on('connect', () => {
          console.log("Socket connected");
          setIsConnected(true);
          if (joinGroupId) {
              socket.emit('join_room', { groupId: joinGroupId, userName });
          }
      });

      socket.on('disconnect', () => {
          setIsConnected(false);
      });

      socket.on('update_members', (members: string[]) => {
          setRealMembers(members);
      });

      socket.on('voting_complete', (results: Restaurant[]) => {
          setTopPicks(results);
          setView('VOTING');
      });

      socket.on('winner_declared', (r: Restaurant) => {
          setWinner(r);
          setView('WINNER');
      });

      return () => {
          socket.disconnect();
      };
  }, [searchParams, userName]); 

  const handleCreateOrUpdate = (groupData: Group) => {
      let newGroups;
      if (view === 'CREATE') {
          newGroups = [...groups, groupData];
      } else {
          newGroups = groups.map(g => g.id === groupData.id ? groupData : g);
      }
      setGroups(newGroups);
      setSelectedGroup(groupData);
      
      // Connect socket owner
      if (socketRef.current) {
          socketRef.current.emit('join_room', { groupId: groupData.id, userName });
      }
      
      setView('DETAIL');
  };

  const handleStartSession = async () => {
      if (!selectedGroup) return;
      setLoading(true);

      try {
        const restaurants = await startGroupSession(selectedGroup);
        setSessionRestaurants(restaurants);
        setLoading(false);
        setView('SWIPE');
      } catch (e) {
        console.error("Failed start", e);
        setLoading(false);
      }
  };

  const handleSwipeFinish = (likes: string[], dislikes: string[]) => {
      if (!selectedGroup || !socketRef.current) return;
      
      // Send votes to server
      socketRef.current.emit('submit_votes', { 
          groupId: selectedGroup.id, 
          userName, 
          likes, 
          dislikes 
      });

      // Wait for server to push 'voting_complete'
  };

  const handleFinalVote = (restaurantId: string) => {
      if (!selectedGroup || !socketRef.current) return;
      socketRef.current.emit('final_choice', { groupId: selectedGroup.id, restaurantId });
  };

  return (
    <div className="min-h-screen bg-gray-50">
        {view === 'LIST' && (
            <GroupListView 
                groups={groups} 
                onCreateClick={() => setView('CREATE')}
                onGroupClick={(g) => { 
                    setSelectedGroup(g); 
                    setView('DETAIL');
                    if(socketRef.current) socketRef.current.emit('join_room', { groupId: g.id, userName });
                }}
            />
        )}

        {(view === 'CREATE' || view === 'EDIT') && (
            <GroupForm 
                initialData={view === 'EDIT' ? selectedGroup! : undefined}
                isEdit={view === 'EDIT'}
                onBack={() => setView(selectedGroup ? 'DETAIL' : 'LIST')}
                onSubmit={handleCreateOrUpdate}
            />
        )}

        {view === 'DETAIL' && selectedGroup && (
            <GroupDetailView 
                group={selectedGroup}
                realMembers={realMembers}
                onBack={() => setView('LIST')}
                onStart={handleStartSession}
                onEdit={() => setView('EDIT')}
                loading={loading}
                isConnected={isConnected}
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

        {view === 'VOTING' && selectedGroup && (
            <VotingView 
                topRestaurants={topPicks}
                isAnonymous={selectedGroup.isAnonymous}
                onVote={handleFinalVote}
                onOpenDetail={setDetailRestaurant}
            />
        )}

        {view === 'WINNER' && winner && (
            <FinalResultView 
                winner={winner}
                onClose={() => setView('DETAIL')}
            />
        )}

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