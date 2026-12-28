import { goalCardTexts } from '../../../lib/i18n.ts'
export { goalCardTexts }
export const cardLanguage = () =>
  (document.querySelector('dd365-bar')?.lang || document.documentElement.lang).startsWith('en') ? 'en' : 'zh-HK'
export const words = () => goalCardTexts[cardLanguage()]
export const editor = () => words().editor
