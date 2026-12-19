/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
/**
 * @module media/utils/pngRaster
 * @description Validates bounded PNG containers and produces a metadata-free RGB or RGBA preview.
 * @layer module
 * @owner media
 * @override Replace image processing in Media. Preserve size, hash and access checks before rendering.
 */
const zlib = require('node:zlib');
const signature = Buffer.from([137,80,78,71,13,10,26,10]);
module.exports = {
    /** Fail without disclosing file content or codec details. */
    fail: function () {
        throw new CLASSES.NodicsError('ERR_MED_00014', 'Invalid or unsupported PNG');
    },

    /** Validate framing, checksums, dimensions and a contiguous image payload. */
    inspect: function (bytes, maximum) {
        if (!Buffer.isBuffer(bytes) || !Number.isSafeInteger(maximum) || maximum < 1 ||
            bytes.length > maximum || !bytes.subarray(0, 8).equals(signature)) this.fail();
        const parts = [];
        let header, ended = false, transparent = false;
        for (let offset = 8; offset + 12 <= bytes.length;) {
            const size = bytes.readUInt32BE(offset);
            const end = offset + 8 + size;
            if (end + 4 > bytes.length || zlib.crc32(bytes.subarray(offset + 4, end)) !== bytes.readUInt32BE(end)) this.fail();
            const name = bytes.toString('latin1', offset + 4, offset + 8);
            const data = bytes.subarray(offset + 8, end);
            if (!/^[A-Za-z]{4}$/.test(name) || (!header && name !== 'IHDR')) this.fail();
            if (name === 'IHDR') {
                if (header || size !== 13 || data[10] || data[11] || data[12] > 1) this.fail();
                const width = data.readUInt32BE(), height = data.readUInt32BE(4);
                const depths = {0:[1,2,4,8,16],2:[8,16],3:[1,2,4,8],4:[8,16],6:[8,16]};
                if (!width || !height || width * height > maximum || !depths[data[9]]?.includes(data[8])) this.fail();
                header = { width, height, data };
            } else if (name === 'IDAT') {
                if (ended || parts.length >= 65536) this.fail();
                parts.push(data);
            } else if (name === 'IEND') {
                if (size || end + 4 !== bytes.length || !parts.some(part => part.length)) this.fail();
                return { ...header, parts, transparent };
            } else {
                if (name === 'tRNS') transparent = true;
                if (parts.length) ended = true;
                if (name !== 'PLTE' && /^[A-Z]/.test(name)) this.fail();
            }
            offset = end + 4;
        }
        this.fail();
    },

    /** Reconstruct one PNG predictor using the byte neighbors in the original raster. */
    predictor: function (filter, a, b, c) {
        if (filter === 0) return 0;
        if (filter === 1) return a;
        if (filter === 2) return b;
        if (filter === 3) return (a + b) >> 1;
        if (filter !== 4) this.fail();
        const p = a + b - c, x = Math.abs(p - a), y = Math.abs(p - b), z = Math.abs(p - c);
        return x <= y && x <= z ? a : y <= z ? b : c;
    },

    /** Encode one critical PNG chunk. */
    chunk: function (name, data) {
        const chunk = Buffer.alloc(data.length + 12);
        chunk.writeUInt32BE(data.length);
        chunk.write(name, 4, 4, 'ascii');
        data.copy(chunk, 8);
        chunk.writeUInt32BE(zlib.crc32(chunk.subarray(4, -4)), chunk.length - 4);
        return chunk;
    },

    /** Downsample non-interlaced eight-bit RGB(A) by nearest neighbor, preserving alpha and never upscaling. */
    thumbnail: async function (bytes, maximum, format) {
        const { width, height, data, parts, transparent } = this.inspect(bytes, maximum);
        if (data[8] !== 8 || ![2, 6].includes(data[9]) || data[12] || transparent ||
            ![format.width, format.height].every(n => Number.isSafeInteger(n) && n > 0)) this.fail();
        const pixel = data[9] === 6 ? 4 : 3, stride = 1 + width * pixel;
        if (stride * height > maximum) this.fail();
        const scale = Math.min(1, format.width / width, format.height / height);
        const w = Math.max(1, Math.floor(width * scale)), h = Math.max(1, Math.floor(height * scale));
        const input = await require('node:util').promisify(zlib.inflate)(Buffer.concat(parts), {maxOutputLength: stride * height});
        if (input.length !== stride * height) this.fail();
        const output = Buffer.alloc(h * (1 + w * pixel));
        for (let y = 0, next = 0; y < height; y++) {
            const start = y * stride;
            for (let x = 1; x < stride; x++) {
                const i = start + x;
                input[i] += this.predictor(input[start], x > pixel ? input[i - pixel] : 0,
                    y ? input[i - stride] : 0, y && x > pixel ? input[i - stride - pixel] : 0);
            }
            if (next >= h || Math.floor(next * height / h) !== y) continue;
            const dest = next++ * (1 + w * pixel) + 1;
            for (let x = 0; x < w; x++) {
                const source = start + 1 + Math.floor(x * width / w) * pixel;
                input.copy(output, dest + x * pixel, source, source + pixel);
            }
        }
        const header = Buffer.from(data);
        header.writeUInt32BE(w);
        header.writeUInt32BE(h, 4);
        const encoded = await require('node:util').promisify(zlib.deflate)(output);
        return Buffer.concat([signature, this.chunk('IHDR', header), this.chunk('IDAT', encoded), this.chunk('IEND', Buffer.alloc(0))]);
    }
};
