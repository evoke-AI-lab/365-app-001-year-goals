import { dd365Files } from '../../lib/i18n.ts'

export const design = {
  main: {
    head: '#app > header.mast',
    guide: 'w:learn',
    demo: 'w:stage',
    nav: ['w:gTemplates', 'w:gShare'],
    undo: 'w:gUndo',
    redo: 'w:gRedo',
    files: [
      {
        action: 'w:gShare',
        caption: dd365Files.main_primary_1,
      },
      {
        action: 'w:gFile',
        caption: dd365Files.main_primary_2,
      },
    ],
    save: 'w:gFile>w:gSave',
    open: 'w:gFile>w:gOpen',
  },
}
