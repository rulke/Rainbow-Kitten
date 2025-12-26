// utils/audio-manager.js
// 音频管理器 - 使用Web Audio API (低延迟) + InnerAudioContext (BGM)

class AudioManager {
    constructor() {
        this.ctx = null; // WebAudioContext
        this.bgmContext = null;

        this.buffers = {};
        this.sources = {};

        this.soundEnabled = true;
        this.musicEnabled = true;
        this.volume = 0.7;
        this.initialized = false;

        this.soundFiles = {
            eat: '/assets/audio/eat.mp3',
            gameOver: '/assets/audio/gameover.mp3',
            levelComplete: '/assets/audio/levelcomplete.mp3'
        };
    }

    init() {
        if (this.initialized) return;

        try {
            // 1. 初始化 WebAudioContext (用于短音效)
            this.ctx = wx.createWebAudioContext();
            this.loadSounds();

            // 2. 初始化 背景音乐 (使用 InnerAudioContext 以支持流式播放)
            this.bgmContext = wx.createInnerAudioContext();
            this.bgmContext.src = '/assets/audio/bgm.mp3';
            this.bgmContext.loop = true;
            this.bgmContext.volume = this.volume * 0.5;

            this.initialized = true;
            console.log('音频管理器初始化完成 (WebAudio + InnerAudio)');
        } catch (e) {
            console.error('音频系统初始化失败:', e);
        }
    }

    // 预加载所有短音效
    loadSounds() {
        Object.entries(this.soundFiles).forEach(([key, path]) => {
            // 在微信小游戏中，可以直接通过 fs 读取或者 request 获取 arraybuffer
            // 这里为了简化，假设本地文件可用，使用 wx.request 获取 ArrayBuffer
            // 注意：真实环境可能需要适配，这里使用兼容性较好的方式
            // 如果是本地资源，通常需要先复制到 temp 路径或者直接 decode

            // 简单起见，对于本地小游戏资源，我们尝试直接解码
            // 注意：wx.createWebAudioContext 在真机上解码本地文件需要正确路径
            // 模拟加载：实际项目中建议使用资源加载器
            this.loadBuffer(key, path);
        });
    }

    loadBuffer(key, path) {
        // 微信小游戏读取本地音频文件 buffer
        const fs = wx.getFileSystemManager();
        fs.readFile({
            filePath: path,
            success: (res) => {
                this.ctx.decodeAudioData(res.data, (buffer) => {
                    this.buffers[key] = buffer;
                }, (err) => {
                    console.error(`解码音频失败 ${key}:`, err);
                });
            },
            fail: (err) => {
                console.error(`读取音频文件失败 ${path}:`, err);
                // 降级：如果读不到文件，可能需要 fallback
            }
        });
    }

    playSound(key) {
        if (!this.soundEnabled || !this.ctx || !this.buffers[key]) return;

        // 创建 BufferSource
        const source = this.ctx.createBufferSource();
        source.buffer = this.buffers[key];

        // 创建 GainNode 控制音量
        const gainNode = this.ctx.createGain();
        gainNode.gain.value = this.volume;

        // 连接: Source -> Gain -> Destination
        source.connect(gainNode);
        gainNode.connect(this.ctx.destination);

        source.start(0);
    }

    setVolume(vol) {
        this.volume = vol;
        if (this.bgmContext) this.bgmContext.volume = vol * 0.5;
    }

    toggleMusic(enabled) {
        this.musicEnabled = enabled;
        if (!enabled) {
            this.stopBgm();
        } else {
            this.playBgm();
        }
    }

    toggleSound(enabled) {
        this.soundEnabled = enabled;
    }

    playEat() {
        this.playSound('eat');
    }

    playGameOver() {
        this.playSound('gameOver');
    }

    playLevelComplete() {
        this.playSound('levelComplete');
    }

    playBgm() {
        if (!this.musicEnabled || !this.bgmContext) return;
        this.bgmContext.play();
    }

    stopBgm() {
        if (this.bgmContext) {
            this.bgmContext.stop();
        }
    }

    pauseBgm() {
        if (this.bgmContext) {
            this.bgmContext.pause();
        }
    }

    resumeBgm() {
        if (this.musicEnabled && this.bgmContext) {
            this.bgmContext.play();
        }
    }

    destroy() {
        if (this.ctx) {
            this.ctx.close();
            this.ctx = null;
        }
        if (this.bgmContext) {
            this.bgmContext.destroy();
            this.bgmContext = null;
        }
        this.buffers = {};
        this.initialized = false;
    }
}

module.exports = new AudioManager();
