'use client';

import { useState, useEffect } from 'react';
import { createClient } from '@/lib/supabase';
import { useRouter } from 'next/navigation';

interface CartButtonProps {
  productId: string;
  className?: string;
}

export function AddToCartButton({ productId, className = '' }: CartButtonProps) {
  const [loading, setLoading] = useState(false);
  const [added, setAdded] = useState(false);
  const router = useRouter();
  const supabase = createClient();

  const handleAddToCart = async () => {
    try {
      setLoading(true);

      // Check if user is logged in
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        router.push('/login?redirect=/produse/' + productId);
        return;
      }

      const response = await fetch('/api/cart', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          product_id: productId,
          quantity: 1,
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        alert(error.error || 'Eroare la adăugarea în coș');
        return;
      }

      setAdded(true);
      setTimeout(() => setAdded(false), 2000);

      // Optional: Trigger cart update event
      window.dispatchEvent(new CustomEvent('cartUpdated'));
    } catch (error) {
      console.error('Error adding to cart:', error);
      alert('Eroare la adăugarea în coș');
    } finally {
      setLoading(false);
    }
  };

  return (
    <button
      onClick={handleAddToCart}
      disabled={loading || added}
      className={`btn-primary ${className} ${added ? 'bg-green-600' : ''}`}
    >
      {loading ? 'Se adaugă...' : added ? '✓ Adăugat!' : '🛒 Adaugă în Coș'}
    </button>
  );
}

interface FavoriteButtonProps {
  productId: string;
  initialFavorited?: boolean;
  className?: string;
}

export function FavoriteButton({
  productId,
  initialFavorited = false,
  className = '',
}: FavoriteButtonProps) {
  const [favorited, setFavorited] = useState(initialFavorited);
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const supabase = createClient();

  useEffect(() => {
    const checkFavorite = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return;

      const { data } = await supabase
        .from('favorites_items')
        .select('id')
        .eq('user_id', user.id)
        .eq('product_id', productId)
        .single();

      setFavorited(!!data);
    };

    checkFavorite();
  }, [productId, supabase]);

  const toggleFavorite = async () => {
    try {
      setLoading(true);

      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        router.push('/login?redirect=/produse/' + productId);
        return;
      }

      if (favorited) {
        // Remove from favorites
        await supabase
          .from('favorites_items')
          .delete()
          .eq('user_id', user.id)
          .eq('product_id', productId);
        setFavorited(false);
      } else {
        // Add to favorites
        await supabase.from('favorites_items').insert({
          user_id: user.id,
          product_id: productId,
        });
        setFavorited(true);
      }
    } catch (error) {
      console.error('Error toggling favorite:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <button
      onClick={toggleFavorite}
      disabled={loading}
      className={`p-2 rounded-full hover:bg-stone-100 transition-colors ${className}`}
      aria-label={favorited ? 'Elimină din favorite' : 'Adaugă la favorite'}
    >
      <span className={`text-2xl ${favorited ? 'text-red-500' : 'text-stone-400'}`}>
        {favorited ? '❤️' : '🤍'}
      </span>
    </button>
  );
}

export function StarRating({ rating, size = 'md' }: { rating: number; size?: 'sm' | 'md' | 'lg' }) {
  const sizeClasses = {
    sm: 'text-sm',
    md: 'text-base',
    lg: 'text-xl',
  };

  return (
    <div className={`star-rating ${sizeClasses[size]}`}>
      {[...Array(5)].map((_, i) => (
        <span key={i} className={i < Math.floor(rating) ? 'star' : 'star-empty'}>
          ★
        </span>
      ))}
    </div>
  );
}

export function LoadingSpinner({ size = 'md' }: { size?: 'sm' | 'md' | 'lg' }) {
  const sizeClasses = {
    sm: 'w-4 h-4 border-2',
    md: 'w-8 h-8 border-3',
    lg: 'w-12 h-12 border-4',
  };

  return (
    <div className="flex justify-center items-center">
      <div className={`spinner ${sizeClasses[size]}`}></div>
    </div>
  );
}

interface ProductCardProps {
  product: any;
  className?: string;
}

export function ProductCard({ product, className = '' }: ProductCardProps) {
  const mainImage = product.images?.[0];
  const rating = product.stats?.average_rating || 0;
  const purchases = product.stats?.purchases_count || 0;

  return (
    <div className={`card hover:shadow-lg transition-shadow ${className}`}>
      <a href={`/produse/${product.id}`} className="block">
        <div className="aspect-square bg-stone-100 relative overflow-hidden">
          {mainImage ? (
            <img
              src={mainImage.image_url}
              alt={mainImage.alt_text || product.title}
              className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-4xl">🎨</div>
          )}
          <div className="absolute top-2 right-2">
            <FavoriteButton productId={product.id} />
          </div>
        </div>
        <div className="p-4">
          <div className="text-xs text-stone-500 mb-1">{product.shop?.name}</div>
          <h3 className="font-medium mb-2 line-clamp-2">{product.title}</h3>
          <div className="flex items-center gap-2 mb-2 text-sm">
            {rating > 0 && (
              <>
                <StarRating rating={rating} size="sm" />
                <span className="text-stone-500">({purchases})</span>
              </>
            )}
          </div>
          <div className="text-xl font-bold text-primary-700">{product.price_ron} RON</div>
        </div>
      </a>
      <div className="p-4 pt-0">
        <AddToCartButton productId={product.id} className="w-full" />
      </div>
    </div>
  );
}
