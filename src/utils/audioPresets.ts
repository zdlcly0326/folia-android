import { DEFAULT_AUDIO_EFFECT_SETTINGS, type AudioEffectSettings } from './audioEffects';

// src/utils/audioPresets.ts
// Defines built-in sound presets: each one carries both an EQ curve and a full effect chain state.

// These six ids are promised to mods through FoliumEqualizerPresetId: in all of Folium 1.x
// `folium.equalizer.setMode` must keep taking them. To retire a preset, point its old id at the closest
// one left in the map of src/mods/runtime/equalizer/hostEqualizer.ts; "the contract's ids stay usable in
// 1.x" in test/unit/mod-system/foliumEqualizer.test.ts holds it there.
export type AudioSoundPresetId = 'flat' | 'lofi' | 'radio' | 'hall' | 'vocal' | 'bass'
    | 'carHifi' | 'carWide' | 'carSurround' | 'carBass' | 'carSuperBass' | 'carVocalClear' | 'carAiry';

export type AudioSoundPreset = {
    gains: readonly number[];
    effects: AudioEffectSettings;
};

const withEffects = (overrides: Partial<AudioEffectSettings>): AudioEffectSettings => ({
    ...DEFAULT_AUDIO_EFFECT_SETTINGS,
    ...overrides,
});

export const AUDIO_SOUND_PRESETS: Record<AudioSoundPresetId, AudioSoundPreset> = {
    flat: {
        gains: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
        effects: withEffects({}),
    },
    lofi: {
        gains: [-4, -2, 0, 2, 3, 2, 0, -3, -7, -10],
        effects: withEffects({
            highpass: 90,
            lowpass: 6000,
            drive: 0.28,
            crush: 0.45,
            wow: 0.32,
            noise: 0.22,
            width: 0.7,
            space: 0.16,
            punch: 0.4,
        }),
    },
    radio: {
        gains: [-12, -8, -3, 2, 4, 4, 2, -3, -8, -12],
        effects: withEffects({
            highpass: 420,
            lowpass: 3800,
            drive: 0.42,
            crush: 0.3,
            wow: 0.1,
            noise: 0.2,
            width: 0.12,
            punch: 0.6,
        }),
    },
    hall: {
        gains: [1, 1, 0, 0, 0, 0, 1, 1, 1, 0],
        effects: withEffects({
            lowpass: 16000,
            width: 1.3,
            space: 0.55,
            punch: 0.15,
        }),
    },
    vocal: {
        gains: [-2, -1, 0, 2, 4, 4, 3, 1, 0, -1],
        effects: withEffects({
            highpass: 110,
            width: 0.9,
            space: 0.08,
            punch: 0.35,
        }),
    },
    bass: {
        gains: [6, 5, 3, 1, 0, -1, -1, 0, 1, 2],
        effects: withEffects({
            drive: 0.1,
            width: 1.15,
            punch: 0.45,
        }),
    },
    // CarExt 车载音效预设（参数扒自 CarExt 3.9.83 的 EqualizerManager 静态表）：
    // 原表是 5 段 EQ（60/230/910/3.6k/14k Hz）+ Android BassBoost/Virtualizer 强度（0-1000）。
    // 映射到 Folia 十段：增益按对数频率线性插值、两端保持端值、四舍五入到 0.1 dB；
    // BassBoost 没有对应效果项，折进低频段（31/62/125 Hz 分别 +4/+3/+1.5 dB × 强度/1000，钳制 ±12）；
    // Virtualizer 映射到立体声宽度 width = 1 + 0.6 × 强度/1000，另带空间混响 space = 0.2 × 强度/1000。
    carHifi: {
        gains: [3.5, 3.4, 2.1, 0.9, 0.4, 0.1, 0.9, 1.6, 2.4, 3],
        effects: withEffects({ width: 1.18, space: 0.06 }),
    },
    carWide: {
        gains: [2, 1.9, -0.2, -1.9, -1.4, -0.8, 1, 2.5, 2.8, 3],
        effects: withEffects({ width: 1.51, space: 0.17 }),
    },
    carSurround: {
        gains: [5.2, 4.8, 2.3, -0.1, -1.1, -1.7, 0.3, 2.1, 2.9, 3.5],
        effects: withEffects({ width: 1.6, space: 0.2 }),
    },
    carBass: {
        gains: [9.1, 8.3, 5, 1.8, 0.3, -0.9, -0.4, 0.1, 0.6, 1],
        effects: withEffects({}),
    },
    carSuperBass: {
        gains: [12, 12, 10.1, 5.6, 2, -0.9, 0.1, 1.1, 1.6, 2],
        effects: withEffects({ width: 1.12, space: 0.04 }),
    },
    carVocalClear: {
        gains: [-2, -2, -2, -1.7, 0.5, 2.6, 3.1, 3.2, 0.9, -1],
        effects: withEffects({ width: 1.15, space: 0.05 }),
    },
    carAiry: {
        gains: [1, 0.9, -0.4, -1.4, -0.7, 0.2, 1.4, 2.7, 4.3, 5.5],
        effects: withEffects({ width: 1.33, space: 0.11 }),
    },
};

export const AUDIO_SOUND_PRESET_IDS = Object.keys(AUDIO_SOUND_PRESETS) as AudioSoundPresetId[];

export const isAudioSoundPresetId = (value: unknown): value is AudioSoundPresetId => (
    typeof value === 'string' && Object.hasOwn(AUDIO_SOUND_PRESETS, value)
);
