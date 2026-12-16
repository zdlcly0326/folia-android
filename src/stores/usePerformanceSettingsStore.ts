import { create } from 'zustand';
import { getStoredBoolean, readStoredString, setStoredBoolean, setStoredString } from './storagePrimitives';

// src/stores/usePerformanceSettingsStore.ts
// Rendering and network cost switches that are not part of the look: the landscape cover fit
// (cover cards sized by width alone overflow a short landscape window, under the title bar and
// the floating player), the nearby-song prefetch, and the interface-wide backdrop blur. The
// frame-rate cap, lyric render quality and reduced motion live in their own stores already.

export const LANDSCAPE_COVER_FIT_KEY = 'landscape_cover_fit';
export const LANDSCAPE_COVER_SCALE_KEY = 'landscape_cover_scale';
export const PREFETCH_NEARBY_SONGS_KEY = 'prefetch_nearby_songs';
export const DISABLE_BACKDROP_BLUR_KEY = 'disable_backdrop_blur';
export const NODE_SERVICE_KEY = 'node_service_enabled';

/** Cover scale bounds, percent of the size the layout would otherwise use. */
export const LANDSCAPE_COVER_SCALE_MIN = 50;
export const LANDSCAPE_COVER_SCALE_MAX = 100;
export const LANDSCAPE_COVER_SCALE_DEFAULT = 80;

const readStoredScale = (): number => {
    const parsed = Number.parseInt(readStoredString(LANDSCAPE_COVER_SCALE_KEY) ?? '', 10);
    return Number.isFinite(parsed)
        ? Math.min(LANDSCAPE_COVER_SCALE_MAX, Math.max(LANDSCAPE_COVER_SCALE_MIN, parsed))
        : LANDSCAPE_COVER_SCALE_DEFAULT;
};

const applyBackdropBlurSetting = (disabled: boolean) => {
    if (typeof document !== 'undefined') {
        document.documentElement.toggleAttribute('data-disable-backdrop-blur', disabled);
    }
};

export type PerformanceSettingsState = {
    landscapeCoverFit: boolean;
    landscapeCoverScale: number;
    prefetchNearbySongsEnabled: boolean;
    disableBackdropBlur: boolean;
    nodeServiceEnabled: boolean;
    setLandscapeCoverFit: (enabled: boolean) => void;
    setLandscapeCoverScale: (scale: number) => void;
    setPrefetchNearbySongsEnabled: (enabled: boolean) => void;
    setDisableBackdropBlur: (disabled: boolean) => void;
    setNodeServiceEnabled: (enabled: boolean) => void;
};

export const usePerformanceSettingsStore = create<PerformanceSettingsState>((set) => ({
    landscapeCoverFit: getStoredBoolean(LANDSCAPE_COVER_FIT_KEY, true),
    landscapeCoverScale: readStoredScale(),
    prefetchNearbySongsEnabled: getStoredBoolean(PREFETCH_NEARBY_SONGS_KEY, true),
    disableBackdropBlur: getStoredBoolean(DISABLE_BACKDROP_BLUR_KEY, false),
    // Off by default: the embedded Node host costs memory and CPU on weak car tablets.
    nodeServiceEnabled: getStoredBoolean(NODE_SERVICE_KEY, false),
    setLandscapeCoverFit: (enabled) => {
        setStoredBoolean(LANDSCAPE_COVER_FIT_KEY, enabled);
        set({ landscapeCoverFit: enabled });
    },
    setLandscapeCoverScale: (scale) => {
        const clamped = Math.min(LANDSCAPE_COVER_SCALE_MAX, Math.max(LANDSCAPE_COVER_SCALE_MIN, Math.round(scale)));
        setStoredString(LANDSCAPE_COVER_SCALE_KEY, String(clamped));
        set({ landscapeCoverScale: clamped });
    },
    setPrefetchNearbySongsEnabled: (enabled) => {
        setStoredBoolean(PREFETCH_NEARBY_SONGS_KEY, enabled);
        set({ prefetchNearbySongsEnabled: enabled });
    },
    setDisableBackdropBlur: (disabled) => {
        setStoredBoolean(DISABLE_BACKDROP_BLUR_KEY, disabled);
        applyBackdropBlurSetting(disabled);
        set({ disableBackdropBlur: disabled });
    },
    setNodeServiceEnabled: (enabled) => {
        setStoredBoolean(NODE_SERVICE_KEY, enabled);
        set({ nodeServiceEnabled: enabled });
        // Native side persists its own copy (it must know before the web layer loads) and
        // starts Node right away when switched on. Switching off takes full effect on restart.
        void import('../mods/android/androidNodeBridge')
            .then(bridge => bridge.setAndroidNodeServiceEnabled(enabled))
            .catch(() => undefined);
    },
}));

// Seed the document attribute from the stored preference at startup, so the first paint already
// honours it (the CSS rule lives in index.css).
applyBackdropBlurSetting(usePerformanceSettingsStore.getState().disableBackdropBlur);

// The native side keeps its own copy of the Node switch (it must know before the web layer
// loads) and only hears about changes when the toggle is flipped. If the two copies drift
// apart (settings restored or synced in, native prefs cleared), the switch shows on while
// every rpc answers node-disabled. Push the stored choice down once at startup to re-sync.
void import('../mods/android/androidNodeBridge')
    .then(bridge => bridge.setAndroidNodeServiceEnabled(usePerformanceSettingsStore.getState().nodeServiceEnabled))
    .catch(() => undefined);
