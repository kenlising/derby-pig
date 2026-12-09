// All playable maps. Add a new map file and list it here.
import barnyard from './barnyard.js';
import sugar from './sugar.js';
import frost from './frost.js';
import beach from './beach.js';
import spooky from './spooky.js';
import volcano from './volcano.js';

export const MAPS = Object.freeze([barnyard, sugar, frost, beach, spooky, volcano]);

export const getMap = (id) => MAPS.find((m) => m.id === id) || MAPS[0];
