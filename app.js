if(process.env.NODE_ENV !== "production"){
    require('dotenv').config();
}
const dns = require('dns');
const express = require('express');
const mongoose = require('mongoose');
const app = express();
const path = require('path');
const methodOverride = require('method-override');
const ejsMate = require('ejs-mate');
const ExpressError = require("./utils/ExpressError.js");
const listingsRouter = require("./routes/listing.js");
const reviewsRouter = require("./routes/review.js");
const userRouter = require("./routes/user.js")
const session = require("express-session");
const MongoStore = require('connect-mongo');

const flash = require("connect-flash");
const passport = require("passport");
const LocalStrategy = require("passport-local");
const User = require("./models/user.js");


// MongoDB connection URL
// const mongo_url =  'mongodb://127.0.0.1:27017/wanderlust';
const dbUrl = process.env.ATLASDB_URL;

dns.setServers(['8.8.8.8', '8.8.4.4']);

// Middleware to parse URL-encoded bodies (for form submissions)
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(methodOverride('_method'));
app.engine('ejs', ejsMate);
app.use(express.static(path.join(__dirname, 'public')));

// Redirect root to listings home
app.get('/', (req, res) => {
    res.redirect('/listings');
});

async function main() {
    try {
        await mongoose.connect(dbUrl, {
            serverSelectionTimeoutMS: 10000
        });
        console.log('Connected to MongoDB');

        const dbName = process.env.DB_NAME || 'wanderlust';
        const mongoClient = mongoose.connection.getClient();

        // Create session store using the existing mongoose MongoClient
        const store = MongoStore.create({
            clientPromise: Promise.resolve(mongoClient),
            dbName,
            touchAfter: 24 * 3600
        });

        store.on("error", function(e){
            console.log("Session store error!", e);
        });

        store.on("connected", function(){
            console.log("Session store connected to MongoDB");
        });

        const sessionOptions = {
            store: store,
            secret: "mysupersecretcode",
            resave: false,
            saveUninitialized: true,
            cookie: {
                maxAge: 7 * 24 * 60 * 60 * 1000,
                httpOnly: true
            }
        };

        // Apply session middleware
        app.use(session(sessionOptions));
        app.use(flash());

        app.use(passport.initialize());
        app.use(passport.session());
        passport.use(new LocalStrategy(User.authenticate()));

        passport.serializeUser(User.serializeUser());
        passport.deserializeUser(User.deserializeUser());

        app.use((req, res, next) => {
            res.locals.success = req.flash("success");
            res.locals.error = req.flash("error");
            res.locals.currUser = req.user;
            next();
        });

        app.use("/listings", listingsRouter);
        app.use("/listings/:id/reviews", reviewsRouter);
        app.use("/", userRouter);

        // Catch-all 404 handler
        app.use((req, res, next) => {
            next(new ExpressError(404, "Page not Found!"));
        });

        // Error handling middleware
        app.use((err, req, res, next) => {
            let { statusCode = 500, message = "Something went wrong!" } = err;
            
            if(res.headersSent){
                return next(err);
            }
            
            res.status(statusCode).render("error.ejs", { statusCode, message });
        });

        // Start server
        const PORT = process.env.PORT || 5000;
        const server = app.listen(PORT, () => {
            const addr = server.address();
            const port = (addr && addr.port) ? addr.port : PORT;
            let host = (addr && addr.address) ? addr.address : 'localhost';
            if (host === '::' || host === '0.0.0.0' || host === '::0') host = 'localhost';
            const protocol = process.env.NODE_ENV === 'production' ? 'https' : 'http';
            const env = process.env.NODE_ENV || 'development';
            console.log(`Server running at ${protocol}://${host}:${port} (env: ${env})`);
        });
    } catch (err) {
        console.error('Initialization error:', err);
        process.exit(1);
    }
}

main();