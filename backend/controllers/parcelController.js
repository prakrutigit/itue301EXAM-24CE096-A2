const Hub = require('../models/Hub');
const Parcel = require('../models/Parcel');
const Customer = require('../models/Customer');
const parcelEvents = require('../events/parcelEvents');

const STATUS_FLOW = ['booked', 'in-transit', 'out-for-delivery', 'delivered'];

const computeCharge = (weightKg, serviceType) => {
  const base = 50 + 20 * weightKg;
  const total = serviceType === 'express' ? base * 1.5 : base;
  return Math.round(total);
};

const generateTrackingId = () => {
  const randomDigits = Math.floor(1000 + Math.random() * 9000);
  return `SP${Date.now()}${randomDigits}`;
};

exports.bookParcel = async (req, res, next) => {
  try {
    const { originHubId, destinationCity, weightKg, serviceType = 'standard' } = req.body;

    if (!originHubId) {
      return res.status(400).json({
        success: false,
        message: 'originHubId is required.',
      });
    }

    const originHub = await Hub.findById(originHubId);
    if (!originHub || !originHub.isOperational) {
      return res.status(400).json({
        success: false,
        message: !originHub
          ? 'Origin hub does not exist.'
          : 'Selected origin hub is currently not operational.',
      });
    }

    // Charge is always computed on the server, ignoring any client-supplied charge
    const charge = computeCharge(weightKg, serviceType);
    const trackingId = generateTrackingId();

    const parcel = await Parcel.create({
      trackingId,
      customerId: req.user.id,
      originHubId,
      destinationCity: destinationCity.trim(),
      weightKg,
      serviceType,
      charge,
      status: 'booked',
    });

    await parcel.populate('originHubId', 'name city');

    const customer = await Customer.findById(req.user.id).select('email').lean();

    // Fire-and-forget asynchronous SMS notification event
    parcelEvents.emit('parcel-booked', {
      trackingId: parcel.trackingId,
      destinationCity: parcel.destinationCity,
      customerEmail: customer?.email,
    });

    return res.status(201).json({
      success: true,
      parcel,
    });
  } catch (err) {
    return next(err);
  }
};

exports.getMyParcels = async (req, res, next) => {
  try {
    const parcels = await Parcel.find({ customerId: req.user.id })
      .sort({ createdAt: -1 })
      .populate('originHubId', 'name city');

    return res.status(200).json({
      success: true,
      parcels,
    });
  } catch (err) {
    return next(err);
  }
};

exports.trackParcelPublic = async (req, res, next) => {
  try {
    const trackingId = String(req.params.trackingId || '').trim();
    if (!trackingId) {
      return res.status(400).json({
        success: false,
        message: 'Tracking ID is required.',
      });
    }

    const parcel = await Parcel.findOne({ trackingId })
      .select('trackingId status destinationCity serviceType weightKg originHubId createdAt updatedAt')
      .populate('originHubId', 'name city')
      .lean();

    if (!parcel) {
      return res.status(404).json({
        success: false,
        message: `No shipment found for tracking ID "${trackingId}".`,
      });
    }

    return res.status(200).json({
      success: true,
      parcel,
    });
  } catch (err) {
    return next(err);
  }
};

exports.getAllParcels = async (req, res, next) => {
  try {
    const parcels = await Parcel.find()
      .sort({ createdAt: -1 })
      .populate('originHubId', 'name city')
      .populate('customerId', 'name email');

    return res.status(200).json({
      success: true,
      parcels,
    });
  } catch (err) {
    return next(err);
  }
};

exports.cancelParcel = async (req, res, next) => {
  try {
    const parcel = await Parcel.findById(req.params.id);
    if (!parcel) {
      return res.status(404).json({
        success: false,
        message: 'Parcel not found.',
      });
    }

    if (parcel.customerId.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: only the parcel owner can cancel this booking.',
      });
    }

    if (parcel.status !== 'booked') {
      return res.status(400).json({
        success: false,
        message: `Cannot cancel parcel in "${parcel.status}" state. Only booked parcels can be cancelled.`,
      });
    }

    parcel.status = 'cancelled';
    await parcel.save();
    await parcel.populate('originHubId', 'name city');

    return res.status(200).json({
      success: true,
      parcel,
    });
  } catch (err) {
    return next(err);
  }
};

exports.updateParcelStatus = async (req, res, next) => {
  try {
    const parcel = await Parcel.findById(req.params.id);
    if (!parcel) {
      return res.status(404).json({
        success: false,
        message: 'Parcel not found.',
      });
    }

    const { status: nextStatus } = req.body;
    const currentIndex = STATUS_FLOW.indexOf(parcel.status);
    const nextIndex = STATUS_FLOW.indexOf(nextStatus);

    if (currentIndex === -1 || nextIndex === -1 || nextIndex !== currentIndex + 1) {
      const expectedNext =
        currentIndex >= 0 && currentIndex < STATUS_FLOW.length - 1
          ? STATUS_FLOW[currentIndex + 1]
          : 'none (terminal status)';
      return res.status(400).json({
        success: false,
        message: `Invalid status transition from "${parcel.status}" to "${nextStatus}". Expected next status: "${expectedNext}".`,
      });
    }

    parcel.status = nextStatus;
    await parcel.save();
    await parcel.populate('originHubId', 'name city');
    await parcel.populate('customerId', 'name email');

    return res.status(200).json({
      success: true,
      parcel,
    });
  } catch (err) {
    return next(err);
  }
};
