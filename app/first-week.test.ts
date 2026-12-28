import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { dd365Lessons } from '@/lib/i18n'
import { manifest } from '@/lib/config'

const lesson = dd365Lessons.main
const answers = ['我試過兩次', '方法', '觀察']
const step = { code: 'G01', step: 2, prompt: { 'zh-HK': '觀察甚麼？', en: 'What can you see?' } }
const load = async (name: string) => {
  const file = '../lesson/room/' + name + '.mjs'
  return import(file)
}

describe('Release and classroom handoff', () => {
  it('uses the publication day in print without renaming the registered app or its files', async () => {
    const slot = JSON.parse(readFileSync('lesson/release.json','utf8'))
    expect(slot).toMatchObject({
      day: '001', date: '2027-01-01', time: '07:00', zone: 'Asia/Hong_Kong',
      key: '001', slug: 'year-goals', preset: 'G01',
    })
    expect(lesson).toMatchObject({ day: slot.day, id:slot.key, slug: slot.slug })
    expect(manifest.slug).toBe(slot.slug)
    expect(manifest.repoUrl).toBe('https://github.com/evoke-AI-lab/365-app-001-year-goals')
    const { card, readCard, classTask, lessonAt, pressUrl, mins } = await load('model')
    const active = lessonAt(lesson, slot.preset)
    expect(active.code).toBe(slot.preset)
    const task = classTask(active,1)
    expect(task.step).toBe(2)
    expect(task.prompt).toEqual(active.doIt)
    const data = card(active, answers, task)
    expect(JSON.parse(data)).toMatchObject({id:slot.key, activity:task})
    expect(readCard(active, data, {withActivity:true})).toEqual({answers, activity:task})
    if (slot.day !== slot.key) {
      expect(() => readCard(active, JSON.stringify({ ...JSON.parse(data), id:slot.day }))).toThrow()
    }
    for (const base of ['', '/'+slot.slug]) {
      const link = new URL(pressUrl('https://school.invalid'+base+'?student=private#hidden',base,active,1))
      expect(link.pathname).toBe(base || '/')
      expect(link.search).toBe('?ddstep=2')
      expect(link.hash).toBe('#'+slot.preset)
    }
    for (const minutes of [5,10,20]) expect(mins(minutes).reduce((a:number,b:number)=>a+b,0)).toBe(minutes)
  })
  it('leaves a cancelled request dirty and rejects a stale confirmation, including after a second edit', async () => {
    const {responseBook} = await load('returns')
    const book = responseBook()
    const entry = book.select(lesson, step)
    book.edit(entry,0,answers[0])
    const token = book.request(entry)
    expect(book.dirty()).toBe(true)
    const other = book.select(lesson,{...step,step:3})
    expect(other.answers[0]).toBe('')
    book.edit(other,0,answers[1])
    book.edit(entry,0,answers[2])
    expect(book.confirm(entry,token)).toBe(false)
    expect(book.confirm(entry,book.request(entry))).toBe(true)
    expect(book.unsaved()).toEqual([other])
  })
  it('carries just the question and reply in one returned PDF, never an editable project', async () => {
    const { card, readCard } = await load('model')
    const { imagePDF } = await load('sheet-pdf')
    const { readSubmission } = await load('returns')
    const record = card(lesson, answers, step)
    const pdf = imagePDF([new Blob([Uint8Array.from([255,216,255,217])])],record)
    expect(readCard(lesson, await readSubmission(pdf), {withActivity:true})).toEqual({answers,activity:step})
    expect(Object.keys(JSON.parse(record)).sort()).toEqual(['activity','answers','format','id','version','view'])
  })
})
