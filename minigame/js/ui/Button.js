/**
 * Button 组件 - Canvas 绘制的按钮
 */

export default class Button {
    constructor(options = {}) {
        this.x = options.x || 0;
        this.y = options.y || 0;
        this.width = options.width || 120;
        this.height = options.height || 40;
        this.text = options.text || '按钮';
        this.fontSize = options.fontSize || 16;
        this.fontColor = options.fontColor || '#ffffff';
        this.bgColor = options.bgColor || 'rgba(59, 130, 246, 0.8)';
        this.borderRadius = options.borderRadius || 8;
        this.onClick = options.onClick || null;
        this.disabled = options.disabled || false;
    }

    render(ctx) {
        ctx.save();

        // 绘制圆角矩形背景
        this.roundRect(ctx, this.x, this.y, this.width, this.height, this.borderRadius);
        ctx.fillStyle = this.disabled ? 'rgba(100, 100, 100, 0.5)' : this.bgColor;
        ctx.fill();

        // 绘制边框
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
        ctx.lineWidth = 1;
        ctx.stroke();

        // 绘制文字
        ctx.fillStyle = this.disabled ? 'rgba(255, 255, 255, 0.5)' : this.fontColor;
        ctx.font = `bold ${this.fontSize}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(this.text, this.x + this.width / 2, this.y + this.height / 2);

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
        return x >= this.x && x <= this.x + this.width &&
            y >= this.y && y <= this.y + this.height;
    }

    handleTouch(x, y) {
        if (!this.disabled && this.isPointInside(x, y) && this.onClick) {
            this.onClick();
            return true;
        }
        return false;
    }
}
