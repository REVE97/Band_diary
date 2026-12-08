import assert from 'node:assert/strict'
import { beforeEach, test } from 'node:test'
import { getLoginUser, getLoginUserId } from '../src/entities/session/model/session.ts'
import { clearMusicsheetDraft, readMusicsheetDraft, saveMusicsheetDraft } from '../src/pages/musicsheet/model/draft.ts'

beforeEach(() => {
  const values = new Map()
  Object.defineProperty(globalThis, 'sessionStorage', {
    configurable: true,
    value: {
      getItem: key => values.get(key) ?? null,
      setItem: (key, value) => values.set(key, value),
      removeItem: key => values.delete(key),
    },
  })
})

test('missing, corrupt, and incomplete login records are treated as logged out', () => {
  assert.equal(getLoginUser(), null)
  for (const raw of ['{broken', 'null', '[]', '{"isLoggedIn":true}', '{"id":{},"userId":"test","isLoggedIn":true}']) {
    sessionStorage.setItem('bandiaryLoginUser', raw)
    assert.equal(getLoginUser(), null)
    assert.equal(getLoginUserId(), '')
  }
})

test('existing login session shape remains compatible', () => {
  const user = { id: 1, userId: ' test ', isLoggedIn: true }
  sessionStorage.setItem('bandiaryLoginUser', JSON.stringify(user))
  assert.deepEqual(getLoginUser(), user)
  assert.equal(getLoginUserId(), 'test')
})

test('draft restoration returns to file selection without pretending to restore a File', () => {
  const form = { session: 'Guitar', title: 'Lucky', description: 'Practice' }
  saveMusicsheetDraft('test', form, 3)
  assert.deepEqual(readMusicsheetDraft('test'), { form, step: 2 })
  assert.equal(readMusicsheetDraft('another-user'), null)
  clearMusicsheetDraft('test')
  assert.equal(readMusicsheetDraft('test'), null)
})

test('invalid draft structures are rejected and incomplete forms return to step one', () => {
  for (const raw of ['{broken', 'null', '{"form":null}', '{"form":{"session":"Unknown","title":"A","description":"B"}}']) {
    sessionStorage.setItem('bandiaryMusicsheetDraft:test', raw)
    assert.equal(readMusicsheetDraft('test'), null)
  }
  const form = { session: 'Vocal', title: '', description: '' }
  saveMusicsheetDraft('test', form, 3)
  assert.deepEqual(readMusicsheetDraft('test'), { form, step: 1 })
})

test('browser storage denial does not crash login or draft operations', () => {
  Object.defineProperty(globalThis, 'sessionStorage', {
    configurable: true,
    get() { throw new Error('Storage unavailable') },
  })
  assert.equal(getLoginUser(), null)
  assert.equal(readMusicsheetDraft('test'), null)
  assert.doesNotThrow(() => saveMusicsheetDraft('test', { session: 'Vocal', title: '', description: '' }, 1))
  assert.doesNotThrow(() => clearMusicsheetDraft('test'))
})
