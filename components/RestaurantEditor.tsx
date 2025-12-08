
import React, { useState, useEffect } from 'react';
import { X, Save, Upload, Trash2, Star, Check } from 'lucide-react';
import { Restaurant, RestaurantPhoto } from '../types';

interface Props {
  initialData?: Partial<Restaurant>;
  onSave: (data: Partial<Restaurant>) => void;
  onCancel: () => void;
}

const RestaurantEditor: React.FC<Props> = ({ initialData, onSave, onCancel }) => {
  const [formData, setFormData] = useState<Partial<Restaurant>>({
    name: '',
    address: '',
    phone: '',
    description: '',
    lat: 24.8,
    lng: 121.0,
    priceLevel: 1,
    rating: 0,
    avgCostMin: 100,
    avgCostMax: 300,
    opening_hours: '',
    photos: [],
    categories: []
  });

  useEffect(() => {
    if (initialData) {
        setFormData({ ...formData, ...initialData });
    }
  }, [initialData]);

  const handleChange = (field: keyof Restaurant, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  // Photo Logic
  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
        const file = e.target.files[0];
        const reader = new FileReader();
        reader.onloadend = () => {
            const base64 = reader.result as string;
            const newPhoto: RestaurantPhoto = {
                id: Math.random().toString(36).substring(7),
                url: base64,
                isPrimary: formData.photos?.length === 0, // Make primary if first
                source: 'UPLOAD',
                uploadedAt: new Date().toISOString()
            };
            setFormData(prev => ({ ...prev, photos: [...(prev.photos || []), newPhoto] }));
        };
        reader.readAsDataURL(file);
    }
  };

  const setPrimaryPhoto = (id: string) => {
      const updated = formData.photos?.map(p => ({ ...p, isPrimary: p.id === id }));
      setFormData(prev => ({ ...prev, photos: updated }));
  };

  const deletePhoto = (id: string) => {
      setFormData(prev => ({ ...prev, photos: prev.photos?.filter(p => p.id !== id) }));
  };

  return (
    <div className="fixed inset-0 bg-white z-[60] overflow-y-auto p-6 animate-in slide-in-from-bottom-10">
      <div className="max-w-3xl mx-auto pb-20">
        <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-bold">{initialData?.id ? 'Edit Restaurant' : 'Add New Restaurant'}</h2>
            <button onClick={onCancel} className="p-2 bg-gray-100 rounded-full"><X size={24}/></button>
        </div>

        <div className="space-y-6">
            {/* Basic Info */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Name</label>
                    <input type="text" className="w-full p-2 border rounded" value={formData.name} onChange={e => handleChange('name', e.target.value)} />
                </div>
                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Phone</label>
                    <input type="text" className="w-full p-2 border rounded" value={formData.phone} onChange={e => handleChange('phone', e.target.value)} />
                </div>
                <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-1">Address</label>
                    <input type="text" className="w-full p-2 border rounded" value={formData.address} onChange={e => handleChange('address', e.target.value)} />
                </div>
                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Latitude</label>
                    <input type="number" className="w-full p-2 border rounded" value={formData.lat} onChange={e => handleChange('lat', parseFloat(e.target.value))} />
                </div>
                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Longitude</label>
                    <input type="number" className="w-full p-2 border rounded" value={formData.lng} onChange={e => handleChange('lng', parseFloat(e.target.value))} />
                </div>
            </div>

            {/* Description */}
            <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                <textarea rows={3} className="w-full p-2 border rounded" value={formData.description} onChange={e => handleChange('description', e.target.value)} />
            </div>

            {/* Stats */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                 <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Price Level (1-4)</label>
                    <input type="number" min="1" max="4" className="w-full p-2 border rounded" value={formData.priceLevel} onChange={e => handleChange('priceLevel', parseInt(e.target.value))} />
                </div>
                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Rating</label>
                    <input type="number" step="0.1" className="w-full p-2 border rounded" value={formData.rating} onChange={e => handleChange('rating', parseFloat(e.target.value))} />
                </div>
                 <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Min Cost</label>
                    <input type="number" className="w-full p-2 border rounded" value={formData.avgCostMin} onChange={e => handleChange('avgCostMin', parseInt(e.target.value))} />
                </div>
                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Max Cost</label>
                    <input type="number" className="w-full p-2 border rounded" value={formData.avgCostMax} onChange={e => handleChange('avgCostMax', parseInt(e.target.value))} />
                </div>
            </div>

             <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Opening Hours</label>
                <textarea rows={3} className="w-full p-2 border rounded" value={formData.opening_hours} onChange={e => handleChange('opening_hours', e.target.value)} placeholder="Mon: 9am-5pm..." />
            </div>

            {/* Photos Manager */}
            <div className="bg-gray-50 p-4 rounded-xl border border-gray-200">
                <div className="flex justify-between items-center mb-4">
                    <h3 className="font-bold text-gray-800">Photos</h3>
                    <label className="flex items-center gap-2 bg-blue-600 text-white px-3 py-1.5 rounded cursor-pointer hover:bg-blue-700 transition">
                        <Upload size={16} /> Upload
                        <input type="file" accept="image/*" className="hidden" onChange={handlePhotoUpload} />
                    </label>
                </div>
                
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    {formData.photos?.map(photo => (
                        <div key={photo.id} className={`relative aspect-square rounded-lg overflow-hidden border-2 group ${photo.isPrimary ? 'border-primary' : 'border-gray-200'}`}>
                            <img src={photo.url} className="w-full h-full object-cover" alt="" />
                            <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition flex flex-col items-center justify-center gap-2">
                                {!photo.isPrimary && (
                                    <button onClick={() => setPrimaryPhoto(photo.id)} className="bg-white text-xs px-2 py-1 rounded shadow hover:bg-gray-100">Make Primary</button>
                                )}
                                <button onClick={() => deletePhoto(photo.id)} className="bg-red-500 text-white p-1 rounded hover:bg-red-600"><Trash2 size={16} /></button>
                            </div>
                            {photo.isPrimary && <div className="absolute top-1 right-1 bg-primary text-white text-[10px] px-1 rounded">Primary</div>}
                        </div>
                    ))}
                    {(!formData.photos || formData.photos.length === 0) && (
                        <div className="col-span-2 md:col-span-4 text-center py-8 text-gray-400 border-2 border-dashed border-gray-300 rounded-lg">
                            No photos yet.
                        </div>
                    )}
                </div>
            </div>
        </div>

        <div className="fixed bottom-0 left-0 right-0 p-4 bg-white border-t flex justify-center max-w-3xl mx-auto">
             <button onClick={() => onSave(formData)} className="bg-primary text-white px-8 py-3 rounded-xl font-bold flex items-center gap-2 shadow-lg hover:bg-red-600">
                <Save size={20} /> Save Restaurant
             </button>
        </div>
      </div>
    </div>
  );
};

export default RestaurantEditor;
