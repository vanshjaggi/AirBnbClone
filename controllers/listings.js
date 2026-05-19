const Listing = require('../models/listing');
const mbxGeocoding = require('@mapbox/mapbox-sdk/services/geocoding');
const mapToken = process.env.MAP_TOKEN || process.env.MAPBOX_TOKEN;
let geoCodingClient = null;
if (mapToken) {
    geoCodingClient = mbxGeocoding({ accessToken: mapToken });
} else {
    console.warn('Map token not set. Geocoding disabled for create/update listings.');
}

module.exports.index = async (req, res) => {
    const allListings = await Listing.find({});
    res.render('listings/index.ejs', { allListings });
}

module.exports.renderNewForm = (req,res) => {
    res.render('listings/new.ejs');
}

module.exports.showListing = async (req,res) => {
    const {id} = req.params;
    const listing = await Listing.findById(id).populate({path: "reviews", populate: {
        path: "author",
    }}).populate("owner");
    if(!listing){
        req.flash("error","Listing you requested does not exist!");
        return res.redirect("/listings");
    }
    res.render('listings/show.ejs', { listing });
}

module.exports.createListing = async (req,res) => {
    let geometry = null;
    if (geoCodingClient && req.body.listing && req.body.listing.location) {
        try {
            const response = await geoCodingClient.forwardGeocode({ query: req.body.listing.location, limit: 1 }).send();
            const feat = response && response.body && response.body.features && response.body.features[0];
            geometry = feat ? feat.geometry : null;
        } catch (e) {
            console.warn('Geocoding failed during create:', e && e.message ? e.message : e);
        }
    }

    let url = req.file && req.file.path ? req.file.path : (req.body.listing.image && req.body.listing.image.url ? req.body.listing.image.url : '');
    let filename = req.file && req.file.filename ? req.file.filename : (req.body.listing.image && req.body.listing.image.filename ? req.body.listing.image.filename : '');

    // parse tags (comma separated allowed)
    if (req.body.listing && req.body.listing.tags && typeof req.body.listing.tags === 'string') {
        req.body.listing.tags = req.body.listing.tags.split(',').map(t => t.trim()).filter(Boolean);
    }

    const newListing = new Listing(req.body.listing);
    newListing.owner = req.user._id;
    newListing.image = {url, filename};
    if (geometry) newListing.geometry = geometry;
    await newListing.save();
    req.flash("success","New Listing Created!");
    res.redirect('/listings');
}

module.exports.renderEditForm = async (req,res) => {
    const {id} = req.params;
    const listing = await Listing.findById(id);

    listing.image.url = listing.image.url.replace("/upload", "/upload/h_300, w_250");
    res.render('listings/edit.ejs', { listing });
}

module.exports.updateListing = async (req,res) => {
    const {id} = req.params;
    // parse tags
    if (req.body.listing && req.body.listing.tags && typeof req.body.listing.tags === 'string') {
        req.body.listing.tags = req.body.listing.tags.split(',').map(t => t.trim()).filter(Boolean);
    }
    let listing = await Listing.findByIdAndUpdate(id, {...req.body.listing});
    if(typeof req.file !== "undefined"){
    let url = req.file.path;
    let filename = req.file.filename;
    listing.image = {url, filename};
    await listing.save();
    }
    req.flash("success","Listing updated!");
    res.redirect(`/listings/${id}`);
}

module.exports.deleteListing = async (req,res) => {
    const {id} = req.params;
    await Listing.findByIdAndDelete(id);
    req.flash("success","Listing Deleted!");
    res.redirect('/listings');
}