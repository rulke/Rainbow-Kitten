/**
 * Switch 组件 - Canvas 绘制的开关
 */

export default class Switch {
    constructor(options = {}) {
        this.x = options.x || 0;
        this.y = options.y || 0;
        this.width = options.width || 50;
        this.height = options.height || 26;
        this.value = options.value || false;
        this.activeColor = options.activeColor || '#3B82F6';
        this.inactiveColor = options.inactiveColor || '#4B5563';
        this.onChange = options.onChange || null;
    }

    render(ctx) {
        ctx.save();

        const radius = this.height / 2;
        const knobRadius = radius - 3;

        // 绘制背景
        ctx.beginPath();
        ctx.arc(this.x + radius, this.y + radius, radius, Math.PI * 0.5, Math.PI * 1.5);
        ctx.arc(this.x + this.width - radius, this.y + radius, radius, Math.PI * 1.5, Math.PI * 0.5);
        ctx.closePath();
        ctx.fillStyle = this.value ? this.activeColor : this.inactiveColor;
        ctx.fill();

        // 绘制圆形滑块
        const knobX = this.value ?
            this.x + this.width - radius :
            this.x + radius;

        ctx.beginPath();
        ctx.arc(knobX, this.y + radius, knobRadius, 0, Math.PI * 2);
        ctx.fillStyle = '#ffffff';
        ctx.fill();

        ctx.restore();
    }

    isPointInside(x, y) {
        return x >= this.x && x <= this.x + this.width &&
            y >= this.y && y <= this.y + this.height;
    }

    handleTouch(x, y) {
        if (this.isPointInside(x, y)) {
            this.value = !this.value;
            if (this.onChange) {
                this.onChange(this.value);
            }
            return true;
        }
        return false;
    }
}
