const { Router } = require('express');
const multer = require('multer');
const c = require('../controllers/projectController');
const { authenticate } = require('../middlewares/auth');
const { MAX_UPLOAD_BYTES } = require('../config/constants');

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: MAX_UPLOAD_BYTES, files: 1 } });

const publicRouter = Router();
publicRouter.get('/', c.listPublic);

const adminRouter = Router();
adminRouter.use(authenticate);
adminRouter.get('/', c.listAdmin);
adminRouter.post('/', c.create);
adminRouter.get('/:id', c.getOne);
adminRouter.patch('/:id', c.update);
adminRouter.post('/:id/refresh', c.refresh);
adminRouter.post('/:id/screenshot', upload.single('image'), c.uploadShot);
adminRouter.post('/:id/images', upload.single('image'), c.addImage);
adminRouter.delete('/:id', c.remove);

module.exports = { publicRouter, adminRouter };
