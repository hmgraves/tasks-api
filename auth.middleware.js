function requireApiKey(req, res, next) {
	const apiKey = req.header('x-api-key');

	if (apiKey !== 'secret123') {
		return res.status(401).json({ message: 'Invalid or missing key' });
	}

	next();
};

module.exports = { requireApiKey };