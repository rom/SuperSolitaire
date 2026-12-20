export default { id: 'beach', name: { en: 'beach', sv: 'beach' }, mood: 'day', setup() { return {}; }, bake(g, env) { g.fillStyle = '#345'; g.fillRect(0, 0, env.W, env.H); } };
