require("dotenv").config();
var keys = require("./keys.js")
const axios = require('axios');
var fs = require('fs');
var moment = require('moment');
moment().format();
var command = process.argv[2];
var value = process.argv[3];
switch (command) {
    case "movie-this":
        movieThis(value);
        break;

    case "concert-this":
        concertThis(value);
        break;

    case "do-what-it-says":
        doWhat(value);
        break;

    case "spotify-this-song":
        spotifyThis(value);
        break;
}

function movieThis(value) {
    if (!value) {
        value = "mr nobody";
    }
    if (!process.env.OMDB_API_KEY) return console.error('Set OMDB_API_KEY first.');
    axios.get('https://www.omdbapi.com/', {
        params: { t: value, plot: 'short', tomatoes: true, apikey: process.env.OMDB_API_KEY },
        timeout: 10000, maxRedirects: 0
    })
        .then(function (response) {
            var movieResults = "\nMovie Title: " + response.data.Title + "\nYear of Release: " + response.data.Year + "\nIMDB Rating: " + response.data.imdbRating  + "\nRotten Tomatoes Rating: " + response.data.Ratings[1].Value + "\nCountry Produced: " + response.data.Country + "\nLanguage " + response.data.Language + "\nPlot: " + response.data.Plot + "\nActors/Actresses: " + response.data.Actors;
            console.log(movieResults);
            fs.appendFile('./log.txt', command + movieResults+ "\n", 'utf8', function(err){
                    console.log(err);
            });
        })
        .catch(function (err) {
            console.error('Movie lookup failed.');
        });
}
function concertThis(value) {
    if (!process.env.BANDSINTOWN_APP_ID) return console.error('Set BANDSINTOWN_APP_ID first.');
    axios.get('https://rest.bandsintown.com/artists/' + encodeURIComponent(value) + '/events', {
        params: { app_id: process.env.BANDSINTOWN_APP_ID }, timeout: 10000, maxRedirects: 0
    })
        .then(function (response) {
            // console.log(response.data);
            if (response.data.length === 0) {
                console.log("No upcoming events founds");
            }
            else {
                for (var i = 0; i < response.data.length; i++) {
                    var concertResults = "\nVenue Name: " + response.data[i].venue.name + "\nVenue Location: " + response.data[i].venue.city + ", " + response.data[i].venue.region + "\nDate of the event: " + moment(response.data[i].datetime).format("MM-DD-YYYY");
                    console.log(concertResults);
                }
                fs.appendFile('./log.txt', command + concertResults + "\n", 'utf8', function(err){
                    console.log(err);
            });
            }
        })
        .catch(function (error) {
            console.log(error.message);
        });
}

function doWhat(value) {
    var contents = fs.readFileSync('random.txt', 'utf8')
    var content = contents.split(",");
    spotifyThis(content[1]);
}

async function spotifyThis(value) {
    const { id, secret } = keys.spotify;
    if (!id || !secret) return console.error('Set SPOTIFY_ID and SPOTIFY_SECRET first.');
    try {
        const { data: token } = await axios.post('https://accounts.spotify.com/api/token',
            new URLSearchParams({ grant_type: 'client_credentials' }),
            { auth: { username: id, password: secret }, timeout: 10000, maxRedirects: 0 });
        const { data } = await axios.get('https://api.spotify.com/v1/search', {
            headers: { Authorization: 'Bearer ' + token.access_token },
            params: { type: 'track', q: value, limit: 1 },
            timeout: 10000, maxRedirects: 0
        });
        const track = data.tracks.items[0];
        if (!track) return console.log('No tracks found.');
        const result = [
            '', 'Artist: ' + track.artists[0].name, 'Song name: ' + track.name,
            'Preview on Spotify ' + track.uri, 'Album ' + track.album.name
        ].join('\n');
        console.log(result);
        await fs.promises.appendFile('./log.txt', command + result + '\n', 'utf8');
    } catch {
        console.error('Spotify lookup failed.');
    }
}
