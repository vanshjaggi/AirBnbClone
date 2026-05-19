const mongoose = require('mongoose');
const Listing = require('./models/listing.js');

const mongo_url = 'mongodb://127.0.0.1:27017/wanderlust';

async function testDatabase() {
    try {
        await mongoose.connect(mongo_url);
        console.log('✓ Connected to MongoDB\n');

        // Get all listings
        const listings = await Listing.find({});
        console.log(`✓ Total Listings Found: ${listings.length}\n`);

        if (listings.length === 0) {
            console.log('✗ No listings found in database!');
            process.exit(1);
        }

        // Check first listing
        const firstListing = listings[0];
        console.log('First Listing Details:');
        console.log('─'.repeat(50));
        console.log(`Title: ${firstListing.title}`);
        console.log(`Price: $${firstListing.price}`);
        console.log(`Location: ${firstListing.location}`);
        console.log(`Image URL: ${firstListing.image?.url ? '✓ Present' : '✗ Missing'}`);
        console.log(`Image Filename: ${firstListing.image?.filename ? '✓ Present' : '✗ Missing'}`);
        console.log(`Owner ID: ${firstListing.owner ? '✓ Present' : '✗ Missing'}`);
        console.log('\n');

        // Check all listings for image data
        const listingsWithImages = listings.filter(l => l.image?.url && l.image?.filename);
        console.log('Image Data Summary:');
        console.log('─'.repeat(50));
        console.log(`Listings with both URL & Filename: ${listingsWithImages.length}/${listings.length}`);
        console.log(`Success Rate: ${((listingsWithImages.length / listings.length) * 100).toFixed(1)}%`);

        // Sample image data
        if (listingsWithImages.length > 0) {
            console.log('\n✓ Sample Image Data (First Listing):');
            console.log(`  URL: ${listingsWithImages[0].image.url.substring(0, 80)}...`);
            console.log(`  Filename: ${listingsWithImages[0].image.filename}`);
        }

        await mongoose.connection.close();
        console.log('\n✓ Test completed successfully!');
    } catch (err) {
        console.error('✗ Error during testing:', err.message);
        process.exit(1);
    }
}

testDatabase();
