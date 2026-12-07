/* eslint-env mocha */

const assert = require('assert')
const PaletteContainer = require('../src/pc/common/PaletteContainer')
const loadChunk = require('../index')

describe('JSON round-trip serialization', () => {
  it('preserves DirectPaletteContainer data, capacity, bitsPerValue, and noSizePrefix', () => {
    const direct = new PaletteContainer.DirectPaletteContainer({
      noSizePrefix: true,
      bitsPerValue: 15,
      capacity: 64
    })
    direct.set(0, 1234)
    direct.set(63, 5678)

    const restored = PaletteContainer.fromJson(direct.toJson())
    assert.strictEqual(restored.get(0), 1234)
    assert.strictEqual(restored.get(63), 5678)
    assert.strictEqual(restored.data.bitsPerValue, 15)
    assert.strictEqual(restored.data.capacity, 64)
    assert.strictEqual(restored.noSizePrefix, true)
  })

  for (const version of ['1.17', '1.20.4']) {
    it(`preserves emptySkyLightMask and emptyBlockLightMask on ${version}`, () => {
      const ChunkColumn = loadChunk(version)
      const col = new ChunkColumn()
      col.loadParsedLight([], [], [[0, 0]], [[0, 0]], [[0, 0b1010]], [[0, 0b0101]])

      const restored = ChunkColumn.fromJson(col.toJson())
      assert.deepStrictEqual(restored.emptySkyLightMask.toLongArray(), [[0, 0b1010]])
      assert.deepStrictEqual(restored.emptyBlockLightMask.toLongArray(), [[0, 0b0101]])
    })
  }
})
