/**
 * F-009: 音频管理器
 * BGM 渐入渐出切换，SFX 多实例播放，音量独立控制
 */
import { AudioSource, AudioClip, Node, director, tween } from 'cc';
import { Singleton } from './Singleton';
import { ResourceManager } from './ResourceManager';
import { Logger } from './Logger';

export class AudioManager extends Singleton {
    private _bgmSource: AudioSource | null = null;
    private _sfxSources: AudioSource[] = [];
    private _bgmVolume: number = 1.0;
    private _sfxVolume: number = 1.0;
    private _muted: boolean = false;
    private _bgmPath: string = '';
    private _audioNode: Node | null = null;
    private _log = Logger.create('Audio');

    private _maxSfxSources: number = 8;

    /** 初始化，需要在场景中调用 */
    init(): void {
        if (this._audioNode) return;

        this._audioNode = new Node('AudioManager');
        director.getScene()?.addChild(this._audioNode);

        // BGM 源
        this._bgmSource = this._audioNode.addComponent(AudioSource);
        this._bgmSource.loop = true;
        this._bgmSource.volume = this._bgmVolume;

        // SFX 源池
        for (let i = 0; i < this._maxSfxSources; i++) {
            const src = this._audioNode.addComponent(AudioSource);
            src.loop = false;
            src.volume = this._sfxVolume;
            this._sfxSources.push(src);
        }

        this._log.info('AudioManager initialized');
    }

    /** 播放 BGM（渐入渐出切换） */
    async playBGM(path: string, fadeTime: number = 0.5): Promise<void> {
        if (this._bgmPath === path && this._bgmSource?.playing) return;

        // 渐出当前 BGM
        if (this._bgmSource?.playing) {
            await this._fadeBGM(0, fadeTime);
            this._bgmSource.stop();
        }

        try {
            const clip = await ResourceManager.getInstance().load(path, AudioClip);
            if (!this._bgmSource) return;
            this._bgmSource.clip = clip;
            this._bgmSource.volume = 0;
            this._bgmSource.play();
            this._bgmPath = path;

            // 渐入新 BGM
            await this._fadeBGM(this._muted ? 0 : this._bgmVolume, fadeTime);
        } catch (e) {
            this._log.error(`PlayBGM failed: ${path}`, e);
        }
    }

    /** 停止 BGM */
    stopBGM(fadeTime: number = 0.5): void {
        if (!this._bgmSource?.playing) return;
        this._fadeBGM(0, fadeTime).then(() => {
            this._bgmSource?.stop();
            this._bgmPath = '';
        });
    }

    /** 播放音效 */
    async playSFX(path: string): Promise<void> {
        try {
            const clip = await ResourceManager.getInstance().load(path, AudioClip);
            const src = this._getIdleSfxSource();
            if (!src) {
                this._log.warn('No idle SFX source');
                return;
            }
            src.clip = clip;
            src.volume = this._muted ? 0 : this._sfxVolume;
            src.play();
        } catch (e) {
            this._log.error(`PlaySFX failed: ${path}`, e);
        }
    }

    /** 设置 BGM 音量 */
    setBGMVolume(vol: number): void {
        this._bgmVolume = Math.max(0, Math.min(1, vol));
        if (this._bgmSource && !this._muted) {
            this._bgmSource.volume = this._bgmVolume;
        }
    }

    /** 设置 SFX 音量 */
    setSFXVolume(vol: number): void {
        this._sfxVolume = Math.max(0, Math.min(1, vol));
        if (!this._muted) {
            for (const src of this._sfxSources) {
                src.volume = this._sfxVolume;
            }
        }
    }

    /** 静音/取消静音 */
    setMute(muted: boolean): void {
        this._muted = muted;
        if (this._bgmSource) {
            this._bgmSource.volume = muted ? 0 : this._bgmVolume;
        }
        for (const src of this._sfxSources) {
            src.volume = muted ? 0 : this._sfxVolume;
        }
    }

    get isMuted(): boolean {
        return this._muted;
    }

    private _getIdleSfxSource(): AudioSource | null {
        for (const src of this._sfxSources) {
            if (!src.playing) return src;
        }
        return null;
    }

    private _fadeBGM(targetVolume: number, duration: number): Promise<void> {
        return new Promise((resolve) => {
            if (!this._bgmSource || duration <= 0) {
                if (this._bgmSource) this._bgmSource.volume = targetVolume;
                resolve();
                return;
            }

            const src = this._bgmSource;
            const startVol = src.volume;
            const delta = targetVolume - startVol;
            let elapsed = 0;

            const step = () => {
                elapsed += 1 / 60; // 约每帧
                const t = Math.min(elapsed / duration, 1);
                src.volume = startVol + delta * t;
                if (t < 1) {
                    requestAnimationFrame(step);
                } else {
                    resolve();
                }
            };
            requestAnimationFrame(step);
        });
    }

    protected onDestroy(): void {
        this._bgmSource?.stop();
        this._audioNode?.destroy();
        this._audioNode = null;
        this._bgmSource = null;
        this._sfxSources.length = 0;
    }
}
