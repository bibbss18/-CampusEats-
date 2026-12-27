import express from 'express';
import { WeekendOrder } from '../models/index.js';

const router = express.Router();
const MEALS = ['pranz_sambata', 'cina_sambata', 'pranz_duminica'];

// Comenzile proprii de weekend pentru o săptămână.
router.get('/me', async (req, res) => {
  try {
    const where = { student_id: req.user.id };
    if (req.query.week_start) where.week_start = req.query.week_start;
    const orders = await WeekendOrder.findAll({ where, order: [['week_start', 'ASC']] });
    res.json(orders);
  } catch (err) {
    console.error('Eroare weekend orders GET:', err);
    res.status(500).json({ error: 'Nu s-au putut încărca mesele de weekend.' });
  }
});

// Bifează / debifează o masă de weekend. Doar studentul, doar pentru el,
// doar mesele de weekend valide, doar cât comanda nu e plătită.
router.put('/me', async (req, res) => {
  try {
    if (req.user.role !== 'student') {
      return res.status(403).json({ error: 'Doar studenții își pot comanda mese de weekend.' });
    }
    const { week_start, meal_key, selected } = req.body || {};
    if (!/^\d{4}-\d{2}-\d{2}$/.test(week_start || '') || !MEALS.includes(meal_key)) {
      return res.status(400).json({ error: 'Masă de weekend invalidă.' });
    }
    const existing = await WeekendOrder.findOne({
      where: { student_id: req.user.id, week_start, meal_key }
    });
    if (existing && existing.status !== 'ordered') {
      return res.status(409).json({ error: 'Masa este deja plătită și nu mai poate fi modificată.' });
    }
    if (selected) {
      if (!existing) {
        await WeekendOrder.create({ student_id: req.user.id, week_start, meal_key, status: 'ordered' });
      }
    } else if (existing) {
      await existing.destroy();
    }
    const orders = await WeekendOrder.findAll({ where: { student_id: req.user.id, week_start } });
    res.json(orders);
  } catch (err) {
    console.error('Eroare weekend orders PUT:', err);
    res.status(500).json({ error: 'Nu s-a putut salva comanda de weekend.' });
  }
});

export default router;
