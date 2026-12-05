-- Optional reference. Hibernate creates both tables automatically (spring.jpa.hibernate.ddl-auto=update).
CREATE DATABASE IF NOT EXISTS theatre_db;
USE theatre_db;

CREATE TABLE IF NOT EXISTS Movies (
    MovieID         INT           NOT NULL AUTO_INCREMENT PRIMARY KEY,
    Title           VARCHAR(100)  NOT NULL UNIQUE,
    Genre           VARCHAR(50),
    Language        VARCHAR(30),
    DurationMinutes INT           NOT NULL,
    PosterUrl       MEDIUMTEXT,                 -- image link or uploaded image (data URL)
    TicketPrice     DECIMAL(10,2) NOT NULL,
    TotalSeats      INT           NOT NULL,     -- seats per show
    ShowTimes       VARCHAR(300)  NOT NULL      -- e.g. '10:30 AM,02:00 PM,07:30 PM'
);

CREATE TABLE IF NOT EXISTS TheatreBookings (
    BookingID     INT           NOT NULL AUTO_INCREMENT PRIMARY KEY,
    CustomerName  VARCHAR(100)  NOT NULL,
    MovieName     VARCHAR(100)  NOT NULL,
    ShowDate      DATE          NOT NULL,
    ShowTime      VARCHAR(20)   NOT NULL,       -- stored as '07:30 PM'
    SeatsBooked   INT           NOT NULL,
    UnitPrice     DECIMAL(10,2) NOT NULL,       -- extra column so TotalAmount can be recalculated on edit
    TotalAmount   DECIMAL(10,2) NOT NULL
);
