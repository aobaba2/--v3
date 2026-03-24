export interface Category {
  id: string;
  name: string;
  nameKr?: string;
  order: number;
  type: 'special' | 'normal';
}

export interface Dish {
  id: string;
  name: string;
  nameKr?: string;
  description: string;
  descriptionKr?: string;
  price: number;
  imageUrl: string;
  categoryId: string;
  isRecommended: boolean;
  isNew: boolean;
  isSoldOut: boolean;
}

export interface OrderItem {
  dishId: string;
  name: string;
  nameKr?: string;
  quantity: number;
  price: number;
}

export interface Order {
  id: string;
  address: string;
  phone: string;
  customerName?: string;
  items: OrderItem[];
  totalAmount: number;
  paymentMethod: 'transfer' | 'cash';
  status: 'pending' | 'confirmed' | 'completed' | 'cancelled';
  createdAt: any; // Firestore Timestamp
  memberId?: string;
}

export interface MemberProfile {
  id?: string;
  uid: string;
  username: string;
  phone: string;
  address: string;
  email: string;
  createdAt: any;
}

export interface Advertisement {
  id: string;
  title: string;
  titleKr?: string;
  imageUrl?: string;
  videoUrl?: string;
  type: 'image' | 'video';
  order: number;
  active: boolean;
}

export interface UserData {
  uid: string;
  email: string;
  role: 'admin' | 'user';
  displayName?: string;
}

export interface HomepageSection {
  id: string;
  type: 'hero' | 'ads' | 'categories' | 'member' | 'footer' | 'dishes';
  visible: boolean;
  order: number;
  labelCn: string;
  labelKr: string;
}

export interface SiteSettings {
  id: string;
  headerImageUrl: string;
  storeName?: string;
  storeNameKr?: string;
  titleFontSize?: number;
  titleFontFamily?: string;
  titleColor?: string;
  establishedText?: string;
  registrationEnabled?: boolean;
  wechatNotificationKey?: string;
  dishNameFontFamily?: string;
  dishPriceFontFamily?: string;
  dishDescriptionFontFamily?: string;
  dishNameColor?: string;
  dishPriceColor?: string;
  dishDescriptionColor?: string;
  homepageLayout?: HomepageSection[];
}
