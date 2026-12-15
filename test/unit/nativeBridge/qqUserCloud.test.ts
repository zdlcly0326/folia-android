import { describe, expect, it } from 'vitest';

// test/unit/nativeBridge/qqUserCloud.test.ts
//
// 微云音乐网盘（user_cloud）照上游 qq-music-api cloud.js 移植：
// 文件名 base64 解码、playable 判定（matched=2 是原文件、放不了）钉住。

describe('QQ user cloud mapping', () => {
    it('decodes base64 UTF-8 file names and leaves plain names alone', async () => {
        const { qqCloudFileNameOf } = await import('@/nativeBridge/api/qq.js');
        const encoded = Buffer.from('周杰伦 - 晴天.flac', 'utf-8').toString('base64');
        expect(qqCloudFileNameOf(encoded)).toBe('周杰伦 - 晴天.flac');
        expect(qqCloudFileNameOf('plain name.mp3')).toBe('plain name.mp3');
        expect(qqCloudFileNameOf(undefined)).toBe('');
    });

    it('marks matched library songs playable and original files not', async () => {
        const { qqCloudSongOf } = await import('@/nativeBridge/api/qq.js');
        const matched = qqCloudSongOf({
            song_info: { mid: 'abc123' },
            filename: Buffer.from('晴天.flac', 'utf-8').toString('base64'),
            timestamp: 1700000000,
            matched: 1,
        });
        expect(matched.playable).toBe(true);
        expect(matched.fileName).toBe('晴天.flac');
        expect(matched.addTime).toBe(1700000000000);

        const original = qqCloudSongOf({
            song_info: { mid: 'abc123' },
            filename: 'mine.mp3',
            timestamp: 1700000000000,
            matched: 2,
        });
        expect(original.playable).toBe(false);
        expect(original.addTime).toBe(1700000000000);

        const noSong = qqCloudSongOf({ filename: 'x.mp3', matched: 0 });
        expect(noSong.playable).toBe(false);
        expect(noSong.song).toBeNull();
        expect(noSong.addTime).toBeNull();
    });
});
