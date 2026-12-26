import express from 'express';
import { Op } from 'sequelize';
import { Meal, Log, Donation, StudentProfile } from '../models/index.js';

const router = express.Router();

// 'Prânz' -> 'pranz', 'Cină' -> 'cina' (tipbon e salvat fără diacritice).
const cleanText = (t) => t ? t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim() : '';

router.get('/', async (req, res) => {
    const meals = await Meal.findAll();
    res.json(meals);
});

router.get('/logs', async (req, res) => {
    try {
        const { user_id } = req.query;
        const where = user_id ? { student_id: user_id } : {};
        const logs = await Log.findAll({ where });
        res.json(logs);
    } catch (error) {
        res.status(500).json({ error: 'Eroare la preluarea logurilor.' });
    }
});

router.get('/:id', async (req, res) => {
    const meal = await Meal.findByPk(req.params.id);
    res.json(meal);
});

router.post('/', async (req, res) => {
    const meal = await Meal.create(req.body);
    res.status(201).json(meal);
});

router.post('/scan', async (req, res) => {
    try {
        // Doar personalul cantinei poate valida mese.
        if (req.user.role !== 'staff') {
            return res.status(403).json({ error: 'Doar personalul poate scana coduri QR.' });
        }

        const { student_id, meal_type } = req.body;
        const mealClean = cleanText(meal_type);
        if (!['pranz', 'cina'].includes(mealClean)) {
            return res.status(400).json({ error: 'Tip de masă invalid.' });
        }

        // Codul QR conține student_id-ul (username-ul de login).
        const student = await StudentProfile.findOne({
            where: { student_id: String(student_id || '').trim() }
        });
        if (!student) {
            return res.status(404).json({ error: 'Student inexistent.' });
        }

        // Dreptul la masă: cartela (tipbon) sau o donație revendicată.
        const tipbon = cleanText(student.tipbon);
        const hasSubscription = tipbon === 'ambele' || tipbon.split('+').includes(mealClean);
        let hasDonation = false;
        if (!hasSubscription) {
            const claimed = await Donation.findAll({
                where: { receiver_id: student.id, status: 'claimed' }
            });
            hasDonation = claimed.some(d => cleanText(d.meal_type) === mealClean);
        }
        if (!hasSubscription && !hasDonation) {
            return res.status(403).json({ error: 'Studentul nu are dreptul la această masă.' });
        }

        // O singură scanare pe zi pentru același tip de masă.
        const startOfDay = new Date();
        startOfDay.setHours(0, 0, 0, 0);
        const endOfDay = new Date(startOfDay);
        endOfDay.setDate(endOfDay.getDate() + 1);
        const todaysLogs = await Log.findAll({
            where: {
                student_id: student.id,
                createdAt: { [Op.gte]: startOfDay, [Op.lt]: endOfDay }
            }
        });
        if (todaysLogs.some(l => cleanText(l.meal_type) === mealClean)) {
            return res.status(409).json({ error: 'Masa a fost deja scanată azi.' });
        }

        await Log.create({ student_id: student.id, meal_type });
        res.json({ message: 'Scanare înregistrată.', student: student.nume, meal_type });
    } catch (error) {
        res.status(500).json({ error: 'Eroare la scanare.' });
    }
});

router.put('/:id', async (req, res) => {
    await Meal.update(req.body, { where: { id: req.params.id } });
    res.json({ message: 'Masă actualizată.' });
});

router.delete('/:id', async (req, res) => {
    await Meal.destroy({ where: { id: req.params.id } });
    res.json({ message: 'Masă ștearsă.' });
});

export default router;
