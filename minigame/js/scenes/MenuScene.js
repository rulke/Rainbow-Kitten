/**
 * 主菜单场景 - 玻璃态设计
 */

import { screenWidth, screenHeight } from '../libs/weapp-adapter'

export default class MenuScene {
    constructor(main, params = {}) {
        this.main = main;
        this.screenWidth = screenWidth;
        this.screenHeight = screenHeight;

        // 计算面板尺寸
        this.calculateLayout();

        // 创建按钮数据
        this.createButtons();

        // 加载资源
        this.loadAssets();
    }

    onEnter() {
        // 只有在场景真正激活（旧场景销毁后）才播放背景音乐
        this.main.audioManager.playBgm();
    }

    loadAssets() {
        this.assets = {
            background: wx.createImage()
        };
        this.assets.background.src = 'assets/images/background.png';
    }

    isReady() {
        return this.assets && this.assets.background && this.assets.background.complete;
    }

    calculateLayout() {
        const centerX = this.screenWidth / 2;
        const centerY = this.screenHeight / 2;

        // 按钮区域尺寸
        this.btnWidth = 160;
        this.btnHeight = 38;
        this.btnGap = 10;

        // 按钮整体区域起始位置 - 居中分布在地毯区域
        const totalBtnHeight = 4 * this.btnHeight + 3 * this.btnGap;
        this.btnAreaX = centerX - this.btnWidth / 2;
        this.btnAreaY = centerY - totalBtnHeight / 2 + 2; // 稍微向下移动以对齐地毯中心

        // 内部边距
        this.padding = 35;
    }

    // 绘制圆角矩形
    roundRect(ctx, x, y, w, h, r) {
        ctx.beginPath();
        ctx.moveTo(x + r, y);
        ctx.lineTo(x + w - r, y);
        ctx.quadraticCurveTo(x + w, y, x + w, y + r);
        ctx.lineTo(x + w, y + h - r);
        ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
        ctx.lineTo(x + r, y + h);
        ctx.quadraticCurveTo(x, y + h, x, y + h - r);
        ctx.lineTo(x, y + r);
        ctx.quadraticCurveTo(x, y, x + r, y);
        ctx.closePath();
    }

    // 绘制基于背景图的面板
    drawGlassPanel(ctx, x, y, w, h, radius = 16) {
        ctx.save();
        this.roundRect(ctx, x, y, w, h, radius);
        ctx.clip(); // 裁剪以确背景图只在面板内显示

        // 如果背景图已加载，绘制背景图
        if (this.assets && this.assets.background && this.assets.background.complete) {
            // 这里使用背景图的一部分或者全部，为了风格统一，我们可以在面板位置绘制背景图
            // 这种方式能让面板看起来像是直接从背景“隆起”的
            ctx.drawImage(this.assets.background, 0, 0, this.screenWidth, this.screenHeight);

            // 增加一层半透明蒙版，让面板文字更清晰
            ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
            ctx.fill();
        } else {
            ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
            ctx.fill();
        }

        // 边框和内阴影效果
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        ctx.restore();
    }

    // 绘制渐变按钮
    drawGradientButton(ctx, x, y, w, h, colors, text, icon = '') {
        ctx.save();
        this.roundRect(ctx, x, y, w, h, h / 2);

        const gradient = ctx.createLinearGradient(x, y, x + w, y);
        gradient.addColorStop(0, colors[0]);
        gradient.addColorStop(1, colors[1]);
        ctx.fillStyle = gradient;
        ctx.fill();

        // 文字和图标
        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 14px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const displayText = icon ? icon + '  ' + text : text;
        ctx.fillText(displayText, x + w / 2, y + h / 2);

        ctx.restore();
    }

    createButtons() {
        this.menuButtons = [
            {
                x: this.btnAreaX,
                y: this.btnAreaY,
                w: this.btnWidth,
                h: this.btnHeight,
                colors: ['#A855F7', '#7C3AED'],
                text: '无尽模式',
                icon: '∞',
                action: 'endless'
            },
            {
                x: this.btnAreaX,
                y: this.btnAreaY + (this.btnHeight + this.btnGap),
                w: this.btnWidth,
                h: this.btnHeight,
                colors: ['#3B82F6', '#2563EB'],
                text: '选择关卡',
                icon: '≡',
                action: 'levels'
            },
            {
                x: this.btnAreaX,
                y: this.btnAreaY + 2 * (this.btnHeight + this.btnGap),
                w: this.btnWidth,
                h: this.btnHeight,
                colors: ['#F97316', '#EA580C'],
                text: '游戏说明',
                icon: '📖',
                action: 'instructions'
            },
            {
                x: this.btnAreaX,
                y: this.btnAreaY + 3 * (this.btnHeight + this.btnGap),
                w: this.btnWidth,
                h: this.btnHeight,
                colors: ['#EC4899', '#DB2777'],
                text: '音效设置',
                icon: '⚙',
                action: 'settings'
            }
        ];
    }


    render(ctx) {
        // --- 核心优化：确保每一帧都有底色铺垫，防止图片加载瞬间的白/黑屏 ---
        ctx.fillStyle = '#f3e5ab';
        ctx.fillRect(0, 0, this.screenWidth, this.screenHeight);

        // 1. 绘制高清房间背景 (如果已加载则覆盖底色)
        if (this.assets && this.assets.background && this.assets.background.complete) {
            ctx.drawImage(this.assets.background, 0, 0, this.screenWidth, this.screenHeight);
        }

        // 绘制背景装饰光晕 (改为更柔和的暖色)
        this.renderBackgroundBlobs(ctx);

        // 绘制标题
        this.renderTitle(ctx);

        // 绘制按钮
        this.menuButtons.forEach(btn => {
            this.drawGradientButton(ctx, btn.x, btn.y, btn.w, btn.h, btn.colors, btn.text, btn.icon);
        });
    }

    renderBackgroundBlobs(ctx) {
        // 暖橙色光晕 (左下)
        this.drawBlob(ctx,
            -this.screenWidth * 0.1,
            this.screenHeight * 0.5,
            this.screenWidth * 0.4,
            'rgba(255, 200, 150, 0.1)'
        );

        // 粉黄色光晕 (右上)
        this.drawBlob(ctx,
            this.screenWidth * 0.7,
            -this.screenHeight * 0.1,
            this.screenWidth * 0.4,
            'rgba(255, 255, 180, 0.1)'
        );

        // 粉红色光晕 (右上)
        this.drawBlob(ctx,
            this.screenWidth * 0.7,
            -this.screenHeight * 0.1,
            this.screenWidth * 0.4,
            'rgba(202, 28, 115, 0.15)'
        );

        // 紫色光晕 (中间偏右)
        this.drawBlob(ctx,
            this.screenWidth * 0.5,
            this.screenHeight * 0.3,
            this.screenWidth * 0.3,
            'rgba(116, 76, 209, 0.08)'
        );
    }

    drawBlob(ctx, x, y, size, color) {
        ctx.save();
        const gradient = ctx.createRadialGradient(
            x + size / 2, y + size / 2, 0,
            x + size / 2, y + size / 2, size / 2
        );
        gradient.addColorStop(0, color);
        gradient.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.arc(x + size / 2, y + size / 2, size / 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }

    renderTitle(ctx) {
        const centerX = this.screenWidth / 2;
        // 标题位置下移，原本是 panelY-50，现在面板没了，直接相对于屏幕中心
        const titleY = this.screenHeight * 0.15; // 下移标题位置到更显眼的地方

        // 彩虹标题 "彩色小馋猫"
        const title = '彩色小馋猫';
        const colors = ['#FF6B6B', '#FFE66D', '#4ECDC4', '#45B7D1', '#96E6A1'];
        const time = Date.now();

        ctx.font = 'bold 32px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        // 计算总宽度
        let totalWidth = 0;
        for (let char of title) {
            totalWidth += ctx.measureText(char).width;
        }

        // 绘制每个字符（带波浪动画）
        let x = centerX - totalWidth / 2;
        for (let i = 0; i < title.length; i++) {
            ctx.save();

            // 波浪浮动效果
            const waveOffset = Math.sin((time / 300) + i * 0.5) * 3;
            // 缩放效果
            const scale = 1 + Math.sin((time / 400) + i * 0.3) * 0.05;

            const charX = x + ctx.measureText(title[i]).width / 2;
            const charY = titleY + waveOffset;

            ctx.translate(charX, charY);
            ctx.scale(scale, scale);
            ctx.translate(-charX, -charY);

            ctx.fillStyle = colors[i % colors.length];
            ctx.fillText(title[i], charX, charY);

            ctx.restore();
            x += ctx.measureText(title[i]).width;
        }

        // 副标题 "Rainbow Kitten"
        ctx.font = '12px sans-serif';
        ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
        ctx.fillText('Rainbow Kitten', centerX, titleY + 25);
    }

    renderInstructions(ctx) {
        // 说明区域在面板左侧 - 增加宽度
        const instrX = this.panelX + this.padding;
        const instrY = this.panelY + this.padding;
        const instrW = this.panelW * 0.48;
        const instrH = this.panelH - this.padding * 2;

        // 说明面板背景 - 透明毛玻璃效果
        ctx.save();
        this.roundRect(ctx, instrX, instrY, instrW, instrH, 12);
        ctx.fillStyle = 'rgba(80, 60, 120, 0.35)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.restore();

        // 标题图标
        ctx.fillStyle = '#3B82F6';
        ctx.beginPath();
        ctx.arc(instrX + 16, instrY + 18, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 11px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('i', instrX + 16, instrY + 19);

        // 标题文字
        ctx.textAlign = 'left';
        ctx.font = 'bold 14px sans-serif';
        ctx.fillStyle = '#FFFFFF';
        ctx.fillText('游戏说明', instrX + 32, instrY + 22);

        // 说明条目
        const rules = [
            { check: true, pre: '按', highlight: '颜色顺序', post: '吃对应闪烁物品', hColor: '#F97316' },
            { check: true, pre: '吃正确闪烁颜色物品猫猫会', highlight: '变长', post: '', hColor: '#22C55E' },
            { check: true, pre: '留下', highlight: '彩色痕迹', post: '', hColor: '#A855F7' },
            { check: false, pre: '错误颜色或碰撞=', highlight: '结束', post: '', hColor: '#EF4444' }
        ];

        let ruleY = instrY + 50;
        const lineHeight = (instrH - 60) / rules.length;

        rules.forEach((rule) => {
            // 勾选/叉号
            ctx.font = '13px sans-serif';
            ctx.fillStyle = rule.check ? '#22C55E' : '#EF4444';
            ctx.textAlign = 'left';
            ctx.fillText(rule.check ? '✓' : '✕', instrX + 12, ruleY);

            // 文本
            let textX = instrX + 30;
            ctx.font = '12px sans-serif';
            ctx.fillStyle = '#BBBBBB';
            ctx.fillText(rule.pre, textX, ruleY);
            textX += ctx.measureText(rule.pre).width;

            // 高亮文字
            ctx.fillStyle = rule.hColor;
            ctx.fillText(rule.highlight, textX, ruleY);
            textX += ctx.measureText(rule.highlight).width;

            // 后缀
            if (rule.post) {
                ctx.fillStyle = '#BBBBBB';
                ctx.fillText(rule.post, textX, ruleY);
            }

            ruleY += lineHeight;
        });
    }

    update() { }

    onTouchStart(e) {
        const touch = e.touches[0];
        const x = touch.clientX;
        const y = touch.clientY;

        for (const btn of this.menuButtons) {
            if (x >= btn.x && x <= btn.x + btn.w && y >= btn.y && y <= btn.y + btn.h) {
                if (btn.action === 'start') {
                    this.main.sceneManager.switchTo('game', { levelId: 1 });
                } else if (btn.action === 'levels') {
                    this.main.sceneManager.switchTo('levels');
                } else if (btn.action === 'endless') {
                    this.main.sceneManager.switchTo('game', { isEndless: true });
                } else if (btn.action === 'instructions') {
                    this.main.sceneManager.switchTo('instructions');
                } else if (btn.action === 'settings') {
                    this.main.sceneManager.switchTo('settings');
                }
                return;
            }
        }
    }

    onTouchMove(e) { }
    onTouchEnd(e) { }

    destroy() { }
}
