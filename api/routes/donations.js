import express from 'express';
import { Op } from 'sequelize';
import { Donation, StudentProfile } from '../models/index.js';
import { broadcast } from '../index.js';
import { isWeekend, canDonateMeal, mealDateBlockReason, todayBucharest, cleanText } from '../lib/donationRules.js';

const router = express.Router();

const includeStudents = [
    { model: StudentProfile, as: 'donor', attributes: ['id', 'student_id', 'nume'] },
    { model: StudentProfile, as: 'receiver', attributes: ['id', 'student_id', 'nume'] }
];

router.get('/', async (req, res) => {
    try {
        const where = {};
        if (req.query.donor_id) where.donor_id = req.query.donor_id;
        if (req.query.receiver_id) where.receiver_id = req.query.receiver_id;

        const donations = await Donation.findAll({ where, include: includeStudents });
        // Numele plate sunt folosite de Inbox (receiver_nume).
        res.json(donations.map(d => ({
            ...d.toJSON(),
            donor_nume: d.donor?.nume || null,
            receiver_nume: d.receiver?.nume || null
        })));
    } catch (error) {
        res.status(500).json({ error: 'Eroare.' });
    }
});

// Verifică regulile de donare pentru utilizatorul autentificat.
// Returnează mesajul de eroare sau null dacă donarea e permisă.
async function donationBlockReason(req, mealType) {
    if (isWeekend()) return 'Nu poți dona masa în această zi.';
    const student = await StudentProfile.findByPk(req.user.id);
    if (!student || !canDonateMeal(student.tipbon, mealType)) {
        return 'Poți dona doar masa acoperită de cartela ta.';
    }
    return null;
}

router.post('/', async (req, res) => {
    try {
        const { meal_type, status, day_index, thank_you_note } = req.body;
        const meal_date = req.body.meal_date || todayBucharest();
        if (!meal_type || !['available', 'requested'].includes(status)) {
            return res.status(400).json({ error: 'Tipul mesei sau statusul lipsește.' });
        }

        if (status === 'available') {
            const blocked = await donationBlockReason(req, meal_type) || mealDateBlockReason(meal_date);
            if (blocked) return res.status(403).json({ error: blocked });
            const duplicate = await Donation.findOne({ where: { donor_id: req.user.id, meal_date, status: ['available', 'claimed'] } });
            if (duplicate && cleanText(duplicate.meal_type) === cleanText(meal_type)) {
                return res.status(409).json({ error: 'Ai donat deja această masă pentru ziua respectivă.' });
            }
        }

        // Donatorul/primitorul e mereu utilizatorul autentificat, nu ce trimite clientul.
        const donation = await Donation.create({
            meal_type,
            status,
            day_index,
            meal_date,
            thank_you_note,
            donor_id: status === 'available' ? req.user.id : null,
            receiver_id: status === 'requested' ? req.user.id : null
        });
        broadcast({ type: 'DONATION_UPDATE' });
        res.status(201).json(donation);
    } catch (error) {
        res.status(500).json({ error: 'Eroare.' });
    }
});

router.put('/:id', async (req, res) => {
    try {
        if (req.body.status !== 'claimed') {
            return res.status(400).json({ error: 'Status invalid.' });
        }

        // Dacă e îndeplinirea unei cereri, donatorul trebuie să respecte
        // aceleași reguli: fără weekend, doar masa de pe cartela lui.
        const target = await Donation.findByPk(req.params.id);
        if (target?.status === 'requested') {
            const blocked = await donationBlockReason(req, target.meal_type);
            if (blocked) return res.status(403).json({ error: blocked });
        }

        // Revendicare atomică: update-ul reușește doar dacă masa e încă
        // disponibilă, deci primul venit câștigă, al doilea primește 409.
        const [claimed] = await Donation.update(
            { status: 'claimed', receiver_id: req.user.id },
            {
                where: {
                    id: req.params.id,
                    status: 'available',
                    [Op.or]: [{ donor_id: null }, { donor_id: { [Op.ne]: req.user.id } }]
                }
            }
        );

        // Sau îndeplinirea unei cereri: un donator răspunde unei solicitări.
        let fulfilled = 0;
        if (!claimed) {
            [fulfilled] = await Donation.update(
                { status: 'claimed', donor_id: req.user.id },
                {
                    where: {
                        id: req.params.id,
                        status: 'requested',
                        [Op.or]: [{ receiver_id: null }, { receiver_id: { [Op.ne]: req.user.id } }]
                    }
                }
            );
        }

        if (!claimed && !fulfilled) {
            const exists = await Donation.findByPk(req.params.id);
            if (!exists) return res.status(404).json({ error: 'Donația nu există.' });
            return res.status(409).json({ error: 'Masa a fost deja revendicată.' });
        }

        broadcast({ type: 'DONATION_UPDATE' });
        const donation = await Donation.findByPk(req.params.id, { include: includeStudents });
        res.json({ message: 'Status actualizat.', donation });
    } catch (error) {
        res.status(500).json({ error: 'Eroare.' });
    }
});

router.delete('/:id', async (req, res) => {
    try {
        const deleted = await Donation.destroy({
            where: {
                id: req.params.id,
                [Op.or]: [{ donor_id: req.user.id }, { receiver_id: req.user.id }]
            }
        });
        if (!deleted) return res.status(404).json({ error: 'Donația nu există sau nu îți aparține.' });
        broadcast({ type: 'DONATION_UPDATE' });
        res.json({ message: 'Donație anulată.' });
    } catch (error) {
        res.status(500).json({ error: 'Eroare.' });
    }
});

export default router;
