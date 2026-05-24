import React from 'react';
import { Smartphone, Laptop, Headphones, Gamepad2, Tv } from 'lucide-react';

interface ProductImageProps {
  name: string;
  className?: string;
}

export function ProductImage({ name, className = '' }: ProductImageProps) {
  const getStyleAndIcon = () => {
    const lowerName = name.toLowerCase();
    
    if (lowerName.includes('iphone')) {
      return {
        gradient: 'from-zinc-800 to-zinc-950 border-zinc-700/50',
        icon: <Smartphone className="w-12 h-12 text-zinc-400 animate-pulse-slow" />,
        badgeText: 'Titanium'
      };
    }
    if (lowerName.includes('macbook')) {
      return {
        gradient: 'from-slate-700 via-slate-800 to-slate-950 border-slate-600/50',
        icon: <Laptop className="w-14 h-14 text-slate-300" />,
        badgeText: 'M3 Max'
      };
    }
    if (lowerName.includes('airpods')) {
      return {
        gradient: 'from-sky-900/40 via-indigo-950/50 to-slate-950 border-sky-800/20',
        icon: <Headphones className="w-12 h-12 text-sky-400" />,
        badgeText: 'ANC 2.0'
      };
    }
    if (lowerName.includes('playstation')) {
      return {
        gradient: 'from-indigo-950 via-blue-950 to-zinc-950 border-blue-900/30',
        icon: <Gamepad2 className="w-14 h-14 text-blue-400" />,
        badgeText: 'Next Gen'
      };
    }
    if (lowerName.includes('tv') || lowerName.includes('samsung')) {
      return {
        gradient: 'from-violet-950 via-purple-950 to-zinc-950 border-purple-900/30',
        icon: <Tv className="w-14 h-14 text-purple-400" />,
        badgeText: 'QLED 4K'
      };
    }
    
    // Default fallback
    return {
      gradient: 'from-zinc-900 to-zinc-950 border-zinc-850',
      icon: <Smartphone className="w-12 h-12 text-zinc-500" />,
      badgeText: 'Tech'
    };
  };

  const config = getStyleAndIcon();

  return (
    <div className={`relative flex items-center justify-center bg-gradient-to-br ${config.gradient} border-b w-full aspect-video sm:aspect-square md:aspect-video rounded-t-xl overflow-hidden group ${className}`}>
      {/* Background glow animation */}
      <div className="absolute inset-0 bg-white/[0.02] opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
      
      {/* Product Icon */}
      <div className="transform group-hover:scale-110 transition-transform duration-300">
        {config.icon}
      </div>

      {/* Decorative tag */}
      <div className="absolute top-3 right-3 bg-black/40 backdrop-blur-md px-2 py-0.5 rounded border border-white/5 text-[10px] text-slate-400 font-mono tracking-wider uppercase">
        {config.badgeText}
      </div>
    </div>
  );
}
export default ProductImage;
