const express = require('express');
const { requireApiKey } = require('./auth.middleware');

const router = express.Router();

// In-memory DB
let tasks = [];
let nextId = 1;

// Allowed status values
const VALID_STATUSES = ['todo', 'in_progress', 'done'];

/**
 * Validate task payload for create/update.
 * For create: title + status are required.
 * For update: all fields optional but validated if present.
 */

function validateTaskPayload(body, { isUpdate = false } = {}) {
	const errors = [];

	if (!isUpdate) {
		// Create: title + status is required
		if (!body.title || typeof body.title !== 'string') {
			errors.push('title is required and must be a string');
		}
		if (!body.status || typeof body.status !== 'string') {
			errors.push('status is required and must be a string');
		}
		
	}

	if (body.title !== undefined && typeof body.title !== 'string') {
		errors.push('title must be a string');
	}
	if (body.status !== undefined) {
		if (typeof body.status !== 'string') {
			errors.push('status must be a string');
		} else if (!VALID_STATUSES.includes(body.status)) {
			errors.push(`status must be one of the ${VALID_STATUSES.join(', ')}`);
		}
		
	}

	if (body.priority !== undefined) {
		const priorityNum = Number(body.priority);
		if (!Number.isInteger(priorityNum) || priorityNum < 1 || priorityNum > 5) {
			errors.push('priority must be an integer between 1 and 5');
		}
	}

	if (body.projectId !== undefined) {
		if (typeof body.projectId !== 'string') {
			errors.push('projectId must be a string');
		}
	}

	return errors;
}

// All tasks: GET http://localhost:3000/api/tasks
// Only in_progress tasks: GET http://localhost:3000/api/tasks?status=in_progress
// Priority ≥ 4: GET http://localhost:3000/api/tasks?minPriority=4
// By project + pagination: GET http://localhost:3000/api/tasks?projectId=interview-2025&limit=10&offset=0
// GET /api/tasks?status=todo&minPriority=3&projectId=proj-123&limit=10&offset=0
router.get('/', (req, res) => {
  const { status, minPriority, projectId, limit, offset } = req.query;

  let result = tasks;

  if (status) {
    result = result.filter(t => t.status === status);
  }

  if (minPriority !== undefined) {
    const minPriorityNum = Number(minPriority);
    if (!Number.isNaN(minPriorityNum)) {
      result = result.filter(t => (t.priority ?? 1) >= minPriorityNum);
    }
  }

  if (projectId) {
    result = result.filter(t => t.projectId === projectId);
  }

  // Pagination
  let offsetNum = offset ? Number(offset) : 0;
  let limitNum = limit ? Number(limit) : undefined;

  if (Number.isNaN(offsetNum) || offsetNum < 0) offsetNum = 0;
  if (limitNum !== undefined && (Number.isNaN(limitNum) || limitNum <= 0)) {
    limitNum = undefined;
  }

  if (limitNum !== undefined) {
    result = result.slice(offsetNum, offsetNum + limitNum);
  }

  res.json(result);
});

// GET /api/tasks/:id
router.get('/:id', (req, res) => {
  const id = Number(req.params.id);
  const task = tasks.find(t => t.id === id);

  if (!task) {
    return res.status(404).json({ message: 'Task not found' });
  }

  res.json(task);
});


// POST /api/tasks  (protected with API key)
router.post('/', requireApiKey, (req, res) => {
  const errors = validateTaskPayload(req.body, { isUpdate: false });

  if (errors.length > 0) {
    return res.status(400).json({ errors });
  }

  const { title, status, priority = 3, projectId } = req.body;

  const newTask = {
    id: nextId++,
    title,
    status,
    priority: Number(priority),
    projectId: projectId ?? null,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };

  tasks.push(newTask);
  res.status(201).json(newTask);
});

// PATCH /api/tasks/:id  (protected with API key)
router.patch('/:id', requireApiKey, (req, res) => {
  const id = Number(req.params.id);
  const task = tasks.find(t => t.id === id);

  if (!task) {
    return res.status(404).json({ message: 'Task not found' });
  }

  const errors = validateTaskPayload(req.body, { isUpdate: true });

  if (errors.length > 0) {
    return res.status(400).json({ errors });
  }

  const { title, status, priority, projectId } = req.body;

  if (title !== undefined) task.title = title;
  if (status !== undefined) task.status = status;
  if (priority !== undefined) task.priority = Number(priority);
  if (projectId !== undefined) task.projectId = projectId;

  task.updatedAt = new Date().toISOString();

  res.json(task);
});

// DELETE /api/tasks/:id  (protected with API key)
router.delete('/:id', requireApiKey, (req, res) => {
  const id = Number(req.params.id);
  const index = tasks.findIndex(t => t.id === id);

  if (index === -1) {
    return res.status(404).json({ message: 'Task not found' });
  }

  tasks.splice(index, 1);
  res.status(204).send();
});

module.exports = router;