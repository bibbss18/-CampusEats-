import { DataTypes } from 'sequelize';
import { sequelize } from '../database/db.js';

// Meniul săptămânal, editat de stafful cantinei din aplicație.
// O înregistrare = o masă: săptămâna (lunea), ziua (0=luni..6=duminică; duminica doar prânz),
// tipul mesei (pranz/cina) și felul de mâncare.
export const MenuItem = sequelize.define('MenuItem', {
  week_start: { type: DataTypes.DATEONLY, allowNull: false },
  day_index: { type: DataTypes.INTEGER, allowNull: false },
  meal_type: { type: DataTypes.STRING, allowNull: false },
  dish: { type: DataTypes.TEXT, allowNull: false, defaultValue: '' }
});
