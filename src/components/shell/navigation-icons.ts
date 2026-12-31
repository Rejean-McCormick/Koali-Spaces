import {
  ApartmentOutlined,
  AppstoreOutlined,
  BookOutlined,
  CloudDownloadOutlined,
  CommentOutlined,
  HeartOutlined,
  HomeOutlined,
  SearchOutlined,
  SettingOutlined,
  SolutionOutlined,
  UnorderedListOutlined,
} from '@ant-design/icons';

const moduleIcons = new Map([
  ['space_home', HomeOutlined],
  ['konnaxion', CommentOutlined],
  ['orgo', SolutionOutlined],
  ['koa_mediatheque', BookOutlined],
]);

export function moduleIcon(moduleId: string) {
  return moduleIcons.get(moduleId) ?? AppstoreOutlined;
}

export const shellRouteIcons = new Map([
  ['space_home.home', HomeOutlined],
  ['space_home.search', SearchOutlined],
  ['space_home.tasks', UnorderedListOutlined],
  ['space_home.system', AppstoreOutlined],
  ['space_home.offline', CloudDownloadOutlined],
  ['space_home.ecosystem', ApartmentOutlined],
  ['space_home.health', HeartOutlined],
  ['space_home.settings', SettingOutlined],
]);
