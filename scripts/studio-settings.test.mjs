import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { parse } from 'yaml'

const read = (file) =>
  readFileSync(new URL(`../${file}`, import.meta.url), 'utf8')

const readFrontmatter = (file) => {
  const parts = read(file).split('---')
  assert.ok(parts.length >= 3, `${file}: missing YAML frontmatter`)
  return parse(parts[1])
}

test('all content collections explicitly declare Marpos Studio thumbnail settings', () => {
  const expectedThumbnails = {
    '1.home': false,
    '2.information': true,
    '3.events': true,
    '4.photos': true,
    '5.videos': true,
    '6.faq': false,
    '7.settings': false,
  }

  for (const [folder, expected] of Object.entries(expectedThumbnails)) {
    const nav = parse(read(`content/${folder}/.navigation.yml`))
    assert.equal(
      nav?.studio?.thumbnails,
      expected,
      `content/${folder}/.navigation.yml: expected studio.thumbnails to be ${expected}`,
    )
  }
})

test('non-story pages and folders hide the Studio Story tab while story pages keep it visible', () => {
  for (const folder of ['1.home', '7.settings']) {
    const nav = parse(read(`content/${folder}/.navigation.yml`))
    assert.equal(
      nav?.studio?.story,
      false,
      `content/${folder}/.navigation.yml: expected studio.story to be false`,
    )
  }

  for (const page of [
    'content/1.home/1.home.md',
    'content/1.home/2.menu.md',
    'content/7.settings/site.md',
  ]) {
    const data = readFrontmatter(page)
    assert.equal(
      data?.studio?.story,
      false,
      `${page}: expected studio.story to be false`,
    )
  }

  for (const folder of ['2.information', '3.events']) {
    const nav = parse(read(`content/${folder}/.navigation.yml`))
    assert.notEqual(
      nav?.studio?.story,
      false,
      `content/${folder}/.navigation.yml: story-bearing collection must not hide Story`,
    )

    const pages = readdirSync(
      new URL(`../content/${folder}`, import.meta.url),
    ).filter((file) => file.endsWith('.md'))
    assert.ok(pages.length > 0)
    for (const file of pages) {
      const data = readFrontmatter(`content/${folder}/${file}`)
      assert.notEqual(
        data?.studio?.story,
        false,
        `content/${folder}/${file}: story-bearing page must not hide Story`,
      )
    }
  }
})
