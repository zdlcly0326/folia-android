// src/utils/appSplash.ts
// 控制 index.html 内联的启动动画遮罩：彩虹手写 Folia 逐笔书写（0-1200ms）、停留（1200-1500ms），
// React 挂载后于 1500ms 起 500ms 淡出并移除；首屏还没挂好时 Logo 停留等待，不重复播放。

const SPLASH_ELEMENT_ID = 'app-splash';
// 与设置页开关共用同一个存储键（usePerformanceSettingsStore 的 SPLASH_ANIMATION_KEY，
// index.html 内联脚本也读它决定要不要显示 Logo）。
const SPLASH_ANIMATION_KEY = 'splash_animation_enabled';
// 书写 1200ms + 停留 300ms 后开始淡出，淡出 500ms，总时长约 2000ms（与 index.html 的动画一致）。
const FADE_OUT_START_MS = 1500;
const FADE_OUT_MS = 500;
// 关掉启动动画（或系统要求减少动态）时挂载后直接淡出，不等书写时间。
const DISABLED_FADE_OUT_MS = 200;

type SplashWindow = Window & { __foliaSplashStartedAt?: number };

// 淡出并移除启动遮罩；遮罩不存在（OBS 源已提前移除、或已经调用过）时是空操作。
export const hideAppSplash = (): void => {
    const splash = document.getElementById(SPLASH_ELEMENT_ID);
    if (!splash || splash.dataset.hiding === 'true') {
        return;
    }
    splash.dataset.hiding = 'true';

    let enabled = true;
    try {
        enabled = window.localStorage.getItem(SPLASH_ANIMATION_KEY) !== 'false';
    } catch {
        enabled = true;
    }
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const beginHide = (fadeMs: number) => {
        splash.classList.add('is-hiding');
        window.setTimeout(() => splash.remove(), fadeMs);
    };

    if (!enabled || reducedMotion) {
        beginHide(DISABLED_FADE_OUT_MS);
        return;
    }

    const startedAt = (window as SplashWindow).__foliaSplashStartedAt ?? 0;
    const elapsed = performance.now() - startedAt;
    const waitMs = Math.max(0, FADE_OUT_START_MS - elapsed);
    window.setTimeout(() => beginHide(FADE_OUT_MS), waitMs);
};
