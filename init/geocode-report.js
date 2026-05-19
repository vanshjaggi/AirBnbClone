const fs = require('fs');
if (process.env.NODE_ENV !== 'production') require('dotenv').config();
const data = require('./data');
const mbxGeocoding = require('@mapbox/mapbox-sdk/services/geocoding');
const mapToken = process.env.MAP_TOKEN || process.env.MAPBOX_TOKEN;

async function run() {
  if (!mapToken) {
    console.error('MAP token not found in environment. Set MAP_TOKEN or MAPBOX_TOKEN in .env');
    process.exit(1);
  }
  const client = mbxGeocoding({ accessToken: mapToken });
  const report = [];
  for (let i = 0; i < data.data.length; i++) {
    const listing = data.data[i];
    const query = listing.location + (listing.country ? (', ' + listing.country) : '');
    try {
      const res = await client.forwardGeocode({ query, limit: 1 }).send();
      const feature = res.body && res.body.features && res.body.features[0];
      const entry = {
        index: i+1,
        title: listing.title,
        query,
        place_name: feature ? feature.place_name : null,
        relevance: feature ? feature.relevance : null,
        coordinates: feature ? feature.geometry && feature.geometry.coordinates : null
      };
      report.push(entry);
      console.log(`(${i+1}/${data.data.length}) ${listing.location} -> ${entry.place_name || 'no-result'} (rel:${entry.relevance})`);
    } catch (err) {
      console.warn(`Error geocoding ${query}:`, err && err.message ? err.message : err);
      report.push({ index: i+1, title: listing.title, query, error: err && err.message ? err.message : String(err) });
    }
  }
  const outPath = require('path').join(__dirname, 'geocode-report.json');
  fs.writeFileSync(outPath, JSON.stringify(report, null, 2));
  console.log(`Report written to ${outPath}`);
  // Flag low relevance or country-mismatch candidates
  const suspicious = report.filter(r => r.relevance !== null && r.relevance < 0.7);
  if (suspicious.length) {
    console.log('\nSuspicious geocodes (relevance < 0.7):');
    suspicious.forEach(s => console.log(`- ${s.index}. ${s.query} -> ${s.place_name} (rel ${s.relevance})`));
  } else {
    console.log('\nNo low-relevance geocodes detected.');
  }
}

run().catch(err => { console.error(err); process.exit(1); });
