const parcelEvents = require('../events/parcelEvents');

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Register once at server startup when this module is required
parcelEvents.on('parcel-booked', async (payload) => {
  try {
    const { trackingId, destinationCity, customerEmail } = payload || {};
    console.log(
      `[NOTIFY] start | ${new Date().toISOString()} | Sending SMS for ${trackingId} -> ${destinationCity} (${customerEmail || 'no-email'})`
    );

    // Simulate 2-second asynchronous SMS gateway call
    await delay(2000);

    console.log(
      `[NOTIFY] done  | ${new Date().toISOString()} | SMS sent for ${trackingId}`
    );
  } catch (err) {
    console.error(
      `[NOTIFY] error | ${new Date().toISOString()} | ${err.message}`
    );
  }
});
