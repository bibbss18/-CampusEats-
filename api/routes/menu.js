import express from 'express';
import { MenuItem } from '../models/index.js';
import { broadcast } from '../index.js';

const router = express.Router();

// Lunea săptămânii curente, în fusul orar al cantinei.
function currentMonday() {
    const now = new Date(new Date().toLocaleString('en-US', { timeZone: 'Europe/Bucharest' }));
    const day = now.getDay(); // 0=duminică
    const diff = day === 0 ? -6 : 1 - day;
    now.setDate(now.getDate() + diff);
    return now.toISOString().slice(0, 10);
}

const isDate = (value) => /^\d{4}-\d{2}-\d{2}$/.test(value || '');

// Meniul unei săptămâni; implicit săptămâna curentă.
router.get('/', async (req, res) => {
    try {
        const week_start = isDate(req.query.week_start) ? req.query.week_start : currentMonday();
        const items = await MenuItem.findAll({
            where: { week_start },
            order: [['day_index', 'ASC'], ['meal_type', 'ASC']]
        });
        res.json({ week_start, items });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Eroare.' });
    }
});

// Salvarea meniului: doar stafful cantinei.
router.put('/', async (req, res) => {
    try {
        if (req.user.role !== 'staff') {
            return res.status(403).json({ error: 'Doar stafful cantinei poate edita meniul.' });
        }
        const week_start = isDate(req.body.week_start) ? req.body.week_start : currentMonday();
        const items = Array.isArray(req.body.items) ? req.body.items : [];
        const valid = items.filter(i =>
            Number.isInteger(i.day_index) && i.day_index >= 0 && i.day_index <= 6 && !(i.day_index === 6 && i.meal_type === 'cina') &&
            ['pranz', 'cina'].includes(i.meal_type) && typeof i.dish === 'string'
        );
        for (const item of valid) {
            const [row] = await MenuItem.findOrCreate({
                where: { week_start, day_index: item.day_index, meal_type: item.meal_type },
                defaults: { dish: item.dish.trim() }
            });
            if (row.dish !== item.dish.trim()) await row.update({ dish: item.dish.trim() });
        }
        broadcast({ type: 'MENU_UPDATE' });
        const saved = await MenuItem.findAll({ where: { week_start }, order: [['day_index', 'ASC']] });
        res.json({ week_start, items: saved });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Eroare.' });
    }
});

export default router;
