const Listing = require("../models/listing");
const Review = require("../models/review");
const User = require("../models/user");

module.exports.renderRegister = (req, res)=>{
    res.render("users/signup.ejs")
}

module.exports.signup = async(req,res) =>{
    try{
        let{username, email, password} = req.body;
        if(!username || !email || !password){
            req.flash("error", "Please provide username, email, and password!");
            return res.redirect("/signup");
        }
        const newUser = new User({ email, username});
        const registeredUser = await User.register(newUser, password);
        req.login(registeredUser, (err) =>{
            if(err) {
                return next(err);
            }
            req.flash("success","Welcome to Wanderlust!");
            res.redirect("/listings");
        });
    } catch(e){
        req.flash("error", e.message);
        res.redirect("/signup");
    }
};

module.exports.renderLogin = (req,res) =>{
    res.render("users/login.ejs");
}

module.exports.login = async(req,res) =>{
    req.flash("success", "Welcome back to Wanderlust!");
    let redirectUrl = res.locals.redirectUrl || "/listings";
    delete req.session.redirectUrl;
    res.redirect(redirectUrl);
}

module.exports.logout = (req,res,next) =>{
    req.logout((err) =>{
        if(err){
            return next(err);
        }
        req.flash("success", "You have been logged out successfully!");
        res.redirect("/listings");
    });
}