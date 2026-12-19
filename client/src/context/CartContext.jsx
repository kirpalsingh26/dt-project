import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { getSocket } from '../services/socket';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';

const CartContext = createContext(null);
const CART_STORAGE_KEY = 'scc_cart_items';

export const CartProvider = ({ children }) => {
  const { token } = useAuth();
  const { showToast } = useToast();
  const [items, setItems] = useState(() => {
    try {
      const saved = localStorage.getItem(CART_STORAGE_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  useEffect(() => {
    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
  }, [items]);

  // Listen to live availability updates from staff/admin
  useEffect(() => {
    const socket = getSocket();
    if (!socket) return undefined;

    const handleFoodUpdate = (updatedFood) => {
      setItems((prev) =>
        prev.map((entry) =>
          entry._id === updatedFood._id
            ? {
                ...entry,
                isAvailable: updatedFood.isAvailable,
                price: updatedFood.price,
                name: updatedFood.name,
                image: updatedFood.image,
              }
            : entry
        )
      );
    };

    socket.on('food:updated', handleFoodUpdate);
    return () => socket.off('food:updated', handleFoodUpdate);
  }, [token]);

  const addItem = useCallback(
    (food, qty = 1) => {
      if (!food.isAvailable) {
        showToast({
          title: 'Item unavailable',
          message: `${food.name} is currently out of stock.`,
          type: 'error',
        });
        return;
      }

      setItems((prev) => {
        const existing = prev.find((i) => i._id === food._id);
        if (existing) {
          return prev.map((i) =>
            i._id === food._id
              ? { ...i, quantity: Math.min(50, i.quantity + qty), isAvailable: food.isAvailable }
              : i
          );
        }
        return [
          ...prev,
          {
            _id: food._id,
            name: food.name,
            price: food.price,
            image: food.image,
            categoryName: food.category?.name || '',
            preparationTime: food.preparationTime || 10,
            isAvailable: food.isAvailable,
            quantity: qty,
          },
        ];
      });

      showToast({
        title: 'Added to cart',
        message: `${qty} × ${food.name}`,
        type: 'success',
        duration: 2400,
      });
    },
    [showToast]
  );

  const updateQuantity = useCallback((foodId, quantity) => {
    if (quantity <= 0) {
      setItems((prev) => prev.filter((i) => i._id !== foodId));
      return;
    }
    setItems((prev) =>
      prev.map((i) => (i._id === foodId ? { ...i, quantity: Math.min(50, quantity) } : i))
    );
  }, []);

  const removeItem = useCallback((foodId) => {
    setItems((prev) => prev.filter((i) => i._id !== foodId));
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
  }, []);

  const syncCartWithCatalog = useCallback((catalogItems) => {
    if (!Array.isArray(catalogItems)) return;
    const map = new Map(catalogItems.map((f) => [f._id, f]));
    setItems((prev) =>
      prev.map((entry) => {
        const fresh = map.get(entry._id);
        if (!fresh) return { ...entry, isAvailable: false };
        return {
          ...entry,
          name: fresh.name,
          price: fresh.price,
          image: fresh.image,
          isAvailable: fresh.isAvailable,
        };
      })
    );
  }, []);

  const summary = useMemo(() => {
    const totalItems = items.reduce((acc, item) => acc + item.quantity, 0);
    const subtotal = items.reduce((acc, item) => acc + item.price * item.quantity, 0);
    const hasUnavailable = items.some((item) => !item.isAvailable);
    return {
      totalItems,
      subtotal,
      hasUnavailable,
    };
  }, [items]);

  return (
    <CartContext.Provider
      value={{
        items,
        summary,
        isDrawerOpen,
        setIsDrawerOpen,
        addItem,
        updateQuantity,
        removeItem,
        clearCart,
        syncCartWithCatalog,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
};
