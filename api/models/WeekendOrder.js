import { DataTypes } from 'sequelize';
import { sequelize } from '../database/db.js';

// Comanda de mese de weekend a unui student.
// meal_key: pranz_sambata | cina_sambata | pranz_duminica
// status: ordered (bifată, neplătită) | paid (plată confirmată) | picked (ridicată vineri seara)
export const WeekendOrder = sequelize.define('WeekendOrder', {
  student_id: { type: DataTypes.INTEGER, allowNull: false },
  week_start: { type: DataTypes.DATEONLY, allowNull: false },
  meal_key: { type: DataTypes.STRING, allowNull: false },
  status: { type: DataTypes.STRING, allowNull: false, defaultValue: 'ordered' }
});
