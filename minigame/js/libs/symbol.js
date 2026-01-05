/**
 * Symbol polyfill for older environments
 */

if (typeof Symbol === 'undefined') {
    GameGlobal.Symbol = function (description) {
        return '__symbol_' + description + '_' + Math.random().toString(36).substr(2, 9);
    };
    GameGlobal.Symbol.iterator = '__symbol_iterator__';
}
