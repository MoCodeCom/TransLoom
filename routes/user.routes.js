'use strict';

const router = require('express').Router();
const userController  = require('../controllers/auth.controller');
const { verifyToken } = require('../middleware/auth.middleware');

router.use(verifyToken);

// GET  /users/:id
router.get('/:id', userController.getProfile);

// PUT  /users/:id
router.put('/:id', userController.updateProfile);

// DELETE /users/:id  (self-delete)
router.delete('/:id', userController.deleteAccount);

module.exports = router;
