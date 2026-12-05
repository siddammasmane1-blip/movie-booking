# Theatre Ticket Booking Management System

**HTML5 + Bootstrap 5 + Vanilla JavaScript (fetch)** frontend with a **4-layer Spring Boot REST API**
(Controller -> Service -> Spring Data JPA Repository -> MySQL tables).

## Pages
| Page | File | What it does |
|---|---|---|
| Dashboard | `index.html` | Live backend API check (every endpoint, HTTP status, time), totals, latest bookings, revenue by movie, links to the other pages |
| Movies | `movies.html` | Movie cards with poster, ticket price, show timings and **seats left** for a chosen date. Add, edit, delete movies. Book from a show time |
| Bookings | `bookings.html` | Table of bookings. Add, edit and cancel. Movie, show time and price come from the Movies list; seats left are checked |
| Reports | `reports.html` | Bookings and revenue by show date, movie or customer |

## Requirements
JDK 17+, Maven 3.8+, MySQL 8+.

## Run
1. Start MySQL (database `theatre_db` is created automatically).
2. If your MySQL login is not `root` / `root`, set it:
   - Windows PowerShell: `$env:DB_USERNAME="root"; $env:DB_PASSWORD="your_password"`
   - Linux / macOS: `export DB_USERNAME=root DB_PASSWORD=your_password`
   - or edit `src/main/resources/application.properties`
3. From the project folder: `mvn spring-boot:run`
4. Open **http://localhost:8080** (the Dashboard).

**Opening index.html straight from the folder (double-click) also works.** The pages then call the API at
`http://localhost:8080`, so the backend must be running. The Dashboard shows "API working" when it is.

On the first start the app inserts 6 demo movies and 5 demo bookings. Turn this off with
`app.seed-demo-data=false`. If you ran the earlier version of this project, drop the old
`TheatreBookings` rows first (`DELETE FROM TheatreBookings;`) because show times are now stored as `07:30 PM`.

## Movie posters
Each movie can have a poster: paste an image link or upload an image on the Add/Edit movie form (the image is
resized in the browser and stored in the database). Movies without a poster get a generated poster from the title.

## REST API
### Bookings: `/api/v1/theatre-bookings` (from the specification)
| Operation | Method | Path | Input | Output | Status |
|---|---|---|---|---|---|
| BookingAdd | POST | `/api/v1/theatre-bookings` | Body: TheatreBookingDTO | TheatreBookingDTO | 201 |
| BookingDisplay | GET | `/api/v1/theatre-bookings` | none | List<TheatreBookingDTO> | 200 |
| BookingGetById | GET | `/api/v1/theatre-bookings/{id}` | Path: id | TheatreBookingDTO | 200 / 404 |
| BookingUpdate | PUT | `/api/v1/theatre-bookings/{id}` | Path: id, Body: DTO | TheatreBookingDTO | 200 / 404 |
| BookingCancel | DELETE | `/api/v1/theatre-bookings/{id}` | Path: id | Void | 204 / 404 |
| Rep: Date | GET | `/api/v1/theatre-bookings/reports/date` | `?showDate=2026-12-05` | List<TheatreBookingDTO> | 200 |
| Rep: Movie | GET | `/api/v1/theatre-bookings/reports/movie` | `?movieName=Galaxy Rangers` | List<TheatreBookingDTO> | 200 |
| Rep: Customer | GET | `/api/v1/theatre-bookings/reports/customer` | `?customerName=Ananya Rao` | List<TheatreBookingDTO> | 200 |

### Movies: `/api/v1/movies`
| Operation | Method | Path | Input | Status |
|---|---|---|---|---|
| Add movie | POST | `/api/v1/movies` | Body: MovieDTO | 201 |
| List movies | GET | `/api/v1/movies?date=yyyy-MM-dd` | optional date for seats left (default today) | 200 |
| Get movie | GET | `/api/v1/movies/{id}?date=yyyy-MM-dd` | Path: id | 200 / 404 |
| Update movie | PUT | `/api/v1/movies/{id}` | Body: MovieDTO | 200 / 404 |
| Delete movie | DELETE | `/api/v1/movies/{id}` | Path: id | 204 / 404 |

Sample movie response (`availability` is calculated for the requested date):
```json
{
  "movieId": 1, "title": "Midnight Express", "genre": "Thriller", "language": "Hindi",
  "durationMinutes": 138, "posterUrl": null, "ticketPrice": 250.00, "totalSeats": 120,
  "showTimes": ["10:30 AM", "02:00 PM", "07:30 PM"],
  "availabilityDate": "2026-12-02",
  "availability": [ {"time": "07:30 PM", "seatsSold": 4, "seatsLeft": 116} ]
}
```
Sample booking request:
```json
{ "customerName": "Ananya Rao", "movieName": "Midnight Express", "showDate": "2026-12-05",
  "showTime": "07:30 PM", "seatsBooked": 4, "unitPrice": 250.00 }
```

## Business rules
- Seats booked must be greater than 0. Show time must be `19:30` or `07:30 PM` and is stored as `07:30 PM`.
- `TotalAmount = SeatsBooked x UnitPrice`.
- If the movie is in the Movies list, the show time must be one of its timings and the seats must still be
  available for that movie, date and time (otherwise 400 "Only N seat(s) left for this show" / "This show is sold out").
- Errors return JSON: `{ timestamp, status, error, message, fieldErrors }` with 400 / 404 / 500.

## Structure
```
src/main/java/com/theatre/booking
  controller/  TheatreController (bookings), MovieController
  service/     TheatreService, MovieService + impl/
  repository/  TheatreRepository, MovieRepository
  model/       TheatreBooking, Movie
  dto/         TheatreBookingDTO, MovieDTO
  exception/   JSON error handling
  config/      WebConfig (CORS), DemoDataLoader
  util/        TimeUtil
src/main/resources/static
  index.html movies.html bookings.html reports.html
  css/style.css
  js/common.js dashboard.js movies.js bookings.js reports.js
database/      schema.sql, sample_data.sql
```

## Screenshot checklist
- [ ] Dashboard showing "API working"
- [ ] Movies page (posters, price, timings, seats left)
- [ ] Add / edit movie form, delete confirmation
- [ ] Bookings table, new booking ticket form, cancel confirmation
- [ ] Reports by date, movie and customer
- [ ] MySQL: `SELECT * FROM Movies;` and `SELECT * FROM TheatreBookings;`
