import React, { useState, useMemo } from "react";
import { Search, Plus, Loader2 } from "lucide-react";
import Input from "../shared/Input";
import Button from "../shared/Button";
import Card from "../shared/Card";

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
    <div className="flex-[3] bg-background flex flex-col h-full overflow-hidden">
      {/* Top Search & Filter */}
      <div className="p-4 bg-surface border-b border-border flex flex-col gap-4 shadow-sm z-10 rounded-xl mb-4">
        <Input
          placeholder="Search menu items..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          icon={Search}
          className="mb-0"
        />
        
        <div className="flex gap-2 overflow-x-auto hide-scrollbar pb-1">
          <button
            onClick={() => setActiveCategory("All")}
            className={`px-5 py-2 rounded-full text-body2 font-semibold whitespace-nowrap transition-colors ${
              activeCategory === "All" 
                ? 'bg-primary text-white shadow-md' 
                : 'bg-background text-subtext hover:bg-white/50'
            }`}
          >
            All Items
          </button>
          {categories.map(cat => (
            <button
              key={cat._id}
              onClick={() => setActiveCategory(cat._id)}
              className={`px-5 py-2 rounded-full text-body2 font-semibold whitespace-nowrap transition-colors ${
                activeCategory === cat._id 
                  ? 'bg-primary text-white shadow-md' 
                  : 'bg-background text-subtext hover:bg-white/50'
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>
      </div>

      {/* Menu Grid */}
      <div className="flex-1 overflow-y-auto pb-4">
        {isLoading ? (
          <div className="flex items-center justify-center h-full">
            <Loader2 className="animate-spin text-primary" size={32} />
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="flex items-center justify-center h-full text-subtext text-sm font-medium">
            No items found.
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4 pb-20 pr-2">
            {filteredItems.map(item => (
              <Card 
                key={item._id} 
                className={`overflow-hidden hover:shadow-md transition-shadow group flex flex-col !p-0 ${!item.isAvailable ? 'opacity-60' : ''}`}
              >
                <div className="h-32 bg-background relative overflow-hidden">
                  {item.image ? (
                    <img src={item.image} alt={item.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                  ) : (
                    <img src={`https://ui-avatars.com/api/?name=${item.name.charAt(0)}&background=1E7B44&color=fff&size=150`} alt={item.name} className="w-full h-full object-cover" />
                  )}
                  {!item.isAvailable && (
                    <div className="absolute inset-0 bg-black/50 flex items-center justify-center backdrop-blur-sm">
                      <span className="text-white text-sm font-bold transform -rotate-12">OUT OF STOCK</span>
                    </div>
                  )}
                  {item.isTodaysSpecial && item.isAvailable && (
                    <div className="absolute top-2 right-2 bg-warning px-2 py-1 rounded-md">
                      <span className="text-white text-[10px] font-bold">TODAY'S SPECIAL</span>
                    </div>
                  )}
                </div>
                
                <div className="p-3 flex flex-col flex-1">
                  <div className="flex-1">
                    <h3 className="text-h3 font-bold text-text line-clamp-1 mb-1">{item.name}</h3>
                    <p className="text-caption text-subtext mb-2">
                      {item.categoryId?.name || 'Category'} {item.preparationTime ? `• ${item.preparationTime}m` : ''}
                    </p>
                  </div>
                  
                  <div className="flex items-center justify-between mt-2 pt-2 border-t border-border/50">
                    <div className="flex items-center gap-2">
                      <span className="text-primary font-bold text-body1">Rs. {item.price?.toFixed(2) || '0.00'}</span>
                      {item.discount > 0 && (
                        <span className="text-caption text-success font-bold line-through">-Rs. {item.discount}</span>
                      )}
                    </div>
                    <Button
                      title={<Plus size={16} strokeWidth={3} />}
                      onPress={() => item.isAvailable && onAddToCart(item)}
                      disabled={!item.isAvailable}
                      className="!p-0 w-8 h-8 rounded-full flex items-center justify-center"
                      style={!item.isAvailable ? { backgroundColor: '#E5E7EB' } : {}}
                    />
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default MenuBrowser;
