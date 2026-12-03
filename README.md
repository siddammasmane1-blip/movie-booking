<img width="1336" height="636" alt="home page" src="https://github.com/user-attachments/assets/17397f45-b406-4baa-a698-910c6b28d4ef" />
<img width="1336" height="636" alt="home page" src="https://github.com/user-attachments/assets/deb3294c-3f14-40dd-99ca-02971127ec55" />

<img width="1358" height="585" alt="add" src="https://github.com/user-attachments/assets/417c811a-bec7-4c85-aa20-a8a9630c624d" />

<img width="1350" height="578" alt="update" src="https://github.com/user-attachments/assets/f0cae089-5c57-4a05-9f68-e17bbb9a138d" />

<img width="1348" height="590" alt="delete" src="https://github.com/user-attachments/assets/d6bcb348-f539-4fab-82ff-8a552381d9b9" />

<img width="1354" height="629" alt="report" src="https://github.com/user-attachments/assets/f0663b93-74f3-408b-a31c-f71061733a30" />


# Theatre Ticket Booking Management System

Spring Boot 3 REST API (Controller -> Service -> Spring Data JPA -> MySQL) with a
Bootstrap 5 + vanilla JavaScript (`fetch()`) frontend served from `src/main/resources/static/`.

## Run
1. Install JDK 17+, Maven and MySQL.
2. Edit `src/main/resources/application.properties` (or set `DB_URL`, `DB_USERNAME`, `DB_PASSWORD`).
   The database `theatre_db` is created automatically and the `TheatreBookings` table is created by JPA.
3. `mvn spring-boot:run`
4. Open http://localhost:8086/

## Frontend pages
| Page | File | Purpose |
|------|------|---------|
| Dashboard | `index.html` | totals, latest bookings, revenue by movie |
| Add | `add.html` | create a booking (live total) |
| Update | `update.html` | pick a booking, then edit (`update.html?id=3`) |
| Cancel | `delete.html` | list with delete confirmation modal |
| Reports | `report.html` | by show date, movie or customer |

## API (base `/api/v1/theatre-bookings`)
| Operation | Method | Path | Input | Output | Status |
|-----------|--------|------|-------|--------|--------|
| BookingAdd | POST | `/` | body: TheatreBookingDTO | TheatreBookingDTO | 201 |
| BookingDisplay | GET | `/` | none | List | 200 |
| BookingGetById | GET | `/{id}` | path id | TheatreBookingDTO | 200 |
| BookingUpdate | PUT | `/{id}` | path id, body | TheatreBookingDTO | 200 |
| BookingCancel | DELETE | `/{id}` | path id | none | 204 |
| Rep: Date | GET | `/reports/date?showDate=2026-12-05` | query | List | 200 |
| Rep: Movie | GET | `/reports/movie?movieName=Kantara` | query | List | 200 |
| Rep: Customer | GET | `/reports/customer?customerName=Anita` | query | List | 200 |

Errors return JSON `{status, error, message, errors{field:msg}}` with 400 (validation) or 404 (not found).

Sample POST body:
```json
{"customerName":"Anita Rao","movieName":"Kantara","showDate":"2026-12-05",
 "showTime":"18:30","seatsBooked":3,"unitPrice":250.00}
```
`TotalAmount = SeatsBooked x UnitPrice` is calculated in `TheatreServiceImpl`.
# Curtain Call – Theatre Ticket Booking System


## Live Demo

**Live Website:** [ Theater-Booking-Mangment-System]
(https://preview-app-859--5mrd5hq9.preview.emergentagent.com)
