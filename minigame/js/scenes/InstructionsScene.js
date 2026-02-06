/**
 * 游戏说明场景 - 玻璃态设计，双列布局
 */

import { screenWidth, screenHeight } from '../libs/weapp-adapter'

export default class InstructionsScene {
    constructor(main, params = {}) {
        this.main = main;
        this.screenWidth = screenWidth;
        this.screenHeight = screenHeight;

        // 滚动状态
        this.scrollY = 0;
        this.maxScrollY = 0;
        this.isDragging = false;
        this.touchStartY = 0;
        this.touchStartScrollY = 0;
        this.velocity = 0;

        // 计算布局
        this.calculateLayout();

        // 加载资源
        this.loadAssets();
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
        // 安全区域
        const safeLeft = 70;
        const safeRight = 70;
        const safeTop = 20;
        const safeBottom = 20;

        this.panelX = safeLeft;
        this.panelY = safeTop;
        this.panelW = this.screenWidth - safeLeft - safeRight;
        this.panelH = this.screenHeight - safeTop - safeBottom;
        this.panelPadding = 12;

        // 内容区域
        this.contentStartY = safeTop + 45;
        this.viewportH = this.panelH - 50;

        // 双列布局
        this.colGap = 12;
        this.colWidth = (this.panelW - this.panelPadding * 2 - this.colGap) / 2;
        this.leftColX = this.panelX + this.panelPadding;
        this.rightColX = this.leftColX + this.colWidth + this.colGap;

        // 返回按钮
        this.backBtn = {
            x: this.panelX + this.panelW - 150,
            y: this.panelY + 8,
            w: 80,
            h: 28
        };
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
    drawGlassPanel(ctx, x, y, w, h, radius = 12) {
        ctx.save();
        this.roundRect(ctx, x, y, w, h, radius);
        ctx.clip();

        if (this.assets && this.assets.background && this.assets.background.complete) {
            ctx.drawImage(this.assets.background, 0, 0, this.screenWidth, this.screenHeight);
            ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
            ctx.fill();
        } else {
            ctx.fillStyle = 'rgba(60, 50, 90, 0.5)';
            ctx.fill();
        }

        ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.restore();
    }

    drawSectionPanel(ctx, x, y, w, h) {
        ctx.save();
        this.roundRect(ctx, x, y, w, h, 10);
        // 区块面板使用更深的半透明色，增加层次感
        ctx.fillStyle = 'rgba(40, 30, 60, 0.4)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.restore();
    }

    renderBackgroundBlobs(ctx) {
        this.drawBlob(ctx, -this.screenWidth * 0.1, this.screenHeight * 0.5, this.screenWidth * 0.4, 'rgba(27, 101, 221, 0.15)');
        this.drawBlob(ctx, this.screenWidth * 0.7, -this.screenHeight * 0.1, this.screenWidth * 0.4, 'rgba(202, 28, 115, 0.15)');
        this.drawBlob(ctx, this.screenWidth * 0.5, this.screenHeight * 0.3, this.screenWidth * 0.3, 'rgba(116, 76, 209, 0.08)');
    }

    drawBlob(ctx, x, y, size, color) {
        ctx.save();
        const gradient = ctx.createRadialGradient(x + size / 2, y + size / 2, 0, x + size / 2, y + size / 2, size / 2);
        gradient.addColorStop(0, color);
        gradient.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.arc(x + size / 2, y + size / 2, size / 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }

    update() {
        // 惯性滚动
        if (!this.isDragging && Math.abs(this.velocity) > 0.5) {
            this.scrollY += this.velocity;
            this.velocity *= 0.92; // 摩擦力

            // 边界回弹
            if (this.scrollY < 0) {
                this.scrollY = 0;
                this.velocity = 0;
            } else if (this.scrollY > this.maxScrollY) {
                this.scrollY = this.maxScrollY;
                this.velocity = 0;
            }
        }
    }

    render(ctx) {
        // --- 核心优化：确保每一帧都有底色铺垫 ---
        ctx.fillStyle = '#f3e5ab';
        ctx.fillRect(0, 0, this.screenWidth, this.screenHeight);

        // 1. 绘制高清房间背景
        if (this.assets && this.assets.background && this.assets.background.complete) {
            ctx.drawImage(this.assets.background, 0, 0, this.screenWidth, this.screenHeight);
        }

        // 背景光晕
        this.renderBackgroundBlobs(ctx);

        // 主面板
        this.drawGlassPanel(ctx, this.panelX, this.panelY, this.panelW, this.panelH, 16);

        // 标题
        ctx.font = 'bold 20px sans-serif';
        ctx.fillStyle = '#FFFFFF';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText('游戏说明', this.panelX + this.panelPadding, this.panelY + 25);

        // 返回按钮
        this.renderBackButton(ctx);

        // 设置裁剪区域
        ctx.save();
        ctx.beginPath();
        ctx.rect(this.panelX, this.contentStartY, this.panelW, this.viewportH);
        ctx.clip();

        // 内容
        this.renderContent(ctx);

        ctx.restore();

        // 绘制滚动指示器
        if (this.maxScrollY > 0) {
            this.renderScrollIndicator(ctx);
        }
    }

    renderBackButton(ctx) {
        const btn = this.backBtn;
        ctx.save();
        this.roundRect(ctx, btn.x, btn.y, btn.w, btn.h, btn.h / 2);
        ctx.fillStyle = 'rgba(80, 70, 110, 0.6)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
        ctx.lineWidth = 1;
        ctx.stroke();

        ctx.fillStyle = '#FFFFFF';
        ctx.font = '13px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('返回', btn.x + btn.w / 2, btn.y + btn.h / 2);
        ctx.restore();
    }

    renderContent(ctx) {
        const offsetY = -this.scrollY;
        // 计算绝对位置（不含偏移）用于更新总高度
        let leftAbsoluteY = this.contentStartY + 8;
        let rightAbsoluteY = this.contentStartY + 8;
        const sectionGap = 10;

        // ========== 左列 ==========

        // 基本操作
        leftAbsoluteY = this.renderSection(ctx, this.leftColX, leftAbsoluteY + offsetY, this.colWidth, '🎮', '基本操作', [
            '触摸左下角区域方向摇杆控制猫猫的移动方向，猫猫会自动前进，你只需改变它的方向，触摸右下角区域加速按钮可以加快猫猫的速度'
        ], [
            { key: '⬆', label: '上' }, { key: '⬇', label: '下' },
            { key: '⬅', label: '左' }, { key: '➡', label: '右' },
            { key: '⏸', label: '暂停' }, { key: '⚡', label: '加速' }
        ], true) - offsetY + sectionGap;

        // 游戏目标
        leftAbsoluteY = this.renderSection(ctx, this.leftColX, leftAbsoluteY + offsetY, this.colWidth, '🎯', '游戏目标', [
            '按照屏幕上方显示的颜色顺序吃掉对应颜色闪烁的物品，吃掉场上所有物品完成目标'
        ]) - offsetY + sectionGap;

        // 游戏规则
        leftAbsoluteY = this.renderSection(ctx, this.leftColX, leftAbsoluteY + offsetY, this.colWidth, '△', '游戏规则', [
            '• 必须按照指定的颜色顺序吃物品',
            '• 吃到错误颜色和未闪烁的物品或者撞到边界及自己会导致游戏失败而结束',
            '• 吃到正确颜色闪烁的物品，猫猫会变长一节，并且猫猫身体可能会变为物品的颜色',
            '• 加速状态下猫猫会变快30%的移动速度，猫猫尾巴会有浅白色的尾迹',
            '• 猫猫经过的地方会留下淡淡的彩色的痕迹'
        ]) - offsetY + sectionGap;

        // ========== 右列 ==========

        // 关卡难度
        rightAbsoluteY = this.renderLevelSection(ctx, this.rightColX, rightAbsoluteY + offsetY, this.colWidth) - offsetY + sectionGap;

        // 无尽模式
        rightAbsoluteY = this.renderEndlessSection(ctx, this.rightColX, rightAbsoluteY + offsetY, this.colWidth) - offsetY + sectionGap;

        // 联系作者
        rightAbsoluteY = this.renderSection(ctx, this.rightColX, rightAbsoluteY + offsetY, this.colWidth, '✉', '联系作者', [
            '如有任何问题与建议，请联系：luckyzgl0@gmail.com'
        ]) - offsetY + sectionGap;

        // 计算最大滚动距离
        const maxContentY = Math.max(leftAbsoluteY, rightAbsoluteY);
        this.contentH = maxContentY - this.contentStartY; // 记录内容总高度用于进度条计算
        this.maxScrollY = Math.max(0, maxContentY - this.contentStartY - this.viewportH + 10);
    }

    // 辅助方法：预计算板块高度
    renderScrollIndicator(ctx) {
        // 使用 contentH 来计算比例，如果 contentH 未定义则回退
        const contentH = this.contentH || (this.maxScrollY + this.viewportH);
        const indicatorH = Math.max(30, (this.viewportH / contentH) * this.viewportH);
        const indicatorY = this.contentStartY + (this.scrollY / this.maxScrollY) * (this.viewportH - indicatorH);
        const indicatorX = this.panelX + this.panelW - 8;

        ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
        this.roundRect(ctx, indicatorX, indicatorY, 4, indicatorH, 2);
        ctx.fill();
    }

    calculateSectionHeight(ctx, w, texts, hasControls = false) {
        const padding = 10;
        const lineHeight = 16;
        let contentH = 30; // 标题
        texts.forEach(text => {
            const lines = this.wrapText(ctx, text, w - padding * 2, '11px sans-serif');
            contentH += lines.length * lineHeight;
        });
        if (hasControls) contentH += 35;
        contentH += padding;
        return contentH;
    }

    renderSection(ctx, x, y, w, icon, title, texts, controls = null) {
        const padding = 10;
        const lineHeight = 16;
        let contentH = 30; // 标题高度

        // 计算文本高度
        texts.forEach(text => {
            const lines = this.wrapText(ctx, text, w - padding * 2, '11px sans-serif');
            contentH += lines.length * lineHeight;
        });

        // 控制按钮
        if (controls) {
            contentH += 35;
        }

        contentH += padding;

        // 绘制面板
        this.drawSectionPanel(ctx, x, y, w, contentH);

        // 标题
        ctx.font = 'bold 13px sans-serif';
        ctx.fillStyle = '#FFFFFF';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillText(`${icon} ${title}`, x + padding, y + padding);

        // 文本内容
        let textY = y + padding + 22;
        ctx.font = '11px sans-serif';
        ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
        texts.forEach(text => {
            const lines = this.wrapText(ctx, text, w - padding * 2, '11px sans-serif');
            lines.forEach(line => {
                ctx.fillText(line, x + padding, textY);
                textY += lineHeight;
            });
        });

        // 控制按钮
        if (controls) {
            let ctrlX = x + padding;
            let ctrlY = textY + 5;
            controls.forEach(ctrl => {
                this.roundRect(ctx, ctrlX, ctrlY, 40, 22, 5);
                ctx.fillStyle = 'rgba(80, 70, 110, 0.5)';
                ctx.fill();
                ctx.font = '10px sans-serif';
                ctx.fillStyle = '#FFFFFF';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText(ctrl.key, ctrlX + 12, ctrlY + 11);
                ctx.fillText(ctrl.label, ctrlX + 25, ctrlY + 11);
                ctrlX += 46;
                if (ctrlX > x + w - 40) {
                    ctrlX = x + padding;
                    ctrlY += 28;
                }
            });
        }

        return y + contentH;
    }

    renderLevelSection(ctx, x, y, w) {
        const padding = 10;
        const lineHeight = 16;
        const levels = [
            { name: '入门：', color: '#4ade80', desc: '红→橙→黄 (3色×5个x5闪烁)' },
            { name: '初级：', color: '#1dc291ff', desc: '红→橙→黄→绿 (4色×6个x6闪烁)' },
            { name: '中级：', color: '#facc15', desc: '红→橙→黄→绿→蓝 (5色×7个x7闪烁)' },
            { name: '进阶：', color: '#fb923c', desc: '红→橙→黄→绿→蓝→紫 (6色×8个x8闪烁)' },
            { name: '高级：', color: '#f97316', desc: '红→橙→黄→绿→蓝→紫→青 (7色×9个x9闪烁)' },
            { name: '专家：', color: '#ef4444', desc: '红→橙→黄→绿→蓝→紫→青→粉 (8色×10个x10闪烁)' },
            { name: '大师：', color: '#a855f7', desc: '红→橙→黄→绿→蓝→紫→青→粉→棕 (9色×10个x10闪烁)' },
            { name: '宗师：', color: '#ec4899', desc: '红→橙→黄→绿→蓝→紫→青→粉→棕→胭 (10色×10个x10闪烁)' },
            { name: '传说：', color: '#f59e0b', desc: '红→橙→黄→绿→蓝→紫→青→粉→棕→胭 (10色×10个x7闪烁)' },
            { name: '迷幻：', color: '#a47cc5ff', desc: '红→橙→黄→绿→蓝→紫→青→粉→棕→胭 (10色×10个x5闪烁)' },
            { name: '噩梦：', color: '#c55492ff', desc: '红→橙→黄→绿→蓝→紫→青→粉→棕→胭 (10色×10个x3闪烁)' },
            { name: '地狱：', color: '#11b0bbff', desc: '红→橙→黄→绿→蓝→紫→青→粉→棕→胭 (10色×10个x1闪烁)' }
        ];

        const contentH = 30 + levels.length * lineHeight + padding;
        this.drawSectionPanel(ctx, x, y, w, contentH);

        // 标题
        ctx.font = 'bold 13px sans-serif';
        ctx.fillStyle = '#FFFFFF';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillText('📊 关卡难度', x + padding, y + padding);

        // 关卡列表
        let levelY = y + padding + 24;
        ctx.font = '10px sans-serif';
        levels.forEach(level => {
            ctx.fillStyle = level.color;
            ctx.fillText(level.name, x + padding, levelY);
            ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
            ctx.fillText(level.desc, x + padding + 38, levelY);
            levelY += lineHeight;
        });

        return y + contentH;
    }

    renderEndlessSection(ctx, x, y, w) {
        const padding = 10;
        const font = '10px sans-serif';
        const lineHeight = 16;
        const textPadding = 22;

        const texts = [
            '无尽模式是一个持续挑战模式，考验你的反应速度和策略规划能力',
            '无尽模式下，猫猫的速度会随着游戏得分每增加300而逐渐加速',
            '物品的数量也会随着游戏得分的增加而逐渐增加',
            '猫猫的长度和痕迹也会随着收集物品数量的增加而逐渐变长'
        ];

        // 动态计算无尽模式板块高度
        let textTotalHeight = 0;
        texts.forEach(text => {
            const lines = this.wrapText(ctx, text, w - padding * 2, font);
            textTotalHeight += lines.length * lineHeight;
        });

        const contentH = textPadding + textTotalHeight + padding + 5;
        this.drawSectionPanel(ctx, x, y, w, contentH);

        ctx.font = 'bold 13px sans-serif';
        ctx.fillStyle = '#FFFFFF';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillText('∞ 无尽模式', x + padding, y + padding);

        ctx.font = font;
        ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';

        let currentY = y + padding + textPadding;
        texts.forEach(text => {
            const lines = this.wrapText(ctx, text, w - padding * 2, font);
            lines.forEach(line => {
                ctx.fillText(line, x + padding, currentY);
                currentY += lineHeight;
            });
        });

        return y + contentH;
    }

    wrapText(ctx, text, maxWidth, font) {
        ctx.font = font;
        const words = text.split('');
        const lines = [];
        let currentLine = '';

        words.forEach(char => {
            const testLine = currentLine + char;
            if (ctx.measureText(testLine).width > maxWidth) {
                lines.push(currentLine);
                currentLine = char;
            } else {
                currentLine = testLine;
            }
        });
        if (currentLine) lines.push(currentLine);
        return lines;
    }

    update() {
        // 惯性滚动
        if (!this.isDragging && Math.abs(this.velocity) > 0.5) {
            this.scrollY += this.velocity;
            this.velocity *= 0.92;
            this.clampScroll();
        }
    }

    clampScroll() {
        if (this.scrollY < 0) {
            this.scrollY = 0;
            this.velocity = 0;
        } else if (this.scrollY > this.maxScrollY) {
            this.scrollY = this.maxScrollY;
            this.velocity = 0;
        }
    }

    onTouchStart(e) {
        const touch = e.touches[0];
        const x = touch.clientX;
        const y = touch.clientY;

        // 返回按钮
        const btn = this.backBtn;
        if (x >= btn.x && x <= btn.x + btn.w && y >= btn.y && y <= btn.y + btn.h) {
            this.main.sceneManager.switchTo('menu');
            return;
        }

        this.isDragging = true;
        this.touchStartY = y;
        this.touchStartScrollY = this.scrollY;
        this.velocity = 0;
        this.lastTouchY = y;
        this.lastTouchTime = Date.now();
    }

    onTouchMove(e) {
        if (!this.isDragging) return;
        const touch = e.changedTouches[0];
        const y = touch.clientY;
        const deltaY = this.touchStartY - y;
        this.scrollY = this.touchStartScrollY + deltaY;

        // 边界弹性
        if (this.scrollY < 0) {
            this.scrollY *= 0.3;
        } else if (this.scrollY > this.maxScrollY) {
            this.scrollY = this.maxScrollY + (this.scrollY - this.maxScrollY) * 0.3;
        }

        const now = Date.now();
        const dt = now - this.lastTouchTime;
        if (dt > 0) {
            this.velocity = (this.lastTouchY - y) / dt * 16;
        }
        this.lastTouchY = y;
        this.lastTouchTime = now;
    }

    onTouchEnd(e) {
        this.isDragging = false;
        this.clampScroll();
    }

    destroy() { }
}
