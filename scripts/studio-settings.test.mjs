import test from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync, readdirSync } from 'node:fs'
import { join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parse } from 'yaml'

const rootDir = fileURLToPath(new URL('..', import.meta.url))
const read = (file) =>
  readFileSync(new URL(`../${file}`, import.meta.url), 'utf8')

const collectTreeFiles = (base, current, out = []) => {
  for (const entry of readdirSync(current, { withFileTypes: true })) {
    const full = join(current, entry.name)
    if (entry.isDirectory()) collectTreeFiles(base, full, out)
    else out.push([relative(base, full).replace(/\\/g, '/'), full])
  }
  return out
}

const treeDigest = (installRoot) => {
  const dir = join(rootDir, installRoot)
  const files = collectTreeFiles(dir, dir).sort((a, b) =>
    a[0].localeCompare(b[0]),
  )
  const hash = createHash('sha256')
  for (const [rel, full] of files) {
    const fileHash = createHash('sha256')
      .update(readFileSync(full))
      .digest('hex')
    hash.update(rel)
    hash.update(Buffer.from([0]))
    hash.update(fileHash)
    hash.update('\n')
  }
  return hash.digest('hex')
}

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

test('all story templates wrap ContentRenderer with data-marpos-placement="story"', () => {
  for (const file of [
    'app/pages/[slug].vue',
    'app/pages/agenda/[slug].vue',
    'app/components/EventRecapSection.vue',
  ]) {
    const source = read(file)
    assert.match(
      source,
      /<div[^>]*data-marpos-placement="story"[^>]*>\s*<ContentRenderer\b/,
      `${file}: ContentRenderer must be wrapped in data-marpos-placement="story"`,
    )
  }
})

test('all section blocks emit Marpos Studio selection attributes and match integrity digests', () => {
  const { components } = JSON.parse(read('studio.components.json'))
  assert.ok(components.length > 0)
  for (const entry of components) {
    const source = read(entry.component)
    assert.match(
      source,
      /:data-marpos-instance="section\.id"/,
      `${entry.component}: missing :data-marpos-instance="section.id"`,
    )
    assert.match(
      source,
      /:data-marpos-block-id="section\.blockId"/,
      `${entry.component}: missing :data-marpos-block-id="section.blockId"`,
    )
    assert.match(
      source,
      /data-marpos-placement="section"/,
      `${entry.component}: missing data-marpos-placement="section"`,
    )
    assert.equal(
      treeDigest(entry.installRoot),
      entry.integrity.value,
      `${entry.blockId}: studio.components.json integrity digest is out of date`,
    )
  }
})
