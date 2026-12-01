/* eslint-env mocha */

const assert = require('assert')
const { SmartBuffer } = require('smart-buffer')
const varInt = require('../src/pc/common/varInt')

function bufferWith (bytes) {
  const buffer = new SmartBuffer()
  buffer.writeBuffer(Buffer.from(bytes))
  return buffer
}

describe('pc varInt bounds', () => {
  it('throws the size error without reading past five bytes', () => {
    const buffer = bufferWith([0x80, 0x80, 0x80, 0x80, 0x80])
    assert.throws(() => varInt.read(buffer), /varint is too big/)
    assert.strictEqual(buffer.readOffset, 5)
  })

  it('still reads a valid five byte varint', () => {
    const buffer = bufferWith([0xff, 0xff, 0xff, 0xff, 0x0f])
    assert.strictEqual(varInt.read(buffer), -1)
    assert.strictEqual(buffer.readOffset, 5)
  })
})
