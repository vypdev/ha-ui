const arabicNavigation = [
  {
    "id": "home",
    "label": "نظرة عامة",
    "href": "#fixture-home",
    "iconPath": "M10,20V14H14V20H19V12H22L12,3L2,12H5V20H10Z"
  },
  {
    "id": "map",
    "label": "Map",
    "href": "#fixture-map",
    "iconPath": "M15,19L9,16.89V5L15,7.11M20.5,3C20.44,3 20.39,3 20.34,3L15,5.1L9,3L3.36,4.9C3.15,4.97 3,5.15 3,5.38V20.5A0.5,0.5 0 0,0 3.5,21C3.55,21 3.61,21 3.66,20.97L9,18.9L15,21L20.64,19.1C20.85,19 21,18.85 21,18.62V3.5A0.5,0.5 0 0,0 20.5,3Z"
  },
  {
    "id": "calendar",
    "label": "تقويم",
    "href": "#fixture-calendar",
    "iconPath": "M19,19H5V8H19M16,1V3H8V1H6V3H5C3.89,3 3,3.89 3,5V19A2,2 0 0,0 5,21H19A2,2 0 0,0 21,19V5C21,3.89 20.1,3 19,3H18V1M17,12H12V17H17V12Z"
  },
  {
    "id": "media-browser",
    "label": "الوسائط",
    "href": "#fixture-media-browser",
    "iconPath": "M4,6H2V20A2,2 0 0,0 4,22H18V20H4V6M20,2H8A2,2 0 0,0 6,4V16A2,2 0 0,0 8,18H20A2,2 0 0,0 22,16V4A2,2 0 0,0 20,2M12,14.5V5.5L18,10L12,14.5Z"
  },
  {
    "id": "todo",
    "label": "قوائم المهام",
    "href": "#fixture-todo",
    "iconPath": "M19 3H14.82C14.4 1.84 13.3 1 12 1S9.6 1.84 9.18 3H5C3.9 3 3 3.9 3 5V19C3 20.1 3.9 21 5 21H19C20.1 21 21 20.1 21 19V5C21 3.9 20.1 3 19 3M7 8H9V12H8V9H7V8M10 17V18H7V17.08L9 15H7V14H9.25C9.66 14 10 14.34 10 14.75C10 14.95 9.92 15.14 9.79 15.27L8.12 17H10M11 4C11 3.45 11.45 3 12 3S13 3.45 13 4 12.55 5 12 5 11 4.55 11 4M17 17H12V15H17V17M17 11H12V9H17V11Z"
  }
];
const arabicResources = [
  {
    "id": "config",
    "label": "إعدادات",
    "href": "#fixture-config",
    "iconPath": "M12,15.5A3.5,3.5 0 0,1 8.5,12A3.5,3.5 0 0,1 12,8.5A3.5,3.5 0 0,1 15.5,12A3.5,3.5 0 0,1 12,15.5M19.43,12.97C19.47,12.65 19.5,12.33 19.5,12C19.5,11.67 19.47,11.34 19.43,11L21.54,9.37C21.73,9.22 21.78,8.95 21.66,8.73L19.66,5.27C19.54,5.05 19.27,4.96 19.05,5.05L16.56,6.05C16.04,5.66 15.5,5.32 14.87,5.07L14.5,2.42C14.46,2.18 14.25,2 14,2H10C9.75,2 9.54,2.18 9.5,2.42L9.13,5.07C8.5,5.32 7.96,5.66 7.44,6.05L4.95,5.05C4.73,4.96 4.46,5.05 4.34,5.27L2.34,8.73C2.21,8.95 2.27,9.22 2.46,9.37L4.57,11C4.53,11.34 4.5,11.67 4.5,12C4.5,12.33 4.53,12.65 4.57,12.97L2.46,14.63C2.27,14.78 2.21,15.05 2.34,15.27L4.34,18.73C4.46,18.95 4.73,19.03 4.95,18.95L7.44,17.94C7.96,18.34 8.5,18.68 9.13,18.93L9.5,21.58C9.54,21.82 9.75,22 10,22H14C14.25,22 14.46,21.82 14.5,21.58L14.87,18.93C15.5,18.67 16.04,18.34 16.56,17.94L19.05,18.95C19.27,19.03 19.54,18.95 19.66,18.73L21.66,15.27C21.78,15.05 21.73,14.78 21.54,14.63L19.43,12.97Z",
    "current": true,
    "sidebarCount": {
      "text": "6",
      "description": "إعدادات 6"
    }
  },
  {
    "id": "notifications",
    "label": "الإشعارات",
    "href": "#fixture-notifications",
    "iconPath": "M21,19V20H3V19L5,17V11C5,7.9 7.03,5.17 10,4.29C10,4.19 10,4.1 10,4A2,2 0 0,1 12,2A2,2 0 0,1 14,4C14,4.1 14,4.19 14,4.29C16.97,5.17 19,7.9 19,11V17L21,19M14,21A2,2 0 0,1 12,23A2,2 0 0,1 10,21",
    "sidebarCount": {
      "text": "1",
      "description": "الإشعارات 1"
    }
  },
  {
    "id": "profile",
    "label": "Reference Operator",
    "href": "#fixture-profile",
    "sidebarAvatar": {
      "initials": "RO"
    }
  }
];

const spanish: Record<string, string> = {
  home: 'Vista general', map: 'Map', calendar: 'Calendario', 'media-browser': 'Medios',
  todo: 'Listas de tareas pendientes', config: 'Configuración', notifications: 'Notificaciones',
};
const english: Record<string, string> = {
  home: 'Overview', map: 'Map', calendar: 'Calendar', 'media-browser': 'Media',
  todo: 'To-do lists', config: 'Settings', notifications: 'Notifications',
};
function forLanguage<Item extends {id: string; label: string; sidebarCount?: {text: string; description: string}}>(item: Item) {
  const locale = new URLSearchParams(location.search).get('locale');
  const label = locale === 'es' ? spanish[item.id] ?? item.label : locale === 'en' ? english[item.id] ?? item.label : item.label;
  return {...item, label, ...(item.sidebarCount && {sidebarCount: {...item.sidebarCount, description: `${label} ${item.sidebarCount.text}`}})};
}
export const navigation = arabicNavigation.map(forLanguage);
export const resources = arabicResources.map(forLanguage);
