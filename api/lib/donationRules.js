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
