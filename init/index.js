const mongoose = require('mongoose');
if (process.env.NODE_ENV !== 'production') {
    require('dotenv').config();
}
const data = require('./data.js');
const mbxGeocoding = require('@mapbox/mapbox-sdk/services/geocoding');
const mapToken = process.env.MAP_TOKEN || process.env.MAPBOX_TOKEN;
let geocodingClient = null;
if (mapToken) {
    geocodingClient = mbxGeocoding({ accessToken: mapToken });
} else {
    console.warn('MAP token not found in environment; geocoding will be skipped.');
}
const Listing = require('../models/listing.js');

const mongo_url =  'mongodb://127.0.0.1:27017/wanderlust';

async function main() {
    await mongoose.connect(mongo_url);
}

const initDB = async () => {
    try {
        await Listing.deleteMany({});
        // Geocode each listing's location and attach geometry if available
        for (let i = 0; i < data.data.length; i++) {
            const listing = data.data[i];
            const query = listing.location + (listing.country ? (', ' + listing.country) : '');
            try {
                if (!mapToken) {
                    console.warn('MAP token missing; skipping geocoding for:', query);
                    listing.geometry = null;
                } else {
                    const geoRes = await geocodingClient.forwardGeocode({ query, limit: 1 }).send();
                    const feature = geoRes && geoRes.body && geoRes.body.features && geoRes.body.features[0];
                    listing.geometry = feature ? feature.geometry : null;
                    console.log(`Geocoded (${i+1}/${data.data.length}): ${query} -> ${listing.geometry ? JSON.stringify(listing.geometry.coordinates) : 'no-result'}`);
                }
            } catch (err) {
                console.warn('Geocoding failed for', query, err && err.message ? err.message : err);
                listing.geometry = null;
            }
            // ensure owner set
            listing.owner = "69c3ced29a8f0460c1284d67";
        }
        const res = await Listing.insertMany(data.data);
        console.log(`Inserted ${Array.isArray(res) ? res.length : 0} listings into DB.`);
        console.log("Data was initialised successfully");
    } catch (err) {
        console.log("Error while initialising the database", err);
    }
};

main()
    .then(() => {
        console.log('Connected to MongoDB');
        return initDB();
    })
    .catch(err => console.log(err));