import React, { useState, useMemo } from "react";
import { Search, Plus, Loader2 } from "lucide-react";

const MenuBrowser = ({ categories, menuItems, isLoading, onAddToCart }) => {
  const [searchQuery, setSearchQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState("All");

  const filteredItems = useMemo(() => {
    return menuItems.filter(item => {
      const matchesSearch = item.name.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesCategory = activeCategory === "All" || item.categoryId?._id === activeCategory;
      return matchesSearch && matchesCategory;
    });
  }, [menuItems, searchQuery, activeCategory]);

  return (
    <div className="flex-[3] bg-gray-50 flex flex-col h-full overflow-hidden">
      {/* Top Search & Filter */}
      <div className="p-4 bg-white border-b border-gray-100 flex flex-col gap-4 shadow-sm z-10">
        <div className="relative">
          <Search className="absolute left-3.5 top-1/2 transform -translate-y-1/2 text-gray-400" size={18} />
          <input
            type="text"
            placeholder="Search menu items..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-sm font-medium text-gray-900 focus:outline-none focus:border-[#0B3B2E] focus:ring-4 focus:ring-[#0B3B2E]/10 transition-all placeholder:text-gray-400"
          />
        </div>
        
        <div className="flex gap-2 overflow-x-auto hide-scrollbar pb-1">
          <button
            onClick={() => setActiveCategory("All")}
            className={`px-5 py-2 rounded-xl text-sm font-semibold whitespace-nowrap transition-colors ${
              activeCategory === "All" 
                ? 'bg-[#0B3B2E] text-white shadow-md' 
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
          >
            All Items
          </button>
          {categories.map(cat => (
            <button
              key={cat._id}
              onClick={() => setActiveCategory(cat._id)}
              className={`px-5 py-2 rounded-xl text-sm font-semibold whitespace-nowrap transition-colors ${
                activeCategory === cat._id 
                  ? 'bg-[#0B3B2E] text-white shadow-md' 
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>
      </div>

      {/* Menu Grid */}
      <div className="flex-1 overflow-y-auto p-4">
        {isLoading ? (
          <div className="flex items-center justify-center h-full">
            <Loader2 className="animate-spin text-gray-400" size={32} />
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="flex items-center justify-center h-full text-gray-500 text-sm font-medium">
            No items found.
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4 pb-20">
            {filteredItems.map(item => (
              <div 
                key={item._id} 
                className="bg-white rounded-2xl overflow-hidden border border-gray-100 shadow-sm hover:shadow-md transition-shadow group flex flex-col"
              >
                <div className="h-32 bg-gray-100 relative overflow-hidden">
                  {item.image ? (
                    <img src={item.image} alt={item.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                  ) : (
                    <img src={`https://ui-avatars.com/api/?name=${item.name.charAt(0)}&background=random&color=fff`} alt={item.name} className="w-full h-full object-cover" />
                  )}
                  {!item.isAvailable && (
                    <div className="absolute inset-0 bg-white/60 backdrop-blur-sm flex items-center justify-center">
                      <span className="bg-red-500 text-white text-xs font-bold px-3 py-1 rounded-full">Out of Stock</span>
                    </div>
                  )}
                </div>
                
                <div className="p-3 flex flex-col flex-1">
                  <div className="flex-1">
                    <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">{item.categoryId?.name || 'Category'}</p>
                    <h3 className="text-sm font-bold text-gray-800 line-clamp-2 leading-tight">{item.name}</h3>
                  </div>
                  
                  <div className="flex items-center justify-between mt-3 pt-3 border-t border-gray-100">
                    <span className="text-[#0B3B2E] font-extrabold text-sm">NPR {item.price}</span>
                    <button
                      onClick={() => item.isAvailable && onAddToCart(item)}
                      disabled={!item.isAvailable}
                      className="w-8 h-8 rounded-full bg-[#1E7B44] text-white flex items-center justify-center hover:bg-green-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed shadow-md"
                    >
                      <Plus size={16} strokeWidth={3} />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default MenuBrowser;
