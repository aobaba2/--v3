import { db, collection, addDoc, getDocs, Timestamp } from './firebase';

export const seedDatabase = async () => {
  try {
    const categoriesSnap = await getDocs(collection(db, 'categories'));
    if (!categoriesSnap.empty) return; // Already seeded

    console.log('Seeding database for 巫山烤全鱼...');

    // Categories
    const categories = [
      { name: '经典烤鱼', nameKr: '클래식 생선구이', order: 1, type: 'special' },
      { name: '爽口凉菜', nameKr: '상큼한 냉채', order: 2, type: 'normal' },
      { name: '滋补汤品', nameKr: '보양탕', order: 3, type: 'normal' },
      { name: '主食点心', nameKr: '식사 및 딤섬', order: 4, type: 'normal' },
      { name: '精致饮品', nameKr: '정교한 음료', order: 5, type: 'normal' },
    ];

    const categoryIds: { [key: string]: string } = {};
    for (const cat of categories) {
      const docRef = await addDoc(collection(db, 'categories'), cat);
      categoryIds[cat.name] = docRef.id;
    }

    // Dishes
    const dishes = [
      {
        name: '招牌麻辣烤全鱼',
        nameKr: '시그니처 마라 생선구이',
        description: '精选鲜活草鱼，搭配秘制麻辣底料，鱼肉鲜嫩，麻辣过瘾。',
        descriptionKr: '신선한 초어를 엄선하여 비법 마라 소스로 조리한 생선구이입니다. 살이 부드럽고 매콤한 맛이 일품입니다.',
        price: 35000,
        imageUrl: 'https://images.unsplash.com/photo-1580476262798-bddd9f4b7369?auto=format&fit=crop&q=80&w=800',
        categoryId: categoryIds['经典烤鱼'],
        isRecommended: true,
        isNew: false,
        isSoldOut: false
      },
      {
        name: '蒜香烤全鱼',
        nameKr: '마늘향 생선구이',
        description: '浓郁蒜香，不辣却鲜美异常，老少皆宜的经典之选。',
        descriptionKr: '진한 마늘향이 가득하며 맵지 않아 남녀노소 누구나 즐길 수 있는 클래식한 메뉴입니다.',
        price: 35000,
        imageUrl: 'https://images.unsplash.com/photo-1519708227418-c8fd9a32b7a2?auto=format&fit=crop&q=80&w=800',
        categoryId: categoryIds['经典烤鱼'],
        isRecommended: true,
        isNew: false,
        isSoldOut: false
      },
      {
        name: '黄金酸菜烤全鱼',
        nameKr: '황금 쏸차이 생선구이',
        description: '正宗老坛酸菜，汤底酸爽开胃，鱼肉吸满汤汁，回味无穷。',
        descriptionKr: '정통 쏸차이를 사용하여 국물이 새콤하고 시원합니다. 생선살에 국물이 잘 배어 깊은 맛을 냅니다.',
        price: 38000,
        imageUrl: 'https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&q=80&w=800',
        categoryId: categoryIds['经典烤鱼'],
        isRecommended: false,
        isNew: true,
        isSoldOut: false
      },
      {
        name: '口水鸡',
        nameKr: '구수이지 (침샘 자극 닭고기)',
        description: '川味经典凉菜，皮脆肉嫩，红油香辣，佐餐佳品。',
        descriptionKr: '사천식 정통 냉채로 껍질은 쫄깃하고 속살은 부드럽습니다. 매콤한 고추기름 소스가 특징입니다.',
        price: 18000,
        imageUrl: 'https://images.unsplash.com/photo-1527324688151-0e627063f2b1?auto=format&fit=crop&q=80&w=800',
        categoryId: categoryIds['爽口凉菜'],
        isRecommended: false,
        isNew: false,
        isSoldOut: false
      },
      {
        name: '拍黄瓜',
        nameKr: '오이무침',
        description: '清脆爽口，解腻神器，搭配烤鱼的最佳拍档。',
        descriptionKr: '아삭하고 시원한 오이무침입니다. 생선구이의 느끼함을 잡아주는 최고의 사이드 메뉴입니다.',
        price: 8000,
        imageUrl: 'https://images.unsplash.com/photo-1604908176997-125f25cc6f3d?auto=format&fit=crop&q=80&w=800',
        categoryId: categoryIds['爽口凉菜'],
        isRecommended: false,
        isNew: false,
        isSoldOut: false
      }
    ];

    for (const dish of dishes) {
      await addDoc(collection(db, 'dishes'), dish);
    }

    // Site Settings
    const settingsSnap = await getDocs(collection(db, 'siteSettings'));
    if (settingsSnap.empty) {
      await addDoc(collection(db, 'siteSettings'), {
        headerImageUrl: "https://picsum.photos/seed/roastedfish/1920/1080",
        storeName: "巫山烤全鱼",
        storeNameKr: "우산 카오위",
        titleFontSize: 128,
        titleFontFamily: "",
        titleColor: "#ffffff",
        establishedText: "ESTABLISHED SINCE 1998"
      });
    }

    console.log('Database seeded successfully!');
  } catch (error) {
    console.warn('Database seeding skipped or failed due to permissions:', error);
  }
};
