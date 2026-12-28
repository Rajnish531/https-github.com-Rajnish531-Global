import React from 'react';
import {
  Car,
  Code2,
  Globe,
  GraduationCap,
  Headset,
  Hotel,
  Landmark,
  Megaphone,
  Network,
  Plane,
  Search,
  ShoppingCart,
  Smartphone,
  UtensilsCrossed,
  Warehouse,
} from 'lucide-react';

interface ServiceIconProps {
  name: string;
  className?: string;
}

export const ServiceIcon: React.FC<ServiceIconProps> = ({ name, className = 'w-6 h-6' }) => {
  switch (name) {
    case 'globe':
      return <Globe className={className} />;
    case 'shopping-cart':
      return <ShoppingCart className={className} />;
    case 'code':
      return <Code2 className={className} />;
    case 'network':
      return <Network className={className} />;
    case 'landmark':
      return <Landmark className={className} />;
    case 'smartphone':
      return <Smartphone className={className} />;
    case 'megaphone':
      return <Megaphone className={className} />;
    case 'search':
      return <Search className={className} />;
    case 'headset':
      return <Headset className={className} />;
    case 'graduation-cap':
      return <GraduationCap className={className} />;
    case 'hotel':
      return <Hotel className={className} />;
    case 'warehouse':
      return <Warehouse className={className} />;
    case 'car':
      return <Car className={className} />;
    case 'plane':
      return <Plane className={className} />;
    case 'utensils':
      return <UtensilsCrossed className={className} />;
    default:
      return <Code2 className={className} />;
  }
};
