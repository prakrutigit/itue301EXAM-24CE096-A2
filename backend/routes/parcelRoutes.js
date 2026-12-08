const express = require('express');
const {
  bookParcel,
  getMyParcels,
  getAllParcels,
  trackParcelPublic,
  cancelParcel,
  updateParcelStatus,
} = require('../controllers/parcelController');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');
const validateParcel = require('../middleware/validateParcel');

const router = express.Router();

router.get('/track/:trackingId', trackParcelPublic);
router.post('/', authGuard, authorize('customer'), validateParcel, bookParcel);
router.get('/my', authGuard, authorize('customer'), getMyParcels);
router.get('/', authGuard, authorize('agent'), getAllParcels);
router.patch('/:id/cancel', authGuard, cancelParcel);
router.patch('/:id/status', authGuard, authorize('agent'), updateParcelStatus);

module.exports = router;
