const Listing = require("./models/listing");
const Review = require("./models/review");

module.exports.isLoggedIn = (req,res,next) =>{
    if(!req.isAuthenticated()){
        if(req.method === "GET"){
            req.session.redirectUrl = req.originalUrl;
        }
        req.flash("error", "You must be logged in to continue!");
        return res.redirect("/login");
    };
    next();
}

module.exports.saveRedirectUrl = (req,res,next) =>{
    if(req.session.redirectUrl){
        res.locals.redirectUrl = req.session.redirectUrl;
    }
    next();
}

module.exports.isOwner = async (req,res,next) =>{
    let {id} = req.params;
    let listing = await Listing.findById(id);
    if(!listing){
        req.flash("error","Listing not found!");
        return res.redirect("/listings");
    }
    if(!res.locals.currUser){
        req.flash("error","You must be logged in!");
        return res.redirect("/login");
    }
    if(!listing.owner._id.equals(res.locals.currUser._id)){
        req.flash("error","You are not the owner of this listing.");
        return res.redirect(`/listings/${id}`);
    }
    next();
};
module.exports.isAuthor = async (req,res,next) =>{
    let {id, reviewId} = req.params;
    let review = await Review.findById(reviewId);
    if(!review){
        req.flash("error","Review not found!");
        return res.redirect(`/listings/${id}`);
    }
    if(!res.locals.currUser){
        req.flash("error","You must be logged in!");
        return res.redirect("/login");
    }
    if(!review.author._id.equals(res.locals.currUser._id)){
        req.flash("error","You did not create this review.");
        return res.redirect(`/listings/${id}`);
    }
    next();
};