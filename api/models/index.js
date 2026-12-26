import { sequelize } from '../database/db.js';
import { StudentProfile } from './StudentProfile.js';
import { StaffProfile } from './StaffProfile.js';
import { Meal } from './Meal.js';
import { Donation } from './Donation.js';
import { Log } from './Log.js';
import { MenuItem } from './MenuItem.js';

// O donație leagă doi studenți: donatorul și primitorul.
Donation.belongsTo(StudentProfile, { as: 'donor', foreignKey: 'donor_id' });
Donation.belongsTo(StudentProfile, { as: 'receiver', foreignKey: 'receiver_id' });
StudentProfile.hasMany(Donation, { as: 'donationsGiven', foreignKey: 'donor_id' });
StudentProfile.hasMany(Donation, { as: 'donationsReceived', foreignKey: 'receiver_id' });

export { sequelize, StudentProfile, StaffProfile, Meal, Donation, Log, MenuItem };
