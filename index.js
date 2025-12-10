const express = require('express');
const tasksRouter = require('./tasks.router');

const app = express();
const port = process.env.PORT || 3000;

// Body parser
app.use(express.json());

// Simple request logger
app.use((req, res, next) => {
	console.log(`${req.method} ${req.url}`);
	next();
});

// Mount router under /api/tasks
app.use('/api/tasks', tasksRouter);

// 404 for anything else
app.use((req, res) => {
	res.status(404).json({ message: 'Not found' });
});

// Error handler
app.use((err, req, res, next) => {
	console.error('Unexpected error: ', err);
	res.status(500).json({ message: 'Internal server error' });
});

app.listen(port, () => {
	console.log(`Tasks API listening on http://localhost:${port}`);
});