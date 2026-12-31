import { goalCardTexts, dailyWords } from '../../../lib/i18n.ts'
export { goalCardTexts }
export const cardLanguage = () =>
  (document.querySelector('dd365-bar')?.lang || document.documentElement.lang).startsWith('en') ? 'en' : 'zh-HK'
export const words = () => {
  const lang = cardLanguage(),
    base = goalCardTexts[lang]
  if (!document.body?.classList?.contains('dyPersonal')) return base
  const d = dailyWords[lang]
  return {
    ...base,
    device: true,
    stampSave: d.backup,
    saveTip: d.privateHint,
    saveTitle: d.privacy,
    get stampHint() {
      return d[document.body.dataset.dySave] || d.saving
    },
    fileTip: d.privateHint,
    journalTip: d.privateHint,
    exportTip: d.onDeviceExport,
    editor: { ...base.editor, save: d.backup, saveJournal: d.privateHint },
  }
}
export const editor = () => words().editor
