/**
 * 游戏说明场景
 */

import Button from '../ui/Button'
import { screenWidth, screenHeight } from '../libs/weapp-adapter'

export default class InstructionsScene {
    constructor(main, params = {}) {
        this.main = main;
        this.screenWidth = screenWidth;
        this.screenHeight = screenHeight;

        this.scrollY = 0;
        this.maxScrollY = 200;

        this.createUI();
    }

    createUI() {
        // 返回按钮
        this.backButton = new Button({
            x: 20,
            y: 20,
            width: 80,
            height: 36,
            text: '← 返回',
            fontSize: 14,
            bgColor: 'rgba(107, 114, 128, 0.8)',
            onClick: () => {
                this.main.sceneManager.switchTo('menu');
            }
        });
    }

    render(ctx) {
        // 绘制背景
        const gradient = ctx.createLinearGradient(0, 0, this.screenWidth, this.screenHeight);
        gradient.addColorStop(0, '#1a1a2e');
        gradient.addColorStop(0.5, '#4a1942');
        gradient.addColorStop(1, '#1a1a2e');
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, this.screenWidth, this.screenHeight);

        // 绘制标题
        ctx.font = 'bold 28px sans-serif';
        ctx.fillStyle = '#ffffff';
        ctx.textAlign = 'center';
        ctx.fillText('游戏说明', this.screenWidth / 2, 50);

        // 绘制说明内容
        this.renderContent(ctx);

        // 绘制返回按钮
        this.backButton.render(ctx);
    }

    renderContent(ctx) {
        const leftX = 40;
        const rightX = this.screenWidth / 2 + 20;
        let y = 90;
        const lineHeight = 22;

        ctx.textAlign = 'left';

        // 左列 - 基本操作
        ctx.font = 'bold 16px sans-serif';
        ctx.fillStyle = '#60A5FA';
        ctx.fillText('🎮 基本操作', leftX, y);

        ctx.font = '13px sans-serif';
        ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
        y += lineHeight;
        ctx.fillText('• 触摸左下角控制方向摇杆', leftX, y);
        y += lineHeight;
        ctx.fillText('• 触摸右下角加速按钮加快速度', leftX, y);

        y += lineHeight + 10;
        ctx.font = 'bold 16px sans-serif';
        ctx.fillStyle = '#60A5FA';
        ctx.fillText('🎯 游戏目标', leftX, y);

        ctx.font = '13px sans-serif';
        ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
        y += lineHeight;
        ctx.fillText('• 按顺序吃掉对应颜色的小球', leftX, y);
        y += lineHeight;
        ctx.fillText('• 蛇身会变为吃掉的小球颜色', leftX, y);

        y += lineHeight + 10;
        ctx.font = 'bold 16px sans-serif';
        ctx.fillStyle = '#60A5FA';
        ctx.fillText('⚠️ 游戏规则', leftX, y);

        ctx.font = '13px sans-serif';
        ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
        y += lineHeight;
        ctx.fillText('• 吃错颜色 = 游戏结束', leftX, y);
        y += lineHeight;
        ctx.fillText('• 撞墙 / 撞自己 = 游戏结束', leftX, y);

        // 右列 - 关卡说明
        y = 90;
        ctx.font = 'bold 16px sans-serif';
        ctx.fillStyle = '#A855F7';
        ctx.fillText('📊 关卡难度', rightX, y);

        const levels = [
            { name: '入门', color: '#4ade80', desc: '3色×5个' },
            { name: '初级', color: '#22c55e', desc: '3色×6个' },
            { name: '中级', color: '#facc15', desc: '4色×6个' },
            { name: '进阶', color: '#fb923c', desc: '5色×7个' },
            { name: '高级', color: '#f97316', desc: '6色×7个' },
            { name: '专家', color: '#ef4444', desc: '7色×8个' },
            { name: '大师', color: '#a855f7', desc: '8色×9个' },
            { name: '宗师', color: '#ec4899', desc: '9色×9个' },
            { name: '传说', color: '#f59e0b', desc: '9色×10个' }
        ];

        ctx.font = '12px sans-serif';
        levels.forEach((level, i) => {
            y += lineHeight - 2;
            ctx.fillStyle = level.color;
            ctx.fillText(`${level.name}：`, rightX, y);
            ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
            ctx.fillText(level.desc, rightX + 50, y);
        });
    }

    update() { }

    onTouchStart(e) {
        const touch = e.touches[0];
        this.backButton.handleTouch(touch.clientX, touch.clientY);
    }

    onTouchMove(e) { }
    onTouchEnd(e) { }
    destroy() { }
}
