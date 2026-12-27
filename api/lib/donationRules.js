// Reguli de donare CampusEats.
// 1) Sâmbătă și duminică nu se donează: cartela acoperă doar luni–vineri,
//    iar meniul săptămânii următoare se primește abia luni.
// 2) Poți dona doar masa pe care ai plătit-o: tipbon 'pranz' -> doar prânz,
//    'cina' -> doar cină, 'ambele' sau 'pranz+cina' -> ambele.

export const cleanText = (value) => String(value || '')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

// Ziua săptămânii în fusul orar al cantinei, indiferent de server.
export function isWeekend(date = new Date()) {
    const weekday = new Intl.DateTimeFormat('en-US', {
        timeZone: 'Europe/Bucharest', weekday: 'short'
    }).format(date);
    return weekday === 'Sat' || weekday === 'Sun';
}

export function canDonateMeal(tipbon, mealType) {
    const tip = cleanText(tipbon);
    const meal = cleanText(mealType);
    if (!meal || tip === '' || tip === 'none') return false;
    if (tip === 'ambele') return true;
    return tip.split('+').map(cleanText).includes(meal);
}

// Data de azi în fusul cantinei, ca YYYY-MM-DD.
export function todayBucharest() {
    return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Bucharest' }).format(new Date());
}

// Validare dată de masă donată din timp: luni–vineri, nu în trecut,
// cel mult până vineri săptămâna viitoare.
export function mealDateBlockReason(mealDate) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(mealDate || '')) return 'Data mesei lipsește.';
    const date = new Date(mealDate + 'T12:00:00Z');
    const dow = date.getUTCDay();
    if (dow === 0 || dow === 6) return 'Mesele de weekend nu se donează.';
    const today = todayBucharest();
    if (mealDate < today) return 'Nu poți dona o masă dintr-o zi trecută.';
    const t = new Date(today + 'T12:00:00Z');
    const monday = new Date(t); monday.setUTCDate(t.getUTCDate() - ((t.getUTCDay() + 6) % 7));
    const limit = new Date(monday); limit.setUTCDate(monday.getUTCDate() + 11); // vineri săptămâna viitoare
    if (date > limit) return 'Poți dona cel mult până vineri săptămâna viitoare.';
    return null;
}
