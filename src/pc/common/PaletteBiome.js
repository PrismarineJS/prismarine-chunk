const constants = require('./constants')
const paletteContainer = require('./PaletteContainer')
const varInt = require('../common/varInt')
const SingleValueContainer = paletteContainer.SingleValueContainer
const IndirectPaletteContainer = paletteContainer.IndirectPaletteContainer
const DirectPaletteContainer = paletteContainer.DirectPaletteContainer

const quartLayout = { axisBits: 2, capacity: 64, maxBits: 3 }
const blockLayout = { axisBits: 4, capacity: 4096, maxBits: 8 }

class BiomeSection {
  static layout (perBlock) { return perBlock ? blockLayout : quartLayout }

  constructor (options) {
    this.layout = options?.layout ?? quartLayout
    this.noSizePrefix = options?.noSizePrefix // 1.21.5+ writes no size prefix before chunk containers, it's computed dynamically to save 1 byte
    this.data = options?.data ?? new SingleValueContainer({
      noSizePrefix: this.noSizePrefix,
      value: options?.singleValue ?? 0,
      bitsPerValue: constants.MIN_BITS_PER_BIOME,
      capacity: this.layout.capacity,
      maxBits: this.layout.maxBits,
      maxBitsPerBlock: options?.maxBitsPerBiome
    })
  }

  toJson () {
    return this.data.toJson()
  }

  static fromJson (j, layout) {
    return new BiomeSection({ layout, data: paletteContainer.fromJson(j) })
  }

  index (pos) {
    const bits = this.layout.axisBits
    return (pos.y << (2 * bits)) | (pos.z << bits) | pos.x
  }

  get (pos) {
    return this.data.get(this.index(pos))
  }

  set (pos, biomeId) {
    this.data = this.data.set(this.index(pos), biomeId)
  }

  static fromLocalPalette ({ palette, data, noSizePrefix, layout = quartLayout, maxBitsPerBiome }) {
    if (palette.length === 1) return new BiomeSection({ noSizePrefix, layout, singleValue: palette[0], maxBitsPerBiome })
    return new BiomeSection({
      layout,
      data: new IndirectPaletteContainer({ noSizePrefix, palette, data, maxBits: layout.maxBits, maxBitsPerBlock: maxBitsPerBiome })
    })
  }

  write (smartBuffer) {
    this.data.write(smartBuffer)
  }

  static read (smartBuffer, maxBitsPerBiome = constants.GLOBAL_BITS_PER_BIOME, noSizePrefix, layout = quartLayout) {
    const bitsPerBiome = smartBuffer.readUInt8()
    if (bitsPerBiome > Math.max(8, maxBitsPerBiome)) throw new Error(`Bits per biome is too big: ${bitsPerBiome}`)

    // Case 1: Single Value Container (all biomes in the section are the same)
    if (bitsPerBiome === 0) {
      const section = new BiomeSection({
        noSizePrefix,
        layout,
        maxBitsPerBiome,
        singleValue: varInt.read(smartBuffer)
      })
      if (!noSizePrefix) smartBuffer.readUInt8()
      return section
    }

    // Case 2: Direct Palette (global palette)
    if (bitsPerBiome > layout.maxBits) {
      return new BiomeSection({
        noSizePrefix,
        layout,
        data: new DirectPaletteContainer({
          noSizePrefix,
          bitsPerValue: maxBitsPerBiome,
          capacity: layout.capacity
        }).readBuffer(smartBuffer, bitsPerBiome)
      })
    }

    // Case 3: Indirect Palette (local palette)
    const palette = []
    const paletteLength = varInt.read(smartBuffer)
    for (let i = 0; i < paletteLength; ++i) {
      palette.push(varInt.read(smartBuffer))
    }

    return new BiomeSection({
      layout,
      data: new IndirectPaletteContainer({
        noSizePrefix,
        bitsPerValue: bitsPerBiome,
        capacity: layout.capacity,
        maxBits: layout.maxBits,
        maxBitsPerBlock: maxBitsPerBiome,
        palette
      }).readBuffer(smartBuffer, bitsPerBiome)
    })
  }
}

module.exports = BiomeSection
