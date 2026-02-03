/**
 * Slider 组件 - Canvas 绘制的滑动条
 */

export default class Slider {
    constructor(options = {}) {
        this.x = options.x || 0;
        this.y = options.y || 0;
        this.width = options.width || 200;
        this.height = options.height || 20;
        this.min = options.min || 0;
        this.max = options.max || 100;
        // 修复: 使用 typeof 检查避免 value=0 被视为 falsy      
        this.value = typeof options.value === 'number' ? options.value : 30;
        this.activeColor = options.activeColor || '#EC4899';
        this.trackColor = options.trackColor || '#374151';
        this.onChange = options.onChange || null;
        this.isDragging = false;
    }

    render(ctx) {
        ctx.save();

        const trackHeight = 4;
        const knobRadius = 8;
        const trackY = this.y + (this.height - trackHeight) / 2;
        const progress = (this.value - this.min) / (this.max - this.min);
        const knobX = this.x + progress * this.width;

        // 绘制轨道背景
        ctx.fillStyle = this.trackColor;
        this.roundRect(ctx, this.x, trackY, this.width, trackHeight, 2);
        ctx.fill();

        // 绘制激活部分
        ctx.fillStyle = this.activeColor;
        this.roundRect(ctx, this.x, trackY, knobX - this.x, trackHeight, 2);
        ctx.fill();

        // 绘制滑块
        ctx.beginPath();
        ctx.arc(knobX, this.y + this.height / 2, knobRadius, 0, Math.PI * 2);
        ctx.fillStyle = '#ffffff';
        ctx.fill();

        ctx.restore();
    }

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

    isPointInside(x, y) {
        return x >= this.x - 10 && x <= this.x + this.width + 10 &&
            y >= this.y && y <= this.y + this.height;
    }

    handleTouchStart(x, y) {
        if (this.isPointInside(x, y)) {
            this.isDragging = true;
            this.updateValue(x);
            return true;
        }
        return false;
    }

    handleTouchMove(x, y) {
        if (this.isDragging) {
            this.updateValue(x);
            return true;
        }
        return false;
    }

    handleTouchEnd() {
        if (this.isDragging) {
            this.isDragging = false;
            return true;
        }
        return false;
    }

    updateValue(x) {
        const progress = Math.max(0, Math.min(1, (x - this.x) / this.width));
        this.value = Math.round(this.min + progress * (this.max - this.min));
        if (this.onChange) {
            this.onChange(this.value);
        }
    }
}
