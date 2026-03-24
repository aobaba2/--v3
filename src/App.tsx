import React, { useState, useEffect, useMemo, Component } from 'react';
import { 
  db, auth, googleProvider, signInWithPopup, signOut, onAuthStateChanged,
  collection, onSnapshot, query, where, orderBy, addDoc, updateDoc, deleteDoc, doc, Timestamp,
  handleFirestoreError, OperationType, User, createUserWithEmailAndPassword, signInWithEmailAndPassword,
  getDoc, setDoc
} from './firebase';
import { Category, Dish, Order, UserData, Advertisement, SiteSettings, MemberProfile, HomepageSection } from './types';
import { 
  Menu, ShoppingCart, Settings, LogOut, Plus, Trash2, 
  CheckCircle, XCircle, Clock, ChevronRight, Star, 
  TrendingUp, BookOpen, User as UserIcon, LayoutDashboard,
  Utensils, ChevronLeft, Search, Filter, Image as ImageIcon,
  Video, Play, Pause, Volume2, VolumeX, ArrowRight, X, ShoppingBag, Minus,
  UserPlus, LogIn, Mail, Lock, Phone, MapPin
} from 'lucide-react';
import { motion, AnimatePresence, useScroll, useTransform } from 'motion/react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

import { 
  DndContext, 
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
  useSortable
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

import { seedDatabase } from './seed';
import { DEFAULT_HOMEPAGE_LAYOUT } from './constants';

// Utility for tailwind classes
function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const FONT_OPTIONS = [
  { label: '默认 (衬线)', labelKr: '기본 (세리프)', value: '' },
  { label: '抖音美好体', labelKr: 'Douyin Sans', value: "'DouyinSans', sans-serif" },
  { label: '无衬线', labelKr: '산세리프', value: 'ui-sans-serif, system-ui, sans-serif' },
  { label: '等宽', labelKr: '모노스페이스', value: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace' },
  { label: 'Playfair Display', labelKr: 'Playfair Display', value: "'Playfair Display', serif" },
  { label: 'Cormorant Garamond', labelKr: 'Cormorant Garamond', value: "'Cormorant Garamond', serif" },
  // Chinese Fonts
  { label: '思源黑体 (Noto Sans SC)', labelKr: '본고딕 (Noto Sans SC)', value: "'Noto Sans SC', sans-serif" },
  { label: '思源宋体 (Noto Serif SC)', labelKr: '본명조 (Noto Serif SC)', value: "'Noto Serif SC', serif" },
  { label: '站酷快乐体 (ZCOOL KuaiLe)', labelKr: 'ZCOOL KuaiLe', value: "'ZCOOL KuaiLe', sans-serif" },
  { label: '站酷小薇体 (ZCOOL XiaoWei)', labelKr: 'ZCOOL XiaoWei', value: "'ZCOOL XiaoWei', serif" },
  { label: '马善政毛笔体 (Ma Shan Zheng)', labelKr: 'Ma Shan Zheng', value: "'Ma Shan Zheng', cursive" },
  // Korean Fonts
  { label: 'Nanum Gothic', labelKr: '나눔고딕 (Nanum Gothic)', value: "'Nanum Gothic', sans-serif" },
  { label: 'Nanum Myeongjo', labelKr: '나눔명조 (Nanum Myeongjo)', value: "'Nanum Myeongjo', serif" },
  { label: 'Nanum Pen Script', labelKr: '나눔펜글씨 (Nanum Pen Script)', value: "'Nanum Pen Script', cursive" },
  { label: 'Black Han Sans', labelKr: '검은고딕 (Black Han Sans)', value: "'Black Han Sans', sans-serif" },
  { label: 'Do Hyeon', labelKr: '도현체 (Do Hyeon)', value: "'Do Hyeon', sans-serif" },
];

const SortableItem: React.FC<{ 
  id: string; 
  section: any; 
  lang: 'cn' | 'kr';
  onToggle: (id: string) => void;
  onDelete: (id: string) => void;
}> = ({ id, section, lang, onToggle, onDelete }) => {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging
  } = useSortable({ id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 100 : 'auto',
    opacity: isDragging ? 0.5 : 1
  };

  const t = (cn: string, kr: string) => lang === 'cn' ? cn : kr;

  return (
    <div 
      ref={setNodeRef} 
      style={style} 
      className={cn(
        "bg-white border border-imperial-gold/10 p-4 mb-3 flex items-center justify-between group",
        !section.visible && "opacity-50 grayscale"
      )}
    >
      <div className="flex items-center gap-4">
        <div {...attributes} {...listeners} className="cursor-grab active:cursor-grabbing text-gray-300 hover:text-imperial-gold">
          <Menu size={18} />
        </div>
        <div>
          <h4 className="text-xs uppercase tracking-widest font-bold text-ink-black">
            {lang === 'cn' ? section.labelCn : section.labelKr}
          </h4>
          <p className="text-[8px] text-gray-400 uppercase tracking-widest">{section.type}</p>
        </div>
      </div>
      <div className="flex items-center gap-3">
        <button 
          onClick={() => onToggle(id)}
          className={cn(
            "text-[10px] uppercase tracking-widest font-bold px-2 py-1 transition-all",
            section.visible ? "text-green-600 bg-green-50" : "text-gray-400 bg-gray-50"
          )}
        >
          {section.visible ? t("显示", "표시") : t("隐藏", "숨김")}
        </button>
        <button 
          onClick={() => onDelete(id)}
          className="text-gray-300 hover:text-chinese-red transition-all"
        >
          <Trash2 size={16} />
        </button>
      </div>
    </div>
  );
};

// --- Components ---

const TwinklingStars = () => {
  const stars = useMemo(() => Array.from({ length: 25 }).map((_, i) => ({
    id: i,
    top: `${Math.random() * 100}%`,
    left: `${Math.random() * 100}%`,
    size: Math.random() * 20 + 15, // Larger size: 15px to 35px
    duration: Math.random() * 4 + 4,
    delay: Math.random() * 10,
    rotation: Math.random() * 360,
  })), []);

  return (
    <div className="absolute inset-0 pointer-events-none z-[5] overflow-hidden">
      {stars.map((star) => (
        <motion.div
          key={star.id}
          initial={{ opacity: 0, scale: 0, rotate: star.rotation }}
          animate={{ 
            opacity: [0, 0.6, 0],
            scale: [0, 1, 0],
            rotate: star.rotation + 45,
          }}
          transition={{
            duration: star.duration,
            repeat: Infinity,
            delay: star.delay,
            ease: "easeInOut",
          }}
          style={{
            position: 'absolute',
            top: star.top,
            left: star.left,
            width: star.size,
            height: star.size,
          }}
        >
          <svg viewBox="0 0 100 100" fill="white" className="w-full h-full drop-shadow-[0_0_10px_rgba(255,255,255,0.9)]">
            <path d="M 50 0 C 50 45 55 50 100 50 C 55 50 50 55 50 100 C 50 55 45 50 0 50 C 45 50 50 45 50 0" />
          </svg>
        </motion.div>
      ))}
    </div>
  );
};

const MagazineHeader: React.FC<any> = ({ 
  title, 
  subtitle, 
  lang, 
  headerImageUrl,
  titleFontSize,
  titleFontFamily,
  titleColor,
  establishedText
}: any) => {
  const { scrollY } = useScroll();
  const y = useTransform(scrollY, [0, 500], [0, 200]);
  const opacity = useTransform(scrollY, [0, 300], [1, 0]);

  return (
    <header className="relative h-[70vh] md:h-[80vh] w-full overflow-hidden bg-ink-black">
      <TwinklingStars />
      <motion.div 
        style={{ y }}
        className="absolute inset-0 z-0"
      >
        <img 
          src={headerImageUrl || "https://picsum.photos/seed/roastedfish/1920/1080"} 
          className="w-full h-full object-cover opacity-50 scale-110"
          referrerPolicy="no-referrer"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-ink-black/80 via-transparent to-ink-black" />
      </motion.div>
      
      <motion.div 
        style={{ opacity }}
        className="relative z-10 h-full flex flex-col items-center justify-center text-silk-white px-6"
      >
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1.5, ease: [0.16, 1, 0.3, 1] }}
          className="text-center"
        >
          <span className="text-[10px] uppercase tracking-[0.8em] mb-6 block opacity-60 font-sans">
            {subtitle || (lang === 'cn' ? '匠心制作 · 传统风味' : '장인 정신 · 전통의 맛')}
          </span>
          <h1 
            style={{ 
              fontSize: titleFontSize ? `${titleFontSize}px` : undefined,
              fontFamily: titleFontFamily || undefined,
              color: titleColor || undefined
            }}
            className={cn(
              "text-7xl md:text-9xl mb-8 tracking-tighter leading-none text-shadow-glow",
              !titleFontFamily && "font-douyin"
            )}
          >
            {title}
          </h1>
          <div className="flex items-center justify-center gap-8">
            <div className="w-12 h-[1px] bg-silk-white/30" />
            <p className="text-[10px] uppercase tracking-[0.4em] font-light opacity-60">
              {establishedText || "ESTABLISHED SINCE 1998"}
            </p>
            <div className="w-12 h-[1px] bg-silk-white/30" />
          </div>
        </motion.div>

        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1, duration: 2 }}
          className="absolute bottom-12 left-1/2 -translate-x-1/2 flex flex-col items-center gap-4"
        >
          <span className="text-[10px] uppercase tracking-[0.4em] opacity-40">{lang === 'cn' ? '向下滚动' : '아래로 스크롤'}</span>
          <motion.div 
            animate={{ y: [0, 10, 0] }}
            transition={{ repeat: Infinity, duration: 2 }}
            className="w-[1px] h-12 bg-gradient-to-b from-silk-white/40 to-transparent"
          />
        </motion.div>
      </motion.div>

      <div className="absolute top-1/2 -right-12 -translate-y-1/2 vertical-text text-[10px] uppercase tracking-[1em] text-silk-white/20 pointer-events-none hidden md:block">
        {lang === 'cn' ? '极简主义 · 奢华体验' : '미니멀리즘 · 럭셔리 경험'}
      </div>
    </header>
  );
};

// Error Boundary Component
interface ErrorBoundaryProps {
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorInfo: string | null;
}

class ErrorBoundary extends (Component as any) {
  constructor(props: any) {
    super(props);
    this.state = { hasError: false, errorInfo: null };
  }

  static getDerivedStateFromError(error: any) {
    return { hasError: true, errorInfo: error.message };
  }

  componentDidCatch(error: any, errorInfo: any) {
    console.error("ErrorBoundary caught an error", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      let displayMessage = "发生了一些错误。";
      try {
        const parsed = JSON.parse(this.state.errorInfo || '{}');
        if (parsed.error) {
          if (parsed.error.includes("Missing or insufficient permissions")) {
            displayMessage = "权限不足，请确保您已登录管理员账号。";
          } else {
            displayMessage = `错误: ${parsed.error}`;
          }
        }
      } catch (e) {
        displayMessage = this.state.errorInfo || displayMessage;
      }

      return (
        <div className="min-h-screen flex items-center justify-center bg-silk-white p-6 font-sans">
          <div className="max-w-md w-full bg-white border border-chinese-red/20 p-8 shadow-2xl text-center">
            <XCircle className="mx-auto text-chinese-red mb-4" size={48} />
            <h2 className="text-2xl font-serif italic mb-4">抱歉，出错了</h2>
            <p className="text-gray-600 mb-6">{displayMessage}</p>
            <button 
              onClick={() => window.location.reload()}
              className="w-full py-3 bg-chinese-red text-white uppercase tracking-widest font-bold hover:bg-black transition-all"
            >
              刷新页面
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

const HeroCarousel: React.FC<any> = ({ ads, lang }) => {
  const [current, setCurrent] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    if (ads.length <= 1 || isPaused) return;
    const timer = setInterval(() => {
      setCurrent(prev => (prev + 1) % ads.length);
    }, 6000);
    return () => clearInterval(timer);
  }, [ads.length, isPaused]);

  if (ads.length === 0) return null;

  const ad = ads[current];
  const t = (cn: string, kr: string) => lang === 'cn' ? cn : kr;

  return (
    <div className="relative w-full h-[35vh] md:h-[45vh] overflow-hidden bg-ink-black group">
      <AnimatePresence mode="wait">
        <motion.div
          key={ad.id}
          initial={{ opacity: 0, scale: 1.1 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.95 }}
          transition={{ duration: 1.8, ease: [0.16, 1, 0.3, 1] }}
          className="absolute inset-0"
        >
          {ad.type === 'video' ? (
            <video
              src={ad.videoUrl}
              autoPlay
              muted
              loop
              playsInline
              className="w-full h-full object-cover opacity-70"
            />
          ) : (
            <img
              src={ad.imageUrl}
              alt={ad.title}
              className="w-full h-full object-cover opacity-70"
              referrerPolicy="no-referrer"
            />
          )}
          
          <div className="absolute inset-0 bg-gradient-to-r from-ink-black/90 via-ink-black/20 to-transparent" />
          <div className="absolute inset-0 bg-gradient-to-t from-ink-black via-transparent to-transparent" />
        </motion.div>
      </AnimatePresence>

      <div className="absolute inset-0 z-10 flex flex-col justify-center px-8 md:px-16">
        <motion.div
          key={`text-${current}`}
          initial={{ opacity: 0, x: -50 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 1, delay: 0.5 }}
          className="max-w-xl"
        >
          <span className="text-imperial-gold text-[8px] md:text-[10px] uppercase tracking-[0.6em] mb-4 block font-bold">
            {t('本季推荐', '시즌 추천')}
          </span>
          <h2 className="text-silk-white text-4xl md:text-5xl font-douyin mb-6 leading-tight tracking-tighter">
            {lang === 'cn' ? ad.title : (ad.titleKr || ad.title)}
          </h2>
          <motion.button 
            whileHover={{ scale: 1.05, x: 10 }}
            className="group flex items-center gap-4 text-silk-white text-[10px] uppercase tracking-[0.4em] font-bold"
          >
            <span className="pb-1 border-b border-silk-white/30 group-hover:border-silk-white transition-all">{t('立即探索', '지금 탐색')}</span>
            <ArrowRight size={14} className="group-hover:translate-x-2 transition-transform" />
          </motion.button>
        </motion.div>
      </div>

      {/* Vertical Accent */}
      <div className="absolute top-1/2 right-12 -translate-y-1/2 vertical-text text-[10px] uppercase tracking-[1.2em] text-silk-white/10 pointer-events-none hidden md:block">
        {t('感官盛宴 · 极致享受', '감각의 향연 · 최고의 즐거움')}
      </div>

      {/* Progress Indicators */}
      <div className="absolute bottom-8 left-8 md:left-16 z-20 flex gap-3">
        {ads.map((_, idx) => (
          <button
            key={idx}
            onClick={() => setCurrent(idx)}
            className="relative w-12 h-[2px] bg-silk-white/20 overflow-hidden"
          >
            {idx === current && (
              <motion.div
                initial={{ x: '-100%' }}
                animate={{ x: 0 }}
                transition={{ duration: 6, ease: "linear" }}
                className="absolute inset-0 bg-imperial-gold"
              />
            )}
          </button>
        ))}
      </div>
    </div>
  );
};

const DishCard: React.FC<{ dish: Dish; onAdd: (dish: Dish) => void; lang: 'cn' | 'kr'; settings: SiteSettings | null }> = ({ dish, onAdd, lang, settings }) => {
  const t = (cn: string, kr: string) => lang === 'cn' ? cn : kr;
  
  return (
    <motion.div 
      layout
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 1, ease: [0.16, 1, 0.3, 1] }}
      className="group relative flex flex-col"
    >
      <div className="relative aspect-[4/5] overflow-hidden bg-silk-white mb-4 md:mb-8">
        <motion.img 
          initial={{ opacity: 0, scale: 1.1 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 1.5 }}
          src={dish.imageUrl || `https://picsum.photos/seed/${dish.name}/800/1000`} 
          alt={dish.name}
          className="w-full h-full object-cover transition-transform duration-[2s] ease-out group-hover:scale-110 grayscale-[10%] group-hover:grayscale-0"
          referrerPolicy="no-referrer"
          loading="lazy"
        />
        
        {/* Badges */}
        <div className="absolute top-2 left-2 md:top-6 md:left-6 flex flex-col gap-2 md:gap-3 z-10">
          {dish.isRecommended && (
            <span className="bg-gradient-to-r from-orange-500 to-red-600 text-white text-[7px] md:text-[9px] px-2 md:px-3 py-0.5 md:py-1 uppercase tracking-[0.2em] md:tracking-[0.3em] font-bold shadow-xl rounded-sm">
              {t('人气爆款', '인기 메뉴')}
            </span>
          )}
          {dish.isNew && (
            <span className="bg-chinese-red text-white text-[7px] md:text-[9px] px-2 md:px-3 py-0.5 md:py-1 uppercase tracking-[0.2em] md:tracking-[0.3em] font-bold shadow-xl rounded-sm">
              {t('新品', '신메뉴')}
            </span>
          )}
          {(dish.name.includes('辣') || (dish.nameKr || '').includes('매운')) && (
            <span className="bg-red-700 text-white text-[7px] md:text-[9px] px-2 md:px-3 py-0.5 md:py-1 uppercase tracking-[0.2em] md:tracking-[0.3em] font-bold shadow-xl rounded-sm flex items-center gap-1">
              🌶️ {t('辛辣', '매움')}
            </span>
          )}
        </div>

        {/* Hover Overlay */}
        <div className="absolute inset-0 bg-ink-black/40 opacity-0 group-hover:opacity-100 transition-all duration-700 flex flex-col items-center justify-center p-8 backdrop-blur-[2px]">
          <motion.button
            whileHover={{ scale: 1.05, x: 10 }}
            onClick={() => !dish.isSoldOut && onAdd(dish)}
            disabled={dish.isSoldOut}
            className="text-silk-white text-[10px] uppercase tracking-[0.4em] font-bold flex items-center gap-4 group/btn"
          >
            <span className="pb-1 border-b border-silk-white/30 group-hover/btn:border-silk-white transition-all">
              {dish.isSoldOut ? t('已售罄', '품절') : t('加入点单', '주문 담기')}
            </span>
            {!dish.isSoldOut && <ArrowRight size={14} className="group-hover/btn:translate-x-2 transition-transform" />}
          </motion.button>
        </div>

        {dish.isSoldOut && (
          <div className="absolute inset-0 bg-ink-black/60 flex items-center justify-center">
            <span className="text-silk-white text-xs uppercase tracking-[0.5em] font-bold border border-silk-white/30 px-8 py-3">
              {t('SOLD OUT', '품절')}
            </span>
          </div>
        )}
      </div>
      
      <div className="px-1 md:px-2">
        <div className="flex flex-col md:flex-row justify-between items-start gap-1 md:gap-4 mb-2 md:mb-3">
          <div className="flex-grow">
            <div className="flex items-center gap-2 md:gap-3 mb-0.5 md:mb-1">
              <h3 
                style={{ 
                  fontFamily: settings?.dishNameFontFamily || undefined,
                  color: settings?.dishNameColor || undefined
                }}
                className={cn(
                  "text-base md:text-2xl italic text-ink-black tracking-tighter leading-tight line-clamp-1",
                  !settings?.dishNameFontFamily && "font-serif"
                )}
              >
                {lang === 'cn' ? dish.name : (dish.nameKr || dish.name)}
              </h3>
            </div>
            <p className="text-gray-400 text-[7px] md:text-[9px] uppercase tracking-[0.1em] md:tracking-[0.2em] font-bold hidden md:block">
              {t('精选食材 · 匠心烹饪', '엄선된 식재료 · 장인의 조리')}
            </p>
          </div>
          <div className="text-left md:text-right">
            <span 
              style={{ 
                fontFamily: settings?.dishPriceFontFamily || undefined,
                color: settings?.dishPriceColor || undefined
              }}
              className={cn(
                "text-sm md:text-xl tracking-tighter font-bold",
                !settings?.dishPriceFontFamily && "font-serif",
                !settings?.dishPriceColor && "text-chinese-red"
              )}
            >
              ₩{dish.price.toLocaleString()}
            </span>
          </div>
        </div>

        <p 
          style={{ 
            fontFamily: settings?.dishDescriptionFontFamily || undefined,
            color: settings?.dishDescriptionColor || undefined
          }}
          className={cn(
            "text-[10px] md:text-xs text-gray-500 line-clamp-1 md:line-clamp-2 leading-relaxed mb-3 md:mb-4 h-4 md:h-8 opacity-60",
            !settings?.dishDescriptionFontFamily && "font-sans"
          )}
        >
          {lang === 'cn' ? dish.description : (dish.descriptionKr || dish.description)}
        </p>

        <motion.button
          whileTap={{ scale: 0.98 }}
          onClick={() => !dish.isSoldOut && onAdd(dish)}
          disabled={dish.isSoldOut}
          className={cn(
            "w-full py-2.5 md:py-4 text-[8px] md:text-[10px] uppercase tracking-[0.2em] md:tracking-[0.3em] font-bold transition-all duration-500 flex items-center justify-center gap-2 md:gap-3",
            dish.isSoldOut 
              ? "bg-gray-100 text-gray-400 cursor-not-allowed" 
              : "bg-ink-black text-silk-white hover:bg-chinese-red"
          )}
        >
          {dish.isSoldOut ? t('已售罄', '품절') : (
            <>
              <Plus size={12} className="md:w-4 md:h-4" />
              {t('加入点单', '주문 담기')}
            </>
          )}
        </motion.button>
      </div>

      {/* Vertical Accent on Card */}
      <div className="absolute -left-6 top-1/2 -translate-y-1/2 vertical-text text-[8px] uppercase tracking-[0.8em] text-imperial-gold/20 opacity-0 group-hover:opacity-100 transition-all duration-1000 pointer-events-none">
        {t('极简主义 · 奢华', '미니멀리즘 · 럭셔리')}
      </div>
    </motion.div>
  );
};

// --- Main App ---

export default function App() {
  const [view, setView] = useState<'customer' | 'admin'>('customer');
  const [showBackToTop, setShowBackToTop] = useState(false);

  useEffect(() => {
    const handleScroll = () => setShowBackToTop(window.scrollY > 500);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);
  const [lang, setLang] = useState<'cn' | 'kr'>('cn');
  const [user, setUser] = useState<User | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [dishes, setDishes] = useState<Dish[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [advertisements, setAdvertisements] = useState<Advertisement[]>([]);
  const [siteSettings, setSiteSettings] = useState<SiteSettings | null>(null);
  const [activeCategory, setActiveCategory] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [cart, setCart] = useState<{ dish: Dish; quantity: number }[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [address, setAddress] = useState<string>(() => localStorage.getItem('delivery_address') || '');
  const [phone, setPhone] = useState<string>(() => localStorage.getItem('delivery_phone') || '');
  const [customerName, setCustomerName] = useState<string>(() => localStorage.getItem('delivery_name') || '');
  const [paymentMethod, setPaymentMethod] = useState<'transfer' | 'cash'>('transfer');
  const [memberProfile, setMemberProfile] = useState<MemberProfile | null>(null);
  const [members, setMembers] = useState<MemberProfile[]>([]);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [authForm, setAuthForm] = useState({ email: '', password: '', username: '', phone: '', address: '' });
  const [authError, setAuthError] = useState('');
  const [loading, setLoading] = useState(true);

  const t = (cn: string, kr: string) => lang === 'cn' ? cn : kr;

  // Auth Listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (u) => {
      setUser(u);
      if (u) {
        try {
          const profileDoc = await getDoc(doc(db, 'members', u.uid));
          if (profileDoc.exists()) {
            const profile = profileDoc.data() as MemberProfile;
            setMemberProfile(profile);
            // Auto-fill address, phone and name from profile
            setAddress(profile.address);
            setPhone(profile.phone);
            setCustomerName(profile.username);
          } else {
            setMemberProfile(null);
          }
        } catch (err) {
          console.error("Error fetching member profile:", err);
        }
      } else {
        setMemberProfile(null);
      }
      setLoading(false);
      
      // Only attempt to seed if the user is the designated admin
      if (u && u.email === "aoba2026@admin.com") {
        seedDatabase();
      }
    });
    return unsubscribe;
  }, []);

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    try {
      if (authMode === 'register') {
        if (siteSettings && siteSettings.registrationEnabled === false) {
          setAuthError(t('注册功能已关闭', '회원 가입 기능이 비활성화되었습니다'));
          return;
        }
        if (!authForm.email || !authForm.password || !authForm.username || !authForm.phone || !authForm.address) {
          setAuthError(t('请填写所有字段', '모든 필드를 입력해 주세요'));
          return;
        }
        const { user: newUser } = await createUserWithEmailAndPassword(auth, authForm.email, authForm.password);
        const profile: MemberProfile = {
          uid: newUser.uid,
          username: authForm.username,
          email: authForm.email,
          phone: authForm.phone,
          address: authForm.address,
          createdAt: Timestamp.now()
        };
        await setDoc(doc(db, 'members', newUser.uid), profile);
        setMemberProfile(profile);
        setAddress(profile.address);
        setPhone(profile.phone);
      } else {
        if (!authForm.email || !authForm.password) {
          setAuthError(t('请填写邮箱和密码', '이메일과 비밀번호를 입력해 주세요'));
          return;
        }
        await signInWithEmailAndPassword(auth, authForm.email, authForm.password);
      }
      setIsAuthModalOpen(false);
      setAuthForm({ email: '', password: '', username: '', phone: '', address: '' });
    } catch (err: any) {
      console.error("Auth error:", err);
      let message = err.message;
      if (err.code === 'auth/email-already-in-use') {
        message = t('该邮箱已被注册', '이미 가입된 이메일입니다');
      } else if (err.code === 'auth/invalid-credential' || err.code === 'auth/user-not-found' || err.code === 'auth/wrong-password') {
        message = t('邮箱或密码错误', '이메일 또는 비밀번호가 잘못되었습니다');
      } else if (err.code === 'auth/operation-not-allowed') {
        message = t('认证服务未开启。请在 Firebase 控制台的 Authentication > Sign-in method 中启用 Email/Password。', '인증 서비스가 활성화되지 않았습니다. Firebase 콘솔의 Authentication > Sign-in method에서 이메일/비밀번호를 활성화해 주세요.');
      }
      setAuthError(message || t('认证失败', '인증 실패'));
    }
  };

  const handleLogout = async () => {
    await signOut(auth);
    setMemberProfile(null);
    setAddress('');
    setPhone('');
  };

  // Data Listeners
  useEffect(() => {
    const unsubCategories = onSnapshot(query(collection(db, 'categories'), orderBy('order', 'asc')), (snap) => {
      setCategories(snap.docs.map(d => ({ id: d.id, ...d.data() } as Category)));
    }, (err) => handleFirestoreError(err, OperationType.LIST, 'categories'));

    const unsubDishes = onSnapshot(collection(db, 'dishes'), (snap) => {
      setDishes(snap.docs.map(d => ({ id: d.id, ...d.data() } as Dish)));
    }, (err) => handleFirestoreError(err, OperationType.LIST, 'dishes'));

    const unsubAds = onSnapshot(query(collection(db, 'advertisements'), orderBy('order', 'asc')), (snap) => {
      setAdvertisements(snap.docs.map(d => ({ id: d.id, ...d.data() } as Advertisement)));
    }, (err) => handleFirestoreError(err, OperationType.LIST, 'advertisements'));

    const unsubSettings = onSnapshot(collection(db, 'siteSettings'), (snap) => {
      if (!snap.empty) {
        setSiteSettings({ id: snap.docs[0].id, ...snap.docs[0].data() } as SiteSettings);
      }
    }, (err) => handleFirestoreError(err, OperationType.LIST, 'siteSettings'));

    let unsubOrders = () => {};
    let unsubMembers = () => {};

    if (user) {
      const isAdmin = user.email === "aoba2026@admin.com";

      // Orders listener: Admin sees all, member sees only their own
      const ordersQuery = isAdmin 
        ? query(collection(db, 'orders'), orderBy('createdAt', 'desc'))
        : query(collection(db, 'orders'), where('memberId', '==', user.uid), orderBy('createdAt', 'desc'));

      unsubOrders = onSnapshot(ordersQuery, (snap) => {
        setOrders(snap.docs.map(d => ({ id: d.id, ...d.data() } as Order)));
      }, (err) => {
        // Only log if it's not a permission error for non-admins (though the query should be safe now)
        handleFirestoreError(err, OperationType.LIST, 'orders');
      });

      // Members listener: Only for admin
      if (isAdmin) {
        unsubMembers = onSnapshot(collection(db, 'members'), (snap) => {
          setMembers(snap.docs.map(d => ({ id: d.id, ...d.data() } as MemberProfile)));
        }, (err) => handleFirestoreError(err, OperationType.LIST, 'members'));
      }

      return () => {
        unsubCategories();
        unsubDishes();
        unsubAds();
        unsubSettings();
        unsubOrders();
        unsubMembers();
      };
    }

    return () => {
      unsubCategories();
      unsubDishes();
      unsubAds();
      unsubSettings();
      unsubOrders();
      unsubMembers();
    };
  }, [user]);

  const addToCart = (dish: Dish) => {
    setCart(prev => {
      const existing = prev.find(item => item.dish.id === dish.id);
      if (existing) {
        return prev.map(item => item.dish.id === dish.id ? { ...item, quantity: item.quantity + 1 } : item);
      }
      return [...prev, { dish, quantity: 1 }];
    });
  };

  const removeFromCart = (dishId: string) => {
    setCart(prev => prev.filter(item => item.dish.id !== dishId));
  };

  const updateQuantity = (dishId: string, delta: number) => {
    setCart(prev => prev.map(item => {
      if (item.dish.id === dishId) {
        const newQty = Math.max(1, item.quantity + delta);
        return { ...item, quantity: newQty };
      }
      return item;
    }));
  };

  const submitOrder = async () => {
    if (!address || !phone || !customerName) {
      alert("请填写完整的送餐地址、联系电话和姓名");
      return;
    }
    if (cart.length === 0) return;

    try {
      const totalAmount = cart.reduce((sum, item) => sum + item.dish.price * item.quantity, 0);
      const orderData = {
        address,
        phone,
        customerName,
        items: cart.map(item => ({
          dishId: item.dish.id,
          name: item.dish.name,
          nameKr: item.dish.nameKr || item.dish.name,
          quantity: item.quantity,
          price: item.dish.price
        })),
        totalAmount,
        paymentMethod,
        memberId: user?.uid || null,
        status: 'pending',
        createdAt: Timestamp.now()
      };

      await addDoc(collection(db, 'orders'), orderData);

      // Send WeChat Notification if configured (Server酱)
      if (siteSettings?.wechatNotificationKey) {
        const title = `新订单: ${customerName} (${totalAmount}元)`;
        const itemsList = cart.map(item => `${item.dish.name} x${item.quantity}`).join('\n');
        const desp = `
### 订单详情
- **顾客姓名:** ${customerName}
- **联系电话:** ${phone}
- **配送地址:** ${address}
- **结算方式:** ${paymentMethod === 'transfer' ? '转账' : '现金'}
- **订单总额:** ¥${totalAmount}
- **下单时间:** ${new Date().toLocaleString()}

### 菜品内容
${itemsList}
        `.trim();
        
        const url = `https://sctapi.ftqq.com/${siteSettings.wechatNotificationKey}.send`;
        const params = new URLSearchParams();
        params.append('title', title);
        params.append('desp', desp);

        fetch(`${url}?${params.toString()}`, { mode: 'no-cors' })
          .catch(e => console.error("WeChat notification failed", e));
      }
      
      // Save info for next time
      localStorage.setItem('delivery_address', address);
      localStorage.setItem('delivery_phone', phone);
      localStorage.setItem('delivery_name', customerName);

      setCart([]);
      setIsCartOpen(false);
      alert(t("下单成功！我们将尽快为您配送。", "주문이 성공적으로 접수되었습니다! 최대한 빨리 배송해 드리겠습니다."));
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'orders');
    }
  };


  const filteredDishes = dishes.filter(d => {
    const matchesCategory = activeCategory === 'all' 
      ? true 
      : activeCategory === 'recommended' 
        ? d.isRecommended
        : activeCategory === 'new'
          ? d.isNew
          : d.categoryId === activeCategory;
    
    const matchesSearch = d.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          (d.nameKr || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
                          (d.description || '').toLowerCase().includes(searchTerm.toLowerCase());
    
    return matchesCategory && matchesSearch;
  });

  const renderHomepageSection = (section: HomepageSection) => {
    if (!section.visible) return null;

    switch (section.type) {
      case 'hero':
        return (
          <MagazineHeader 
            key={section.id}
            title={siteSettings?.storeName || t("巫山烤全鱼", "우산 카오위")} 
            subtitle={t("WUSHAN ROASTED WHOLE FISH — PREMIUM DELIVERY", "우산 카오위 프리미엄 배달 서비스")} 
            lang={lang}
            headerImageUrl={siteSettings?.headerImageUrl}
            titleFontSize={siteSettings?.titleFontSize}
            titleFontFamily={siteSettings?.titleFontFamily}
            titleColor={siteSettings?.titleColor}
            establishedText={siteSettings?.establishedText}
          />
        );
      case 'ads':
        return <HeroCarousel key={section.id} ads={advertisements.filter(a => a.active)} lang={lang} />;
      case 'categories':
        return (
          <div key={section.id} className="max-w-7xl mx-auto px-6 mt-6">
            {/* Mobile Search Bar */}
            <div className="md:hidden mb-2">
              <div className="flex items-center bg-white border border-imperial-gold/20 rounded-xl px-4 py-3 shadow-sm">
                <Search size={18} className="text-gray-400 mr-3" />
                <input 
                  type="text" 
                  placeholder={t("搜索您想吃的菜品...", "메뉴를 검색해보세요...")}
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="bg-transparent border-none focus:outline-none text-sm w-full placeholder:text-gray-400"
                />
              </div>
            </div>

            {/* Quick Action Buttons */}
            <div className="grid grid-cols-2 gap-4 mb-6">
              <button 
                onClick={() => setActiveCategory(activeCategory === 'recommended' ? 'all' : 'recommended')}
                className={cn(
                  "flex items-center justify-between p-4 rounded-2xl transition-all hover:scale-[1.02] active:scale-95 shadow-lg",
                  activeCategory === 'recommended' 
                    ? "bg-ink-black text-white shadow-ink-black/20" 
                    : "bg-gradient-to-br from-orange-500 to-red-600 text-white shadow-orange-500/20"
                )}
              >
                <div className="text-left">
                  <div className="text-[10px] uppercase tracking-widest opacity-80 font-bold mb-1">{t('店长精选', '점장 추천')}</div>
                  <div className="text-lg font-serif italic">{t('特色推荐', '특색 추천')}</div>
                </div>
                <div className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center group-hover:rotate-12 transition-transform">
                  <Star size={20} fill={activeCategory === 'recommended' ? "white" : "currentColor"} />
                </div>
              </button>
              <button 
                onClick={() => setActiveCategory(activeCategory === 'new' ? 'all' : 'new')}
                className={cn(
                  "flex items-center justify-between p-4 rounded-2xl transition-all hover:scale-[1.02] active:scale-95 shadow-lg",
                  activeCategory === 'new' 
                    ? "bg-ink-black text-white shadow-ink-black/20" 
                    : "bg-gradient-to-br from-imperial-gold to-amber-600 text-white shadow-amber-500/20"
                )}
              >
                <div className="text-left">
                  <div className="text-[10px] uppercase tracking-widest opacity-80 font-bold mb-1">{t('每日上新', '매일 신메뉴')}</div>
                  <div className="text-lg font-serif italic">{t('新品上市', '신메뉴 출시')}</div>
                </div>
                <div className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center group-hover:rotate-12 transition-transform">
                  <TrendingUp size={20} />
                </div>
              </button>
            </div>

            {/* Category Pills */}
            <div className="flex gap-3 overflow-x-auto no-scrollbar mb-8 pb-2">
              <button 
                onClick={() => setActiveCategory('all')}
                className={cn(
                  "px-6 py-2 rounded-full text-[10px] font-bold uppercase tracking-widest transition-all border whitespace-nowrap",
                  activeCategory === 'all' 
                    ? "bg-ink-black text-white border-ink-black shadow-lg" 
                    : "bg-white text-gray-400 border-gray-100 hover:border-gray-300"
                )}
              >
                {t('全部菜品', '전체 메뉴')}
              </button>
              {categories.filter(cat => !['推荐', '新品', 'recommended', 'new'].some(kw => cat.name.includes(kw))).map(cat => (
                <button 
                  key={cat.id}
                  onClick={() => setActiveCategory(activeCategory === cat.id ? 'all' : cat.id)}
                  className={cn(
                    "px-6 py-2 rounded-full text-[10px] font-bold uppercase tracking-widest transition-all border whitespace-nowrap",
                    activeCategory === cat.id 
                      ? "bg-chinese-red text-white border-chinese-red shadow-lg" 
                      : "bg-white text-gray-400 border-gray-100 hover:border-gray-300"
                  )}
                >
                  {lang === 'cn' ? cat.name : (cat.nameKr || cat.name)}
                </button>
              ))}
            </div>
          </div>
        );
      case 'member':
        return (
          <div key={section.id} className="max-w-4xl mx-auto px-6 my-20">
            <div className="bg-ink-black text-silk-white p-6 rounded-2xl relative overflow-hidden group">
              <div className="absolute top-0 right-0 w-48 h-48 bg-imperial-gold/10 rounded-full -translate-y-1/2 translate-x-1/2 blur-3xl group-hover:bg-imperial-gold/20 transition-colors duration-700" />
              <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div>
                  <h3 className="text-xl font-serif italic mb-1">{t('加入我们的会员', '멤버십에 가입하세요')}</h3>
                  <p className="text-silk-white/60 text-[10px] uppercase tracking-[0.2em] font-bold">
                    {t('享受专属折扣和积分奖励', '독점 할인 및 포인트 혜택을 누리세요')}
                  </p>
                </div>
                <button 
                  onClick={() => setIsAuthModalOpen(true)}
                  className="bg-imperial-gold text-ink-black px-8 py-3 rounded-full font-bold uppercase tracking-[0.2em] text-[10px] hover:bg-silk-white transition-all duration-500 shadow-xl self-start md:self-center"
                >
                  {t('立即加入', '지금 가입하기')}
                </button>
              </div>
            </div>
          </div>
        );
      case 'dishes':
        return (
          <div key={section.id} className="max-w-7xl mx-auto px-6">
            <div className="grid grid-cols-2 md:grid-cols-2 lg:grid-cols-3 gap-x-4 md:gap-x-12 gap-y-12 md:gap-y-20">
              <AnimatePresence mode="popLayout">
                {filteredDishes.map(dish => (
                  <DishCard key={dish.id} dish={dish} onAdd={addToCart} lang={lang} settings={siteSettings} />
                ))}
              </AnimatePresence>
            </div>
            
            {filteredDishes.length === 0 && (
              <div className="text-center py-32">
                <p className="text-gray-300 font-serif italic text-2xl">{t('暂无相关菜品', '관련 메뉴가 없습니다')}</p>
              </div>
            )}
          </div>
        );
      case 'footer':
        return (
          <footer key={section.id} className="bg-ink-black text-silk-white py-20 px-6 mt-20">
            <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-16">
              <div className="space-y-6">
                <h3 className="text-2xl font-serif italic tracking-tighter">
                  {siteSettings?.storeName || t("巫山烤全鱼", "우산 카오위")}
                </h3>
                <p className="text-silk-white/40 text-xs leading-relaxed uppercase tracking-widest font-medium">
                  {t('巫山烤全鱼，传承经典，匠心制作。我们致力于为您提供最正宗的烤鱼体验。', '우산 카오위는 전통을 계승하고 장인 정신으로 만듭니다. 우리는 당신에게 가장 정통 카오위 경험을 제공하기 위해 최선을 다하고 있습니다.')}
                </p>
              </div>
              <div className="space-y-6">
                <h4 className="text-[10px] uppercase tracking-[0.4em] font-bold text-imperial-gold">{t('联系我们', '연락처')}</h4>
                <div className="space-y-4 text-xs font-medium tracking-widest text-silk-white/60">
                  <p className="flex items-center gap-3"><MapPin size={14} className="text-imperial-gold" /> {siteSettings?.address || '서울특별시 강남구 테헤란로 123'}</p>
                  <p className="flex items-center gap-3"><Phone size={14} className="text-imperial-gold" /> {siteSettings?.phone || '02-1234-5678'}</p>
                  <p className="flex items-center gap-3"><Clock size={14} className="text-imperial-gold" /> {siteSettings?.businessHours || '11:00 - 22:00'}</p>
                </div>
              </div>
              <div className="space-y-6">
                <h4 className="text-[10px] uppercase tracking-[0.4em] font-bold text-imperial-gold">{t('关注我们', '팔로우')}</h4>
                <div className="flex gap-4">
                  {['Instagram', 'Facebook', 'WeChat'].map(social => (
                    <a key={social} href="#" className="w-10 h-10 rounded-full border border-white/10 flex items-center justify-center hover:bg-imperial-gold hover:text-ink-black transition-all duration-500 text-[10px] font-bold">
                      {social[0]}
                    </a>
                  ))}
                </div>
              </div>
            </div>
            <div className="max-w-7xl mx-auto mt-20 pt-8 border-t border-white/5 text-center">
              <p className="text-[10px] uppercase tracking-[0.5em] text-silk-white/20 font-bold">
                © {new Date().getFullYear()} {siteSettings?.storeName || 'WUSHAN ROASTED FISH'}. ALL RIGHTS RESERVED.
              </p>
            </div>
          </footer>
        );
      default:
        return null;
    }
  };

  if (loading) return <div className="h-screen flex items-center justify-center bg-chinese-red text-silk-white font-douyin">{t('加载中...', '로딩 중...')}</div>;

  return (
    <ErrorBoundary>
      <div className="min-h-screen flex flex-col font-sans">
      {/* Navigation */}
      <nav className="fixed top-0 left-0 w-full z-50 bg-ink-black/80 backdrop-blur-md border-b border-white/5 px-6 py-4 flex justify-between items-center text-silk-white">
        <div className="flex items-center gap-2">
          <Utensils className="text-chinese-red" size={20} />
          <span className="font-serif italic text-lg tracking-tighter">{t('巫山烤全鱼', '우산 카오위')}</span>
        </div>
        <div className="flex items-center gap-4 md:gap-8">
          {/* Language Toggle */}
          <div className="flex border border-white/10 rounded-full overflow-hidden bg-white/5">
            <button 
              onClick={() => setLang('cn')}
              className={cn("px-3 py-1 text-[9px] font-bold transition-all", lang === 'cn' ? "bg-silk-white text-ink-black" : "text-gray-400 hover:text-silk-white")}
            >
              CN
            </button>
            <button 
              onClick={() => setLang('kr')}
              className={cn("px-3 py-1 text-[9px] font-bold transition-all", lang === 'kr' ? "bg-silk-white text-ink-black" : "text-gray-400 hover:text-silk-white")}
            >
              KR
            </button>
          </div>

          <button 
            onClick={() => setView(view === 'customer' ? 'admin' : 'customer')}
            className="text-[9px] uppercase tracking-[0.3em] font-bold hover:text-chinese-red transition-colors flex items-center gap-2"
          >
            {view === 'customer' ? <Settings size={14} /> : <LayoutDashboard size={14} />}
            <span className="hidden sm:inline">{view === 'customer' ? t("ADMIN", "관리자") : t("BACK", "돌아가기")}</span>
          </button>

          {view === 'customer' && (
            <div className="flex items-center gap-4">
              {user && memberProfile ? (
                <div className="flex items-center gap-3">
                  <div className="text-right hidden sm:block">
                    <p className="text-[9px] uppercase tracking-widest text-gray-400 font-bold">{t('欢迎', '환영합니다')}</p>
                    <p className="text-[10px] font-serif italic text-silk-white">{memberProfile.username}</p>
                  </div>
                  <button 
                    onClick={handleLogout}
                    className="p-2 hover:bg-white/10 transition-all rounded-full text-gray-400 hover:text-chinese-red"
                    title={t('退出', '로그아웃')}
                  >
                    <LogOut size={16} />
                  </button>
                </div>
              ) : (
                <button 
                  onClick={() => {
                    setAuthMode('login');
                    setIsAuthModalOpen(true);
                  }}
                  className="flex items-center gap-2 px-3 py-1.5 bg-white/5 border border-white/10 hover:bg-white/10 transition-all text-[9px] uppercase tracking-[0.2em] font-bold"
                >
                  <UserIcon size={12} />
                  <span>{t('登录/注册', '로그인/회원가입')}</span>
                </button>
              )}
            </div>
          )}
          
          {view === 'customer' && (
            <div className="relative flex items-center gap-2">
              <div className="hidden md:flex items-center bg-white/5 border border-white/10 rounded-full px-3 py-1">
                <Search size={12} className="text-gray-400 mr-2" />
                <input 
                  type="text" 
                  placeholder={t("搜索菜品...", "메뉴 검색...")}
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="bg-transparent border-none focus:outline-none text-[10px] w-32 placeholder:text-gray-500"
                />
              </div>
              <button 
                onClick={() => setIsCartOpen(true)}
                className="relative p-2 hover:bg-white/10 transition-all rounded-full"
              >
                <ShoppingCart size={18} />
                {cart.length > 0 && (
                  <span className="absolute -top-1 -right-1 bg-chinese-red text-white text-[9px] w-4 h-4 flex items-center justify-center rounded-full font-bold">
                    {cart.reduce((sum, i) => sum + i.quantity, 0)}
                  </span>
                )}
              </button>
            </div>
          )}
        </div>
      </nav>

      <main className="flex-grow">
        {view === 'customer' ? (
          <div className="pb-24 bg-silk-white pt-20">
            {(siteSettings?.homepageLayout || DEFAULT_HOMEPAGE_LAYOUT).map(section => renderHomepageSection(section))}
          </div>
        ) : (
          <div className="pt-24">
            <AdminPanel 
              user={user} 
              categories={categories} 
              dishes={dishes} 
              orders={orders} 
              members={members}
              advertisements={advertisements}
              siteSettings={siteSettings}
              lang={lang}
            />
          </div>
        )}
      </main>

      {/* Persistent Bottom Cart Bar - Inspired by the reference image */}
      {view === 'customer' && cart.length > 0 && !isCartOpen && (
        <motion.div 
          initial={{ y: 100 }}
          animate={{ y: 0 }}
          className="fixed bottom-6 left-1/2 -translate-x-1/2 w-[90%] max-w-lg z-50"
        >
          <div className="bg-ink-black text-silk-white rounded-full p-2 pl-6 flex items-center justify-between shadow-2xl border border-white/10 backdrop-blur-xl">
            <div className="flex flex-col">
              <span className="text-[10px] uppercase tracking-widest text-gray-400 font-bold">{t('合计', '합계')}</span>
              <span className="text-xl font-serif italic text-imperial-gold">₩{cart.reduce((sum, item) => sum + item.dish.price * item.quantity, 0).toLocaleString()}</span>
            </div>
            <button 
              onClick={() => setIsCartOpen(true)}
              className="bg-chinese-red hover:bg-red-700 text-white px-8 py-3 rounded-full font-bold uppercase tracking-widest text-xs transition-all flex items-center gap-2 active:scale-95"
            >
              <ShoppingBag size={16} />
              {t('去结算', '결제하기')}
              <span className="bg-white/20 px-2 py-0.5 rounded-full text-[10px] ml-1">
                {cart.reduce((sum, i) => sum + i.quantity, 0)}
              </span>
            </button>
          </div>
        </motion.div>
      )}

      {/* Back to Top */}
      <AnimatePresence>
        {showBackToTop && (
          <motion.button
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="fixed bottom-24 right-6 md:bottom-8 md:right-8 z-50 text-ink-black hover:text-chinese-red transition-all duration-500 group"
          >
            <ChevronLeft size={32} className="rotate-90 group-hover:-translate-y-2 transition-transform" />
          </motion.button>
        )}
      </AnimatePresence>

      {/* Cart Drawer */}
      <AnimatePresence>
        {isCartOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsCartOpen(false)}
              className="fixed inset-0 bg-ink-black/80 backdrop-blur-md z-[100]"
            />
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="fixed right-0 top-0 h-full w-full max-w-xl bg-silk-white text-ink-black z-[101] flex flex-col shadow-2xl"
            >
              <div className="p-8 border-b border-ink-black/10 flex justify-between items-center">
                <div>
                  <h2 className="text-3xl font-serif italic tracking-tighter mb-1">{t('您的点单', '주문 내역')}</h2>
                  <p className="text-[10px] uppercase tracking-[0.3em] text-ink-black/40 font-bold">
                    {t('私人定制 · 尊享服务', '개인 맞춤 · 프리미엄 서비스')}
                  </p>
                </div>
                <button 
                  onClick={() => setIsCartOpen(false)}
                  className="w-10 h-10 rounded-full border border-ink-black/10 flex items-center justify-center hover:bg-ink-black hover:text-silk-white transition-all"
                >
                  <X size={20} />
                </button>
              </div>

              <div className="flex-grow overflow-y-auto scroll-fade-mask no-scrollbar">
                <div className="p-8 space-y-8">
                  {cart.length === 0 ? (
                    <div className="h-64 flex flex-col items-center justify-center text-center space-y-6">
                      <div className="w-20 h-20 rounded-full border border-ink-black/10 flex items-center justify-center opacity-20">
                        <ShoppingBag size={32} strokeWidth={1} />
                      </div>
                      <p className="text-ink-black/40 text-sm uppercase tracking-[0.2em] font-bold">
                        {t('您的点单还是空的', '주문 내역이 비어 있습니다')}
                      </p>
                      <button 
                        onClick={() => setIsCartOpen(false)}
                        className="text-[10px] uppercase tracking-[0.4em] font-bold pb-2 border-b border-imperial-gold text-imperial-gold"
                      >
                        {t('开始探索', '탐색 시작')}
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-8">
                      {cart.map((item) => (
                        <motion.div 
                          layout
                          key={item.dish.id} 
                          className="flex gap-6 group"
                        >
                          <div className="w-32 h-32 md:w-40 md:h-40 bg-ink-black/5 overflow-hidden relative flex-shrink-0">
                            <img 
                              src={item.dish.imageUrl || `https://picsum.photos/seed/${item.dish.name}/300/300`} 
                              alt={item.dish.name}
                              className="w-full h-full object-cover grayscale-[30%] group-hover:grayscale-0 transition-all duration-700"
                              referrerPolicy="no-referrer"
                            />
                          </div>
                          <div className="flex-grow flex flex-col justify-between py-2">
                            <div>
                              <div className="flex justify-between items-start mb-2">
                                <h3 className="text-xl md:text-2xl font-serif italic tracking-tight leading-tight">
                                  {lang === 'cn' ? item.dish.name : (item.dish.nameKr || item.dish.name)}
                                </h3>
                                <button 
                                  onClick={() => removeFromCart(item.dish.id)}
                                  className="text-ink-black/20 hover:text-chinese-red transition-colors p-2"
                                >
                                  <X size={20} />
                                </button>
                              </div>
                              <p className="text-xs text-ink-black/40 uppercase tracking-widest font-bold mb-4">
                                ₩{item.dish.price.toLocaleString()}
                              </p>
                            </div>
                            <div className="flex items-center justify-between mt-auto">
                              <div className="flex items-center border border-ink-black/10 rounded-full px-2 py-1 gap-3 bg-white shadow-sm">
                                <button 
                                  onClick={() => updateQuantity(item.dish.id, -1)}
                                  className="text-ink-black/40 hover:text-ink-black transition-colors p-1"
                                >
                                  <Minus size={14} />
                                </button>
                                <span className="text-base font-mono w-5 text-center font-bold">{item.quantity}</span>
                                <button 
                                  onClick={() => updateQuantity(item.dish.id, 1)}
                                  className="text-ink-black/40 hover:text-ink-black transition-colors p-1"
                                >
                                  <Plus size={14} />
                                </button>
                              </div>
                            </div>
                          </div>
                        </motion.div>
                      ))}
                    </div>
                  )}
                </div>

                {cart.length > 0 && (
                  <div className="p-8 bg-ink-black/[0.02] border-t border-ink-black/10 space-y-8">
                    {!memberProfile && (
                      <div className="bg-imperial-gold/5 border border-imperial-gold/20 p-4 rounded-sm flex items-start gap-3">
                        <UserPlus size={16} className="text-imperial-gold mt-0.5 shrink-0" />
                        <div>
                          <p className="text-[10px] font-bold uppercase tracking-widest text-imperial-gold mb-1">
                            {t('会员专享', '회원 전용')}
                          </p>
                          <p className="text-[10px] text-ink-black/60 leading-relaxed">
                            {t('登录后可自动填写配送信息，享受更快捷的订餐体验。', '로그인하시면 배송 정보가 자동으로 입력되어 더 빠른 주문이 가능합니다.')}
                          </p>
                          <button 
                            onClick={() => {
                              setAuthMode('login');
                              setIsAuthModalOpen(true);
                            }}
                            className="mt-2 text-[10px] font-bold uppercase tracking-widest text-ink-black underline underline-offset-4 hover:text-chinese-red transition-colors"
                          >
                            {t('立即登录', '지금 로그인')}
                          </button>
                        </div>
                      </div>
                    )}
                    <div className="space-y-4">
                      <div className="relative group">
                        <input
                          type="text"
                          placeholder={t('您的姓名', '성함')}
                          value={customerName}
                          onChange={(e) => setCustomerName(e.target.value)}
                          className="w-full bg-transparent border-b border-ink-black/10 py-3 text-sm focus:border-imperial-gold outline-none transition-all placeholder:text-ink-black/20"
                        />
                        <div className="absolute bottom-0 left-0 w-0 h-[1px] bg-imperial-gold group-focus-within:w-full transition-all duration-700" />
                      </div>
                      <div className="relative group">
                        <input
                          type="tel"
                          placeholder={t('联系电话', '연락처')}
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          className="w-full bg-transparent border-b border-ink-black/10 py-3 text-sm focus:border-imperial-gold outline-none transition-all placeholder:text-ink-black/20"
                        />
                        <div className="absolute bottom-0 left-0 w-0 h-[1px] bg-imperial-gold group-focus-within:w-full transition-all duration-700" />
                      </div>
                      <div className="relative group">
                        <textarea
                          placeholder={t('配送地址', '배송 주소')}
                          value={address}
                          onChange={(e) => setAddress(e.target.value)}
                          rows={2}
                          className="w-full bg-transparent border-b border-ink-black/10 py-3 text-sm focus:border-imperial-gold outline-none transition-all placeholder:text-ink-black/20 resize-none"
                        />
                        <div className="absolute bottom-0 left-0 w-0 h-[1px] bg-imperial-gold group-focus-within:w-full transition-all duration-700" />
                      </div>

                      <div className="space-y-4 pt-4">
                        <p className="text-[10px] uppercase tracking-[0.2em] font-bold text-ink-black/40">
                          {t('付款方式', '결제 방법')}
                        </p>
                        <div className="flex gap-4">
                          <button 
                            onClick={() => setPaymentMethod('transfer')}
                            className={cn(
                              "flex-1 py-3 border text-[10px] uppercase tracking-[0.2em] font-bold transition-all",
                              paymentMethod === 'transfer' ? "bg-ink-black text-silk-white border-ink-black" : "border-ink-black/10 text-ink-black/40 hover:border-ink-black/30"
                            )}
                          >
                            {t('转账', '계좌이체')}
                          </button>
                          <button 
                            onClick={() => setPaymentMethod('cash')}
                            className={cn(
                              "flex-1 py-3 border text-[10px] uppercase tracking-[0.2em] font-bold transition-all",
                              paymentMethod === 'cash' ? "bg-ink-black text-silk-white border-ink-black" : "border-ink-black/10 text-ink-black/40 hover:border-ink-black/30"
                            )}
                          >
                            {t('现金结算', '현금 결제')}
                          </button>
                        </div>
                        {paymentMethod === 'transfer' && (
                          <div className="bg-ink-black/5 p-4 rounded-sm space-y-2">
                            <p className="text-[10px] text-ink-black/60 font-medium">
                              {t('转账账号：', '계좌 번호:')}
                            </p>
                            <p className="text-xs font-mono font-bold text-ink-black">
                              국민은행 784502-00-023949 유용철
                            </p>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="space-y-3">
                      <div className="flex justify-between items-center text-xs uppercase tracking-[0.2em] text-ink-black/40 font-bold">
                        <span>{t('小计', '소계')}</span>
                        <span>₩{cart.reduce((sum, i) => sum + i.dish.price * i.quantity, 0).toLocaleString()}</span>
                      </div>
                      <div className="flex justify-between items-center text-xs uppercase tracking-[0.2em] text-ink-black/40 font-bold">
                        <span>{t('配送费', '배송비')}</span>
                        <span>₩0</span>
                      </div>
                      <div className="h-[1px] bg-ink-black/10 my-4" />
                      <div className="flex justify-between items-end">
                        <span className="text-xs uppercase tracking-[0.4em] font-bold text-imperial-gold">
                          {t('总计', '합계')}
                        </span>
                        <span className="text-4xl font-serif italic tracking-tighter">
                          ₩{cart.reduce((sum, i) => sum + i.dish.price * i.quantity, 0).toLocaleString()}
                        </span>
                      </div>
                    </div>

                    <motion.button
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={submitOrder}
                      disabled={cart.length === 0 || !address || !phone}
                      className="w-full bg-ink-black text-silk-white py-5 uppercase tracking-[0.5em] font-bold text-[11px] flex items-center justify-center gap-4 group/submit relative overflow-hidden"
                    >
                      <span className="relative z-10">
                        {t('确认点单', '주문 확인')}
                      </span>
                      <ArrowRight size={16} className="relative z-10 group-hover/submit:translate-x-2 transition-transform" />
                      <motion.div 
                        className="absolute inset-0 bg-imperial-gold"
                        initial={{ x: '-100%' }}
                        whileHover={{ x: 0 }}
                        transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
                      />
                    </motion.button>
                  </div>
                )}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Auth Modal */}
      <AnimatePresence>
        {isAuthModalOpen && (
          <>
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsAuthModalOpen(false)}
              className="fixed inset-0 bg-ink-black/80 backdrop-blur-sm z-[110]"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-md z-[120] px-6"
            >
              <div className="bg-silk-white border border-imperial-gold/20 shadow-2xl overflow-hidden">
                <div className="p-8 border-b border-gray-100 flex justify-between items-center bg-ink-black text-silk-white">
                  <div>
                    <h2 className="text-2xl font-serif italic">{authMode === 'login' ? t('欢迎回来', '환영합니다') : t('加入会员', '회원 가입')}</h2>
                    <p className="text-[9px] uppercase tracking-[0.4em] opacity-60 mt-1">
                      {authMode === 'login' ? t('MEMBER LOGIN', '멤버 로그인') : t('CREATE ACCOUNT', '계정 생성')}
                    </p>
                  </div>
                  <button onClick={() => setIsAuthModalOpen(false)} className="hover:rotate-90 transition-transform">
                    <X size={20} />
                  </button>
                </div>

                <form onSubmit={handleAuth} className="p-8 space-y-6">
                  {authError && (
                    <div className="bg-red-50 border border-red-100 p-3 text-chinese-red text-[10px] font-bold uppercase tracking-widest flex items-center gap-2">
                      <XCircle size={14} />
                      {authError}
                    </div>
                  )}

                  <div className="space-y-4">
                    {authMode === 'register' && (
                      <div className="relative group">
                        <UserIcon size={14} className="absolute left-0 top-3 text-gray-400 group-focus-within:text-imperial-gold transition-colors" />
                        <input
                          type="text"
                          placeholder={t('用户名', '사용자 이름')}
                          value={authForm.username}
                          onChange={(e) => setAuthForm({ ...authForm, username: e.target.value })}
                          className="w-full bg-transparent border-b border-gray-200 py-3 pl-6 text-sm focus:border-imperial-gold outline-none transition-all placeholder:text-gray-300"
                        />
                      </div>
                    )}

                    <div className="relative group">
                      <Mail size={14} className="absolute left-0 top-3 text-gray-400 group-focus-within:text-imperial-gold transition-colors" />
                      <input
                        type="email"
                        placeholder={t('电子邮箱', '이메일')}
                        value={authForm.email}
                        onChange={(e) => setAuthForm({ ...authForm, email: e.target.value })}
                        className="w-full bg-transparent border-b border-gray-200 py-3 pl-6 text-sm focus:border-imperial-gold outline-none transition-all placeholder:text-gray-300"
                      />
                    </div>

                    <div className="relative group">
                      <Lock size={14} className="absolute left-0 top-3 text-gray-400 group-focus-within:text-imperial-gold transition-colors" />
                      <input
                        type="password"
                        placeholder={t('密码', '비밀번호')}
                        value={authForm.password}
                        onChange={(e) => setAuthForm({ ...authForm, password: e.target.value })}
                        className="w-full bg-transparent border-b border-gray-200 py-3 pl-6 text-sm focus:border-imperial-gold outline-none transition-all placeholder:text-gray-300"
                      />
                    </div>

                    {authMode === 'register' && (
                      <>
                        <div className="relative group">
                          <Phone size={14} className="absolute left-0 top-3 text-gray-400 group-focus-within:text-imperial-gold transition-colors" />
                          <input
                            type="tel"
                            placeholder={t('手机号码', '휴대폰 번호')}
                            value={authForm.phone}
                            onChange={(e) => setAuthForm({ ...authForm, phone: e.target.value })}
                            className="w-full bg-transparent border-b border-gray-200 py-3 pl-6 text-sm focus:border-imperial-gold outline-none transition-all placeholder:text-gray-300"
                          />
                        </div>
                        <div className="relative group">
                          <MapPin size={14} className="absolute left-0 top-3 text-gray-400 group-focus-within:text-imperial-gold transition-colors" />
                          <textarea
                            placeholder={t('配送地址', '배송 주소')}
                            value={authForm.address}
                            onChange={(e) => setAuthForm({ ...authForm, address: e.target.value })}
                            rows={2}
                            className="w-full bg-transparent border-b border-gray-200 py-3 pl-6 text-sm focus:border-imperial-gold outline-none transition-all placeholder:text-gray-300 resize-none"
                          />
                        </div>
                      </>
                    )}
                  </div>

                  <button 
                    type="submit"
                    className="w-full py-4 bg-ink-black text-silk-white uppercase tracking-[0.3em] font-bold hover:bg-chinese-red transition-all duration-500 shadow-xl"
                  >
                    {authMode === 'login' ? t('立即登录', '로그인') : t('立即注册', '가입하기')}
                  </button>

                  <div className="text-center">
                    <button 
                      type="button"
                      onClick={() => setAuthMode(authMode === 'login' ? 'register' : 'login')}
                      className="text-[10px] uppercase tracking-widest font-bold text-gray-400 hover:text-ink-black transition-colors"
                    >
                      {authMode === 'login' ? t('还没有账号？立即注册', '계정이 없으신가요? 가입하기') : t('已有账号？立即登录', '이미 계정이 있으신가요? 로그인')}
                    </button>
                  </div>
                </form>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
    </ErrorBoundary>
  );
}

// --- Admin Panel ---

const AdminPanel = ({ user, categories, dishes, orders, members, advertisements, siteSettings, lang }: { 
  user: User | null; 
  categories: Category[]; 
  dishes: Dish[]; 
  orders: Order[]; 
  members: MemberProfile[];
  advertisements: Advertisement[];
  siteSettings: SiteSettings | null;
  lang: 'cn' | 'kr';
}) => {
  const [activeTab, setActiveTab] = useState<'orders' | 'dishes' | 'ads' | 'settings' | 'users' | 'diy'>('orders');
  const [prevOrderCount, setPrevOrderCount] = useState(orders.length);
  const [isDishModalOpen, setIsDishModalOpen] = useState(false);
  const [editingDish, setEditingDish] = useState<Partial<Dish> | null>(null);
  const [isAdModalOpen, setIsAdModalOpen] = useState(false);
  const [editingAd, setEditingAd] = useState<Partial<Advertisement> | null>(null);
  const [editingSettings, setEditingSettings] = useState<Partial<SiteSettings> | null>(siteSettings);
  const [isSaving, setIsSaving] = useState(false);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);
  const [adminAuthForm, setAdminAuthForm] = useState({ email: '', password: '' });
  const [adminAuthError, setAdminAuthError] = useState('');

  const handleAdminAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setAdminAuthError('');
    try {
      let loginEmail = adminAuthForm.email;
      // If the input is just a username (no @), append the admin domain
      if (loginEmail && !loginEmail.includes('@')) {
        loginEmail = `${loginEmail}@admin.com`;
      }
      await signInWithEmailAndPassword(auth, loginEmail, adminAuthForm.password);
    } catch (err: any) {
      console.error("Admin auth error:", err);
      if (err.code === 'auth/operation-not-allowed') {
        setAdminAuthError(t('认证服务未开启。请在 Firebase 控制台启用 Email/Password。', '인증 서비스가 활성화되지 않았습니다. Firebase 콘솔에서 이메일/비밀번호를 활성화해 주세요.'));
      } else if (err.code === 'auth/invalid-credential' || err.code === 'auth/user-not-found' || err.code === 'auth/wrong-password' || err.code === 'auth/invalid-email') {
        setAdminAuthError(t('邮箱或密码错误', '이메일 또는 비밀번호가 잘못되었습니다'));
      } else {
        setAdminAuthError(err.message);
      }
    }
  };

  useEffect(() => {
    if (siteSettings) {
      if (!siteSettings.homepageLayout) {
        setEditingSettings({ ...siteSettings, homepageLayout: DEFAULT_HOMEPAGE_LAYOUT });
      } else {
        setEditingSettings(siteSettings);
      }
    }
  }, [siteSettings]);

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;

    if (active.id !== over?.id) {
      const oldIndex = editingSettings?.homepageLayout?.findIndex(s => s.id === active.id) ?? -1;
      const newIndex = editingSettings?.homepageLayout?.findIndex(s => s.id === over?.id) ?? -1;

      if (oldIndex !== -1 && newIndex !== -1) {
        const layout = editingSettings.homepageLayout!;
        const newLayout = arrayMove(layout, oldIndex, newIndex).map((s: any, i) => ({ ...s, order: i }));
        setEditingSettings(prev => ({ ...prev!, homepageLayout: newLayout }));
      }
    }
  };

  const toggleSection = (id: string) => {
    const newLayout = editingSettings?.homepageLayout?.map(s => s.id === id ? { ...s, visible: !s.visible } : s);
    setEditingSettings(prev => ({ ...prev!, homepageLayout: newLayout }));
  };

  const deleteSection = (id: string) => {
    const newLayout = editingSettings?.homepageLayout?.filter(s => s.id !== id);
    setEditingSettings(prev => ({ ...prev!, homepageLayout: newLayout }));
  };

  const addSection = (type: HomepageSection['type']) => {
    const labels: Record<HomepageSection['type'], { cn: string, kr: string }> = {
      hero: { cn: '首页封面', kr: '홈페이지 커버' },
      ads: { cn: '广告幻灯片', kr: '광고 슬라이더' },
      categories: { cn: '菜品分类', kr: '메뉴 카테고리' },
      member: { cn: '会员信息', kr: '회원 정보' },
      footer: { cn: '页脚', kr: '푸터' },
      dishes: { cn: '菜品列表', kr: '메뉴 리스트' }
    };
    const newSection: HomepageSection = {
      id: `${type}-${Date.now()}`,
      type,
      visible: true,
      order: (editingSettings?.homepageLayout?.length || 0),
      labelCn: labels[type].cn,
      labelKr: labels[type].kr
    };
    setEditingSettings(prev => ({ ...prev!, homepageLayout: [...(prev?.homepageLayout || []), newSection] }));
  };

  useEffect(() => {
    if (statusMessage) {
      const timer = setTimeout(() => setStatusMessage(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [statusMessage]);

  const t = (cn: string, kr: string) => lang === 'cn' ? cn : kr;

  // Sound alert for new orders
  useEffect(() => {
    if (orders.length > prevOrderCount) {
      const audio = new Audio('https://assets.mixkit.co/active_storage/sfx/2869/2869-preview.mp3');
      audio.play().catch(e => console.log('Audio play failed:', e));
      setPrevOrderCount(orders.length);
    }
  }, [orders.length, prevOrderCount]);

  const saveDish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingDish?.name || !editingDish?.nameKr || !editingDish?.categoryId || editingDish?.price === undefined) {
      alert(t("请填写必填项：名称(中/韩)、分类和价格", "필수 항목을 입력해 주세요: 이름(중/한), 카테고리, 가격"));
      return;
    }

    setIsSaving(true);
    try {
      if (editingDish.id) {
        const { id, ...data } = editingDish;
        await updateDoc(doc(db, 'dishes', id), data);
        setStatusMessage({ type: 'success', text: t("菜品已更新", "메뉴가 업데이트되었습니다") });
      } else {
        await addDoc(collection(db, 'dishes'), {
          ...editingDish,
          isRecommended: editingDish.isRecommended || false,
          isNew: editingDish.isNew || false,
          isSoldOut: editingDish.isSoldOut || false,
          description: editingDish.description || "",
          descriptionKr: editingDish.descriptionKr || "",
          imageUrl: editingDish.imageUrl || `https://picsum.photos/seed/${editingDish.name}/800/1000`
        });
        setStatusMessage({ type: 'success', text: t("菜品已添加", "메뉴가 추가되었습니다") });
      }
      setIsDishModalOpen(false);
      setEditingDish(null);
    } catch (err) {
      console.error("Error saving dish:", err);
      setStatusMessage({ type: 'error', text: t("保存失败: ", "저장 실패: ") + (err instanceof Error ? err.message : String(err)) });
      handleFirestoreError(err, OperationType.WRITE, 'dishes');
    } finally {
      setIsSaving(false);
    }
  };

  const deleteDish = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'dishes', id));
      setStatusMessage({ type: 'success', text: t("菜品已删除", "메뉴가 삭제되었습니다") });
      setDeleteConfirmId(null);
      setIsDishModalOpen(false);
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, 'dishes');
    }
  };

  const saveAd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingAd?.title || !editingAd?.type) {
      alert(t("请填写必填项", "필수 항목을 입력해 주세요"));
      return;
    }

    setIsSaving(true);
    try {
      if (editingAd.id) {
        const { id, ...data } = editingAd;
        await updateDoc(doc(db, 'advertisements', id), data);
        setStatusMessage({ type: 'success', text: t("广告已更新", "광고가 업데이트되었습니다") });
      } else {
        await addDoc(collection(db, 'advertisements'), {
          ...editingAd,
          order: editingAd.order || 0,
          active: editingAd.active ?? true,
          type: editingAd.type || 'image'
        });
        setStatusMessage({ type: 'success', text: t("广告已添加", "광고가 추가되었습니다") });
      }
      setIsAdModalOpen(false);
      setEditingAd(null);
    } catch (err) {
      console.error("Error saving ad:", err);
      setStatusMessage({ type: 'error', text: t("保存广告时出错: ", "광고 저장 중 오류 발생: ") + (err instanceof Error ? err.message : String(err)) });
      handleFirestoreError(err, OperationType.WRITE, 'advertisements');
    } finally {
      setIsSaving(false);
    }
  };

  const deleteAd = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'advertisements', id));
      setStatusMessage({ type: 'success', text: t("广告已删除", "광고가 삭제되었습니다") });
      setDeleteConfirmId(null);
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, 'advertisements');
    }
  };

  const saveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSettings?.headerImageUrl) {
      setStatusMessage({ type: 'error', text: t("请填写背景图片链接", "배경 이미지 링크를 입력해 주세요") });
      return;
    }

    setIsSaving(true);
    try {
      if (editingSettings.id) {
        const { id, ...data } = editingSettings;
        await updateDoc(doc(db, 'siteSettings', id), data);
      } else {
        await addDoc(collection(db, 'siteSettings'), {
          ...editingSettings,
          headerImageUrl: editingSettings.headerImageUrl || "https://picsum.photos/seed/roastedfish/1920/1080"
        });
      }
      setStatusMessage({ type: 'success', text: t("设置已保存", "설정이 저장되었습니다") });
    } catch (err) {
      console.error("Error saving settings:", err);
      setStatusMessage({ type: 'error', text: t("保存失败", "저장 실패") });
      handleFirestoreError(err, OperationType.WRITE, 'siteSettings');
    } finally {
      setIsSaving(false);
    }
  };

  if (!user) {
    return (
      <div className="max-w-md mx-auto mt-24 p-12 bg-silk-white border border-imperial-gold/20 shadow-2xl">
        <h2 className="text-3xl font-serif italic mb-8 text-ink-black text-center">{t("管理员登录", "관리자 로그인")}</h2>
        <form onSubmit={handleAdminAuth} className="space-y-6">
          <div>
            <label className="block text-[10px] uppercase tracking-[0.2em] font-bold text-gray-400 mb-2">{t("管理员账号", "관리자 계정")}</label>
            <input
              type="text"
              value={adminAuthForm.email}
              onChange={(e) => setAdminAuthForm({ ...adminAuthForm, email: e.target.value })}
              className="w-full bg-transparent border-b border-imperial-gold/30 py-2 focus:border-ink-black transition-colors outline-none text-sm"
              required
            />
          </div>
          <div>
            <label className="block text-[10px] uppercase tracking-[0.2em] font-bold text-gray-400 mb-2">{t("密码", "비밀번호")}</label>
            <input
              type="password"
              value={adminAuthForm.password}
              onChange={(e) => setAdminAuthForm({ ...adminAuthForm, password: e.target.value })}
              className="w-full bg-transparent border-b border-imperial-gold/30 py-2 focus:border-ink-black transition-colors outline-none text-sm"
              required
            />
          </div>
          {adminAuthError && <p className="text-chinese-red text-[10px] uppercase tracking-widest font-bold">{adminAuthError}</p>}
          <button 
            type="submit"
            className="w-full py-4 bg-ink-black text-silk-white uppercase tracking-[0.3em] font-bold hover:bg-chinese-red transition-all duration-500"
          >
            {t("登录", "로그인")}
          </button>
        </form>
        <div className="mt-8 pt-8 border-t border-imperial-gold/10">
          <button 
            onClick={() => signInWithPopup(auth, googleProvider)}
            className="w-full py-3 border border-ink-black/10 text-ink-black text-[10px] uppercase tracking-[0.2em] font-bold flex items-center justify-center gap-3 hover:bg-ink-black hover:text-silk-white transition-all duration-500"
          >
            <UserIcon size={14} /> {t("使用 Google 登录", "Google로 로그인")}
          </button>
        </div>
      </div>
    );
  }

  if (user.email !== "aoba2026@admin.com") {
    return (
      <div className="max-w-md mx-auto mt-24 p-12 bg-silk-white border border-imperial-gold/20 text-center shadow-2xl">
        <h2 className="text-3xl font-serif italic mb-4 text-ink-black">{t("权限不足", "권한 부족")}</h2>
        <p className="text-gray-400 text-sm mb-8 font-sans">{t("只有管理员可以访问后台管理界面。", "관리자만 관리 페이지에 접속할 수 있습니다.")}</p>
        <button onClick={() => signOut(auth)} className="text-chinese-red uppercase tracking-widest font-bold text-xs hover:tracking-[0.2em] transition-all">{t("退出登录", "로그아웃")}</button>
      </div>
    );
  }

  const updateOrderStatus = async (orderId: string, status: Order['status']) => {
    try {
      await updateDoc(doc(db, 'orders', orderId), { status });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, 'orders');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-6 pb-24">
      {/* Status Message Toast */}
      <AnimatePresence>
        {statusMessage && (
          <motion.div
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 50 }}
            className={cn(
              "fixed bottom-8 left-1/2 -translate-x-1/2 z-[100] px-6 py-3 rounded-none shadow-2xl flex items-center gap-3 border",
              statusMessage.type === 'success' ? "bg-green-600 border-green-500 text-white" : "bg-chinese-red border-red-500 text-white"
            )}
          >
            {statusMessage.type === 'success' ? <CheckCircle size={18} /> : <XCircle size={18} />}
            <span className="text-xs uppercase tracking-widest font-bold">{statusMessage.text}</span>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="flex justify-between items-end mb-12 border-b border-imperial-gold/20 pb-8">
        <div>
          <h2 className="text-5xl font-douyin mb-2 text-ink-black">{t("管理后台", "관리자 페이지")}</h2>
          <p className="text-gray-400 text-[10px] uppercase tracking-[0.4em]">{t("欢迎回来", "환영합니다")}, {user.displayName || user.email}</p>
        </div>
        <button onClick={() => signOut(auth)} className="text-gray-400 hover:text-chinese-red transition-all hover:scale-110"><LogOut size={20} /></button>
      </div>

      <div className="flex gap-8 mb-16 overflow-x-auto no-scrollbar border-b border-gray-100">
        {(['orders', 'dishes', 'users', 'ads', 'diy', 'settings'] as const).map(tab => (
          <button 
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={cn(
              "pb-4 text-[10px] uppercase tracking-[0.4em] font-bold transition-all relative",
              activeTab === tab ? "text-chinese-red" : "text-gray-400 hover:text-ink-black"
            )}
          >
            {tab === 'orders' ? t("订单管理", "주문 관리") : 
             tab === 'dishes' ? t("菜品管理", "메뉴 관리") : 
             tab === 'users' ? t("用户管理", "사용자 관리") :
             tab === 'ads' ? t("广告管理", "광고 관리") : 
             tab === 'diy' ? t("首页DIY", "홈 DIY") : t("网站设置", "사이트 설정")}
            {activeTab === tab && <motion.div layoutId="admin-tab" className="absolute bottom-0 left-0 w-full h-[1px] bg-chinese-red" />}
          </button>
        ))}
      </div>

      <AnimatePresence mode="wait">
        {activeTab === 'orders' && (
          <motion.div 
            key="orders"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="space-y-6"
          >
            {orders.map(order => (
              <div key={order.id} className="bg-white border border-imperial-gold/10 p-8 flex flex-col md:flex-row justify-between gap-8">
                <div className="flex-grow">
                  <div className="flex items-center gap-4 mb-4">
                    <span className={cn(
                      "px-3 py-1 text-[10px] font-bold uppercase tracking-widest",
                      order.status === 'pending' ? "bg-yellow-100 text-yellow-700" :
                      order.status === 'confirmed' ? "bg-blue-100 text-blue-700" :
                      order.status === 'completed' ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"
                    )}>
                      {order.status === 'pending' ? t("待处理", "대기 중") : 
                       order.status === 'confirmed' ? t("已确认", "확인됨") : 
                       order.status === 'completed' ? t("已完成", "완료됨") : t("已取消", "취소됨")}
                    </span>
                    <span className="text-gray-400 text-[10px] uppercase tracking-widest">
                      {order.createdAt?.toDate().toLocaleString()}
                    </span>
                  </div>
                  <div className="mb-4 p-4 bg-gray-50 border-l-4 border-imperial-gold">
                    <p className="text-xs font-bold uppercase tracking-widest text-gray-400 mb-1">{t("配送信息", "배송 정보")}</p>
                    <p className="text-sm font-sans">{t("姓名", "성함")}: {order.customerName || t("未填写", "미입력")}</p>
                    <p className="text-sm font-sans">{t("电话", "전화")}: {order.phone}</p>
                    <p className="text-sm font-sans">{t("地址", "주소")}: {order.address}</p>
                    <p className="text-sm font-sans mt-2 flex items-center">
                      <span className="font-bold text-gray-400 uppercase tracking-widest text-[10px] mr-2">
                        {t("结算方式", "결제 방식")}:
                      </span>
                      <span className={cn(
                        "font-bold",
                        order.paymentMethod === 'transfer' ? "text-green-600" : "text-chinese-red"
                      )}>
                        {order.paymentMethod === 'transfer' ? t("转账结算", "계좌이체") : t("现金结算", "현금 결제")}
                      </span>
                    </p>
                    {order.memberId && (
                      <p className="text-[10px] font-bold uppercase tracking-widest text-imperial-gold mt-1">
                        {t('会员订单', '회원 주문')}
                      </p>
                    )}
                  </div>
                  <div className="space-y-2">
                    {order.items.map((item, idx) => (
                      <div key={idx} className="flex justify-between text-sm">
                        <span>{lang === 'cn' ? item.name : (item.nameKr || item.name)} x {item.quantity}</span>
                        <span className="text-gray-400">₩{(item.price * item.quantity).toLocaleString()}</span>
                      </div>
                    ))}
                  </div>
                  <div className="mt-4 pt-4 border-t border-gray-50 flex justify-between items-center">
                    <span className="font-bold text-lg">{t("总计", "합계")}: ₩{order.totalAmount.toLocaleString()}</span>
                  </div>
                </div>
                <div className="flex md:flex-col gap-2 justify-end">
                  {order.status === 'pending' && (
                    <button onClick={() => updateOrderStatus(order.id, 'confirmed')} className="bg-blue-600 text-white px-4 py-2 text-[10px] font-bold uppercase tracking-widest hover:bg-blue-700">{t("确认订单", "주문 확인")}</button>
                  )}
                  {order.status === 'confirmed' && (
                    <button onClick={() => updateOrderStatus(order.id, 'completed')} className="bg-green-600 text-white px-4 py-2 text-[10px] font-bold uppercase tracking-widest hover:bg-green-700">{t("完成订单", "주문 완료")}</button>
                  )}
                  {(order.status === 'pending' || order.status === 'confirmed') && (
                    <button onClick={() => updateOrderStatus(order.id, 'cancelled')} className="border border-red-200 text-red-600 px-4 py-2 text-[10px] font-bold uppercase tracking-widest hover:bg-red-50">{t("取消订单", "주문 취소")}</button>
                  )}
                </div>
              </div>
            ))}
          </motion.div>
        )}

        {activeTab === 'dishes' && (
          <motion.div 
            key="dishes"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
          >
            {/* Add Dish Button */}
            <button 
              onClick={() => {
                setEditingDish({ name: '', nameKr: '', price: 0, categoryId: categories[0]?.id || '' });
                setIsDishModalOpen(true);
              }}
              className="border-2 border-dashed border-imperial-gold/30 p-12 flex flex-col items-center justify-center gap-4 text-imperial-gold hover:bg-imperial-gold/5 transition-all"
            >
              <Plus size={32} />
              <span className="text-xs uppercase tracking-widest font-bold">{t("添加新菜品", "새 메뉴 추가")}</span>
            </button>
            {dishes.map(dish => (
              <div key={dish.id} className="bg-white border border-imperial-gold/10 p-6 flex gap-4">
                <img src={dish.imageUrl} className="w-20 h-20 object-cover" referrerPolicy="no-referrer" loading="lazy" />
                <div className="flex-grow">
                  <h4 className="font-serif italic text-lg">{lang === 'cn' ? dish.name : (dish.nameKr || dish.name)}</h4>
                  <p className="text-chinese-red text-sm mb-2">₩{dish.price.toLocaleString()}</p>
                  <div className="flex gap-2">
                    <button 
                      onClick={() => {
                        setEditingDish(dish);
                        setIsDishModalOpen(true);
                      }}
                      className="text-[10px] uppercase tracking-widest font-bold text-gray-400 hover:text-chinese-red"
                    >
                      {t("编辑", "수정")}
                    </button>
                    <button 
                      onClick={async () => {
                        try {
                          await updateDoc(doc(db, 'dishes', dish.id), { isSoldOut: !dish.isSoldOut });
                        } catch (err) {
                          handleFirestoreError(err, OperationType.UPDATE, 'dishes');
                        }
                      }}
                      className={cn(
                        "text-[10px] uppercase tracking-widest font-bold transition-colors",
                        dish.isSoldOut ? "text-green-600 hover:text-green-700" : "text-gray-400 hover:text-chinese-red"
                      )}
                    >
                      {dish.isSoldOut ? t("上架", "판매 시작") : t("下架", "품절 처리")}
                    </button>
                    <button 
                      onClick={() => {
                        if (deleteConfirmId === dish.id) {
                          deleteDish(dish.id);
                        } else {
                          setDeleteConfirmId(dish.id);
                        }
                      }}
                      onMouseLeave={() => setDeleteConfirmId(null)}
                      className={cn(
                        "text-[10px] uppercase tracking-widest font-bold transition-all",
                        deleteConfirmId === dish.id ? "text-white bg-chinese-red px-2 py-1" : "text-gray-400 hover:text-chinese-red"
                      )}
                    >
                      {deleteConfirmId === dish.id ? t("确认删除", "삭제 확인") : t("删除", "삭제")}
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </motion.div>
        )}

        {activeTab === 'users' && (
          <motion.div 
            key="users"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="space-y-8"
          >
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 bg-white border border-imperial-gold/10 p-8">
              <div>
                <h3 className="text-2xl font-serif italic mb-2">{t("注册设置", "가입 설정")}</h3>
                <p className="text-gray-400 text-xs font-sans">{t("控制新用户是否可以注册会员账号。", "새 사용자가 회원 가입을 할 수 있는지 제어합니다.")}</p>
              </div>
              <div className="flex items-center gap-4">
                <span className={cn(
                  "text-[10px] uppercase tracking-widest font-bold",
                  siteSettings.registrationEnabled ? "text-green-600" : "text-chinese-red"
                )}>
                  {siteSettings.registrationEnabled ? t("注册已开启", "가입 활성화됨") : t("注册已关闭", "가입 비활성화됨")}
                </span>
                <button 
                  onClick={async () => {
                    try {
                      await updateDoc(doc(db, 'siteSettings', siteSettings.id!), { 
                        registrationEnabled: !siteSettings.registrationEnabled 
                      });
                      setStatusMessage({ 
                        type: 'success', 
                        text: siteSettings.registrationEnabled ? t("注册已关闭", "가입이 비활성화되었습니다") : t("注册已开启", "가입이 활성화되었습니다") 
                      });
                    } catch (err) {
                      handleFirestoreError(err, OperationType.UPDATE, 'siteSettings');
                    }
                  }}
                  className={cn(
                    "w-14 h-7 rounded-full transition-all relative p-1",
                    siteSettings.registrationEnabled ? "bg-green-600" : "bg-gray-200"
                  )}
                >
                  <motion.div 
                    animate={{ x: siteSettings.registrationEnabled ? 28 : 0 }}
                    className="w-5 h-5 bg-white rounded-full shadow-sm"
                  />
                </button>
              </div>
            </div>

            <div className="bg-white border border-imperial-gold/10 overflow-hidden">
              <div className="p-8 border-b border-imperial-gold/10 flex justify-between items-center">
                <h3 className="text-2xl font-serif italic">{t("会员列表", "회원 목록")}</h3>
                <button 
                  onClick={() => setStatusMessage({ type: 'success', text: t("批量管理功能开发中...", "대량 관리 기능 개발 중...") })}
                  className="px-6 py-2 bg-ink-black text-silk-white text-[10px] uppercase tracking-widest font-bold hover:bg-chinese-red transition-all"
                >
                  {t("批量管理会员", "회원 대량 관리")}
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-gray-50 border-b border-imperial-gold/10">
                      <th className="p-6 text-[10px] uppercase tracking-widest font-bold text-gray-400">{t("用户名", "사용자 이름")}</th>
                      <th className="p-6 text-[10px] uppercase tracking-widest font-bold text-gray-400">{t("电子邮箱", "이메일")}</th>
                      <th className="p-6 text-[10px] uppercase tracking-widest font-bold text-gray-400">{t("电话", "전화번호")}</th>
                      <th className="p-6 text-[10px] uppercase tracking-widest font-bold text-gray-400">{t("注册时间", "가입일")}</th>
                      <th className="p-6 text-[10px] uppercase tracking-widest font-bold text-gray-400">{t("操作", "작업")}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {members.map(member => (
                      <tr key={member.id} className="hover:bg-gray-50 transition-colors">
                        <td className="p-6">
                          <div className="font-bold text-sm">{member.username}</div>
                        </td>
                        <td className="p-6 text-sm text-gray-500">{member.email}</td>
                        <td className="p-6 text-sm text-gray-500">{member.phone || '-'}</td>
                        <td className="p-6 text-[10px] text-gray-400 uppercase tracking-widest">
                          {member.createdAt?.toDate().toLocaleDateString()}
                        </td>
                        <td className="p-6">
                          <button 
                            onClick={async () => {
                              if (deleteConfirmId === member.id) {
                                try {
                                  await deleteDoc(doc(db, 'members', member.id));
                                  setStatusMessage({ type: 'success', text: t("会员已删除", "회원이 삭제되었습니다") });
                                  setDeleteConfirmId(null);
                                } catch (err) {
                                  handleFirestoreError(err, OperationType.DELETE, 'members');
                                }
                              } else {
                                setDeleteConfirmId(member.id);
                              }
                            }}
                            onMouseLeave={() => setDeleteConfirmId(null)}
                            className={cn(
                              "text-[10px] uppercase tracking-widest font-bold transition-all",
                              deleteConfirmId === member.id ? "text-white bg-chinese-red px-2 py-1" : "text-gray-400 hover:text-chinese-red"
                            )}
                          >
                            {deleteConfirmId === member.id ? t("确认删除", "삭제 확인") : t("删除", "삭제")}
                          </button>
                        </td>
                      </tr>
                    ))}
                    {members.length === 0 && (
                      <tr>
                        <td colSpan={5} className="p-12 text-center text-gray-400 italic text-sm">
                          {t("暂无会员信息", "회원 정보가 없습니다")}
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </motion.div>
        )}

        {activeTab === 'ads' && (
          <motion.div 
            key="ads"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
          >
            <button 
              onClick={() => {
                setEditingAd({ title: '', titleKr: '', type: 'image', order: 0, active: true });
                setIsAdModalOpen(true);
              }}
              className="border-2 border-dashed border-imperial-gold/30 p-12 flex flex-col items-center justify-center gap-4 text-imperial-gold hover:bg-imperial-gold/5 transition-all"
            >
              <Plus size={32} />
              <span className="text-xs uppercase tracking-widest font-bold">{t("添加新广告", "새 광고 추가")}</span>
            </button>
            {advertisements.map(ad => (
              <div key={ad.id} className="bg-white border border-imperial-gold/10 p-6 flex gap-4">
                <div className="w-20 h-20 bg-gray-100 flex items-center justify-center overflow-hidden">
                  {ad.type === 'video' ? <Video size={24} className="text-gray-400" /> : <img src={ad.imageUrl} className="w-full h-full object-cover" referrerPolicy="no-referrer" />}
                </div>
                <div className="flex-grow">
                  <h4 className="font-douyin text-lg line-clamp-1">{lang === 'cn' ? ad.title : (ad.titleKr || ad.title)}</h4>
                  <p className="text-gray-400 text-[10px] uppercase tracking-widest mb-2">{ad.type === 'video' ? 'Video' : 'Image'}</p>
                  <div className="flex gap-2">
                    <button 
                      onClick={() => {
                        setEditingAd(ad);
                        setIsAdModalOpen(true);
                      }}
                      className="text-[10px] uppercase tracking-widest font-bold text-gray-400 hover:text-chinese-red"
                    >
                      {t("编辑", "수정")}
                    </button>
                    <button 
                      onClick={async () => {
                        try {
                          await updateDoc(doc(db, 'advertisements', ad.id), { active: !ad.active });
                        } catch (err) {
                          handleFirestoreError(err, OperationType.UPDATE, 'advertisements');
                        }
                      }}
                      className={cn(
                        "text-[10px] uppercase tracking-widest font-bold transition-colors",
                        ad.active ? "text-green-600 hover:text-green-700" : "text-gray-400 hover:text-chinese-red"
                      )}
                    >
                      {ad.active ? t("停用", "비활성화") : t("启用", "활성화")}
                    </button>
                    <button 
                      onClick={() => {
                        if (deleteConfirmId === ad.id) {
                          deleteAd(ad.id);
                        } else {
                          setDeleteConfirmId(ad.id);
                        }
                      }}
                      onMouseLeave={() => setDeleteConfirmId(null)}
                      className={cn(
                        "text-[10px] uppercase tracking-widest font-bold transition-all",
                        deleteConfirmId === ad.id ? "text-white bg-chinese-red px-2 py-1" : "text-gray-400 hover:text-chinese-red"
                      )}
                    >
                      {deleteConfirmId === ad.id ? t("确认删除", "삭제 확인") : t("删除", "삭제")}
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </motion.div>
        )}

        {activeTab === 'diy' && (
          <motion.div 
            key="diy"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="max-w-2xl"
          >
            <div className="bg-white border border-imperial-gold/10 p-8 space-y-8">
              <div className="flex justify-between items-center border-b border-imperial-gold/10 pb-4">
                <h3 className="text-2xl font-douyin">{t("首页DIY布局", "홈페이지 DIY 레이아웃")}</h3>
                <div className="flex gap-2">
                  <button 
                    onClick={() => addSection('hero')}
                    className="p-2 text-gray-400 hover:text-imperial-gold transition-all"
                    title={t("添加封面", "커버 추가")}
                  ><ImageIcon size={18} /></button>
                  <button 
                    onClick={() => addSection('ads')}
                    className="p-2 text-gray-400 hover:text-imperial-gold transition-all"
                    title={t("添加广告", "광고 추가")}
                  ><TrendingUp size={18} /></button>
                  <button 
                    onClick={() => addSection('categories')}
                    className="p-2 text-gray-400 hover:text-imperial-gold transition-all"
                    title={t("添加分类", "카테고리 추가")}
                  ><Filter size={18} /></button>
                  <button 
                    onClick={() => addSection('dishes')}
                    className="p-2 text-gray-400 hover:text-imperial-gold transition-all"
                    title={t("添加菜品列表", "메뉴 리스트 추가")}
                  ><Utensils size={18} /></button>
                  <button 
                    onClick={() => addSection('member')}
                    className="p-2 text-gray-400 hover:text-imperial-gold transition-all"
                    title={t("添加会员信息", "회원 정보 추가")}
                  ><UserPlus size={18} /></button>
                  <button 
                    onClick={() => addSection('footer')}
                    className="p-2 text-gray-400 hover:text-imperial-gold transition-all"
                    title={t("添加页脚", "푸터 추가")}
                  ><LayoutDashboard size={18} /></button>
                </div>
              </div>

              <div className="bg-gray-50 p-6">
                <DndContext 
                  sensors={sensors}
                  collisionDetection={closestCenter}
                  onDragEnd={handleDragEnd}
                >
                  <SortableContext 
                    items={editingSettings?.homepageLayout?.map(s => s.id) || []}
                    strategy={verticalListSortingStrategy}
                  >
                    {editingSettings?.homepageLayout?.map(section => (
                      <SortableItem 
                        key={section.id} 
                        id={section.id} 
                        section={section} 
                        lang={lang}
                        onToggle={toggleSection}
                        onDelete={deleteSection}
                      />
                    ))}
                  </SortableContext>
                </DndContext>
                
                {(!editingSettings?.homepageLayout || editingSettings.homepageLayout.length === 0) && (
                  <div className="text-center py-12 text-gray-400 italic text-sm">
                    {t("暂无布局元素，请点击上方按钮添加", "레이아웃 요소가 없습니다. 위 버튼을 클릭하여 추가하세요.")}
                  </div>
                )}
              </div>

              <div className="pt-4">
                <button 
                  onClick={saveSettings}
                  disabled={isSaving}
                  className="w-full py-4 bg-ink-black text-silk-white uppercase tracking-[0.3em] font-bold hover:bg-chinese-red transition-all disabled:opacity-50"
                >
                  {isSaving ? t('保存中...', '저장 중...') : t('保存布局', '레이아웃 저장')}
                </button>
              </div>
            </div>
            
            <div className="mt-8 p-6 bg-blue-50 border border-blue-100 text-blue-800 text-xs leading-relaxed">
              <p className="font-bold mb-2 uppercase tracking-widest">💡 {t("使用说明", "사용 설명")}:</p>
              <ul className="list-disc list-inside space-y-1 opacity-80">
                <li>{t("拖动左侧图标可调整显示顺序", "왼쪽 아이콘을 드래그하여 표시 순서를 조정할 수 있습니다.")}</li>
                <li>{t("点击“显示/隐藏”可控制元素是否在首页出现", "표시/숨김을 클릭하여 홈페이지에 요소가 나타날지 제어할 수 있습니다.")}</li>
                <li>{t("点击删除图标可移除该元素", "삭제 아이콘을 클릭하여 해당 요소를 제거할 수 있습니다.")}</li>
                <li>{t("修改后请务必点击“保存布局”按钮", "수정 후 반드시 '레이아웃 저장' 버튼을 클릭해 주세요.")}</li>
              </ul>
            </div>
          </motion.div>
        )}

        {activeTab === 'settings' && (
          <motion.div 
            key="settings"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="max-w-2xl"
          >
            <form onSubmit={saveSettings} className="bg-white border border-imperial-gold/10 p-8 space-y-8">
              <h3 className="text-2xl font-douyin border-b border-imperial-gold/10 pb-4">{t("网站全局设置", "사이트 전체 설정")}</h3>
              
              <div className="space-y-6">
                <div>
                  <label className="block text-[10px] uppercase tracking-widest font-bold text-gray-400 mb-2">{t('首页背景图片链接', '홈페이지 배경 이미지 링크')}</label>
                  <input 
                    type="text"
                    placeholder="https://..."
                    value={editingSettings?.headerImageUrl || ''}
                    onChange={e => setEditingSettings(prev => ({ ...prev, headerImageUrl: e.target.value }))}
                    className="w-full bg-white border border-imperial-gold/20 p-4 rounded-none focus:outline-none focus:border-imperial-gold font-sans"
                  />
                  <p className="mt-2 text-[10px] text-gray-400 italic">{t("建议尺寸: 1920x1080", "권장 사이즈: 1920x1080")}</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-[10px] uppercase tracking-widest font-bold text-gray-400 mb-2">{t('店铺名称 (中)', '상점 이름 (중국어)')}</label>
                    <input 
                      type="text"
                      value={editingSettings?.storeName || ''}
                      onChange={e => setEditingSettings(prev => ({ ...prev, storeName: e.target.value }))}
                      className="w-full bg-white border border-imperial-gold/20 p-4 rounded-none focus:outline-none focus:border-imperial-gold font-sans"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] uppercase tracking-widest font-bold text-gray-400 mb-2">{t('店铺名称 (韩)', '상점 이름 (한국어)')}</label>
                    <input 
                      type="text"
                      value={editingSettings?.storeNameKr || ''}
                      onChange={e => setEditingSettings(prev => ({ ...prev, storeNameKr: e.target.value }))}
                      className="w-full bg-white border border-imperial-gold/20 p-4 rounded-none focus:outline-none focus:border-imperial-gold font-sans"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div>
                    <label className="block text-[10px] uppercase tracking-widest font-bold text-gray-400 mb-2">{t('标题字体大小 (px)', '제목 글자 크기 (px)')}</label>
                    <input 
                      type="number"
                      value={editingSettings?.titleFontSize || ''}
                      onChange={e => setEditingSettings(prev => ({ ...prev, titleFontSize: Number(e.target.value) }))}
                      className="w-full bg-white border border-imperial-gold/20 p-4 rounded-none focus:outline-none focus:border-imperial-gold font-sans"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] uppercase tracking-widest font-bold text-gray-400 mb-2">{t('标题字体', '제목 글꼴')}</label>
                    <select 
                      value={editingSettings?.titleFontFamily || ''}
                      onChange={e => setEditingSettings(prev => ({ ...prev, titleFontFamily: e.target.value }))}
                      className="w-full bg-white border border-imperial-gold/20 p-4 rounded-none focus:outline-none focus:border-imperial-gold font-sans"
                    >
                      {FONT_OPTIONS.map(opt => (
                        <option key={opt.value} value={opt.value}>{lang === 'cn' ? opt.label : opt.labelKr}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] uppercase tracking-widest font-bold text-gray-400 mb-2">{t('标题颜色', '제목 색상')}</label>
                    <div className="flex gap-2">
                      <input 
                        type="color"
                        value={editingSettings?.titleColor || '#ffffff'}
                        onChange={e => setEditingSettings(prev => ({ ...prev, titleColor: e.target.value }))}
                        className="h-14 w-14 bg-white border border-imperial-gold/20 p-1 rounded-none focus:outline-none focus:border-imperial-gold"
                      />
                      <input 
                        type="text"
                        value={editingSettings?.titleColor || ''}
                        onChange={e => setEditingSettings(prev => ({ ...prev, titleColor: e.target.value }))}
                        className="flex-grow bg-white border border-imperial-gold/20 p-4 rounded-none focus:outline-none focus:border-imperial-gold font-sans"
                        placeholder="#ffffff"
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] uppercase tracking-widest font-bold text-gray-400 mb-2">{t('副标题文字 (ESTABLISHED SINCE...)', '부제목 텍스트')}</label>
                  <input 
                    type="text"
                    value={editingSettings?.establishedText || ''}
                    onChange={e => setEditingSettings(prev => ({ ...prev, establishedText: e.target.value }))}
                    className="w-full bg-white border border-imperial-gold/20 p-4 rounded-none focus:outline-none focus:border-imperial-gold font-sans"
                    placeholder="ESTABLISHED SINCE 1998"
                  />
                </div>

                <div className="border-t border-imperial-gold/10 pt-6 space-y-6">
                  <h4 className="text-sm uppercase tracking-widest font-bold text-imperial-gold">{t("菜品显示设置", "메뉴 표시 설정")}</h4>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <label className="block text-[10px] uppercase tracking-widest font-bold text-gray-400 mb-2">{t('菜品名称字体', '메뉴 이름 글꼴')}</label>
                      <select 
                        value={editingSettings?.dishNameFontFamily || ''}
                        onChange={e => setEditingSettings(prev => ({ ...prev, dishNameFontFamily: e.target.value }))}
                        className="w-full bg-white border border-imperial-gold/20 p-4 rounded-none focus:outline-none focus:border-imperial-gold font-sans"
                      >
                        {FONT_OPTIONS.map(opt => (
                          <option key={opt.value} value={opt.value}>{lang === 'cn' ? opt.label : opt.labelKr}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[10px] uppercase tracking-widest font-bold text-gray-400 mb-2">{t('菜品名称颜色', '메뉴 이름 색상')}</label>
                      <div className="flex gap-2">
                        <input 
                          type="color"
                          value={editingSettings?.dishNameColor || '#000000'}
                          onChange={e => setEditingSettings(prev => ({ ...prev, dishNameColor: e.target.value }))}
                          className="h-14 w-14 bg-white border border-imperial-gold/20 p-1 rounded-none focus:outline-none focus:border-imperial-gold"
                        />
                        <input 
                          type="text"
                          value={editingSettings?.dishNameColor || ''}
                          onChange={e => setEditingSettings(prev => ({ ...prev, dishNameColor: e.target.value }))}
                          className="flex-grow bg-white border border-imperial-gold/20 p-4 rounded-none focus:outline-none focus:border-imperial-gold font-sans"
                          placeholder="#000000"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <label className="block text-[10px] uppercase tracking-widest font-bold text-gray-400 mb-2">{t('菜品价格字体', '메뉴 가격 글꼴')}</label>
                      <select 
                        value={editingSettings?.dishPriceFontFamily || ''}
                        onChange={e => setEditingSettings(prev => ({ ...prev, dishPriceFontFamily: e.target.value }))}
                        className="w-full bg-white border border-imperial-gold/20 p-4 rounded-none focus:outline-none focus:border-imperial-gold font-sans"
                      >
                        {FONT_OPTIONS.map(opt => (
                          <option key={opt.value} value={opt.value}>{lang === 'cn' ? opt.label : opt.labelKr}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[10px] uppercase tracking-widest font-bold text-gray-400 mb-2">{t('菜品价格颜色', '메뉴 가격 색상')}</label>
                      <div className="flex gap-2">
                        <input 
                          type="color"
                          value={editingSettings?.dishPriceColor || '#e60012'}
                          onChange={e => setEditingSettings(prev => ({ ...prev, dishPriceColor: e.target.value }))}
                          className="h-14 w-14 bg-white border border-imperial-gold/20 p-1 rounded-none focus:outline-none focus:border-imperial-gold"
                        />
                        <input 
                          type="text"
                          value={editingSettings?.dishPriceColor || ''}
                          onChange={e => setEditingSettings(prev => ({ ...prev, dishPriceColor: e.target.value }))}
                          className="flex-grow bg-white border border-imperial-gold/20 p-4 rounded-none focus:outline-none focus:border-imperial-gold font-sans"
                          placeholder="#e60012"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <label className="block text-[10px] uppercase tracking-widest font-bold text-gray-400 mb-2">{t('菜品描述字体', '메뉴 설명 글꼴')}</label>
                      <select 
                        value={editingSettings?.dishDescriptionFontFamily || ''}
                        onChange={e => setEditingSettings(prev => ({ ...prev, dishDescriptionFontFamily: e.target.value }))}
                        className="w-full bg-white border border-imperial-gold/20 p-4 rounded-none focus:outline-none focus:border-imperial-gold font-sans"
                      >
                        {FONT_OPTIONS.map(opt => (
                          <option key={opt.value} value={opt.value}>{lang === 'cn' ? opt.label : opt.labelKr}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[10px] uppercase tracking-widest font-bold text-gray-400 mb-2">{t('菜品描述颜色', '메뉴 설명 색상')}</label>
                      <div className="flex gap-2">
                        <input 
                          type="color"
                          value={editingSettings?.dishDescriptionColor || '#6b7280'}
                          onChange={e => setEditingSettings(prev => ({ ...prev, dishDescriptionColor: e.target.value }))}
                          className="h-14 w-14 bg-white border border-imperial-gold/20 p-1 rounded-none focus:outline-none focus:border-imperial-gold"
                        />
                        <input 
                          type="text"
                          value={editingSettings?.dishDescriptionColor || ''}
                          onChange={e => setEditingSettings(prev => ({ ...prev, dishDescriptionColor: e.target.value }))}
                          className="flex-grow bg-white border border-imperial-gold/20 p-4 rounded-none focus:outline-none focus:border-imperial-gold font-sans"
                          placeholder="#6b7280"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] uppercase tracking-widest font-bold text-gray-400 mb-2">{t('微信通知 Key (Server酱 SCKEY)', '웨이신 알림 Key (Server酱 SCKEY)')}</label>
                  <input 
                    type="text"
                    placeholder="SCT..."
                    value={editingSettings?.wechatNotificationKey || ''}
                    onChange={e => setEditingSettings(prev => ({ ...prev, wechatNotificationKey: e.target.value }))}
                    className="w-full bg-white border border-imperial-gold/20 p-4 rounded-none focus:outline-none focus:border-imperial-gold font-sans"
                  />
                  <p className="mt-2 text-[10px] text-gray-400 italic">
                    {t('用于接收新订单通知。请前往 sct.ftqq.com 获取 SCKEY。', '새 주문 알림을 받는 데 사용됩니다. sct.ftqq.com에서 SCKEY를 받으세요.')}
                  </p>
                </div>
              </div>

              <div className="pt-4">
                <button 
                  type="submit"
                  disabled={isSaving}
                  className="w-full py-4 bg-ink-black text-silk-white uppercase tracking-[0.3em] font-bold hover:bg-chinese-red transition-all disabled:opacity-50"
                >
                  {isSaving ? t('保存中...', '저장 중...') : t('保存设置', '설정 저장')}
                </button>
              </div>
            </form>

            <div className="mt-8 p-6 bg-imperial-gold/5 border border-imperial-gold/10">
              <h4 className="text-xs uppercase tracking-widest font-bold text-imperial-gold mb-2">{t("预览", "미리보기")}</h4>
              <div className="relative aspect-video bg-ink-black overflow-hidden">
                <img 
                  src={editingSettings?.headerImageUrl || "https://picsum.photos/seed/roastedfish/1920/1080"} 
                  className="w-full h-full object-cover opacity-50"
                  referrerPolicy="no-referrer"
                />
                <div className="absolute inset-0 flex flex-col items-center justify-center p-4 text-center">
                  <h1 
                    style={{ 
                      fontSize: editingSettings?.titleFontSize ? `${editingSettings?.titleFontSize / 4}px` : '2rem',
                      fontFamily: editingSettings?.titleFontFamily || undefined,
                      color: editingSettings?.titleColor || '#ffffff'
                    }}
                    className={cn(
                      "leading-none",
                      !editingSettings?.titleFontFamily && "font-douyin"
                    )}
                  >
                    {editingSettings?.storeName || t("巫山烤全鱼", "우산 카오위")}
                  </h1>
                  <p className="text-[6px] uppercase tracking-widest mt-2 text-white/60">
                    {editingSettings?.establishedText || "ESTABLISHED SINCE 1998"}
                  </p>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Ad Edit Modal */}
      <AnimatePresence>
        {isAdModalOpen && (
          <>
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsAdModalOpen(false)}
              className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[80]"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="fixed inset-0 m-auto w-full max-w-2xl h-fit max-h-[90vh] bg-silk-white z-[90] shadow-2xl flex flex-col"
            >
              <div className="p-8 border-b border-imperial-gold/20 flex justify-between items-center">
                <h3 className="text-3xl font-douyin">{editingAd?.id ? t("编辑广告", "광고 수정") : t("添加新广告", "새 광고 추가")}</h3>
                <button onClick={() => setIsAdModalOpen(false)}><XCircle size={24} /></button>
              </div>

              <form onSubmit={saveAd} className="flex flex-col h-full overflow-hidden">
                <div className="flex-grow overflow-y-auto p-8 space-y-6 font-sans">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <label className="block text-[10px] uppercase tracking-widest font-bold text-gray-400 mb-2">{t('广告标题 (中) *', '광고 제목 (중국어) *')}</label>
                      <input 
                        required
                        type="text"
                        value={editingAd?.title || ''}
                        onChange={e => setEditingAd(prev => ({ ...prev, title: e.target.value }))}
                        className="w-full bg-white border border-imperial-gold/20 p-3 rounded-none focus:outline-none focus:border-imperial-gold"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] uppercase tracking-widest font-bold text-gray-400 mb-2">{t('广告标题 (韩)', '광고 제목 (한국어)')}</label>
                      <input 
                        type="text"
                        value={editingAd?.titleKr || ''}
                        onChange={e => setEditingAd(prev => ({ ...prev, titleKr: e.target.value }))}
                        className="w-full bg-white border border-imperial-gold/20 p-3 rounded-none focus:outline-none focus:border-imperial-gold"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] uppercase tracking-widest font-bold text-gray-400 mb-2">{t('媒体类型 *', '미디어 유형 *')}</label>
                      <select 
                        required
                        value={editingAd?.type || 'image'}
                        onChange={e => setEditingAd(prev => ({ ...prev, type: e.target.value as 'image' | 'video' }))}
                        className="w-full bg-white border border-imperial-gold/20 p-3 rounded-none focus:outline-none focus:border-imperial-gold"
                      >
                        <option value="image">{t('图片', '이미지')}</option>
                        <option value="video">{t('视频', '비디오')}</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[10px] uppercase tracking-widest font-bold text-gray-400 mb-2">{t('排序', '순서')}</label>
                      <input 
                        type="number"
                        value={editingAd?.order || 0}
                        onChange={e => setEditingAd(prev => ({ ...prev, order: Number(e.target.value) }))}
                        className="w-full bg-white border border-imperial-gold/20 p-3 rounded-none focus:outline-none focus:border-imperial-gold"
                      />
                    </div>
                    {editingAd?.type === 'image' ? (
                      <div className="md:col-span-2">
                        <label className="block text-[10px] uppercase tracking-widest font-bold text-gray-400 mb-2">{t('图片链接 *', '이미지 링크 *')}</label>
                        <input 
                          required
                          type="text"
                          placeholder="https://..."
                          value={editingAd?.imageUrl || ''}
                          onChange={e => setEditingAd(prev => ({ ...prev, imageUrl: e.target.value }))}
                          className="w-full bg-white border border-imperial-gold/20 p-3 rounded-none focus:outline-none focus:border-imperial-gold"
                        />
                      </div>
                    ) : (
                      <div className="md:col-span-2">
                        <label className="block text-[10px] uppercase tracking-widest font-bold text-gray-400 mb-2">{t('视频链接 *', '비디오 링크 *')}</label>
                        <input 
                          required
                          type="text"
                          placeholder="https://..."
                          value={editingAd?.videoUrl || ''}
                          onChange={e => setEditingAd(prev => ({ ...prev, videoUrl: e.target.value }))}
                          className="w-full bg-white border border-imperial-gold/20 p-3 rounded-none focus:outline-none focus:border-imperial-gold"
                        />
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <input 
                      type="checkbox"
                      id="ad-active"
                      checked={editingAd?.active ?? true}
                      onChange={e => setEditingAd(prev => ({ ...prev, active: e.target.checked }))}
                      className="w-4 h-4 accent-chinese-red"
                    />
                    <label htmlFor="ad-active" className="text-xs uppercase tracking-widest font-bold cursor-pointer">{t('启用广告', '광고 활성화')}</label>
                  </div>
                </div>

                <div className="p-8 border-t border-imperial-gold/20 flex gap-4 bg-gray-50">
                  {editingAd?.id && (
                    <button 
                      type="button"
                      onClick={() => {
                        if (deleteConfirmId === editingAd.id) {
                          deleteAd(editingAd.id!);
                          setIsAdModalOpen(false);
                        } else {
                          setDeleteConfirmId(editingAd.id!);
                        }
                      }}
                      onMouseLeave={() => setDeleteConfirmId(null)}
                      className={cn(
                        "px-8 py-4 border uppercase tracking-widest font-bold transition-all",
                        deleteConfirmId === editingAd.id 
                          ? "bg-chinese-red text-white border-chinese-red" 
                          : "border-red-200 text-red-600 hover:bg-red-50"
                      )}
                    >
                      {deleteConfirmId === editingAd.id ? t('确认删除', '삭제 확인') : t('删除广告', '광고 삭제')}
                    </button>
                  )}
                  <button 
                    type="submit"
                    disabled={isSaving}
                    className="flex-grow py-4 bg-chinese-red text-white uppercase tracking-[0.2em] font-bold hover:bg-black transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {isSaving ? t('保存中...', '저장 중...') : t('保存广告', '저장하기')}
                  </button>
                  <button 
                    type="button"
                    onClick={() => setIsAdModalOpen(false)}
                    className="px-8 py-4 border border-gray-200 text-gray-400 uppercase tracking-widest font-bold hover:bg-gray-50 transition-all"
                  >
                    {t('取消', '취소')}
                  </button>
                </div>
              </form>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Dish Edit Modal */}
      <AnimatePresence>
        {isDishModalOpen && (
          <>
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsDishModalOpen(false)}
              className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[80]"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="fixed inset-0 m-auto w-full max-w-2xl h-fit max-h-[90vh] bg-silk-white z-[90] shadow-2xl flex flex-col"
            >
              <div className="p-8 border-b border-imperial-gold/20 flex justify-between items-center">
                <h3 className="text-3xl font-serif italic">{editingDish?.id ? t("编辑菜品", "메뉴 수정") : t("添加新菜品", "새 메뉴 추가")}</h3>
                <button onClick={() => setIsDishModalOpen(false)}><XCircle size={24} /></button>
              </div>

              <form onSubmit={saveDish} className="flex flex-col h-full overflow-hidden">
                <div className="flex-grow overflow-y-auto p-8 space-y-6 font-sans">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <label className="block text-[10px] uppercase tracking-widest font-bold text-gray-400 mb-2">{t('菜品名称 (中) *', '메뉴명 (중국어) *')}</label>
                      <input 
                        required
                        type="text"
                        value={editingDish?.name || ''}
                        onChange={e => setEditingDish(prev => ({ ...prev, name: e.target.value }))}
                        className="w-full bg-white border border-imperial-gold/20 p-3 rounded-none focus:outline-none focus:border-imperial-gold"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] uppercase tracking-widest font-bold text-gray-400 mb-2">{t('菜品名称 (韩) *', '메뉴명 (한국어) *')}</label>
                      <input 
                        required
                        type="text"
                        value={editingDish?.nameKr || ''}
                        onChange={e => setEditingDish(prev => ({ ...prev, nameKr: e.target.value }))}
                        className="w-full bg-white border border-imperial-gold/20 p-3 rounded-none focus:outline-none focus:border-imperial-gold"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] uppercase tracking-widest font-bold text-gray-400 mb-2">{t('菜品分类 *', '카테고리 *')}</label>
                      <select 
                        required
                        value={editingDish?.categoryId || ''}
                        onChange={e => setEditingDish(prev => ({ ...prev, categoryId: e.target.value }))}
                        className="w-full bg-white border border-imperial-gold/20 p-3 rounded-none focus:outline-none focus:border-imperial-gold"
                      >
                        <option value="">{t('请选择分类', '카테고리 선택')}</option>
                        {categories.map(cat => (
                          <option key={cat.id} value={cat.id}>{lang === 'cn' ? cat.name : (cat.nameKr || cat.name)}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[10px] uppercase tracking-widest font-bold text-gray-400 mb-2">{t('价格 (₩) *', '가격 (₩) *')}</label>
                      <input 
                        required
                        type="number"
                        value={editingDish?.price || ''}
                        onChange={e => setEditingDish(prev => ({ ...prev, price: Number(e.target.value) }))}
                        className="w-full bg-white border border-imperial-gold/20 p-3 rounded-none focus:outline-none focus:border-imperial-gold"
                      />
                    </div>
                    <div className="md:col-span-2">
                      <label className="block text-[10px] uppercase tracking-widest font-bold text-gray-400 mb-2">{t('图片链接', '이미지 링크')}</label>
                      <input 
                        type="text"
                        placeholder="https://..."
                        value={editingDish?.imageUrl || ''}
                        onChange={e => setEditingDish(prev => ({ ...prev, imageUrl: e.target.value }))}
                        className="w-full bg-white border border-imperial-gold/20 p-3 rounded-none focus:outline-none focus:border-imperial-gold"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10px] uppercase tracking-widest font-bold text-gray-400 mb-2">{t('菜品描述 (中)', '메뉴 설명 (중국어)')}</label>
                    <textarea 
                      rows={2}
                      value={editingDish?.description || ''}
                      onChange={e => setEditingDish(prev => ({ ...prev, description: e.target.value }))}
                      className="w-full bg-white border border-imperial-gold/20 p-3 rounded-none focus:outline-none focus:border-imperial-gold resize-none"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] uppercase tracking-widest font-bold text-gray-400 mb-2">{t('菜品描述 (韩)', '메뉴 설명 (한국어)')}</label>
                    <textarea 
                      rows={2}
                      value={editingDish?.descriptionKr || ''}
                      onChange={e => setEditingDish(prev => ({ ...prev, descriptionKr: e.target.value }))}
                      className="w-full bg-white border border-imperial-gold/20 p-3 rounded-none focus:outline-none focus:border-imperial-gold resize-none"
                    />
                  </div>

                  <div className="flex flex-wrap gap-6 py-4 border-y border-imperial-gold/10">
                    <label className="flex items-center gap-2 cursor-pointer group">
                      <input 
                        type="checkbox"
                        checked={editingDish?.isRecommended || false}
                        onChange={e => setEditingDish(prev => ({ ...prev, isRecommended: e.target.checked }))}
                        className="w-4 h-4 accent-imperial-gold"
                      />
                      <span className="text-xs uppercase tracking-widest font-bold group-hover:text-imperial-gold transition-colors">{t('店长推荐', '추천 메뉴')}</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer group">
                      <input 
                        type="checkbox"
                        checked={editingDish?.isNew || false}
                        onChange={e => setEditingDish(prev => ({ ...prev, isNew: e.target.checked }))}
                        className="w-4 h-4 accent-chinese-red"
                      />
                      <span className="text-xs uppercase tracking-widest font-bold group-hover:text-chinese-red transition-colors">{t('新品上市', '신메뉴')}</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer group">
                      <input 
                        type="checkbox"
                        checked={editingDish?.isSoldOut || false}
                        onChange={e => setEditingDish(prev => ({ ...prev, isSoldOut: e.target.checked }))}
                        className="w-4 h-4 accent-gray-500"
                      />
                      <span className="text-xs uppercase tracking-widest font-bold group-hover:text-gray-500 transition-colors">{t('已售罄', '품절')}</span>
                    </label>
                  </div>
                </div>

                <div className="p-8 border-t border-imperial-gold/20 flex gap-4 bg-gray-50">
                  {editingDish?.id && (
                    <button 
                      type="button"
                      onClick={() => {
                        if (deleteConfirmId === editingDish.id) {
                          deleteDish(editingDish.id!);
                        } else {
                          setDeleteConfirmId(editingDish.id!);
                        }
                      }}
                      onMouseLeave={() => setDeleteConfirmId(null)}
                      className={cn(
                        "px-8 py-4 border uppercase tracking-widest font-bold transition-all",
                        deleteConfirmId === editingDish.id 
                          ? "bg-chinese-red text-white border-chinese-red" 
                          : "border-red-200 text-red-600 hover:bg-red-50"
                      )}
                    >
                      {deleteConfirmId === editingDish.id ? t('确认删除', '삭제 확인') : t('删除菜品', '메뉴 삭제')}
                    </button>
                  )}
                  <button 
                    type="submit"
                    disabled={isSaving}
                    className="flex-grow py-4 bg-chinese-red text-white uppercase tracking-[0.2em] font-bold hover:bg-black transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {isSaving ? t('保存中...', '저장 중...') : t('保存菜品', '저장하기')}
                  </button>
                  <button 
                    type="button"
                    onClick={() => setIsDishModalOpen(false)}
                    className="px-8 py-4 border border-gray-200 text-gray-400 uppercase tracking-widest font-bold hover:bg-gray-50 transition-all"
                  >
                    {t('取消', '취소')}
                  </button>
                </div>
              </form>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
};
