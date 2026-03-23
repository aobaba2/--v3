import { HomepageSection } from './types';

export const DEFAULT_HOMEPAGE_LAYOUT: HomepageSection[] = [
  { id: 'hero', type: 'hero', visible: true, order: 0, labelCn: '首页封面', labelKr: '홈페이지 커버' },
  { id: 'ads', type: 'ads', visible: true, order: 1, labelCn: '广告幻灯片', labelKr: '광고 슬라이더' },
  { id: 'categories', type: 'categories', visible: true, order: 2, labelCn: '菜品分类', labelKr: '메뉴 카테고리' },
  { id: 'member', type: 'member', visible: true, order: 3, labelCn: '会员信息', labelKr: '회원 정보' }
];
