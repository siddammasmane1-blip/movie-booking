# Theatre Ticket Booking Management System

Full-stack mini project: **HTML5 + Bootstrap 5 + Vanilla JavaScript (fetch)** frontend with a
**4-layer Spring Boot REST API** (Controller -> Service -> Spring Data JPA Repository -> MySQL table).

Base URL: `/api/v1/theatre-bookings`

## Requirements
- JDK 17+
- Maven 3.8+
- MySQL 8+ running locally (default `localhost:3306`)

## Run
1. Start MySQL. The database `theatre_db` is created automatically.
2. Set credentials if yours differ from `root` / `root`:

   **Windows (PowerShell)**
   ```powershell
   $env:DB_USERNAME="root"; $env:DB_PASSWORD="your_password"
   ```
   **Linux / macOS**
   ```bash
   export DB_USERNAME=root DB_PASSWORD=your_password
   ```
   (or edit `src/main/resources/application.properties`)
3. Start the app:
   ```bash
   mvn spring-boot:run
   ```
4. Open **http://localhost:8080** in the browser.

Optional: `database/schema.sql` shows the table; `database/sample_data.sql` inserts demo rows.

## Project structure
```
src/main/java/com/theatre/booking
  controller/TheatreController.java      Layer 1  REST endpoints
  service/TheatreService.java            Layer 2  business logic interface
  service/impl/TheatreServiceImpl.java   Layer 2  validations + TotalAmount calculation
  repository/TheatreRepository.java      Layer 3  Spring Data JPA queries
  model/TheatreBooking.java              Layer 3  @Entity -> TheatreBookings table
  dto/TheatreBookingDTO.java             request/response payload + bean validation
  exception/                             JSON error handling (400 / 404 / 500)
src/main/resources
  application.properties
  static/index.html, css/style.css, js/app.js   Frontend
database/                                SQL reference files
```

## Database table: `TheatreBookings`
| Column | Type | Constraint |
|---|---|---|
| BookingID | INT | PRIMARY KEY, AUTO_INCREMENT |
| CustomerName | VARCHAR(100) | NOT NULL |
| MovieName | VARCHAR(100) | NOT NULL |
| ShowDate | DATE | NOT NULL |
| ShowTime | VARCHAR(20) | NOT NULL |
| SeatsBooked | INT | NOT NULL |
| UnitPrice | DECIMAL(10,2) | NOT NULL (extra column so edits can recalculate the total) |
| TotalAmount | DECIMAL(10,2) | NOT NULL (= SeatsBooked x UnitPrice) |

## REST API
| Operation | Method | Path | Input | Output | Status |
|---|---|---|---|---|---|
| BookingAdd | POST | `/api/v1/theatre-bookings` | Body: TheatreBookingDTO | TheatreBookingDTO | 201 |
| BookingDisplay | GET | `/api/v1/theatre-bookings` | none | List<TheatreBookingDTO> | 200 |
| BookingGetById | GET | `/api/v1/theatre-bookings/{id}` | Path: id | TheatreBookingDTO | 200 / 404 |
| BookingUpdate | PUT | `/api/v1/theatre-bookings/{id}` | Path: id, Body: DTO | TheatreBookingDTO | 200 / 404 |
| BookingCancel | DELETE | `/api/v1/theatre-bookings/{id}` | Path: id | Void | 204 / 404 |
| Rep: Date | GET | `/api/v1/theatre-bookings/reports/date` | `?showDate=2026-12-05` | List<TheatreBookingDTO> | 200 |
| Rep: Movie | GET | `/api/v1/theatre-bookings/reports/movie` | `?movieName=Interstellar` | List<TheatreBookingDTO> | 200 |
| Rep: Customer | GET | `/api/v1/theatre-bookings/reports/customer` | `?customerName=Ananya Rao` | List<TheatreBookingDTO> | 200 |

Movie and customer reports ignore case (`findByMovieNameIgnoreCase`, `findByCustomerNameIgnoreCase`).

### Sample request
```json
POST /api/v1/theatre-bookings
{
  "customerName": "Ananya Rao",
  "movieName": "Interstellar",
  "showDate": "2026-12-05",
  "showTime": "19:30",
  "seatsBooked": 4,
  "unitPrice": 250.00
}
```
### Sample response (201)
```json
{
  "bookingId": 1,
  "customerName": "Ananya Rao",
  "movieName": "Interstellar",
  "showDate": "2026-12-05",
  "showTime": "19:30",
  "seatsBooked": 4,
  "unitPrice": 250.00,
  "totalAmount": 1000.00
}
```
### Sample error (400)
```json
{
  "timestamp": "2026-12-02T10:15:30",
  "status": 400,
  "error": "Bad Request",
  "message": "Validation failed. Please correct the highlighted fields.",
  "fieldErrors": { "seatsBooked": "Seats booked must be greater than 0" }
}
```

## Validation rules
- Seats booked must be greater than 0 (max 500).
- Show time must be 24-hour (`19:30`) or 12-hour (`07:30 PM`).
- Customer name, movie name, show date and unit price are required; unit price > 0.
- Rules are checked in the browser form and again in the DTO and service.

## Submission checklist (screenshots)
- [ ] Bookings table with data
- [ ] New booking form with ticket preview
- [ ] Each report: show date, movie, customer
- [ ] Cancel confirmation
- [ ] MySQL `SELECT * FROM TheatreBookings;`
- [ ] Postman / browser output of each endpoint
