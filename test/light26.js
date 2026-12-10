/* eslint-env mocha */
const assert = require('node:assert/strict')
const { Vec3 } = require('vec3')

describe('26.4 chunk light', () => {
  it('decodes and re-encodes a captured Paper column with block-resolution biomes', () => {
    const raw = require('node:zlib').gunzipSync(require('node:fs').readFileSync(require.resolve('./26.4/paper-chunk.bin.gz')))
    const Chunk = require('../')('26.4')
    const chunk = new Chunk()
    chunk.load(raw)
    assert.equal(chunk.getBiome(new Vec3(14, -54, 3)), 44)
    assert.equal(chunk.getBiome(new Vec3(15, -54, 3)), 16)
    assert.equal(chunk.getBlockStateId(new Vec3(15, -54, 3)), 35891)
    assert.deepEqual(chunk.dump(), raw)
    // A chunk_biomes update contains only the section biome palettes.
    chunk.loadBiomes(Buffer.from(Array.from({ length: 24 }, () => [0, 16]).flat()))
    assert.equal(chunk.getBiome(new Vec3(14, -54, 3)), 16)
    assert.equal(chunk.getBlockStateId(new Vec3(15, -54, 3)), 35891)
  })

  it('reads sparse byte masks in section order and preserves block and biome alignment', () => {
    const registry = require('prismarine-registry')('26.4')
    const Chunk = require('../')(registry)
    const column = new Chunk()
    // Light sections include a padding section below minY. Bytes 02 01 select sections 1 and 8.
    column.loadParsedLight([Buffer.alloc(2048, 0x12), Buffer.alloc(2048, 0x34)], [], [2, 1], [], [4], [])
    assert.equal(column.getSkyLight(new Vec3(0, -64, 0)), 2)
    assert.equal(column.getSkyLight(new Vec3(1, -64, 0)), 1)
    assert.equal(column.getSkyLight(new Vec3(0, 48, 0)), 4)
    assert.equal(column.getSkyLight(new Vec3(0, -48, 0)), 0)
    assert.deepEqual(column.dumpLight().skyLightMask, Buffer.from([2, 1]))
    assert.deepEqual(column.dumpLight().emptySkyLightMask, Buffer.from([4]))

    const pos = new Vec3(7, 50, 5)
    const stateId = registry.blocksByName.water.minStateId
    column.setBlockStateId(pos, stateId)
    column.setBiome(pos, registry.biomesByName.forest.id)
    const copy = new Chunk()
    copy.load(column.dump())
    assert.equal(copy.getBlockStateId(pos), stateId)
    assert.equal(copy.getBiome(pos), registry.biomesByName.forest.id)
  })
})
